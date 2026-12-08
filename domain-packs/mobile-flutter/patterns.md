# Flutter 黄金微范例（Riverpod + Freezed + GoRouter）

> 新起项目或新增功能模块时按需加载（`vibe context <id> --patterns`），直接对齐目录树与标准写法。

## 1. 推荐 Feature-First 目录树
```text
lib/
├── core/
│   ├── theme/          # AppColors / AppText / AppDimens 设计令牌（页面零裸值）
│   ├── widgets/        # 唯一 PageScaffold / AppTitleBar / AppLoading
│   ├── network/        # Dio 单例 + Single-Flight 401 拦截器 + 统一错误映射
│   └── router/         # GoRouter（StatefulShellRoute Tab + 根栈二级页）
└── features/<feature>/
    ├── data/           # <feature>_dto.dart (@freezed) + <feature>_repository.dart
    └── presentation/   # <feature>_controller.dart (@riverpod) + <feature>_page.dart
```

## 2. 黄金范例：Freezed DTO + Riverpod AsyncNotifier + ConsumerWidget
```dart
// 1) 强类型不可变 DTO（data/task_dto.dart）
@freezed
abstract class TaskDto with _$TaskDto {
  const factory TaskDto({
    required String id,
    required String title,
    @Default('PENDING') String status,
  }) = _TaskDto;

  factory TaskDto.fromJson(Map<String, dynamic> json) => _$TaskDtoFromJson(json);
}

// 2) Riverpod 控制器（presentation/task_controller.dart）
@riverpod
class TaskListController extends _$TaskListController {
  @override
  Future<List<TaskDto>> build() => ref.watch(taskRepoProvider).fetchTasks();

  Future<void> refresh() async {
    state = const AsyncLoading();
    final next = await AsyncValue.guard(() => ref.read(taskRepoProvider).fetchTasks());
    if (!ref.mounted) return; // autoDispose 场景防离页后写 state 崩溃（Riverpod 3）
    state = next;
  }
}

// 3) 页面只订阅与派发，覆盖 data / loading / error 三态（presentation/task_page.dart）
class TaskListPage extends ConsumerWidget {
  const TaskListPage({super.key});
  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final asyncTasks = ref.watch(taskListControllerProvider);
    return PageScaffold(
      title: '任务列表',
      body: asyncTasks.when(
        loading: () => const AppLoadingBox(),
        error: (err, _) => AppErrorView(error: err, onRetry: () => ref.read(taskListControllerProvider.notifier).refresh()),
        data: (items) => items.isEmpty
            ? const AppEmptyView()
            : ListView.builder(itemCount: items.length, itemBuilder: (_, i) => TaskTile(task: items[i])),
      ),
    );
  }
}
```
