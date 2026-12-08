# Android 原生 Compose 黄金微范例

> 新起项目或新增页面/接口模块时按需加载（`vibe context <id> --patterns`），直接对齐目录树与标准写法。

## 1. 推荐目录树（相对 `app/src/main/java/<pkg>/`）
```text
├── navigation/       # AppRoute.kt (: NavKey + @Serializable) / AppNavDisplay.kt / PageTransitions.kt / AppTab.kt
├── ui/
│   ├── theme/        # AppColors.kt / AppText.kt / AppDimens.kt（设计令牌唯一来源）
│   ├── component/    # 唯一 PageScaffold.kt / AppTitleBar.kt / AppLoading.kt / MainBottomBar.kt
│   └── screen/<feat>/# <Feat>Screen.kt + <Feat>ViewModel.kt + <Feat>UiState.kt
└── data/
    ├── remote/       # Retrofit Api + 强类型 Request/Response DTO（禁 Map<String, Any?>）
    └── repository/   # Repository 封装（DTO -> Domain Model，禁手工强转）
```

## 2. 黄金范例：强类型 DTO + UDF ViewModel + PageScaffold + Nav3 Route
```kotlin
// 1) 强类型 Request / Response DTO（禁 Map<String, Any?>）
@Keep
data class CreateTaskReq(val title: String, val contacts: List<TaskContactInput>)

@Keep
data class TaskContactInput(val name: String, val phone: String)

// 2) 不可变 UiState（标注 @Immutable 防标准 List 被判 Unstable）+ StateFlow UDF（严禁吞 CancellationException）
@Immutable
data class TaskUiState(
    val loading: Boolean = false,
    val items: List<TaskItem> = emptyList(),
    val error: String? = null,
)

class TaskViewModel(private val repo: TaskRepository) : ViewModel() {
    private val _uiState = MutableStateFlow(TaskUiState(loading = true))
    val uiState: StateFlow<TaskUiState> = _uiState.asStateFlow()

    fun load() = viewModelScope.launch {
        _uiState.update { it.copy(loading = true, error = null) }
        runCatching { repo.fetchTasks() }
            .onSuccess { list -> _uiState.update { it.copy(loading = false, items = list) } }
            .onFailure { e ->
                if (e is CancellationException) throw e
                _uiState.update { it.copy(loading = false, error = e.message ?: "加载失败") }
            }
    }
}

// 3) 页面只走唯一 PageScaffold + 设计令牌 + 稳定 key + 覆盖加载/错误/空态/数据四态
@Composable
fun TaskListScreen(state: TaskUiState, onBack: () -> Unit, onRetry: () -> Unit) {
    PageScaffold(title = "任务列表", onBack = onBack, backgroundColor = AppColors.PageBg) {
        when {
            state.loading -> AppLoadingBox(modifier = Modifier.fillMaxSize())
            state.error != null -> AppErrorView(message = state.error, onRetry = onRetry)
            state.items.isEmpty() -> AppEmptyView(modifier = Modifier.fillMaxSize())
            else -> LazyColumn { items(state.items, key = { it.id }) { TaskRow(it) } }
        }
    }
}
```
