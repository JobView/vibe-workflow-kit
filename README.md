# vibe-workflow-kit

> **零外部 CLI 依赖 · 纯 Markdown + 本地脚本 · 跨 AI 工具无缝接力 · 项目级 Skill 零污染挂载 · 二维多场景流程 + 子 Agent 编排 + 一键升级（`v1.8.0`）**

将自由对话式 Vibe Coding 升级为模拟真实研发流转的工程化闭环：
**需求拷问分级（Grill） → 跨端契约与口径冻结（Integrate） → 垂直切片与边界计划（Slice） → 分端受控实现与交接（Apply / Handoff） → 只读审计独立复核与两轮熔断（Audit / Breaker） → 硬验收归档与复盘反哺（Close / Retro）**。

**快速导航**：[一、本机安装](#一前置准备与本机安装-cli一次性1-分钟) · [二、项目接入](#二将项目接入-vibe-工作流3-步510-分钟) · [三、日常使用](#三日常怎么使用从需求到归档) · [四、版本更新](#四版本更新与项目同步vibe-update) · [五、CLI 速查](#五常用-cli-命令速查) · [六、端能力包](#六预置的-9-套垂直端能力包domain-packs) · [七、架构总览](#七核心架构与仓库目录) · [**完整接入与实战手册（含 FAQ）**](./docs/项目接入与使用指南.md)

---

## 一、前置准备与本机安装 CLI（一次性，1 分钟）

- **环境要求**：Node.js ≥ 18.1（**无需 `npm install`**，零第三方运行依赖）、Git。
- **支持工具**：Antigravity、Claude Code、Codex、Cursor、GitHub Copilot 等任意支持读取 `AGENTS.md` / `.agents/skills/` 的 AI 工具。

```bash
# 1. 克隆套件仓到本机固定目录
git clone git@github.com:JobView/vibe-workflow-kit.git ~/workspace/vibe-workflow-kit
cd ~/workspace/vibe-workflow-kit

# 2. 执行安装脚本（默认仅全局软链 ~/.local/bin/vibe，不污染全局 Skill 目录）
./install.sh

# 3. 验证安装
vibe --version   # 期望输出: vibe v1.8.0
```

- **若提示 `vibe: command not found`**：将 `export PATH="$HOME/.local/bin:$PATH"` 加入 `~/.zshrc` 或 `~/.bashrc` 后重开终端。
- **零全局 Skill 污染**：`install.sh` 默认**不会**往全局 `~/.agents/skills/` 或 `~/.codex/skills/` 塞技能（升级旧版时还会自动清理历史遗留的 Vibe 全局软链，绝不触碰你自己的其他个人 Skill）；如需卸载运行 `./install.sh --uninstall`；如需强制全局安装可显式传 `./install.sh --global-skills`。
- **可选推荐（AI 浏览器）**：日常有前端联调或 UI 视觉验收需求时，推荐安装专为 AI 定制的 **Ego 浏览器（Ego Lite，https://lite.ego.app/）** 及其配套 `ego-browser` Skill / MCP。本工作流已内置**优先使用 `ego-browser`、未安装时自动优雅退化为默认/内置浏览器**的规则，跨机器零硬依赖。

---

## 二、将项目接入 Vibe 工作流（3 步，5–10 分钟）

Skill 严格按项目挂载，**只在已接入的项目窗口生效**，不会干扰你电脑上的其他项目。

### 第 1 步：选择挂载模式（`root` vs `isolated`）

| 维度 | `--mode root`（个人 / 团队共享仓） | `--mode isolated`（公司存量仓 / 个人零痕迹试用） |
| :--- | :--- | :--- |
| **控制面目录** | `<项目>/openspec/` | `<项目>/.vibe/workspace/` |
| **根路由宪章** | `<项目>/AGENTS.md` + 5 行多工具指针（`CLAUDE.md` / `.cursor/` / `.github/`） | `<项目>/.vibe/workspace/AGENTS.pilot.md`（不动仓内原有 `AGENTS.md`） |
| **项目级 Skill** | 默认实体拷贝 9 个 `workflow-*` 到 `.agents/skills/`（提交后队友克隆即用） | 默认实体拷贝 9 个 `workflow-*` 到 `.agents/skills/`（兼容所有 IDE 工作区扫描器） |
| **Git 状态影响** | 提交进仓库，全团队共享 | 自动把 `.vibe/` 与精确的 9 个 `.agents/skills/workflow-*` 写入 `.git/info/exclude`，**`git status` 100% 零痕迹** |

### 第 2 步：在目标项目根目录执行 `vibe init`

```bash
cd /path/to/your-project

# 方式 A：自动探测多端技术栈（推荐，90% 项目直接适用）
vibe init . --auto --mode root       # 个人/团队共享项目
vibe init . --auto --mode isolated   # 公司存量项目（零 Git 痕迹）

# 方式 B：显式指定多端映射（格式：<端名>:<pack-id>:<相对路径>）
vibe init . --mode isolated \
  --domains backend:backend-springboot:server,admin:web-vue:web-admin,app:mobile-flutter:mobile-app

# 可选：安装本地防密钥泄漏与边界预警 pre-commit 钩子（仅写 .git/hooks/，不污染仓库）
vibe hook install
```

> 已有项目可随时用 `vibe skills status | copy | link | unlink` 查看、切换或卸载本项目挂载的 `workflow-*` 技能。

### 第 3 步：补齐项目测绘并跑 `vibe doctor` 体检

初始化后，在目标项目中打开 AI 对话，直接发送下面这句话让 AI 帮你完成一次项目测绘（约 3 分钟）：

```text
请读取当前项目的 Vibe 控制面（openspec/ 或 .vibe/workspace/），扫描仓库真实代码结构，帮我完善：
1. project-map.md（各端模块入口、目录职责、公共基类/组件清单）
2. glossary.md（核心业务术语、枚举与统一指标口径）
3. 各端 domains/<端>/domain.yaml 里的真实本地校验命令（verify_commands）
4. 各端 domains/<端>/rules.md 末尾「项目定制条款」中的本项目特有红线
完成后执行 vibe doctor 确认 0 error / 0 warning。
```

体检输出 `Summary: 0 error(s), 0 warning(s).` 即代表接入完成（如项目有全局定制红线，写在根宪章的 `<!-- vibe:custom-redlines:start -->` 与 `<!-- vibe:custom-redlines:end -->` 之间，后续升级永不覆盖）。

---

## 三、日常怎么使用（从需求到归档）

### 3.1 按「场景 × 规模」选流程（告别重仪式、拒绝乱改）

| 场景 / 规模 | 适用判断 | 核心动作 |
| :--- | :--- | :--- |
| **S 级微改动** | 单端 ≤ 3 文件、无契约/表结构变更 | **不建变更包**；AI 先列白名单与验收点，改完现跑编译/单测并贴 `git diff --stat` |
| **M / L 级新需求（`feat`）** | 跨模块/跨端、改接口/表结构/核心状态 | 走完整闭环：`workflow-grill` → `workflow-integrate` → `workflow-slice` → 实现 → `workflow-audit`（L 级必做）→ `workflow-close-retro` |
| **Bug 排查（`fix`）** | 报错、测试失败、线上异常 | 走 `workflow-debug-breaker`：根因坐实前禁改代码 → 三证据逆向溯源 + RED 复现测试 → 连修 2 轮无进展立刻熔断换思路 |
| **性能优化（`perf`）** | 慢 SQL、延迟高、包体大、掉帧 | 走 `workflow-scenario`（`perf`）：先测 Before 基线，再做单变量实验（Keep/Discard） |
| **安全重构（`refactor`）** | 消债、抽公共、外部行为零变化 | 走 `workflow-scenario`（`refactor`）：先锁特征测试安全网，再小步重构 |
| **线上止血（`hotfix`）** | 线上故障紧急恢复 | 走 `workflow-scenario`（`hotfix`）：先评估回滚再最小补丁止血，留 24h 补债门禁 |
| **技术预研（`spike`）** | 方案选型、POC 调研 | 走 `workflow-scenario`（`spike`）：只读探索禁改生产代码，归档自动沉淀至 `adr/` |

### 3.2 直接对任意 AI 说什么（日常口令速查表）

不需要背参数，在已接入项目的 AI 窗口直接用自然语言触发对应技能即可：

| 你想做什么 | 直接对 AI 说 |
| :--- | :--- |
| **改个小需求（S 级）** | `按 S 级走：把订单导出默认分页改成 50，先列文件白名单与验收点，改完跑本端校验贴 git diff --stat` |
| **做新功能 / 大改（M / L 级）** | `按 workflow-grill 对齐需求（含 Anti-Goals 与路线对比）：<一句话需求>` |
| **查 Bug / 修失败测试** | `按 workflow-debug-breaker 排查：<现象/报错>（先查三证据与逆向溯源 + RED 测试）` |
| **性能优化 / 重构 / 救火 / 预研** | `按 workflow-scenario 走 perf / refactor / hotfix / spike：<任务描述>` |
| **多端联调与冻结契约** | `按 workflow-integrate 冻结 contract.md、确认双窗口兼容并按 4 步联调推进` |
| **拆任务切片与划边界** | `按 workflow-slice 拆垂直切片、列 Review Focus 与 Allowed Scope / Do-Not-Touch` |
| **派子代理并行干活** | `按 workflow-subagent 派干净上下文子代理完成独立切片或契约冻结后的多端并行实现` |
| **换 AI 工具 / 开新会话续跑** | 旧窗口：`按 workflow-handoff 刷新快照`；新窗口：`继续处理 <change-id>` |
| **高风险代码独立审查** | `按 workflow-audit 只读审计本次改动并按 P0/P1/P2 定级，等我逐项确认后再修` |
| **验收、归档与复盘** | `按 workflow-close-retro 跑新鲜证据门禁、消融简化、填验收单并归档复盘` |

### 3.3 端到端实操示例

#### 示例 A：S 级微改动（5 分钟收工）
1. 你说：`按 S 级走：把订单列表默认每页条数从 20 改为 50，先列文件白名单与验收点。`
2. AI 列出涉及的 1–2 个文件与验证点，你确认后直接修改。
3. AI 现跑本地编译/单测并贴出 `git diff --stat` 与实测输出，直接收工。

#### 示例 B：M / L 级跨端需求（后端 + 前端联动）
```bash
# 1. 创建变更包（也可由 AI 在 workflow-grill 阶段自动执行）
vibe new order-export --type feat --size M --domains backend,admin

# 2. 对话阶段：
#    - workflow-grill     -> 拷问模糊点，确认 proposal.md（含 Non-Goals / Anti-Goals）
#    - workflow-integrate -> 冻结跨端 contract.md 与双窗口兼容方案
#    - workflow-slice     -> 拆分 tasks.md 垂直切片，划清 Allowed Scope / Do-Not-Touch

# 3. 实现阶段：按需加载上下文（拒绝把全仓库规则硬塞进对话）
vibe context order-export --domain backend --cap server/database
vibe context order-export --domain admin --patterns

# 4. 验收与归档阶段：
vibe diff-check order-export       # 核验改动边界、禁改区、密钥防泄漏与 Linter 防篡改
vibe verify order-export --run     # 自动执行全部涉及端的真实编译/测试命令并输出证据
# （L 级或高风险时加一步：让 AI 按 workflow-audit 只读审计并独立复核）
vibe archive order-export          # 人类确认 verify.md 后归档，自动回写活规格 specs/ 与 _contracts/
```

### 3.4 日常必知约束（默认生效，无需反复叮嘱）

- **按需加载深度知识**：日常只在命中特定深水区时通过 `vibe context <id> --cap ... --patterns --refs` 按需加载，避免上下文膨胀。
- **子代理并行铁律**（`workflow-subagent`）：只用于独立切片、多端无重叠目录并行或多 Bug 并行；严禁并行改同一文件/核心配置、严禁子代理套娃、主控必须核验真实 `git diff`。
- **Web 浏览器验证优先 Ego，无则自动退化默认**：普通编码默认不自动开浏览器；当你明确要求 AI 访问网页、前端联调或做 UI 视觉验收时，**无需每次指定浏览器**——已安装 `ego-browser`（Ego Lite）会自动优先调用（复用登录态），未安装自动退化为默认/内置浏览器或 Chrome DevTools MCP / Playwright。
- **本地编码与远程发布分离**：AI 默认只在本地编码与验证，**未经你明确指令严禁擅自远程部署或推送 `preview`/`prod` 分支**。

---

## 四、版本更新与项目同步（`vibe update`）

随时用一条命令将本机套件升级到最新版，并同步当前项目的端包、根宪章与项目级 Skill：

```bash
# 1. 只读检查远端是否有新版本，以及当前项目是否有可同步项（不改任何文件）
vibe update --check

# 2. 在项目目录内一键更新（自动 ff-only 拉取最新套件 + 自动切换新版 CLI 同步当前项目）
vibe update                  # 别名: vibe upgrade

# 可选局部更新：
vibe update --self-only      # 只更新本机全局 vibe-workflow-kit 套件
vibe update --project-only   # 不联网，仅用本机现有套件离线同步当前项目
vibe update --force          # 同时强制覆盖更新各端 patterns.md / verify-checklist.md
```

> 升级全程自动保护：本机套件仓若有未提交改动/游离 `HEAD`/分支分叉会自动中止；项目内各端 `rules.md`、`domain.yaml`、根宪章 `custom-redlines` 标记块及项目自有非 Vibe 技能**永不被覆盖**；`isolated` 模式更新后依然保持 **100% 零 Git 痕迹**。

---

## 五、常用 CLI 命令速查

```bash
vibe packs                                                              # 查看全部 9 套垂直端包与组合能力
vibe caps [--category server|mobile|client|feature]                     # 按分类查看公共能力卡
vibe init . --auto --mode <root|isolated>                               # 初始化并按项目挂载 9 个 workflow-* 技能
vibe doctor                                                             # 体检工作区结构、规则行预算与技能状态
vibe new <slug> --type <feat|fix|perf|refactor|hotfix|spike> --size M --domains backend,admin
vibe status                                                             # 查看进行中变更、熔断计数与验收就绪度
vibe context <change-id> [--domain <d>] [--cap <ids>] [--patterns] [--refs]
vibe diff-check <change-id> [--base main]                               # 核验改动边界 / 禁改区 / 高危路径 / 密钥防泄漏 / Lint 防篡改
vibe verify <change-id> --run                                           # 自动执行各端校验命令并输出证据摘要
vibe archive <change-id>                                                # 过门禁后回写活规格 & 契约快照并归档
vibe update [--check] [--self-only|--project-only] [--force]            # 一键拉取最新套件并同步当前项目（别名: upgrade）
vibe sync-packs [--router] [--force]                                    # 同步端包；加 --router 安全刷新根宪章（保留 custom-redlines）
vibe skills <copy|link|unlink|status> [--force]                         # 按项目挂载/切换/卸载 .agents/skills/workflow-*
vibe hook install [--strict]                                            # 安装无痕本地 pre-commit 钩子（.git/hooks/）
node --test tests/e2e.mjs                                               # 运行零依赖全量回归测试（套件自身开发用）
```

---

## 六、预置的 9 套垂直端能力包（`domain-packs/`）

| Pack ID | 锁定技术栈 | 组合公共能力卡 |
| :--- | :--- | :--- |
| `backend-springboot` | Spring Boot 3 + Kotlin/Java 21 + MyBatis-Plus/JPA + Flyway | `server/database`, `server/redis`, `server/api-security`, `server/observability`, `server/async-mq` |
| `backend-node` | Node.js + TypeScript + NestJS/Fastify/Express + Prisma/Drizzle + Zod | `server/database`, `server/redis`, `server/api-security`, `server/observability`, `server/async-mq` |
| `mobile-android-compose` | Kotlin + Jetpack Compose + Navigation 3 + Coroutines/Flow + Retrofit | `mobile/ui-nav`, `mobile/network-offline`, `mobile/release-device` |
| `mobile-flutter` | Flutter + Dart + **Riverpod 3 + Freezed 3** + GoRouter + Dio | `mobile/ui-nav`, `mobile/network-offline`, `mobile/release-device` |
| `mobile-ios` | Swift + SwiftUI/UIKit + async/await + Codable | `mobile/ui-nav`, `mobile/network-offline`, `mobile/release-device` |
| `web-vue` | Vue 3 + Vite + TypeScript + Pinia + Element Plus | `client/web-quality` |
| `web-react` | React / Next.js + TypeScript + TanStack Query | `client/web-quality` |
| `miniapp` | 微信小程序原生 / UniApp / Taro | `client/web-quality` |
| `generic` | 通用兜底端（Go / Python / Rust / 鸿蒙 / Infra 快速扩展） | 按需配置 |

---

## 七、核心架构与仓库目录

本套件采用**两层可组合垂直架构（宏观红线 + 15–30 行黄金微范例 `patterns.md`，拒绝易腐烂的整套空脚手架）**：

```text
vibe-workflow-kit/
├── bin/vibe               # 零依赖 Node ESM 本地 CLI（无需 npm install）
├── install.sh             # 一键本机安装/卸载脚本（默认仅装 CLI，不污染全局 Skill）
├── docs/                  # 深入接入指南、团队推广方案、安全护栏与 FAQ（项目接入与使用指南.md）
├── skills/                # 10 个跨 AI 工具通用主干 Skill（含 workflow-scenario + workflow-subagent）
├── capabilities/          # 【第一层】公共能力卡（server/ · mobile/ · client/ · feature/）
├── domain-packs/          # 【第二层】9 套端专属垂直包（rules.md + patterns.md + verify-checklist.md + references/）
└── templates/             # 根总宪章、跨工具 5 行指针、变更 7 件套 + 5 套场景专用模板 (scenarios/)
```

> 更多团队多人推广策略、内置安全护栏细节、无痕退出方法与常见问题排查，详见 [**docs/项目接入与使用指南.md**](./docs/项目接入与使用指南.md)。
