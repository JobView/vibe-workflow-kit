# 03 · Widget 重建性能（`.select`）、GoRouter 栈边界与防泄漏

## `[CRITICAL]` 1. 使用 `.select` 缩窄重建范围 & 严禁 `build()` 内副作用
**Why**：在顶层页面直接 `ref.watch(bigStateProvider)` 会导致状态里任意无关字段更新时整棵页面树全量重建；在 `build()` 里直接调接口或改 Provider 会引发无限循环报错。

```dart
// ❌ Incorrect：监听整个 UserState，任何字段（如未读数）变化都重建标题栏
final user = ref.watch(userControllerProvider).value;
return Text(user?.name ?? '');

// ✅ Correct：使用 .select 只订阅 name 字段，其他字段变化零重建
// （注：Riverpod 3 的 async.value 在错误态安全返回 null；若为 Riverpod 2.x 必须改用 async.valueOrNull，否则错误态会直接重抛异常！）
final userName = ref.watch(
  userControllerProvider.select((async) => async.value?.name ?? ''),
);
return Text(userName);
```
- 副作用（弹 Toast、出错后跳转登录）一律放在 `ref.listen(provider, (prev, next) { ... })` 中响应，绝不写在 `build()` 渲染逻辑里。

## `[CRITICAL]` 2. GoRouter 根栈 vs Tab 子栈硬边界
- 使用 `StatefulShellRoute.indexedStack` 托管底部 Tab 根页（切 Tab 自动保活滚动位置与表单输入）；
- **所有二级详情页配置 `parentNavigatorKey: rootNavigatorKey`**，确保进入二级页自动盖住底部导航栏，不把二级页错放进 Tab 分支内部。

## `[HIGH]` 3. 资源释放与渲染性能底线
- 所有 `TextEditingController`、`ScrollController`、`FocusNode`、`StreamSubscription`、`Timer`、`AnimationController` 必须在 `dispose()` 或 `ref.onDispose()` 显式销毁；
- 静态子树尽量标注 `const`；长列表一律 `ListView.builder` / `SliverList`（配 `itemExtent` 或轻量 item widget）；大图使用 `cacheWidth`/`cacheHeight` 控内存防低端机 OOM；
- 改完路由/脚手架必做全 Tab 切换 + 二级页进出 + 切回状态保留回归，未在真机实测项写入 `verify.md`“尚未验证清单”。
