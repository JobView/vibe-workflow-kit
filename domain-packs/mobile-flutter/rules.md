# 移动端垂直规范（Flutter / Dart）

> **篇幅预算**：≤ 120 行。改 Flutter 代码前必须加载本文件；项目定制条款追加至第 5 节。

## 1. 架构分层与状态管理锁死
- 严格遵循项目既有页面结构（如 GetX 四要素 `page / logic / state / binding`，或既有 Riverpod / BLoC 分层），**严禁在同一项目混用两套状态管理框架**。
- UI Widget 层只负责渲染与触发事件，业务逻辑、网络请求与数据转换一律下沉至 Logic / Controller / Repository 层。
- 网络模型必须定义强类型 Model（带安全反序列化与空安全兜底），严禁在页面直接写 `json['a']['b']` 裸取深层动态字段。

## 2. 设计令牌与公共组件复用
- 严禁在页面中写死大量裸颜色 hex、裸字号与重复加载圈；优先复用项目既有主题色、文字样式、统一脚手架、标题栏与 Loading 组件。
- 必须处理安全区（`SafeArea`）、键盘弹起遮挡（`resizeToAvoidBottomInset` / `SingleChildScrollView`）与文字防溢出（`maxLines` + `TextOverflow.ellipsis`）。

## 3. 生命周期与内存红线
- 所有 `TextEditingController`、`ScrollController`、`StreamSubscription`、`Timer`、`AnimationController` 必须在 `dispose` / `onClose` 中显式释放，严禁内存泄漏。
- 异步回调返回后操作 `BuildContext` 前必须检查 `mounted`。
- 严禁未经批准直接修改 `pubspec.yaml` 升级核心依赖或修改原生权限配置。

## 4. 网络与异常态
- 覆盖 Loading / Empty / Error（含弱网重试按钮）三态；禁止在异常分支伪造假业务数据。

## 5. 项目定制条款（按需补充，严控总长 ≤ 120 行）
- <!-- TODO: 补充本项目状态管理框架、路由注册表路径、打包/发布命令 -->
