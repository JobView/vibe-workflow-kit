# 03 · 索引设计与 EXPLAIN 审查

## `[CRITICAL]` 1. 外键必建索引 + 联合索引列顺序（等值在前、范围在后）
**Why**：PG/MySQL（无外键约束模式）不会自动为外键建索引，父表删改或 `JOIN` 会退化为全表扫描；联合索引把范围列放第一位会阻断右侧列的索引匹配。

```sql
-- 查询模式：WHERE tenant_id = ? AND order_status = 1 AND created_at >= ? ORDER BY created_at DESC
-- ❌ Incorrect：范围列 created_at 放最左，或拆成 3 个低效单列索引
CREATE INDEX idx_bad ON biz_order (created_at, tenant_id, order_status);

-- ✅ Correct：等值高选择性列在前，范围/排序列在后，附带部分过滤条件缩小索引体积
CREATE INDEX idx_biz_order_tenant_status_created
  ON biz_order (tenant_id, order_status, created_at DESC)
  WHERE deleted_at IS NULL;
```

## `[CRITICAL]` 2. 索引失效三大高频禁用写法
```sql
-- ❌ Incorrect 1：对索引列套函数（索引完全失效）
SELECT id FROM biz_order WHERE DATE(created_at) = '2026-12-07';
-- ✅ Correct 1：改写为半开区间范围查询
SELECT id FROM biz_order
WHERE created_at >= '2026-12-07 00:00:00+00' AND created_at < '2026-12-08 00:00:00+00';

-- ❌ Incorrect 2：左模糊匹配（无法走 B-Tree 索引）
SELECT id FROM biz_user WHERE mobile LIKE '%1234';
-- ✅ Correct 2：前缀匹配，或倒序冗余列/Trigram 索引（pg_trgm）
SELECT id FROM biz_user WHERE mobile LIKE '1381234%';

-- ❌ Incorrect 3：隐式类型转换（VARCHAR 列拿数字比对导致全表扫描）
SELECT id FROM biz_user WHERE mobile = 13800138000;
-- ✅ Correct 3：保持与列定义一致的字符串参数
SELECT id FROM biz_user WHERE mobile = '13800138000';
```

## `[HIGH]` 3. 覆盖索引与上线前 `EXPLAIN ANALYZE` 判据
- 高频只查 2–4 列时用覆盖索引（PG `INCLUDE (col1, col2)`）避免回表（`Index Only Scan`）。
- 单表索引控制在 ≤ 5 个，禁止给低基数布尔/状态列单独建索引。
- **验证信号（`EXPLAIN (ANALYZE, BUFFERS)` 必查）**：
  - 禁止大表出现 `Seq Scan`（MySQL `type=ALL`）；
  - 禁止无意 `Sort` / `Using filesort` / `Using temporary`；
  - 关注 `actual rows` 与 `Buffers: shared read` 是否在预期量级内，生产慢 SQL 阈值 `> 50ms`。
