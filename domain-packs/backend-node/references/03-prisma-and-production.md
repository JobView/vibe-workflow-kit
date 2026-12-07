# 03 · Prisma 映射治理、结构化日志与优雅停机

## `[HIGH]` 1. Prisma 显式物理映射与连接池上限
**Why**：不显式声明 `@map`/`@@map` 和索引 `map` 名会导致代码混入下划线或不同环境生成难以维护的随机约束名；多 Worker 部署下默认连接池容易把 PG `max_connections` 打爆。

```prisma
// ✅ Correct：代码用驼峰，物理库全小写 snake_case + 显式命名索引
model BizOrder {
  id          BigInt    @id @default(autoincrement())
  tenantId    String    @map("tenant_id") @db.VarChar(64)
  orderStatus Int       @default(0) @map("order_status") @db.SmallInt
  createdAt   DateTime  @default(now()) @map("created_at") @db.Timestamptz(6)
  deletedAt   DateTime? @map("deleted_at") @db.Timestamptz(6)

  @@index([tenantId, orderStatus], map: "idx_biz_order_tenant_status")
  @@map("biz_order")
}
```

## `[CRITICAL]` 2. 结构化日志正确传 Error 对象
```ts
// ❌ Incorrect：JSON.stringify(err) 结果为 "{}"，堆栈与 message 彻底丢失！
logger.error('payment failed: ' + JSON.stringify(err));

// ✅ Correct：Pino 直接以 { err } 字段传入 Error 原对象，完整保留堆栈与上下文
logger.error({ err, tenantId, orderNo }, 'payment callback failed');
```

## `[CRITICAL]` 3. 健康探针分离与 `SIGTERM` 优雅停机
- **Liveness**（`/health/live`）：只确认事件循环存活，不做重型外部探测（防止 DB 短抖动导致 K8s 误杀全部 Pod）；
- **Readiness**（`/health/ready`）：检查 DB/Redis 连通性，未就绪或停机摘流阶段立刻返回 `503`。
- **优雅停机顺序**：收到 `SIGTERM` → 置 readiness 为 `false` 摘流 → `server.close()` 停接新连接并等待在途请求完成（设兜底超时如 15s）→ 关闭 Prisma/Redis 连接池 → `process.exit(0)`。
- 生产容器以非 root 用户运行，严格校验 `.env` 与密钥绝不入库或打日志。
