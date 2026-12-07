# 小程序验收门禁（微信原生 / UniApp / Taro）

## 1. 必跑自动化命令
- 编译构建：`npm run build:mp-weixin`（或项目实际 `build:weapp` / `typecheck` 命令；原生无构建脚手架时执行语法/lint 检查）

## 2. 平台、性能与联调核查项
- [ ] `app.json` / `pages.json` 路由注册正确，非 Tab 页已归入分包，主包体积未逼近/超过 2MB 红线
- [ ] 无 `window` / `document` 等浏览器 API 残留，构建产物 API 域名与目标环境合法域名白名单一致
- [ ] 底部操作区适配 `safe-area-inset-bottom`，深层跳转未超过 10 层页面栈限制
- [ ] 隐私授权（手机号/定位/相机/订阅消息）拒绝分支具备清晰降级引导，无死循环弹窗
- [ ] 接口字段与 `contract.md` 对齐，扫码/分享/弱网/空态/分页及旧基础库兼容均已覆盖，无高频全量 `setData`

## 3. 高风险人工必审触发器（命中须在 `verify.md` 标 `[!]`）
- 微信登录态刷新、并发 401 重放队列与手机号绑定
- 微信支付（`requestPayment`）与订单状态轮询回调
- `app.json` / `pages.json` / `manifest.json` / `project.config.json` 权限、分包与域名配置
- **真机差异披露**：微信开发者工具与 iOS/Android 真机差异项未实测的必须写入 `verify.md`“尚未验证清单”
