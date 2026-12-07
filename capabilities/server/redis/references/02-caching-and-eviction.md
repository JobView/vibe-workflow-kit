# 02 · 缓存一致性、三大防护与内存淘汰策略

## `[CRITICAL]` 1. Cache-Aside 正确顺序：先更新 DB，再删缓存
**Why**：若先删缓存再更新 DB，并发读在 DB 提交前就会把旧值重新灌回缓存导致长期脏读；直接覆写缓存则容易因并发写乱序让旧值覆盖新值。

```kotlin
// ❌ Incorrect：先删缓存，或并发直接 SET 覆写缓存
redis.delete(cacheKey)
orderMapper.updateById(order)

// ✅ Correct：先提交 DB 更新，事务提交后再删缓存（删除失败记录告警，靠 TTL 最终兜底）
txTemplate.execute { orderMapper.updateById(order) }
runCatching { redis.delete(cacheKey) }
    .onFailure { log.warn("evict cache failed key={}", cacheKey, it) }
```

## `[CRITICAL]` 2. 防雪崩、防穿透、防击穿标准动作
- **防雪崩**：所有缓存 Key 必设 TTL，并叠加 `10%–20%` 随机抖动（如 `baseTtl + random(0..baseTtl/5)`），防止零点整批缓存同时失效击穿 DB。
- **防穿透**：查 DB 不存在的 ID，缓存极短空值占位（如 `""` / `"__NULL__"`，TTL `30–60s`），禁止对恶意随机 ID 每次都打到数据库。
- **防击穿**：极热点 Key 过期瞬间只允许单线程持短互斥锁回源重建，其余请求短暂退避重读缓存。

## `[HIGH]` 3. `maxmemory` 与淘汰策略选型（缓存实例 vs 业务实例严禁混用）
| 实例定位 | 推荐 `maxmemory-policy` | 原因 |
| :--- | :--- | :--- |
| 纯缓存实例（全 Key 带 TTL） | `allkeys-lru` 或 `volatile-lru` | 内存触顶自动淘汰冷缓存，保障服务可用 |
| 承载幂等键 / 分布式锁 / 队列 / 会话 | **`noeviction`** | **绝不能让 Redis 悄悄把锁或幂等键淘汰掉引发资金重入事故！** |

**验证信号**：检查业务代码中每个 `SET` 缓存写入是否均携带显式 `EX`/`PX` 过期时间及抖动；确认锁/队列实例与纯缓存实例未混用淘汰策略。
