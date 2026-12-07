# 公共能力卡分类体系（Capabilities Taxonomy）

> **设计原则**：按「端层技术垂直能力」与「跨端业务功能能力」分目录治理；能力卡 ID 统一采用 **`<分类>/<名称>`**（如 `server/database`、`feature/payment`）。新增任意分类目录或 `.md` 卡片，均由 `vibe caps` / `vibe context` 自动发现，无需修改 CLI 代码。

## 分类目录约定

| 目录 | 定位 | 典型能力卡示例 |
| :--- | :--- | :--- |
| `server/` | **服务端技术垂直能力**（Java / Node / Go / Python 共用） | `server/database`, `server/redis`, `server/api-security`, `server/observability`, `server/async-mq` |
| `mobile/` | **移动端技术垂直能力**（Android Compose / Flutter / iOS 共用） | `mobile/ui-nav`, `mobile/network-offline`, `mobile/release-device` |
| `client/` | **Web / 管理端 / 小程序技术垂直能力**（Vue / React / 小程序共用） | `client/web-quality` |
| `feature/` | **跨端业务功能能力**（横跨前/后/移动端的功能领域准则） | `feature/payment`, `feature/multi-tenant`, `feature/file-oss`, `feature/ai-llm`, `feature/push-notify`, `feature/deeplink` |

> 需要其他新分类（如 `infra/`、`ai/`、`data/`）时，直接新建同名子目录并放入 `<name>.md` 即可。

## 新增能力卡标准模板（支持两种形态）

- **轻量单卡（≤ 100 行）**：`capabilities/<category>/<name>.md`
- **深度专题包（渐进式加载，推荐用于高频复杂领域）**：
  ```text
  capabilities/<category>/<name>/
  ├── INDEX.md            # ≤ 55 行：CRITICAL 保命红线 + 专题索引表
  └── references/         # 每篇 40-80 行：[CRITICAL/HIGH] + Why + ❌/✅ 代码对照 + 验证信号
      ├── 01-xxx.md
      └── 02-yyy.md
  ```

```markdown
# Capability: `<category>/<name>` — <中文标题>

> **适用端**：<适用的端列表>。**触发时机**：<什么改动需要按需加载这张卡>。

## 1. 核心硬红线
- ...

## 2. 高频避坑与验收点
- ...

## 黄金范例（可选，15–30 行标准 Few-Shot 代码/SQL/协议片段）
```
