# Capability: `server/database` — 服务端数据库设计与迁移深度准则

> **适用端**：Java/Spring Boot、Node.js、Go 等全部服务端。**触发时机**：建表、改表、加索引、写复杂 SQL、处理锁/事务或编写数据库迁移脚本时加载。

## CRITICAL 保命红线（违反直接阻断上线）
1. **Expand-Only 向前兼容**：预发/生产迁移只做加法（旧代码 + 新表结构必须可运行），严禁 `DROP`/`RENAME`/改历史迁移文件。
2. **表与列注释随迁移入库**：所有新建表与新增列必须在同一迁移脚本补齐注释，空注释检查必须为 0。
3. **软删除与唯一约束兼容**：统一 `deleted_at` 单字段，唯一索引必配 PG 部分唯一索引 / MySQL 生成列 / 复活逻辑。
4. **外键与高频条件必建索引**：新查询上线前 `EXPLAIN` 审查，禁循环内 N+1、禁 `SELECT *`、禁无 `WHERE` 写删。
5. **警惕 SQL `NULL` 陷阱**：`col <> 'X'` 会滤掉 `NULL`；`NOT IN` 子查询必带 `IS NOT NULL`。
6. **外部 IO 严禁进事务**：RPC/HTTP/文件 IO 放本地事务外，金额一律整数分或 `DECIMAL`（禁浮点）。

## 深度专题索引（命中具体场景再精准打开对应专题）

| 优先级 | 专题文件 | 何时必须打开阅读 |
| :--- | :--- | :--- |
| `CRITICAL` | `references/01-schema-and-types.md` | 新建表、选主键/类型/金额/时间、写表列 `COMMENT` 与空注释自检 |
| `CRITICAL` | `references/02-soft-delete-and-unique.md` | 业务表加软删、唯一索引防冲突、多对多中间表设计 |
| `CRITICAL` | `references/03-indexing-and-explain.md` | 建联合索引/覆盖索引、排查索引失效与 `EXPLAIN ANALYZE` 判据 |
| `HIGH` | `references/04-locking-and-concurrency.md` | 并发扣减、防死锁加锁序、队列 `SKIP LOCKED`、乐观锁与连接池超时 |
| `CRITICAL` | `references/05-migrations-expand-only.md` | 编写 Flyway/Prisma 迁移、废弃字段三步走、大表在线加索引/非空列 |
| `HIGH` | `references/06-sql-null-and-pagination.md` | 列表深分页改游标、Batch 防 N+1、解决 `<>` 与 `NOT IN` 遇 `NULL` 漏数 |
