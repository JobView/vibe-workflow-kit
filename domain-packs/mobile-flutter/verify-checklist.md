# 移动端验收门禁（Flutter）

## 1. 必跑自动化命令
- 静态分析：`flutter analyze`（必须 0 Error，无新增 Warning）
- 单元测试：`flutter test`
- 必要时编译验证：`flutter build apk --debug`（或目标平台构建）

## 2. 移动端专项核查项
- [ ] 页面严格遵循项目既有分层与路由注册，无混用状态管理方案
- [ ] 所有 Controller / StreamSubscription / Timer 均在销毁生命周期正确释放
- [ ] 接口 Model 字段类型与 `contract.md` 对齐，null / 缺字段安全不崩溃
- [ ] 已处理键盘遮挡、长文本溢出、全面屏安全区与横竖屏/小屏适配
- [ ] Loading / 空态 / 弱网错误重试态均已覆盖

## 3. 高风险人工必审触发器（命中须在 `verify.md` 标 `[!]`）
- `pubspec.yaml` 依赖变更、原生桥接（MethodChannel / Plugin）改动
- `AndroidManifest.xml` / `Info.plist` 权限与隐私声明变更
- 登录态 Token 刷新、后台保活/推送/音视频/通话等原生能力
- **真机实测说明**：未在真机/模拟器实测的原生交互与生命周期场景必须在 `verify.md`“尚未验证清单”如实披露
