# 06 · SQL 空值陷阱、防 N+1 与游标分页

## `[CRITICAL]` 1. SQL 三值逻辑 `NULL` 两大经典事故陷阱
**Why**：在 SQL 中任何值与 `NULL` 比较结果都是 `UNKNOWN`（在 `WHERE` 中视作 `FALSE`），导致列表静默变空或排除失效。

```sql
-- ❌ Incorrect 1：job_status 大量为 NULL 时，<> 会把 NULL 行全部滤掉！
SELECT * FROM biz_contact WHERE job_status <> 'SUCCEEDED';

-- ✅ Correct 1：显式包容 NULL（或 PG 使用 IS DISTINCT FROM）
SELECT id, phone, job_status FROM biz_contact
WHERE job_status IS NULL OR job_status <> 'SUCCEEDED';

-- ❌ Incorrect 2：子查询中只要出现一条 customer_id IS NULL，整个 NOT IN 恒为 FALSE（返回 0 行）！
SELECT id FROM biz_customer WHERE id NOT IN (SELECT customer_id FROM biz_order);

-- ✅ Correct 2：子查询必带 IS NOT NULL，或改用更安全的 NOT EXISTS
SELECT c.id FROM biz_customer c
WHERE NOT EXISTS (
  SELECT 1 FROM biz_order o
  WHERE o.customer_id = c.id AND o.deleted_at IS NULL
);
```

## `[CRITICAL]` 2. 严禁循环内 N+1 查库 & 禁 `SELECT *`
```kotlin
// ❌ Incorrect：100 条订单触发 101 次 DB 查询
val orders = orderMapper.listRecent(tenantId)
return orders.map { it to userMapper.selectById(it.userId) }

// ✅ Correct：单次带租户隔离的 Batch IN 预加载到 Map（MyBatis-Plus 3.5.8+ 用 selectByIds 替代已废弃 selectBatchIds），总查询恒定为 2 次
val orders = orderMapper.listRecent(tenantId)
val userIds = orders.map { it.userId }.distinct()
val userMap = if (userIds.isEmpty()) emptyMap() else userMapper.listByTenantAndIds(tenantId, userIds).associateBy { it.id }
return orders.map { it to userMap[it.userId] }
```

## `[HIGH]` 3. 深分页改游标分页（Keyset Pagination）与批量写入分片
- **Why**：`OFFSET 100000 LIMIT 20` 会迫使数据库扫描并丢弃前 10 万行，越往后越慢直至拖垮 CPU。
```sql
-- ❌ Incorrect：深分页全量丢弃前序行
SELECT id, created_at FROM biz_order WHERE tenant_id = $1 ORDER BY id DESC LIMIT 20 OFFSET 100000;

-- ✅ Correct：游标分页，恒定走索引 O(log N)
SELECT id, created_at FROM biz_order
WHERE tenant_id = $1 AND deleted_at IS NULL AND id < $2
ORDER BY id DESC LIMIT 20;
```
- 批量 `INSERT` 显式列明字段，每批 ≤ 500 条分批提交；单条 SQL `JOIN ≤ 3` 表；`ORDER BY` 字段必须白名单校验。
