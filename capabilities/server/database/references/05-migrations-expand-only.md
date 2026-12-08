# 05 · Expand-Only 向前兼容迁移与大表 DDL

## `[CRITICAL]` 1. 预发/生产共库唯一判据：旧代码 + 新表结构必须可运行
**Why**：迁移先在预发或滚动发布前半段执行，此时生产仍有旧版实例运行；任何破坏性 DDL 会导致旧实例瞬间全线报错。

| 允许（绿灯 · Expand-Only） | 严禁（红灯 · 立即事故） |
| :--- | :--- |
| `CREATE TABLE`、新增可空列、新增带 `DEFAULT` 列 | `DROP TABLE` / `DROP COLUMN` |
| `CREATE INDEX CONCURRENTLY`（PG） | `ALTER TABLE ... RENAME`（表/列/约束） |
| 放宽约束（去 `NOT NULL`、扩大 `VARCHAR` 长度） | 收窄类型（`VARCHAR(128)` → `VARCHAR(64)`） |
| 新增注释、新增代码枚举值 | 加无默认 `NOT NULL`、加新唯一约束未清洗存量、改列语义 |

## `[CRITICAL]` 2. 废弃/重命名字段必须走三步（跨 ≥ 2 个发布版本）
```text
版本 A：新增新列（可空）→ 代码双写（新旧列同时写，读仍走老列）
版本 B：分批回填存量历史数据 → 代码切换为只读新列、停写老列
版本 C（≥ 2 版本后且人工评审确认零引用）：独立迁移脚本执行 DROP 旧列
```
- **重命名字段** = 「新增 + 双写 + 回填 + 停读旧列」，**永远禁止直接 `RENAME COLUMN`**。

## `[CRITICAL]` 3. 迁移版本纪律与大表防锁表
- **先提交、后部署**：任何进入环境的迁移文件必须已提交至对应分支 Git，版本号取全分支与各环境 `flyway_schema_history` 全局最大 + 1；**已应用文件禁改任何字节**（改注释/空行也会触发 checksum 启动失败）。
- **大表加索引（PG）**：必须使用 `CREATE INDEX CONCURRENTLY`（注意 Flyway 中需关闭单脚本事务或单独迁移，避免长时间持 `SHARE` 锁阻塞所有写入）。
- **大表加非空列三步法**：① 加可空列 → ② 应用或分批脚本（每批 ≤ 1000 行）回填历史数据 → ③ **按序执行** `ADD CONSTRAINT chk_col_nn CHECK (col IS NOT NULL) NOT VALID` → `VALIDATE CONSTRAINT chk_col_nn`（仅持 `SHARE UPDATE EXCLUSIVE`，不阻塞读写）→ 再 `ALTER TABLE ... ALTER COLUMN col SET NOT NULL`（PG 12+ 复用已校验 CHECK 跳过全表扫描；严禁跳过前两步直接 `SET NOT NULL` 触发全表 `ACCESS EXCLUSIVE` 锁写，最后可 `DROP CONSTRAINT chk_col_nn`）。
- **高增长表生命周期**：流水/日志/回执表建表即确定保留期与清理或按月分区策略，不留“只进不出”的无界表。
