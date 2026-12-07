# 小程序黄金微范例（分包 + 请求登录队列 + 安全区）

> 新建页面或分包时按需加载（`vibe context <id> --patterns`），直接对齐结构与避坑写法。

## 1. 推荐目录树（严守主包 2MB 红线）
```text
src/
├── pages/            # 仅放 Tab 首屏页（主包尽量精简）
├── subpackages/      # 所有二级/详情/支付/个人中心页一律放分包
├── api/              # 强类型接口 + Single-Flight 静默登录刷新队列
├── components/       # 跨页轻量公共组件（大图片/音频走 CDN 禁入主包）
└── store/            # 全局状态（禁使用 window/localStorage，走平台 Storage API）
```

## 2. 黄金要点：底部安全区 + 10 层页面栈防溢出
```css
/* 底部固定操作条必须适配全面屏安全区 */
.footer-bar {
  padding-bottom: calc(16rpx + constant(safe-area-inset-bottom));
  padding-bottom: calc(16rpx + env(safe-area-inset-bottom));
}
```
```ts
// 安全跳转封装：栈深 >= 9 时自动降级 redirectTo，避免 navigateTo 栈满无响应
export function safeNavigateTo(url: string) {
  const pages = getCurrentPages();
  if (pages.length >= 9) uni.redirectTo({ url });
  else uni.navigateTo({ url });
}
```
