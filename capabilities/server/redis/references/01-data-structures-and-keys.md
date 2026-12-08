# 01 · 数据结构选型、Key 命名与大/热 Key 治理

## `[HIGH]` 1. 按访问模式选数据结构（禁止万事皆序列化大 JSON 塞 String）
**Why**：把一个频繁局部更新的对象整块序列化成 JSON 存在 String 里，每次改一个字段都要整块拉取反序列化再写回，既浪费带宽又存在并发丢更新。

| 访问场景 | 正确结构 | 典型命令 |
| :--- | :--- | :--- |
| 整块只读缓存、原子计数器、限流计数 | `String` | `GET` / `SET EX` / `INCR` |
| 对象局部字段读写、用户会话属性 | `Hash` | `HGET` / `HSET` / `HINCRBY` |
| 排行榜、延迟任务队列、时间窗口限流 | `ZSet` | `ZADD` / `ZRANGEBYSCORE` / `ZREMRANGEBYSCORE` |
| 有消费组与 ACK 需求的轻量事件流 | `Stream` | `XADD` / `XREADGROUP` / `XACK` |

## `[CRITICAL]` 2. Key 命名空间与严禁阻塞扫描
- 统一格式：`<app>:<env>:<tenant|global>:<biz>:<id>`（全小写冒号分隔，禁含空格、换行与明文敏感 PII）。
- **大 Key 阈值**：单 String ≤ 10KB；Hash/List/Set/ZSet 元素数 ≤ 5000（超限须按桶分片或回落 DB/OSS）。
- **热 Key 应对**：单 Key QPS 极高（如全局配置）叠加进程内短 TTL 本地缓存（Caffeine / LRU Map，如 5–30s）。

```js
// ❌ Incorrect：KEYS * 在大库直接阻塞单线程数秒，拖垮全站所有请求
const keys = await redis.keys('myapp:prod:tenant_1:*');
await redis.del(...keys);

// ✅ Correct：使用 SCAN 游标分批迭代 + UNLINK 异步释放大 Key 内存
let cursor = '0';
do {
  const [next, batch] = await redis.scan(cursor, 'MATCH', 'myapp:prod:tenant_1:*', 'COUNT', 200);
  if (batch.length) await redis.unlink(...batch); // UNLINK 非阻塞释放（Redis Cluster 下不同槽位须用 {hashTag} 或 pipeline 逐个 unlink 防 CROSSSLOT）
  cursor = next;
} while (cursor !== '0');
```
