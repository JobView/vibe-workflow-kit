# Node.js 后端专属规范（TypeScript）

> **篇幅预算**：≤ 120 行。服务端公共准则见能力卡：`server/database`、`server/redis`、`server/api-security`、`server/observability`、`server/async-mq`；标准目录树与黄金样板见 `patterns.md`。

## 1. TypeScript 严格类型与运行时 Schema 校验
- 必须通过 `strict` TypeScript 检查，**严禁 `as any` / `@ts-ignore` 掩盖类型冲突**；禁止擅自新增 npm 依赖或混用两套 ORM / HTTP 客户端。
- 所有 HTTP / RPC / MQ 外部入参必须经运行时 Schema 校验（Zod / class-validator / TypeBox），从 Schema 推导 TypeScript 类型（单一定义，防文档/校验/类型三份漂移）。

## 2. 事件循环、异步安全与防 OOM 红线
- **严禁 floating promise**（漏 `await` 且无 `.catch`）；严禁使用同步文件 IO（`fs.readFileSync`）、同步加解密或巨型正则阻塞 Event Loop。
- 批量异步禁止无上限 `Promise.all(10000 items)` 打爆连接池，必须使用受控并发（如并发度 5–10 分批）；大文件上传/报表导出使用 `Stream` 管道防内存溢出。
- 金额计算禁止直接用 JS `number` 浮点运算，统一整数分（`bigint`/`number` 整数校验）或 `decimal.js` / Prisma `Decimal`。

## 3. Prisma / Drizzle 与日志停机规范
- Prisma 模型物理映射统一显式写 `@map` / `@@map` 与显式索引名（`map: "idx_..."`），避免不同环境生成随机约束名；合理配置连接池大小防多 Worker 打满 DB。
- 统一使用既有结构化日志器（Pino / Winston），**记录错误时直接传 `{ err }` 对象而非 `JSON.stringify(err)`**（后者会丢堆栈变成 `{}`）；服务监听 `SIGTERM`/`SIGINT` 执行优雅停机。

## 4. 深度专题索引（命中具体场景按需翻阅 `references/`）
- `references/01-error-and-schema-boundaries.md`：Operational vs Programmer Error、Zod 单一 Schema、启动期环境校验
- `references/02-event-loop-and-async.md`：事件循环防阻塞、受控并发、Stream 防 OOM、金额整数分
- `references/03-prisma-and-production.md`：Prisma 显式映射、Pino 传 `{ err }`、探针分离与 `SIGTERM` 优雅停机

## 5. 项目定制条款（按需补充，严控总长 ≤ 120 行）
- <!-- TODO: 补充包管理器（pnpm/npm）、Web 框架、ORM、环境变量校验入口与测试命令 -->
