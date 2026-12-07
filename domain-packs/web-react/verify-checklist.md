# 前端验收门禁（React / Next.js）

## 1. 必跑自动化命令
- 类型校验：`npx tsc --noEmit`
- 生产构建：`npm run build`
- 如有单测/Lint：`npm run lint` / `npm test`

## 2. 界面与交互核查项
- [ ] 接口字段与 `contract.md` 完全对齐，无 `any` 兜底
- [ ] Loading / 空态 / 错误边界 / 表单防连点完整
- [ ] Next.js 场景：无 Hydration Mismatch 告警，无服务端密钥泄漏至客户端
- [ ] 移动端/桌面端响应式布局无溢出错位，浏览器控制台无新增红错

## 3. 高风险人工必审触发器（命中须在 `verify.md` 标 `[!]`）
- 认证拦截（`middleware.ts`）、Cookie/Session 登录态管理
- 支付下单链路、核心表单与全局 Layout / Theme 改动
- 公共 Hook、全局 API 客户端或 `next.config` / `package.json` 变更
