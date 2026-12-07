# 01 · Compose 稳定性与防过度重组

## `[CRITICAL]` 1. 识别不稳定类型，标注 `@Immutable` / `@Stable`
**Why**：Compose 编译器把 Kotlin 标准库 `List`/`Set`/`Map` 以及包含 `var` 属性的数据类默认判为 **Unstable**，导致父组件任意状态变化时，所有接收该参数的子 Composable 都无法跳过（Un-skippable），整屏无效重组掉帧。

```kotlin
// ❌ Incorrect：含可变 var 与裸 List，编译器判为 Unstable，每次父级重组都强刷子树
data class TaskListUiState(
    var loading: Boolean = false,
    val items: List<TaskItem> = emptyList(),
)

// ✅ Correct：全部不可变 val + @Immutable 契约（或使用 kotlinx.collections.immutable.ImmutableList）
@Immutable
data class TaskListUiState(
    val loading: Boolean = false,
    val items: List<TaskItem> = emptyList(),
)
```

## `[CRITICAL]` 2. 高频变化状态必须用 `derivedStateOf` 降频
**Why**：在 `LazyColumn` 滚动监听中直接读 `listState.firstVisibleItemIndex > 0` 会让当前 Composable 随着每一帧滚动像素反复重组；`derivedStateOf` 只在布尔结果从 `false` 变为 `true` 时触发 1 次重组。

```kotlin
// ❌ Incorrect：滚动每一帧都触发整个 Screen 重组
val showBackToTop = listState.firstVisibleItemIndex > 2

// ✅ Correct：仅在跨过阈值结果变化时重组 1 次
val showBackToTop by remember {
    derivedStateOf { listState.firstVisibleItemIndex > 2 }
}
```

## `[HIGH]` 3. 列表稳定性与延迟读状态
- `LazyColumn` / `LazyRow` 必须提供业务唯一稳定 `key = { it.id }`；含多种卡片形态时补充 `contentType = { it.type }` 提升复原复用率。
- 纯视觉位移/透明度动画优先在 **Layout / Draw 阶段通过 Lambda 读取状态**（如 `Modifier.offset { IntOffset(0, scrollOffset()) }`、`Modifier.graphicsLayer { alpha = progress() }`），跳过 Composition 阶段。
