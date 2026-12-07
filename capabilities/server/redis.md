# Capability: `server/redis` — 服务端 Redis 缓存、锁与幂等准则

> **适用端**：Java/Spring Boot、Node.js、Go 等全部服务端。**触发时机**：新增缓存、分布式锁、限流计数、幂等防重或会话存储时加载。

## 1. Key 命名空间与大/热 Key 红线
- Key 强制分层命名，杜绝裸 Key 与无归属 Key：`<app>:<env>:<tenant|global>:<biz>:<id>`（全部小写冒号分隔，禁含空格与敏感明文）。
- **严禁大 Key 与热 Key**：单 String 值 ≤ 10KB，Hash/List/Set/ZSet 元素数 ≤ 5000（超限须拆分桶或改存 DB/OSS）；高频热 Key 须配合本地短缓存或读写分散。
- **生产命令禁区**：严禁在业务代码执行 `KEYS *`、`FLUSHDB`、`FLUSHALL`、`HGETALL`（未知规模大 Hash）；遍历一律使用 `SCAN` 分批。

## 2. TTL 与缓存三大防护
- **所有缓存 Key 必须显式设置 TTL**（严禁默认永不过期导致内存泄漏）；批量写入同类缓存时为 TTL 叠加 `10%–20%` 随机抖动防**缓存雪崩**。
- **防穿透**：对不存在的查询结果缓存极短空值占位（如 `30–60s`）或前置布隆过滤器，防止恶意 ID 穿透打爆 DB。
- **防击穿**：热点重建使用互斥锁（只放行一个线程回源 DB，其余短等待重试）或逻辑过期异步刷新。

## 3. 缓存与数据库一致性
- 默认采用 **Cache-Aside**：读走 `Cache → Miss 回源 DB → 写 Cache`；写走 **`先更新 DB，再删除 Cache`**（不要先删缓存或直接覆写缓存引发并发脏写）。
- **缓存永远不是唯一真相源**：Redis 宕机或清空时，核心业务必须可降级回源 DB 或明确报错，不得丢失核心业务状态。

## 4. 分布式锁与双层幂等
- **分布式锁必须满足四要素**：① `SET key token NX PX ttl` 原子加锁；② 唯一随机 `token` 标识持锁者；③ 必设合理 `ttl` 防进程崩溃死锁；④ **使用 Lua 脚本校验 token 后原子释放**（严禁直接 `DEL key` 误删他人刚拿到的锁）。
- **资金/下单/回调幂等**：Redis 幂等键仅作前置快速拦截，核心落库**必须叠加数据库唯一索引约束**构成双层防线，防止 Redis 重启丢键引发重复扣款或重单。

## 黄金范例（原子加锁 + Lua 安全释放锁 + Cache-Aside 骨架）
```lua
-- 解锁 Lua 脚本（KEYS[1]=lockKey, ARGV[1]=ownerToken）
if redis.call("GET", KEYS[1]) == ARGV[1] then
  return redis.call("DEL", KEYS[1])
else
  return 0
end
```
```text
# 加锁与释放标准流程
1. token = uuid()
2. ok = SET "<app>:<env>:<tenant>:lock:<biz>:<id>" token NX PX 10000
3. if not ok -> 快速失败或退避重试（绝不死循环无上限自旋）
4. try { 执行受控业务（严禁超出锁 TTL；长任务需续期/Redisson Watchdog） }
5. finally { EVAL <上面 Lua 脚本> 1 lockKey token }
```
