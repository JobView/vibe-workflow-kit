# 01 · Riverpod 代码生成（@riverpod）与异步生命周期

## `[CRITICAL]` 1. 强制 `@riverpod` + `Notifier`/`AsyncNotifier`（禁回退旧写法）
**Why**：大模型训练数据充斥旧版 `StateNotifierProvider` / 手写 `ChangeNotifierProvider` / `GetX` 写法，会引入样板膨胀、依赖传参脆弱与自动释放失效。

```dart
// ❌ Incorrect：淘汰的 StateNotifierProvider + 手写 try/catch
final taskProvider = StateNotifierProvider<TaskNotifier, AsyncValue<List<Task>>>(...);

// ✅ Correct：Riverpod 代码生成 + AsyncNotifier + AsyncValue.guard 统一捕错
@riverpod
class TaskListController extends _$TaskListController {
  @override
  Future<List<TaskDto>> build() => ref.watch(taskRepoProvider).fetchTasks();

  Future<void> reload() async {
    state = const AsyncLoading();
    final next = await AsyncValue.guard(() => ref.read(taskRepoProvider).fetchTasks());
    if (!ref.mounted) return; // Riverpod 3；2.x 项目改用 ref.onDispose(() => disposed = true) 判活
    state = next;
  }
}
```

## `[CRITICAL]` 2. 精确控制 `keepAlive` 缓存保活 vs 自动销毁
- `@riverpod` 默认为 `autoDispose`（页面离开无监听即释放内存）；
- **需要跨页面保活的全局态**（如当前登录会话、企业切换上下文、全局配置）显式声明 `@Riverpod(keepAlive: true)`；
- **短时防抖/请求完成后缓存保活**：可在请求成功后调用 `final link = ref.keepAlive()`，配合 `Timer` 定时 `link.close()` 实现可控过期缓存。

## `[CRITICAL]` 3. 异步间隙存活校验与请求取消（防销毁后写状态崩溃）
```dart
// ✅ Correct：页面关闭自动取消在途 Dio 请求 + 异步间隙判存活
@riverpod
Future<TaskDetailDto> taskDetail(Ref ref, String taskId) async {
  final cancelToken = CancelToken();
  ref.onDispose(cancelToken.cancel); // 页面离开立刻取消网络请求
  return ref.watch(taskRepoProvider).fetchDetail(taskId, cancelToken: cancelToken);
}
```
- 在 Widget 事件回调中执行 `await` 后再操作 `BuildContext`（跳转、弹窗、SnackBar）前，**必须写 `if (!context.mounted) return;`**；Notifier 异步恢复更新 `state` 前在跨生命周期场景下先校验 `if (!ref.mounted) return;`。
