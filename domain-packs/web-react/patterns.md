# React / Next.js 黄金微范例

> 新建页面或模块时按需加载（`vibe context <id> --patterns`），直接对齐目录树与标准写法。

## 1. 推荐目录树
```text
src/
├── app/ | pages/     # 路由页（Next.js 默认 Server Component，交互节点再拆 'use client'）
├── features/<feat>/  # api.ts (强类型 DTO) + hooks.ts (TanStack Query) + components/
├── components/ui/    # 设计系统基础组件（禁重复造轮子）
├── stores/           # 仅客户端 UI 状态（Zustand），服务端数据交 TanStack Query
└── lib/api-client.ts # 统一请求封装 + 401/403 拦截收敛
```

## 2. 黄金范例：TanStack Query 强类型列表 + 三态渲染 + 筛选重置页码
```tsx
'use client';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchOrders } from './api';

export function OrderList() {
  const [page, setPage] = useState(1);
  const [keyword, setKeyword] = useState('');
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ['orders', page, keyword],
    queryFn: ({ signal }) => fetchOrders({ page, pageSize: 20, keyword }, signal),
  });

  const handleSearch = (next: string) => { setKeyword(next); setPage(1); };
  if (isPending) return <AppLoading />;
  if (isError) return <AppError onRetry={() => refetch()} />;
  if (!data.items.length) return <AppEmpty />;
  return <ul>{data.items.map((o) => <li key={o.id}>{o.orderNo}</li>)}</ul>;
}
```
