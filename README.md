# vibe-workflow-kit

> **零外部 CLI 依赖 · 纯 Markdown + 本地脚本 · 跨 AI 工具无缝接力 · 多端聚合仓库 SDD 工程化闭环套件**

将自由对话式 Vibe Coding 升级为模拟真实研发流转的完整闭环：
**需求拷问与分级（Grill） → 规格与跨端契约冻结（Contract） → 垂直切片与边界计划（Slice） → 分端受控实现与交接（Apply / Handoff） → 硬验收与两轮排错熔断（Verify / Breaker） → 活规格归档与复盘反哺（Archive / Retro）**。

---

## 核心特性

1. **零外部依赖、永久可维护**：仅需 Node.js 18+ 内置标准库（零 `npm install`），全部规范、模板、Skill 均为纯 Markdown / YAML。
2. **彻底工具无关（Antigravity / Claude Code / Cursor / Codex / Copilot）**：状态全部落盘在文件系统，通过 `vibe context <change-id>` 与 `handoff.md`（记录进度 + **已尝试的失败路径**）实现 10 秒无缝切换 AI 工具。
3. **按端隔离 + 上下文篇幅预算**：根 `AGENTS.md` 严控 `≤ 150` 行、端垂直规则严控 `≤ 120` 行，改哪端才加载哪端，`vibe doctor` 自动巡检防膨胀失忆。
4. **双模式挂载（个人仓 & 公司仓通吃）**：
   - `--mode root`：个人/团队项目直接落地 `openspec/` + `AGENTS.md` + 多工具 5 行指针；
   - `--mode isolated`（默认写入 `.git/info/exclude`）：公司存量项目零污染挂载在 `.vibe/workspace/`，`git status` 保持 **100% 干净**。
5. **硬门禁而非口头约束**：`vibe diff-check` 扫描工作区与多仓子 `.git`，越出 `Allowed Scope` 或触碰 `Do-Not-Touch` 直接报错拦截，命中高风险路径自动告警；`vibe archive` 强制校验任务勾选与 `verify.md` 完备性后才合并活规格。

---

## 本机一键全局安装（一次配置，全机所有项目与 AI 工具生效）

```bash
git clone git@github.com:JobView/vibe-workflow-kit.git /Users/leng/work/jobview/vibe-workflow-kit
cd /Users/leng/work/jobview/vibe-workflow-kit
./install.sh
```

`install.sh` 会幂等地创建以下软链（以后在本仓库修改脚本或 Skill，全机即时生效，无需重新安装）：
- `~/.local/bin/vibe` → 本仓 `bin/vibe`（任意目录直接运行 `vibe`）
- `~/.agents/skills/<skill>` → 本仓 `skills/*`（覆盖 Antigravity、Claude Code 等）
- `~/.codex/skills/<skill>` → 本仓 `skills/*`（若已安装 Codex，自动同步）

卸载软链只需执行：`./install.sh --uninstall`。

---

## 在任意项目中快速接入（2 种方式任选）

### 方式 A：对话式一键接入（无需记参数）
在任意 AI 工具中打开任意新老项目，直接说：
> **“用 vibe-bootstrap 给这个项目接入 vibe 流程”**

AI 会自动探测项目各端技术栈、选择合适的挂载模式（入仓或无痕隔离）、调用 `vibe init`，并测绘补齐 `project-map.md` 与端定制红线。

### 方式 B：命令行一键初始化
```bash
# 1. 自动嗅探当前项目所有端技术栈（个人/团队项目，直接入仓）
vibe init . --auto

# 2. 公司存量项目无痕隔离接入（自动写入 .git/info/exclude，零 git 痕迹）
vibe init . --auto --mode isolated

# 3. 手动精确指定端映射（格式：<端别名>:<垂直包>[:<相对路径>]）
vibe init . --domains backend:backend-springboot:server,admin:web-vue:admin-web,mobile:mobile-android-compose:android-app
```

---

## 预置的 9 套主流技术栈垂直端能力包（`domain-packs/`）

| Pack ID | 覆盖技术栈 | 默认自动验证命令 |
| :--- | :--- | :--- |
| `backend-springboot` | Spring Boot (Kotlin / Java + MyBatis-Plus/JPA + Flyway) | `./gradlew compileKotlin`, `./gradlew test` |
| `backend-node` | Node.js + TypeScript (NestJS / Express / Fastify / Prisma) | `npm run typecheck`, `npm run build`, `npm test` |
| `web-vue` | Vue 3 + Vite + TypeScript（Web / 管理端） | `npm run build` |
| `web-react` | React / Next.js + TypeScript | `npx tsc --noEmit`, `npm run build` |
| `miniapp` | 微信小程序原生 / UniApp / Taro | `npm run build:mp-weixin` |
| `mobile-flutter` | Flutter + Dart (GetX / Riverpod / BLoC) | `flutter analyze`, `flutter test` |
| `mobile-android-compose` | Android 原生 Kotlin + Jetpack Compose | `./gradlew :app:compileDebugKotlin`, `./gradlew :app:testDebugUnitTest` |
| `mobile-ios` | iOS 原生 Swift + SwiftUI / UIKit | `xcodebuild ...`（按项目 Scheme 配置） |
| `generic` | 通用兜底端（Go / Python / Rust / 鸿蒙 / Infra 快速扩展） | 按项目配置 |

---

## 日常闭环命令速查

```bash
vibe packs                                                # 查看全部垂直端能力包
vibe doctor                                               # 体检工作区结构与规则行预算
vibe new order-export --size M --domains backend,admin    # 按 S/M/L 分级建变更包
vibe status                                               # 查看进行中变更、熔断计数与验收就绪度
vibe context 20261207-order-export                        # 输出跨工具最小上下文清单 + 接力口令
vibe diff-check 20261207-order-export [--base main]       # 核验改动边界 / 禁改区 / 高风险路径
vibe verify 20261207-order-export --run                   # 自动执行各端校验命令并输出证据摘要
vibe archive 20261207-order-export                        # 过门禁后回写活规格 & 契约快照并归档
vibe sync-packs                                           # 同步最新验收清单基线（保留项目定制条款）
```

---

## 6 个全局通用 Skill（`skills/`）

| Skill | 作用 |
| :--- | :--- |
| `vibe-bootstrap` | 任意新老项目一键接入：探测端栈 → `vibe init` → 架构测绘与项目红线提炼 |
| `workflow-grill` | 决策树拷问逼出模糊点、Given/When/Then 验收标准、分级与 `glossary`/`ADR` |
| `workflow-slice` | 跨端契约冻结 + 复用既有模块清单 + 垂直切片 + `Allowed Scope`/`Do-Not-Touch` |
| `workflow-handoff` | 跨 AI 工具无缝交接：刷新/恢复 `handoff.md`（必含已尝试失败路径） |
| `workflow-debug-breaker` | 连续 2 轮无进展强制熔断：三证据推导根因，严禁盲猜或全盘重写 |
| `workflow-close-retro` | 三段验收门禁 + `diff-check` + `archive` 活规格合并 + 5 分钟复盘反哺 |

---

## 仓库目录结构

```text
vibe-workflow-kit/
├── bin/vibe               # 零依赖 Node ESM 本地 CLI
├── install.sh             # 本机全局软链安装/卸载脚本
├── package.json           # 零依赖包元信息（支持未来 npm link / 发布）
├── skills/                # 6 个跨工具通用 Skill
├── domain-packs/          # 9 套主流技术栈垂直端能力包
└── templates/             # 根总宪章、跨工具 5 行指针、S/M/L 变更 7 件套模板
```
