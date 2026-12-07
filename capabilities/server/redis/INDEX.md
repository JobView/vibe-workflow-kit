# Capability: `server/redis` — 服务端 Redis 缓存、锁与幂等深度准则

> **适用端**：Java/Spring Boot、Node.js、Go 等全部服务端。**触发时机**：设计缓存、分布式锁、限流计数、幂等防重、连接池或淘汰策略时加载。

## CRITICAL 保命红线（违反直接阻断上线）
1. **生产命令禁区**：业务代码严禁执行 `KEYS *`、`FLUSHDB`、`FLUSHALL`、无界 `HGETALL`/`SMEMBERS`（一律用 `SCAN`/`HSCAN`）。
2. **所有缓存 Key 必设 TTL + 随机抖动**：严禁默认永不过期，防内存打满与集体过期雪崩。
3. **分布式锁必用 Lua 原子校验 Token 释放**：严禁直接 `DEL lockKey` 误删他人刚拿到的锁；资金防重必须叠加 DB 唯一约束双层幂等。
4. **先更新 DB，再删除缓存（Cache-Aside）**：缓存绝不作为唯一真相源，严禁把 Pipeline 当原子事务用。
5. **复用连接池/多路复用并设超时**：严禁每请求新建 TCP 连接，显式设置 connect/read 超时快速失败。

## 深度专题索引（命中具体场景再精准打开对应专题）

| 优先级 | 专题文件 | 何时必须打开阅读 |
| :--- | :--- | :--- |
| `HIGH` | `references/01-data-structures-and-keys.md` | 选数据结构（String/Hash/ZSet/Stream）、定 Key 命名空间、防大 Key/热 Key |
| `CRITICAL` | `references/02-caching-and-eviction.md` | 写 Cache-Aside、防穿透/击穿/雪崩、选 `maxmemory` 淘汰策略 |
| `CRITICAL` | `references/03-locks-lua-and-idempotency.md` | 写分布式锁与 Lua 解锁、区分 Pipeline vs Lua 原子性、实现双层幂等 |
| `HIGH` | `references/04-connections-and-security.md` | 配置连接池/多路复用（Lettuce/ioredis）、超时、ACL 最小权限与安全加固 |
