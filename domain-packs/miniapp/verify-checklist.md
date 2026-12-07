# 小程序验收门禁（微信原生 / UniApp / Taro）

## 1. 必跑自动化命令
- 编译构建：`npm run build:mp-weixin`（或项目实际 `build:weapp` / `typecheck` 命令；原生无构建脚手架时执行语法/lint 检查）

## 2. 平台与交互核查项
- [ ] 页面路由注册（`app.json` / `pages.json`）正确，新非 Tab 页已归入分包，主包体积未超红线
- [ ] 无 `window` / `document` 等浏览器 API 残留，无硬编码测试域名或 HTTP 明文接口
- [ ] 底部操作区已适配 iOS 全面屏安全区（`safe-area-inset-bottom`）
- [ ] 隐私授权（定位/相机/手机号/订阅消息）拒绝分支有清晰降级提示，不死循环弹窗
- [ ] 列表分页、下拉刷新、触底加载、弱网/断网报错态完整

## 3. 高风险人工必审触发器（命中须在 `verify.md` 标 `[!]`）
- 微信登录态刷新、手机号绑定、Token 过期重放队列
- 微信支付（`requestPayment`）与订单状态轮询回调
- `app.json` / `pages.json` / `manifest.json` / `project.config.json` 权限与分包配置
- **真机实测说明**：微信开发者工具与 iOS/Android 真机表现差异项必须在 `verify.md` 的“尚未验证清单”如实标注
