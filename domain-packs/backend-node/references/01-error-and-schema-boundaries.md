# 01 · 集中错误处理、运行时 Schema 与启动期配置校验

## `[CRITICAL]` 1. 严格区分 Operational Error 与 Programmer Error
**Why**：把预期业务错误（参数非法、下游超时）与程序缺陷（`TypeError: Cannot read properties of undefined`）混为一谈全吞掉，会让 Node 进程带着被破坏的内存态继续对外服务。

```ts
// ❌ Incorrect：catch 吞掉一切未知异常并伪造 200/null 掩盖 Bug
app.post('/orders', async (req, res) => {
  try { return res.json(await createOrder(req.body)); }
  catch (e) { console.error(e); return res.json({ ok: false }); }
});

// ✅ Correct：区分可预期的 AppError(isOperational=true) 与致命错误，交统一错误中间件处理
export class AppError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly httpStatus = 400,
    public readonly isOperational = true,
  ) { super(message); }
}
// 全局错误处理中间件：isOperational=true -> warn + 返回标准错误码；
// 非预期异常 -> error({ err }) + 返回 500；uncaughtException -> 记录后优雅退出交编排器重启
```

## `[CRITICAL]` 2. 入口单一 Zod/TypeBox Schema（拒绝裸 `req.body` 与 `as any`）
```ts
// ❌ Incorrect：只写 TS interface（运行时被擦除，非法字段直接穿透到 DB）
interface PayReq { amount: number; orderId: string; }
const body = req.body as PayReq;

// ✅ Correct：运行时 Schema 校验 + 自动推导 TS 类型（一处定义）
export const PayReqSchema = z.object({
  orderId: z.string().min(1).max(64),
  amountCents: z.number().int().positive(),
});
export type PayReq = z.infer<typeof PayReqSchema>;
```

## `[HIGH]` 3. 启动期环境变量 Fail-Fast 校验
- 应用启动第一行必须用 Zod/Envalid 校验全部必需环境变量（`DATABASE_URL`、`REDIS_URL`、`JWT_SECRET` 等）；缺失或格式非法立即退出进程（`process.exit(1)`），严禁服务启动成功后到半夜发请求才报 `undefined`。
