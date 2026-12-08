# vibe-workflow-kit

> **零外部 CLI 依赖 · 纯 Markdown + 本地脚本 · 跨 AI 工具无缝接力 · 二维多场景流程 + 子 Agent 编排 + 项目级 Skill 挂载 + 一键升级 + 两层可组合深度垂直架构（`v1.8.0`）**

将自由对话式 Vibe Coding 升级为模拟真实研发流转的完整闭环：
**需求拷问分级（Grill） → 跨端契约与口径冻结（Integrate） → 垂直切片与边界计划（Slice） → 分端受控实现与交接（Apply / Handoff） → 只读审计独立复核与两轮熔断（Audit / Breaker） → 硬验收归档与复盘反哺（Close / Retro）**。

> **完整文档**：新手接入、双模式选型、端到端实战与常见问题，请直接阅读 [**项目接入与使用指南**](./docs/项目接入与使用指南.md)。

---

## 核心架构：两层可组合垂直体系（零重复 + 按需挂载）

```text
vibe-workflow-kit/
├── bin/vibe               # 零依赖 Node ESM 本地 CLI（无需 npm install）
├── install.sh             # 一键全局软链安装/卸载脚本
├── docs/                  # 完整项目接入与日常使用指南（项目接入与使用指南.md）
├── skills/                # 10 个跨 AI 工具通用主干 Skill（含 workflow-scenario 多场景路由 + workflow-subagent 子代理编排）
├── capabilities/          # 【第一层】分类治理的公共能力卡（支持平文件 & INDEX + references/ 深度专题包）
│   ├── server/            # 服务端技术能力：database/(6 refs) / redis/(4 refs) / api-security / observability / async-mq
│   ├── mobile/            # 移动端技术能力：ui-nav / network-offline / release-device
│   ├── client/            # Web / 管理端 / 小程序技术能力：web-quality
│   └── feature/           # 跨端业务功能能力预留区：payment / multi-tenant / file-oss / ai-llm / push-notify 等
├── domain-packs/          # 【第二层】9 套端专属垂直包（rules.md + patterns.md + verify-checklist.md + references/ 深度专题）
└── templates/             # 根总宪章、跨工具 5 行指针、S/M/L 变更 7 件套 + 5 套场景专用模板 (scenarios/)
```

> **为什么用“宏观红线 + 黄金微范例 (`patterns.md`)”而不是内嵌完整空脚手架工程？**
> 完整空工程 3 个月依赖就腐烂且污染检索；15–30 行的 Few-Shot 黄金代码片段 + 10 行目录树既能让 AI 生成高度统一的代码，又零依赖过期问题。若某栈确需完整 0→1 模板仓，只需在 `domain.yaml` 填写可选外部指针 `starter_template`。

---

## 本机安装 CLI（默认仅全局装 CLI，Skill 严格按项目挂载、零污染其他窗口）

```bash
git clone git@github.com:JobView/vibe-workflow-kit.git ~/workspace/vibe-workflow-kit
cd ~/workspace/vibe-workflow-kit
./install.sh
```

`install.sh` 默认仅创建全局命令软链（卸载用 `./install.sh --uninstall`）：
- `~/.local/bin/vibe` → 本仓 `bin/vibe`
- **默认不污染全局 `~/.agents/skills/` / `~/.codex/skills/`**（升级时自动清理旧版本遗留的全局软链，绝不触碰你自己的其他个人 Skill）；如需强制全局生效可显式传 `./install.sh --global-skills`。
- **可选 Web 验证浏览器**：涉及前端联调 / UI 视觉验收时，工作流**优先使用专为 AI 定制的 Ego 浏览器（`ego-browser` / Ego Lite 及其 Skill/MCP，复用登录态）**；未安装时自动优雅退化为默认/内置浏览器或 Chrome DevTools MCP / Playwright，无硬依赖。

---

## 在指定项目中按需引入（Skill 只在该项目生效）

```bash
# 个人/团队入仓项目：自动探测各端技术栈，并把 9 个 workflow-* 实体拷贝进 <项目>/.agents/skills/（队友克隆即用）
vibe init . --auto --mode root

# 公司存量项目（零 Git 痕迹）：自动探测，将 9 个 workflow-* 实体拷贝进 <项目>/.agents/skills/（兼容全部 IDE 扫描器），并写入 .git/info/exclude
vibe init . --auto --mode isolated

# 一键升级 vibe 版本并自动同步当前项目（端包 + 根宪章 + 项目级 Skill）：
vibe update [--check]

# 已有项目随时切换挂载方式（实体拷贝 / 软链 / 卸载 / 查看状态）：
vibe skills copy | link | unlink | status
```

---

## 版本更新与项目同步（`vibe update`）

```bash
# 只读检查远端是否有新版本，以及当前项目端包/根宪章/项目级 Skill 是否有可同步项
vibe update --check

# 在项目目录内一键更新（自动 ff-only 拉取最新套件 + 自动切换新版 CLI 同步当前项目）
vibe update                  # 别名: vibe upgrade

# 仅更新本机套件 / 仅离线同步当前项目
vibe update --self-only
vibe update --project-only
```

> 升级全程自动保护本机未提交修改、各端 `rules.md`/`domain.yaml`、`custom-redlines` 定制红线及项目自有非 Vibe 技能；`isolated` 模式更新后依然保持零 Git 痕迹。详细步骤见 [`docs/项目接入与使用指南.md`](./docs/项目接入与使用指南.md)。

---

## 日常开发口令速查表（二维场景 + 规模，覆盖全部日常活）

| 场景 | `--type` | 直接对任意 AI 说 |
| :--- | :---: | :--- |
| 任意新/老项目首次接入 | - | 终端执行 `vibe init . --auto --mode root\|isolated`（若装了 `--global-skills` 也可直接说 `用 vibe-bootstrap 接入 vibe 流程`） |
| S 级小改动（单端 ≤ 3 文件） | `feat/S` | `按 S 级走：帮我改 XXX，先列文件白名单与验收点，改完跑本端校验贴 git diff --stat` |
| M / L 级新需求或存量改造 | `feat` | `按 workflow-grill 对齐需求（含 Anti-Goals 与路线对比）：<一句话描述>` |
| Bug 排查 / 测试失败 / 连修 2 轮无进展 | `fix` | `按 workflow-debug-breaker 排查：<现象/报错>（先查三证据与逆向溯源 + RED 测试）` |
| 性能优化（慢 SQL / 接口 / 包体 / 帧率） | `perf` | `按 workflow-scenario 走 perf：先测 Before 基线再单变量实验（Keep/Discard）` |
| 安全重构 / 消债（外部行为零变化） | `refactor` | `按 workflow-scenario 走 refactor：先锁特征测试安全网再走 Tidy First / Mikado` |
| 线上紧急止血（先止血、后 24h 补债） | `hotfix` | `按 workflow-scenario 走 hotfix：先评估回滚再最小补丁，留 24h 补债单` |
| 技术预研 / 方案选型（只探索不合生产） | `spike` | `按 workflow-scenario 走 spike：限定时间盒对比方案并归档沉淀到 adr/` |
| 跨 ≥ 2 端协作（冻契约与联调序） | - | `按 workflow-integrate 冻结契约、确认双窗口兼容并按 4 步联调推进` |
| 拆任务并划改动边界 | - | `按 workflow-slice 拆垂直切片、列 Review Focus 与 Allowed Scope / Do-Not-Touch` |
| 独立功能 / 多端并行子代理执行 | - | `按 workflow-subagent 派干净上下文子代理完成独立切片或并行多端实现` |
| 切 AI 工具 / 开新会话无缝续跑 | - | `按 workflow-handoff 刷新快照` / `继续处理 <change-id>` |
| L 级 / 高风险改动独立审查 | - | `按 workflow-audit 只读审计本次改动并定级，等我逐项确认后再修` |
| 收口验收、消融简化、归档与复盘 | - | `按 workflow-close-retro 跑新鲜证据门禁、消融简化、填验收单并归档复盘` |

---

## 预置的 9 套垂直端能力包（`domain-packs/`）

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

## 常用 CLI 命令速查

```bash
vibe packs                                                              # 查看全部 9 套垂直端包与组合能力
vibe caps [--category server|mobile|client|feature]                     # 按分类查看公共能力卡
vibe doctor                                                             # 体检工作区结构、规则行预算与能力卡引用
vibe new order-export --type feat --size M --domains backend,admin      # 按场景与分级建变更包（--type 默认 feat）
vibe new null-token --type fix --domains backend                        # Bug 排错（rca.md + tasks.md + verify.md）
vibe new slow-query --type perf --domains backend                       # 性能优化（benchmark.md + Karpathy Loop 日志）
vibe new split-auth --type refactor --domains backend                   # 安全重构（refactor.md + Tidy First + Mikado）
vibe new pay-timeout --type hotfix --domains backend                    # 线上止血快车道（incident.md + 24h 补债门禁）
vibe new mq-choice --type spike --domains backend                       # 技术预研（spike.md → 归档自动生成 adr/）
vibe status                                                             # 查看进行中变更、熔断计数与验收就绪度
vibe context 20261207-order-export                                      # 输出最小上下文清单（含可用能力卡提示）
vibe context 20261207-order-export --cap server/database,server/redis   # 按需挂载指定能力卡（也支持 --cap server 整类挂载）
vibe context 20261207-order-export --patterns --refs                    # 展开本端目录树黄金范例 + 全部深度 references/ 切片
vibe diff-check 20261207-order-export [--base main]                     # 核验改动边界 / 禁改区 / 高危路径 / 密钥防泄漏 / Lint 防篡改
vibe verify 20261207-order-export --run                                 # 自动执行各端校验命令并输出证据摘要
vibe archive 20261207-order-export                                      # 过门禁后回写活规格 & 契约快照并归档
vibe sync-packs [--router] [--force]                                    # 同步端包；加 --router 安全刷新根宪章（保留项目定制红线）
vibe skills <copy|link|unlink|status> [--force]                         # 按项目挂载/切换/卸载 .agents/skills/workflow-*（不污染其他窗口）
vibe update [--check] [--self-only|--project-only] [--force]            # 一键拉取最新 vibe 套件并同步当前项目的端包、根宪章与项目级 Skill
vibe hook install [--strict]                                            # 安装无痕本地 pre-commit 钩子（.git/hooks/，硬拦密钥 + 范围预警）
node --test tests/e2e.mjs                                               # 运行零依赖全量回归测试套件（套件自身开发用）
```
