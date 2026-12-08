# 04 · 锁、并发控制与连接池管理

## `[CRITICAL]` 1. 事务极短化：外部 RPC / HTTP / 文件 IO 严禁放进事务内
**Why**：第三方接口一次 3 秒超时就会让当前 DB 事务占用连接与行锁 3 秒，并发稍高立刻打满 HikariCP/Prisma 连接池并雪崩全站。

```kotlin
// ❌ Incorrect：在 @Transactional 内调外部支付/云 API
@Transactional(rollbackFor = [Exception::class])
fun provisionAccount(tenantId: String, userId: String) {
    val account = accountMapper.insertPending(tenantId, userId)
    val remoteId = externalClient.createAccount(account) // 慢请求长期持锁占连接！
    accountMapper.markActive(account.id, remoteId)
}

// ✅ Correct：两段短事务（预占 PENDING -> 事务外调外部 API -> 短事务确认 ACTIVE 或补偿 FAILED）
fun provisionAccount(tenantId: String, userId: String) {
    val account = checkNotNull(txTemplate.execute {
        accountMapper.insertPendingWithQuotaLock(tenantId, userId)
    }) // TransactionTemplate.execute 返回 @Nullable，Kotlin 严格空安全下显式解包
    val remoteResult = runCatching { externalClient.createAccount(account) } // 事务外带超时调用
    txTemplate.executeWithoutResult {
        remoteResult.fold(
            onSuccess = { accountMapper.markActive(account.id, it.remoteId) },
            onFailure = { accountMapper.markFailedAndReleaseQuota(account.id, it.message) }
        )
    }
}
```

## `[HIGH]` 2. 并发扣减、防死锁与队列抢占
- **防死锁加锁序**：批量更新多行（如双向转账、批量扣减）必须先按主键 `ORDER BY id ASC` 统一排序后加锁，杜绝 A 锁 1 等 2、B 锁 2 等 1 互锁。
- **乐观锁必检影响行数**：并发写敏感表加 `version BIGINT NOT NULL DEFAULT 0`，更新后必须校验 `affectedRows == 1`；为 0 表示并发冲突须重试或报错。
- **异步任务抢占使用 `SKIP LOCKED`**：多 Worker 抢待处理任务行时，严禁裸 `FOR UPDATE` 相互阻塞：
```sql
-- ✅ Correct：多实例无阻塞安全抢占一批待执行任务
SELECT id FROM biz_job_queue
WHERE job_status = 0 AND next_run_at <= NOW()
ORDER BY id ASC
LIMIT 20
FOR UPDATE SKIP LOCKED;
```

## `[HIGH]` 3. 连接池与语句超时兜底
- 按容器 CPU/实例数计算总连接上限（`实例数 × 单池 maxPoolSize < DB max_connections × 0.8`）；
- 为业务库会话设置 `statement_timeout`（如 `10s–30s`）与 `lock_timeout`（如 `3s–5s`），防止一条慢查询或锁等待拖垮全局。
