# 移动端验收门禁（Flutter）

## 1. 必跑自动化命令
- 静态分析：`flutter analyze`（0 Error，无新增 Warning）
- 单元测试：`flutter test`
- 必要时编译校验：`flutter build apk --debug`（或目标平台构建）

## 2. 架构、契约与移动端专项核查
- [ ] 页面复用项目唯一脚手架/标题栏/Loading 与设计令牌，无裸 hex/裸尺寸与重复造轮子
- [ ] 状态管理与目录分层一致；二级页挂载在根路由栈，未错放进 Tab 子栈
- [ ] 所有 Controller / StreamSubscription / Timer 已正确释放，异步前检查 `mounted`
- [ ] 接口 Model 强类型对齐 `contract.md`，无页面裸取 `json['a']['b']`，空值/缺字段不崩溃
- [ ] 键盘遮挡、长文本溢出、全面屏安全区、Loading / 空态 / 弱网重试态完整

## 3. 高风险人工必审触发器（命中须在 `verify.md` 标 `[!]`）
- `pubspec.yaml` 依赖、签名配置或原生桥接（MethodChannel / Plugin）改动
- `AndroidManifest.xml` / `Info.plist` 权限与隐私声明变更
- 脚手架/导航改造（需确认全 Tab 切换、二级页进出与状态保留回归）
- 登录态 Token 刷新、后台保活/推送/音视频/通话；**未在真机实测项必须如实写入 `verify.md`“尚未验证清单”**
