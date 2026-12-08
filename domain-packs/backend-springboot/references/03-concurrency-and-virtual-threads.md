# 03 · Java 21 虚拟线程并发新坑与显式背压

> **适用前提**：使用 JDK 21+ 且开启 `spring.threads.virtual.enabled=true`（或混合并发 IO 场景）时必须核查。

## `[CRITICAL]` 1. 虚拟线程下的 N+1 乘数效应
**Why**：传统 Tomcat 200 线程池天然限制了并发 DB 压力；开启虚拟线程后同时可跑数千请求，一段 100 次循环查库的 N+1 代码会被放大成数十万次并发 SQL 瞬间击穿数据库。
- **硬规**：任何循环内 DB / Redis / HTTP 调用必须先批量预加载，开发期配合 SQL 日志检查单请求 SQL 条数。

## `[CRITICAL]` 2. 防 Carrier Thread Pinning：热路径用 `ReentrantLock` 替代 `synchronized`
**Why**：在 Java 21 中，虚拟线程若在 `synchronized` 块内执行阻塞 IO（网络/DB/锁等待），会把底层 OS 载体线程（Carrier Thread）钉死（Pinning），高并发下退化成线程饥饿。

```java
// ❌ Incorrect：在 synchronized 内执行阻塞 IO 或耗时调用，导致虚拟线程 Pinning
public synchronized Token getOrRefreshToken() {
    if (isExpired()) return httpClient.fetchNewToken(); // Pinning!
    return cachedToken;
}

// ✅ Correct：改用 ReentrantLock（虚拟线程可安全卸载让出载体线程）
private final ReentrantLock lock = new ReentrantLock();
public Token getOrRefreshToken() {
    lock.lock();
    try {
        if (isExpired()) {
            cachedToken = httpClient.fetchNewToken();
        }
        return cachedToken;
    } finally {
        lock.unlock();
    }
}
```

## `[HIGH]` 3. 显式背压（不可再靠线程池充当隐式限流）
- 虚拟线程几乎无并发上限，突发流量会直接打穿下游微服务、第三方 AI 大模型 API 或 HikariCP 连接池；
- 对外集成与重型处理链路必须显式加并发闸门（`Semaphore`、Resilience4j `Bulkhead` / `RateLimiter` / `CircuitBreaker`）。
- 并发扇出多路下游调用时优先使用结构化并发（Kotlin `coroutineScope` / Java `StructuredTaskScope`），严禁裸起不受管的后台线程泄漏任务。
