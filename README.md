# vibe-workflow-kit

> **零外部 CLI 依赖 · 纯 Markdown + 本地脚本 · 跨 AI 工具无缝接力 · 多端聚合仓库 SDD 工程化闭环套件（v1.1.0）**

将自由对话式 Vibe Coding 升级为模拟真实研发流转的完整闭环：
**需求拷问分级（Grill） → 跨端契约与口径冻结（Integrate） → 垂直切片与边界计划（Slice） → 分端受控实现与交接（Apply / Handoff） → 只读审计独立复核与两轮熔断（Audit / Breaker） → 硬验收归档与复盘反哺（Close / Retro）**。

---

## 核心特性

1. **零外部依赖、永久可维护**：仅需 Node.js 18+ 内置标准库（零 `npm install`），全部规范、模板、Skill 均为纯 Markdown / YAML。
2. **彻底工具无关（Antigravity / Claude Code / Cursor / Codex / Copilot）**：状态全部落盘在文件系统，通过 `vibe context <change-id>` 与 `handoff.md`（必含当前卡点与**已尝试失败路径**）实现 10 秒无缝切换 AI 工具。
3. **按端隔离 + 篇幅硬预算**：根 `AGENTS.md` 严控 `≤ 150` 行、端垂直规则严控 `≤ 120` 行，改哪端才加载哪端，`vibe doctor` 自动巡检防膨胀失忆。
4. **双模式挂载（个人仓 & 公司仓通吃）**：
   - `--mode root`：个人/团队项目直接落地 `openspec/` + `AGENTS.md` + 多工具 5 行指针；
   - `--mode isolated`（默认写入 `.git/info/exclude`）：公司存量项目零污染挂载在 `.vibe/workspace/`，`git status` 保持 **100% 干净**。
5. **垂直深度与多端硬门禁**：
   - **后端**：禁循环 N+1 / GET 禁写 / Expand-Only 迁移 + 注释随迁移 / SQL `NULL` 防坑 / 程序异常 ERROR vs 业务拒绝 WARN 两轴日志；
   - **前端 / 管理端**：构建产物 API Host 防串味校验 / 拦截器日志收敛 / 日常本地构建与显式 `ego-browser` 验收边界分离；
   - **移动端（Android Compose / iOS / Flutter）**：单一 UI 底座 + 设计令牌零裸值 / 根返回栈 vs Tab 子栈硬边界 / 全生命周期强类型 DTO / 真机回归与未验披露；
   - **小程序**：2MB 主包与分包红线 / 10 层页面栈 / 并发 401 登录队列 / 隐私授权降级 / 域名白名单与旧基础库兼容；
   - **多端联调与审计**：契约先行 + 后端先行自测 + 指标不变量等式 + 双窗口兼容 + 有序发布/联动回滚 + L 级只读审计与独立复核。

---

## 本机一键全局安装（一次配置，全机所有项目与 AI 工具生效）

```bash
git clone git@github.com:JobView/vibe-workflow-kit.git /Users/leng/work/jobview/vibe-workflow-kit
cd /Users/leng/work/jobview/vibe-workflow-kit
./install.sh
```

`install.sh` 会幂等地创建软链（以后在本仓库修改脚本或 Skill，全机即时生效）：
- `~/.local/bin/vibe` → 本仓 `bin/vibe`（任意目录直接运行 `vibe`）
- `~/.agents/skills/<skill>` → 本仓 `skills/*`（覆盖 Antigravity、Claude Code 等）
- `~/.codex/skills/<skill>` → 本仓 `skills/*`（若已安装 Codex，自动同步）

卸载软链只需执行：`./install.sh --uninstall`。

---

## 在任意项目中快速接入

### 方式 A：对话式一键接入（无需记参数）
在任意 AI 工具打开项目，直接说：**“用 `vibe-bootstrap` 给这个项目接入 vibe 流程”**。

### 方式 B：命令行一键初始化
```bash
vibe init . --auto                   # 个人/团队项目：自动探测各端技术栈并入仓
vibe init . --auto --mode isolated   # 公司存量项目：自动探测并写 .git/info/exclude（零 git 痕迹）
```

---

## 日常开发口令速查表（记住这 8 句就够用全年）

| 场景 | 直接对任意 AI 说 |
| :--- | :--- |
| 任意新/老项目首次接入 | `用 vibe-bootstrap 接入 vibe 流程` |
| S 级小改动（单端 ≤ 3 文件） | `按 S 级走：帮我改 XXX，先列文件白名单与验收点，改完跑本端校验贴 git diff --stat` |
| M / L 级新需求或存量改造 | `按 workflow-grill 对齐需求：<一句话描述>` |
| 跨 ≥ 2 端协作（冻契约与联调序） | `按 workflow-integrate 冻结契约、确认双窗口兼容并按 4 步联调推进` |
| 拆任务并划改动边界 | `按 workflow-slice 拆垂直切片、列复用清单并划 Allowed Scope / Do-Not-Touch` |
| 切 AI 工具 / 开新会话无缝续跑 | `按 workflow-handoff 刷新快照` / `继续处理 <change-id>` |
| 同一报错连修 2 轮无进展 | `触发 workflow-debug-breaker 两轮熔断，先列三证据推导根因` |
| L 级 / 高风险改动独立审查 | `按 workflow-audit 只读审计本次改动并定级，等我逐项确认后再修` |
| 收口验收、归档活规格与复盘 | `按 workflow-close-retro 跑范围核验、填三段验收单并归档复盘` |

---

## 预置的 9 套垂直端能力包（`domain-packs/`）

| Pack ID | 覆盖技术栈 | 默认自动验证命令 |
| :--- | :--- | :--- |
| `backend-springboot` | Spring Boot (Kotlin / Java + MyBatis-Plus / JPA + Flyway) | `./gradlew compileKotlin`, `./gradlew test` |
| `backend-node` | Node.js + TypeScript (NestJS / Express / Fastify / Prisma) | `npm run typecheck`, `npm run build`, `npm test` |
| `web-vue` | Vue 3 + Vite + TypeScript（Web / 管理端） | `npm run build` |
| `web-react` | React / Next.js + TypeScript | `npx tsc --noEmit`, `npm run build` |
| `miniapp` | 微信小程序原生 / UniApp / Taro | `npm run build:mp-weixin` |
| `mobile-flutter` | Flutter + Dart (GetX / Riverpod / BLoC) | `flutter analyze`, `flutter test` |
| `mobile-android-compose` | Android 原生 Kotlin + Jetpack Compose | `./gradlew :app:compileDebugKotlin`, `./gradlew :app:testDebugUnitTest` |
| `mobile-ios` | iOS 原生 Swift + SwiftUI / UIKit | `xcodebuild ...`（按项目 Scheme 配置） |
| `generic` | 通用兜底端（Go / Python / Rust / 鸿蒙 / Infra 快速扩展） | 按项目配置 |

---

## 8 个全局通用 Skill（`skills/`）

| Skill | 触发时机与职责 |
| :--- | :--- |
| `vibe-bootstrap` | 任意项目一键接入：探测端栈 → `vibe init` → 架构测绘与项目红线提炼 |
| `workflow-grill` | 决策树拷问逼出模糊点、Given/When/Then 验收标准、分级与 `glossary`/`ADR` |
| `workflow-integrate` | 跨 ≥ 2 端协作：强类型契约 + 后端先行自测 + 指标不变量 + 双窗口兼容 + 发布与联动回滚 |
| `workflow-slice` | 复用既有模块清单 + 端到端垂直切片 + `Allowed Scope`/`Do-Not-Touch` + 公共模块审批 |
| `workflow-handoff` | 跨 AI 工具无缝交接：刷新/恢复 `handoff.md`（必含已尝试失败路径） |
| `workflow-debug-breaker` | 连续 2 轮无进展强制熔断：三证据推导根因，严禁盲猜或全盘重写 |
| `workflow-audit` | L 级 / 高风险改动：只读审计 + AI 八大防雷 + P0/P1/P2 定级 + 逐项 `FIX` + 独立复核 |
| `workflow-close-retro` | 三段验收门禁 + `diff-check` + `archive` 活规格合并 + 5 分钟复盘反哺 |

---

## 日常 CLI 命令速查

```bash
vibe packs                                                # 查看全部垂直端能力包
vibe doctor                                               # 体检工作区结构与规则行预算
vibe new order-export --size M --domains backend,admin    # 按 S/M/L 分级建变更包
vibe status                                               # 查看进行中变更、熔断计数与验收就绪度
vibe context 20261207-order-export                        # 输出跨工具最小上下文清单 + 接力口令
vibe diff-check 20261207-order-export [--base main]       # 核验改动边界 / 禁改区 / 高危路径
vibe verify 20261207-order-export --run                   # 自动执行各端校验命令并输出证据摘要
vibe archive 20261207-order-export                        # 过门禁后回写活规格 & 契约快照并归档
vibe sync-packs [--force]                                 # 同步最新验收清单基线（保留项目定制条款）
```
