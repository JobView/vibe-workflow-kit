# 04 · 连接池管理、超时与生产安全加固

## `[CRITICAL]` 1. 强制复用连接池或多路复用（严禁每请求新建 TCP）
**Why**：在函数内每次 `new Redis()` 会产生 TCP 握手开销并在高并发下耗尽端口与 `maxclients`，引发连接风暴。

```ts
// ❌ Incorrect：在路由处理函数内每次新建并忘记关闭连接
app.get('/user/:id', async (req, res) => {
  const client = new Redis(process.env.REDIS_URL);
  const val = await client.get(`user:${req.params.id}`);
  return res.json(val);
});

// ✅ Correct：模块级单例复用连接池/多路复用 + 显式超时 + 优雅停机释放
export const redis = new Redis(env.REDIS_URL, {
  connectTimeout: 2000,
  commandTimeout: 1500,
  maxRetriesPerRequest: 2,
  enableOfflineQueue: false, // 断连时快速失败，不堆积内存队列拖死进程
});
```
- Java/Spring Boot 侧：优先默认 `Lettuce` 共享多路复用连接（若用 `Jedis` 必配 `JedisPool` 池上限）；显式配置 `spring.data.redis.timeout`（如 `1500ms`）与 `connect-timeout`（如 `2000ms`）。

## `[HIGH]` 2. 最小权限 ACL、TLS 与生产加固
- 生产环境优先使用 Redis 6+ **ACL 独立应用账号**，限制每个微服务的 Key 前缀权限（`~app_a:*`）并禁用危险命令（`-@dangerous`：屏蔽 `FLUSHALL`、`FLUSHDB`、`CONFIG`、`DEBUG`、`KEYS`）。
- 跨机房或公网链路强制启用 TLS，密码与连接串只放密钥管理/环境变量，严禁打印包含密码的 `redis://:pass@host` 连接串到日志。
