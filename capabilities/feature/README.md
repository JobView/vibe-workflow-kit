# 跨端业务功能能力区（`feature/`）

> 本目录存放**横跨多端（后端 + Web/管理端 + 移动端/小程序）的通用功能领域准则**，按需扩充、按需挂载（`vibe context <id> --cap feature/<name>`）。

## 规划中的典型功能能力卡（后续按实际需求沉淀）
- `feature/payment.md`：支付下单、收银台、异步回调验签、幂等、退款与对账闭环
- `feature/multi-tenant.md`：多租户隔离边界、超管切换视角、数据与资源配额隔离
- `feature/file-oss.md`：对象存储直传签名、大小/类型安全校验、大文件分片与 CDN 清理
- `feature/ai-llm.md`：大模型提示词版本管理、结构化 JSON 输出契约、流式中断与降级兜底
- `feature/push-notify.md`：站内信/推送/短信模板治理、去重限频与送达状态回执
- `feature/deeplink.md`：跨端 DeepLink / Universal Link / 小程序 Scheme 路由对照与降级兜底

新增卡片时直接在本目录创建 `<name>.md`（遵循 `../README.md` 模板），`vibe caps --category feature` 自动发现。
