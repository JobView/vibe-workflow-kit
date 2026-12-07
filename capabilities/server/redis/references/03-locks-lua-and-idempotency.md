# 03 · 分布式锁、Pipeline 与 Lua 原子边界

## `[CRITICAL]` 1. 分布式锁必须 Lua 原子校验 Token 解锁
**Why**：若线程 A 因 GC/慢 IO 执行时间超过锁 TTL，锁自动过期后被线程 B 抢到；此时线程 A 若直接 `DEL lockKey`，会把线程 B 正在持有的锁误删，导致并发击穿。

```lua
-- ❌ Incorrect：直接 DEL lockKey，存在误删他人锁的致命竞态
-- redis.del(lockKey)

-- ✅ Correct：EVAL 执行 Lua，校验归属 Token 一致后才原子删除
-- KEYS[1] = lockKey, ARGV[1] = ownerToken
if redis.call("GET", KEYS[1]) == ARGV[1] then
  return redis.call("DEL", KEYS[1])
else
  return 0
end
```
```text
# 加锁四要素
1. token = randomUUID()
2. acquired = SET "<app>:<env>:<tenant>:lock:<biz>:<id>" token NX PX 10000
3. 未拿到锁 -> 快速返回或带上限退避重试（禁无限自旋）
4. finally -> EVAL 上述 Lua 脚本释放（长任务需 Redisson Watchdog 自动续期）
```

## `[CRITICAL]` 2. 严禁混淆 Pipeline（降 RTT）与原子性（Lua / MULTI）
- **Pipeline**：把 100 条命令打包一次网络往返发送，大幅提升吞吐，但**服务端执行期间可能被其他客户端命令插队，不保证原子性**。
- **Lua 脚本（`EVAL` / `EVALSHA`）**：整个脚本在 Redis 单线程内**不可分割原子执行**，适用于“先读判断再改写”复合操作（如令牌桶限流、库存预扣、安全解锁）。脚本本身必须短小（微秒级），严禁在 Lua 里做大循环阻塞单线程。

## `[CRITICAL]` 3. 资金 / 下单 / 回调双层幂等
- Redis 幂等键（`SET idem:<key> 1 NX EX 86400`）只作前置高频拦截；
- **最终落库必须依赖数据库唯一索引**（如 `uk_order_tenant_idem_key`），防止 Redis 主从切换或重启丢键造成重复扣款。
