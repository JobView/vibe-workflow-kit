# 移动端验收门禁（Flutter · Riverpod + Freezed）

## 1. 必跑自动化命令
- 代码生成（如改动 `@freezed`/`@riverpod`）：`dart run build_runner build --delete-conflicting-outputs`
- 静态分析：`flutter analyze`（0 Error，无新增 Warning）
- 单元测试：`flutter test`
- 必要时编译校验：`flutter build apk --debug`（或目标平台构建）

## 2. Riverpod + Freezed 与移动端专项核查
- [ ] 状态管理严格使用 `Riverpod`（无 GetX/旧 `StateNotifierProvider` 混用），Model/State 使用 `@freezed` 且生成文件同步最新
- [ ] 页面复用唯一脚手架/标题栏/Loading 与设计令牌，无裸 hex/裸尺寸与 `build()` 内副作用
- [ ] 二级页使用根 `parentNavigatorKey` 隐藏底栏，Tab 根页切回保持状态
- [ ] 所有 Controller / StreamSubscription / Timer 在 `dispose` / `ref.onDispose` 释放，异步访问 `context` 前已查 `mounted`
- [ ] 接口 DTO 对齐 `contract.md`，无页面裸取 `json['a']['b']`，空态/弱网重试/键盘安全区覆盖完整

## 3. 高风险人工必审触发器（命中须在 `verify.md` 标 `[!]`）
- `pubspec.yaml` 依赖、签名配置或原生桥接（`MethodChannel` / Plugin）改动
- `AndroidManifest.xml` / `Info.plist` 权限与隐私声明变更
- `GoRouter` / 脚手架改造（需确认全 Tab 切换、二级页进出与状态保留回归）
- 登录态 Token 并发刷新、后台保活/推送/音视频；**未在真机实测项必须如实写入 `verify.md`“尚未验证清单”**
