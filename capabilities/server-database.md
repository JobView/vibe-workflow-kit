# Capability: `server-database` — 服务端数据库设计与迁移准则

> **适用端**：Java/Spring Boot、Node.js、Go 等全部服务端。**触发时机**：建表、改表、加索引、写复杂 SQL、编写数据库迁移脚本时加载。

## 1. 命名与强制注释
- 表名与列名全小写 `snake_case`、表名单数带模块前缀（如 `biz_`、`pay_`），禁用拼音与 SQL 保留字；索引命名 `idx_{表}_{列}` / `uk_{表}_{列}`。
- 语义前后缀统一：布尔 `is_`/`has_`、时间 `_at`、数量 `_count`、金额 `_amount`、状态 `_status`、外键 `_id`；全库同一概念严禁混用两套列名（如 `create_time` vs `created_at`）。
- **表与字段注释必须随迁移脚本入库**（PG 用 `COMMENT ON TABLE/COLUMN`，MySQL 用 `COMMENT`），列注释须写明：业务含义、单位（分/秒）、枚举逐值含义、NULL 语义；上线前检查空注释必须为 0。

## 2. 主键、关联与软删除
- 主键统一 `BIGINT` 自增或 `UUID`（有序写入优先 **UUIDv7**，禁 `INT` 32 位防 21 亿溢出）；多对多使用独立 `{a}_{b}_rel` 表（单列主键 + 组合唯一键，**禁“复合主键 + 软删”**）。
- **单字段软删除**：统一 `deleted_at`（PG `TIMESTAMPTZ` / MySQL `DATETIME`，`NULL`=未删），常规查询过滤 `deleted_at IS NULL`。
- **唯一索引必须兼容软删除**（全项目三选一）：① PG 部分唯一索引 `WHERE deleted_at IS NULL`；② MySQL 生成列 `delete_flag` + 唯一索引；③ 应用层查含已删并复活（`SET deleted_at = NULL`）。

## 3. 字段类型、多租户与并发
- 时间统一存 UTC（PG `TIMESTAMPTZ` / MySQL `DATETIME`，禁 MySQL `TIMESTAMP` 防 2038 溢出）。
- 金额统一存**整数最小单位（分）或精确 `DECIMAL`**，**严禁 `FLOAT`/`DOUBLE`**。
- 变长 `VARCHAR` 按业务上限收紧（禁无脑 `VARCHAR(255)` 挤占联合索引宽度）；JSON 仅存三方原文/展示快照，查询与关联字段禁进 JSON；大对象存 OSS URL 禁存 BLOB；密钥只存密文（`*_ciphertext`）。
- 租户隔离表必带 `tenant_id`/`enterprise_id` 并建联合索引；并发写敏感表加乐观锁 `version BIGINT NOT NULL DEFAULT 0`（更新校验 `affected_rows`）。

## 4. 索引与 SQL 编写安全
- 所有外键列必须建索引；联合索引遵循最左前缀（高选择性/等值列在前、范围列在后），优先覆盖索引；单表索引建议 ≤ 5，禁对低基数列单建索引；新查询上线前 `EXPLAIN` 审查（禁全表扫描 `ALL` 与无意 `filesort`）。
- **100% 参数化查询**（`ORDER BY`/`GROUP BY` 必须白名单校验）；**禁 `SELECT *`**；列表必带 `LIMIT`，深分页改游标分页（禁大 `OFFSET`）；单 SQL `JOIN ≤ 3`；`UPDATE`/`DELETE` 必带 `WHERE`；外部 RPC/文件 IO 一律放本地事务外。
- **SQL 空值两大经典坑**：`col <> 'X'` 会滤掉 `NULL`（必须 `col IS NULL OR col <> 'X'`）；`NOT IN (SELECT ...)` 子查询必须带 `IS NOT NULL`。

## 5. 迁移与大表运维（Expand-Only 向前兼容）
- 一切 DDL 必须通过版本化迁移脚本（Flyway/Liquibase/Prisma Migrate），**先提交后部署**，版本号全局单线递增，**已应用迁移禁改任何字节**。
- **只做加法（旧代码 + 新表结构必须可正常运行）**：禁直接 `DROP` / `RENAME` / 收窄类型 / 无默认 `NOT NULL` / 改列语义；废弃字段走三步：**① 新增双写 → ② 回填切读 → ③ ≥2 版本评审后 DROP**。
- 大表加索引必用 `CREATE INDEX CONCURRENTLY`（PG）或在线 DDL（MySQL `gh-ost`/`pt-osc`）；高增长表建表即定保留期与归档清理方案。

## 黄金范例（PostgreSQL 迁移 + 注释 + 部分唯一索引 + 空注释自检）
```sql
CREATE TABLE biz_order (
  id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  tenant_id   VARCHAR(64)  NOT NULL,
  order_no    VARCHAR(64)  NOT NULL,
  pay_amount  BIGINT       NOT NULL DEFAULT 0,
  order_status SMALLINT    NOT NULL DEFAULT 0,
  version     BIGINT       NOT NULL DEFAULT 0,
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  deleted_at  TIMESTAMPTZ  NULL
);
CREATE UNIQUE INDEX uk_biz_order_tenant_no ON biz_order (tenant_id, order_no) WHERE deleted_at IS NULL;
CREATE INDEX idx_biz_order_tenant_status ON biz_order (tenant_id, order_status) WHERE deleted_at IS NULL;

COMMENT ON TABLE  biz_order IS '业务订单主表';
COMMENT ON COLUMN biz_order.pay_amount   IS '实付金额，单位：分';
COMMENT ON COLUMN biz_order.order_status IS '订单状态：0待支付 1已支付 2已取消';
COMMENT ON COLUMN biz_order.deleted_at   IS '软删除时间：NULL表示未删除';

-- 上线前空注释检查（期望返回 0 行）
-- SELECT c.relname, a.attname FROM pg_class c JOIN pg_attribute a ON a.attrelid=c.oid
-- WHERE c.relname='biz_order' AND a.attnum>0 AND NOT a.attisdropped AND col_description(c.oid,a.attnum) IS NULL;
```
