# Flutter 移动端专属规范（Dart + Riverpod + Freezed）

> **篇幅预算**：≤ 120 行。移动端公共红线见能力卡：`mobile/ui-nav`、`mobile/network-offline`、`mobile/release-device`；标准目录树与黄金样板见 `patterns.md`。

## 1. 状态管理与不可变模型锁死（Riverpod 3 + Freezed 3）
- **状态管理唯一锁死 `Riverpod 3`（优先 `@riverpod` 注解代码生成）**，严禁引入或混用 GetX / Provider / BLoC；**严禁使用已淘汰的 `StateNotifierProvider` 写新逻辑**，一律使用 `Notifier` / `AsyncNotifier`。（若存量项目停留在 Riverpod 2.x / Freezed 2.x，以 `pubspec.yaml` 为准：用 `async.valueOrNull` 替代 `async.value` 防错误态重抛，用 `ref.onDispose` 标志位替代 `ref.mounted`。）
- **所有 State 与网络 DTO 必须使用 `@freezed`（配合 `json_serializable`）生成不可变模型**，严禁手写冗长 `copyWith` / `==` / `fromJson` 或透传动态 `Map<String, dynamic>`。
- 改动 `@freezed` / `@riverpod` 定义后必须运行 `dart run build_runner build --delete-conflicting-outputs` 同步 `*.freezed.dart` / `*.g.dart`。

## 2. Widget 分层与渲染性能
- UI 层使用 `ConsumerWidget` / `ConsumerStatefulWidget`，只通过 `ref.watch` 订阅状态、`ref.read(...notifier)` 派发动作；**严禁在 `build()` 中触发网络请求或修改 Provider 状态**。
- 优先使用 `ref.watch(provider.select((s) => s.field))` 做细粒度局部重建；善用 `const` 构造函数、拆分超大 `build()` 方法，长列表一律 `ListView.builder` / `SliverList`。
- 路由统一收敛在 `GoRouter`（二级详情页使用根 `parentNavigatorKey` 盖住底栏，Tab 根页走 `StatefulShellRoute.indexedStack` 保活状态）。

## 3. Dart 生命周期与原生桥接红线
- 所有 `TextEditingController`、`ScrollController`、`FocusNode`、`StreamSubscription`、`Timer`、`AnimationController` 必须在 `dispose` 或 `ref.onDispose` 中显式释放。
- 异步 `await` 之后访问 `BuildContext` 前必须校验 `if (!context.mounted) return;`。
- 严禁未经批准修改 `pubspec.yaml` 核心依赖、`MethodChannel` 原生桥接、或 `AndroidManifest.xml` / `Info.plist`。

## 4. 深度专题索引（命中具体场景按需翻阅 `references/`）
- `references/01-riverpod-codegen-and-lifecycle.md`：`@riverpod` `AsyncNotifier`、`keepAlive` 缓存边界、`ref.onDispose` 取消与 `mounted`
- `references/02-freezed-and-typed-data.md`：`@freezed` 不可变与 Sealed Union、`json_serializable` 容错、`build_runner` 纪律
- `references/03-widget-perf-and-gorouter.md`：`.select` 局部重建、`ref.listen` 副作用、GoRouter 根栈/Tab 子栈边界与防泄漏

## 5. 项目定制条款（按需补充，严控总长 ≤ 120 行）
- <!-- TODO: 补充本项目唯一脚手架/设计令牌路径、GoRouter 注册入口与打包脚本 -->
