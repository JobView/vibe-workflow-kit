# Vue 3 前端 / 管理端黄金微范例

> 新建页面或模块时按需加载（`vibe context <id> --patterns`），直接对齐目录树与标准写法。

## 1. 推荐目录树
```text
src/
├── api/              # 按业务域拆分的强类型接口函数 + DTO 类型
├── stores/           # Pinia Store（初始态为空，禁静态假数据兜底）
├── router/           # 路由与动态权限守卫
├── components/       # 跨页复用公共组件（多模式组件改动须报影响面）
├── views/<module>/   # 页面视图（<script setup lang="ts"> + scoped CSS）
└── utils/request.ts  # Axios 实例（统一透传上下文 + 拦截器收敛 WARN 日志）
```

## 2. 黄金范例：强类型 API + 三态分页重置 + 防连点
```ts
// api/order.ts — 严格对齐 contract.md（禁 any）
export interface OrderItem { id: string; orderNo: string; status: 'PENDING' | 'PAID'; }
export interface PageResult<T> { total: number; items: T[]; page: number; pageSize: number; }
export const fetchOrders = (
  params: { page: number; pageSize: number; keyword?: string },
  signal?: AbortSignal,
) => request.get<PageResult<OrderItem>>('/api/v1/orders', { params, signal });
```
```vue
<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue';
import { fetchOrders, type OrderItem } from '@/api/order';

const loading = ref(false);
const errorMsg = ref('');
const items = ref<OrderItem[]>([]);
const total = ref(0);
const query = ref({ page: 1, pageSize: 20, keyword: '' });
let activeController: AbortController | null = null;

async function load() {
  activeController?.abort();
  const controller = new AbortController();
  activeController = controller;
  loading.value = true;
  errorMsg.value = '';
  try {
    const res = await fetchOrders(query.value, controller.signal);
    if (controller.signal.aborted) return;
    items.value = res.items;
    total.value = res.total;
  } catch (e: unknown) {
    if (controller.signal.aborted) return;
    errorMsg.value = e instanceof Error ? e.message : '加载失败';
  } finally {
    if (activeController === controller) loading.value = false;
  }
}
// 筛选条件变化必重置页码至 1 并取消过期在途请求
function onSearch() { query.value.page = 1; load(); }
onMounted(load);
onUnmounted(() => activeController?.abort());
</script>
```
