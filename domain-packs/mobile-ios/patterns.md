# iOS 原生黄金微范例（Swift + SwiftUI + @MainActor + Codable）

> 新建页面或接口模块时按需加载（`vibe context <id> --patterns`），直接对齐目录树与标准写法。

## 1. 推荐目录树
```text
Sources/
├── Core/
│   ├── Theme/        # AppColors / AppFonts / AppSpacing（支持 Dark Mode & Dynamic Type）
│   ├── Components/   # 唯一 PageScaffold / AppLoading / AppEmptyView
│   ├── Network/      # APIClient + Single-Flight 401 刷新 + KeychainTokenStore
│   └── Navigation/   # Root Router（二级页 .toolbar(.hidden, for: .tabBar)）
└── Features/<Feat>/  # <Feat>DTO.swift (Codable) + <Feat>ViewModel.swift + <Feat>View.swift
```

## 2. 黄金范例：安全 Codable DTO + @MainActor ViewModel + .task 自动取消
```swift
struct TaskDTO: Codable, Identifiable, Equatable, Sendable {
    let id: String
    let title: String
    let status: String? // 服务端可能缺省的字段用可选防解码崩溃
}

@MainActor
final class TaskListViewModel: ObservableObject {
    @Published private(set) var items: [TaskDTO] = []
    @Published private(set) var isLoading = false
    @Published private(set) var errorMessage: String?
    private let repo: TaskRepository

    init(repo: TaskRepository) { self.repo = repo }

    func load() async {
        isLoading = true; errorMessage = nil
        defer { isLoading = false }
        do { items = try await repo.fetchTasks() }
        catch is CancellationError { return }
        catch { errorMessage = error.localizedDescription }
    }
}

struct TaskListView: View {
    @StateObject var vm: TaskListViewModel
    var body: some View {
        List(vm.items) { Text($0.title) }
            .task { await vm.load() } // 视图消失自动取消任务
    }
}
```
