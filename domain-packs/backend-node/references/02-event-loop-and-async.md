# 02 · 事件循环防阻塞、受控并发与防 OOM

## `[CRITICAL]` 1. 严禁 Floating Promise 与事件循环阻塞
**Why**：Node.js 主线程单线程运行，一个未捕获 Promise 会触发进程崩溃，一个热路径同步 IO（`fs.readFileSync` / 同步 `bcrypt` / 巨型 JSON 同步序列化）会冻结所有并发用户请求。

```ts
// ❌ Incorrect 1：无界 Promise.all 并发 5000 次查库/调第三方，瞬间打死连接池与下游
await Promise.all(userIds.map((id) => syncUserToThirdParty(id)));

// ✅ Correct 1：受控并发分批（如并发度 5–10），单条失败安全隔离记录且防 limit <= 0
async function mapWithConcurrency<T, R>(
  items: T[],
  limit: number,
  fn: (item: T) => Promise<R>,
): Promise<PromiseSettledResult<R>[]> {
  if (items.length === 0) return [];
  const concurrency = Math.max(1, Math.min(Math.floor(limit) || 1, items.length));
  const results: PromiseSettledResult<R>[] = new Array(items.length);
  let nextIdx = 0;
  await Promise.all(
    Array.from({ length: concurrency }, async () => {
      while (nextIdx < items.length) {
        const i = nextIdx++;
        try {
          results[i] = { status: 'fulfilled', value: await fn(items[i]) };
        } catch (reason) {
          results[i] = { status: 'rejected', reason };
        }
      }
    }),
  );
  return results;
}
```

## `[CRITICAL]` 2. 大文件导出/上传走 Stream 管道防 OOM
- 严禁把数万行导出数据或几十 MB 文件整个读入内存 `Buffer` / 数组再响应；使用 Node `Readable` / `Transform` / `pipeline()` 流式读写，及时释放内存并处理客户端断连背压。

## `[HIGH]` 3. 金额精度与外部请求超时
- **严禁直接用 JS `number` 做元为单位的小数金额加减乘除**（`0.1 + 0.2 === 0.30000000000000004`），统一整数分（校验 `Number.isSafeInteger` 或 `bigint`）或 `decimal.js`。
- 所有外部 `fetch` / `axios` 调用必须显式传入 `AbortSignal.timeout(ms)` / `timeout`（如 `5000ms`），禁止无限期挂起占用 socket。
