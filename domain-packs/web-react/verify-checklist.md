# 前端验收门禁（React / Next.js）

## 1. 必跑自动化命令
- 类型校验：`npx tsc --noEmit`
- 生产构建：`npm run build`
- 如有 Lint / 定向单测：`npm run lint` / 定向单测

## 2. 界面、交互与联调核查项
- [ ] 接口字段、空值、分页及错误码与 `contract.md` 完全对齐，无 `any` 兜底
- [ ] Loading / 空态 / 错误边界 / 表单防连点完整，筛选变更重置页码至第 1 页
- [ ] Next.js 场景：无 Hydration Mismatch 告警，无服务端密钥泄漏至客户端包
- [ ] 构建产物环境变量 / API Host 与目标环境一致，无调试 `console.log` 残留
- [ ] 如已执行显式浏览器验收（**优先 `ego-browser`，未安装则退化为默认浏览器**）：响应式布局正常、Console 0 报错、Network 0 异常 4xx/5xx；未做浏览器实测项已写入 `verify.md`“尚未验证清单”

## 3. 高风险人工必审触发器（命中须在 `verify.md` 标 `[!]`）
- 认证拦截（`middleware.ts`）、Cookie/Session 登录态与权限守卫
- 支付下单链路、核心表单与全局 Layout / Theme 改动
- 公共 Hook、全局 API 客户端、`.env.*`、`next.config` 或 `package.json` 变更
