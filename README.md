# vibe-workflow-kit

> **零外部 CLI 依赖 · 纯 Markdown + 本地脚本 · 跨 AI 工具无缝接力 · 两层可组合垂直架构（`v1.2.0`）**

将自由对话式 Vibe Coding 升级为模拟真实研发流转的完整闭环：
**需求拷问分级（Grill） → 跨端契约与口径冻结（Integrate） → 垂直切片与边界计划（Slice） → 分端受控实现与交接（Apply / Handoff） → 只读审计独立复核与两轮熔断（Audit / Breaker） → 硬验收归档与复盘反哺（Close / Retro）**。

---

## 核心架构：两层可组合垂直体系（零重复 + 按需挂载）

```text
vibe-workflow-kit/
├── bin/vibe               # 零依赖 Node ESM 本地 CLI（无需 npm install）
├── install.sh             # 一键全局软链安装/卸载脚本
├── skills/                # 8 个跨 AI 工具通用主干 Skill
├── capabilities/          # 【第一层】9 张跨端公共垂直能力卡（改一处多端生效，按需挂载不撑爆上下文）
│   ├── server-database.md        # 数据库设计指南 + 软删 + 注释 + Expand-Only 迁移 + SQL 防坑
│   ├── server-redis.md           # Redis 命名空间 + TTL/雪崩/穿透/击穿 + Lua 分布式锁 + 双层幂等
│   ├── server-api-security.md    # 强类型契约 + BOLA/多租户隔离 + 外部超时放事务外 + 回调验签
│   ├── server-observability.md   # 两轴日志分级 + TraceID + N+1/GET禁写/selectAll 性能红线
│   ├── server-async-mq.md        # 消费幂等 + 死信告警 + 定时任务分布式锁 + 优雅下线
│   ├── mobile-ui-nav.md          # 单一 UI 底座 + 设计令牌零裸值 + 根栈/Tab 子栈边界
│   ├── mobile-network-offline.md # 全链路强类型 DTO + Single-Flight 401 刷新队列 + 加密存储
│   ├── mobile-release-device.md  # 声明式发布配置 + 外部签名 + 隐私合规 + 真机回归披露
│   └── client-web-quality.md     # 三态交互 + 拦截器日志收敛 + API Host 防串味 + 浏览器验收边界
├── domain-packs/          # 【第二层】9 套端专属垂直包（rules.md 硬红线 + patterns.md 目录树与黄金范例 + verify-checklist.md）
└── templates/             # 根总宪章、跨工具 5 行指针、S/M/L 变更 7 件套模板
```

> **为什么用“宏观红线 + 黄金微范例 (`patterns.md`)”而不是内嵌完整空脚手架工程？**
> 完整空工程 3 个月依赖就腐烂且污染检索；15–30 行的 Few-Shot 黄金代码片段 + 10 行目录树既能让 AI 生成高度统一的代码，又零依赖过期问题。若某栈确需完整 0→1 模板仓，只需在 `domain.yaml` 填写可选外部指针 `starter_template`。

---

## 本机一键全局安装（一次配置，全机所有项目与 AI 工具生效）

```bash
git clone git@github.com:JobView/vibe-workflow-kit.git /Users/leng/work/jobview/vibe-workflow-kit
cd /Users/leng/work/jobview/vibe-workflow-kit
./install.sh
```

`install.sh` 幂等创建软链（修改独立仓即全机即时生效，卸载用 `./install.sh --uninstall`）：
- `~/.local/bin/vibe` → 本仓 `bin/vibe`
- `~/.agents/skills/<skill>` → 本仓 `skills/*`（覆盖 Antigravity / Claude Code）
- `~/.codex/skills/<skill>` → 本仓 `skills/*`（若安装 Codex 自动同步）

---

## 在任意项目中快速接入

```bash
# 对话接入（推荐）：任意 AI 工具打开项目直接说 → "用 vibe-bootstrap 接入 vibe 流程"

# 命令行接入：
vibe init . --auto                   # 个人/团队项目：自动探测各端技术栈并入仓
vibe init . --auto --mode isolated   # 公司存量项目：自动探测并写 .git/info/exclude（零 git 痕迹）
```

---

## 日常开发口令速查表（记住这 8 句够用全年）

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

| Pack ID | 锁定技术栈 | 组合公共能力卡 |
| :--- | :--- | :--- |
| `backend-springboot` | Spring Boot 3 + Kotlin/Java 21 + MyBatis-Plus/JPA + Flyway | `server-database`, `server-redis`, `server-api-security`, `server-observability`, `server-async-mq` |
| `backend-node` | Node.js + TypeScript + NestJS/Fastify/Express + Prisma/Drizzle + Zod | `server-database`, `server-redis`, `server-api-security`, `server-observability`, `server-async-mq` |
| `mobile-android-compose` | Kotlin + Jetpack Compose + Navigation 3 + Coroutines/Flow + Retrofit | `mobile-ui-nav`, `mobile-network-offline`, `mobile-release-device` |
| `mobile-flutter` | Flutter + Dart + **Riverpod + Freezed** + GoRouter + Dio | `mobile-ui-nav`, `mobile-network-offline`, `mobile-release-device` |
| `mobile-ios` | Swift + SwiftUI/UIKit + async/await + Codable | `mobile-ui-nav`, `mobile-network-offline`, `mobile-release-device` |
| `web-vue` | Vue 3 + Vite + TypeScript + Pinia + Element Plus | `client-web-quality` |
| `web-react` | React / Next.js + TypeScript + TanStack Query | `client-web-quality` |
| `miniapp` | 微信小程序原生 / UniApp / Taro | `client-web-quality` |
| `generic` | 通用兜底端（Go / Python / Rust / 鸿蒙 / Infra 快速扩展） | 按需配置 |

---

## 常用 CLI 命令速查

```bash
vibe packs                                                              # 查看全部 9 套垂直端包与组合能力
vibe caps                                                               # 查看全部 9 张公共垂直能力卡
vibe doctor                                                             # 体检工作区结构、规则行预算与能力卡引用
vibe new order-export --size M --domains backend,admin                  # 按 S/M/L 分级建变更包
vibe status                                                             # 查看进行中变更、熔断计数与验收就绪度
vibe context 20261207-order-export                                      # 输出最小上下文清单（含可用能力卡提示）
vibe context 20261207-order-export --cap server-database,server-redis   # 按需挂载数据库/Redis 能力卡
vibe context 20261207-order-export --patterns                           # 新起模块时附带本端目录树与黄金范例
vibe diff-check 20261207-order-export [--base main]                     # 核验改动边界 / 禁改区 / 高危路径
vibe verify 20261207-order-export --run                                 # 自动执行各端校验命令并输出证据摘要
vibe archive 20261207-order-export                                      # 过门禁后回写活规格 & 契约快照并归档
vibe sync-packs [--force]                                               # 同步最新验收清单与黄金范例（保留项目定制）
```
