# Node.js 后端黄金微范例（TypeScript + Zod + Prisma + Pino）

> 新起服务或新增业务模块时按需加载（`vibe context <id> --patterns`），直接对齐目录树与标准写法。

## 1. 推荐目录树
```text
src/
├── config/           # 启动时 Zod 校验环境变量（缺配置立即 fail-fast）
├── middleware/       # 认证上下文(AsyncLocalStorage TraceID) / 全局错误处理 / 限流
├── infra/            # prisma.ts / redis.ts / logger.ts（Pino 单例）
└── modules/<feat>/
    ├── <feat>.schema.ts     # Zod 入出参 Schema（唯一类型与校验源）
    ├── <feat>.controller.ts # 轻薄路由层（只校验、提上下文、调 service）
    ├── <feat>.service.ts    # 业务逻辑与 DB 事务（外部调用放事务外）
    └── <feat>.spec.ts       # 单测（含权限拒绝、异常与幂等分支）
```

## 2. 黄金范例：Zod 单一类型校验 + 受控 Service + Pino 结构化日志
```ts
import { Prisma } from '@prisma/client';
import { z } from 'zod';

// 1) 运行时校验与 TS 类型同源（禁裸 req.body / any）
export const CreateOrderSchema = z.object({
  orderNo: z.string().min(4).max(64),
  payAmountCents: z.number().int().positive(),
});
export type CreateOrderInput = z.infer<typeof CreateOrderSchema>;

// 2) Service 强带 tenantId 隔离 + 依赖 DB 唯一约束防并发 TOCTOU 竞态 + 两轴日志
export async function createOrder(tenantId: string, input: CreateOrderInput) {
  try {
    return await prisma.bizOrder.create({
      data: { tenantId, orderNo: input.orderNo, payAmount: BigInt(input.payAmountCents) },
    });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      logger.warn({ tenantId, orderNo: input.orderNo }, 'duplicate order rejected');
      throw new BizError('ORDER_DUPLICATE', '订单号已存在', 409);
    }
    // 传 { err } 原对象保留完整堆栈，严禁 JSON.stringify(err)
    logger.error({ err, tenantId, orderNo: input.orderNo }, 'failed to persist order');
    throw err;
  }
}
```
