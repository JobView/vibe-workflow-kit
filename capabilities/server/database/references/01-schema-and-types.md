# 01 · Schema 命名、数据类型与强制注释

## `[CRITICAL]` 1. 表与列注释必须随迁移脚本入库
**Why**：表结构脱离代码类名与过时文档独立存在，缺注释会让后续维护与 AI 误解字段单位（元 vs 分）与枚举语义。

```sql
-- ❌ Incorrect：无注释、用 INT 主键、用 DOUBLE 存金额、用 naive TIMESTAMP
CREATE TABLE Orders (
  id INT PRIMARY KEY,
  price DOUBLE,
  status VARCHAR(20),
  create_time TIMESTAMP
);

-- ✅ Correct (PostgreSQL)：snake_case 单数表名、BIGINT/UUIDv7、整数分、TIMESTAMPTZ、完整 COMMENT
CREATE TABLE biz_order (
  id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  tenant_id    VARCHAR(64) NOT NULL,
  pay_amount   BIGINT      NOT NULL DEFAULT 0,
  order_status SMALLINT    NOT NULL DEFAULT 0,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at   TIMESTAMPTZ NULL
);
COMMENT ON TABLE  biz_order              IS '业务订单主表';
COMMENT ON COLUMN biz_order.id           IS '主键 ID';
COMMENT ON COLUMN biz_order.tenant_id    IS '租户唯一标识';
COMMENT ON COLUMN biz_order.pay_amount   IS '实付金额，单位：分';
COMMENT ON COLUMN biz_order.order_status IS '订单状态：0待支付 1已支付 2已取消';
COMMENT ON COLUMN biz_order.created_at   IS '创建时间（UTC）';
COMMENT ON COLUMN biz_order.updated_at   IS '更新时间（UTC）';
COMMENT ON COLUMN biz_order.deleted_at   IS '软删除时间：NULL=未删除';
```

**验证信号（PG 上线前空注释巡检，期望返回 0 行）**：
```sql
SELECT c.relname AS table_name, a.attname AS column_name
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
JOIN pg_attribute a ON a.attrelid = c.oid AND a.attnum > 0 AND NOT a.attisdropped
WHERE n.nspname = 'public' AND c.relname = 'biz_order' AND col_description(c.oid, a.attnum) IS NULL;
```

## `[HIGH]` 2. 主键、时间、金额与字段宽度铁律
- **主键**：全项目统一 `BIGINT` 自增或 **UUIDv7**（有序写入改善 B+ 树页分裂），严禁 32 位 `INT`（21 亿上限）。
- **时间**：统一存 UTC（PG `TIMESTAMPTZ` / MySQL `DATETIME`，禁 MySQL `TIMESTAMP` 防 2038 溢出）。
- **金额**：统一整数最小单位（分）或 `DECIMAL`，严禁 `FLOAT`/`DOUBLE`（`0.1 + 0.2 != 0.3`）。
- **变长宽度与跨源 ID**：按业务上限收紧（禁无脑 `VARCHAR(255)` 挤占索引长度），但**外键/员工/租户 ID 必须覆盖全部来源长度**（例如含 `user_` + 32 位 hex 共 37 字符时统一 `VARCHAR(64)`，绝不抄旧表 `VARCHAR(36)`）。
- **JSON 与大对象**：JSON 仅存三方回执原文或展示快照，**需查询/关联的字段禁进 JSON**；大文件存 OSS URL 禁存 BLOB；密钥字段用 `*_ciphertext` 密文落库。
