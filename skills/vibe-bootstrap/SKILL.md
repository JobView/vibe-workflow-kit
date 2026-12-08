---
name: vibe-bootstrap
description: 为任意新老项目一键接入 Vibe Coding 工程化工作流。当用户说“接入 vibe 流程 / 初始化 vibe 工作流 / 用 vibe 接管这个项目”时触发：自动识别项目多端技术栈、选择合适的挂载模式（root 入仓或 isolated 无痕隔离）、执行 vibe init，并完成初始架构测绘与各端定制红线提炼。
---

# Vibe Bootstrap — 任意项目一键接入工程化闭环

## 何时使用
- 打开一个新项目或存量老项目（单仓 Monorepo 或多仓聚合父目录），希望快速装配统一的 Vibe Coding 流程与分端规范。

## 执行步骤

### 第 1 步：确认挂载模式（先判断再动手）
- **个人 / 团队正式项目**（允许提交 `openspec/` 与根 `AGENTS.md`）→ 使用 `--mode root`；
- **公司存量项目 / 不允许改动仓库文件** → 使用 `--mode isolated`（自动写入 `.git/info/exclude`，`git status` 零痕迹）。
- 若不确定属于哪类，先用一句话向用户确认挂载模式。

### 第 2 步：运行 `vibe init` 自动探测并初始化
先检查全局 `vibe` 命令可用（`vibe --version`），再在项目根目录运行：
```bash
# 个人项目入仓模式（自动嗅探各端技术栈，并把 9 个 workflow-* 拷贝到 .agents/skills/）
vibe init . --auto --mode root

# 公司存量项目无痕隔离模式（自动将 9 个 workflow-* 实体拷贝到 .agents/skills/ 并写入 .git/info/exclude，零 Git 痕迹且全 IDE 可识别）
vibe init . --auto --mode isolated
```
- 后续可用 `vibe update` 一键升级套件并同步当前项目，或用 `vibe skills copy|link|unlink|status` 随时切换挂载方式（仅对本项目生效，不污染其他无关窗口）。
- 如果自动嗅探漏掉或命名不符合习惯（如项目有特殊目录结构），改用显式 `--domains <alias:pack:path>,... --force` 修正。

### 第 3 步：存量测绘与规则瘦身（只做高价值提炼，严禁照抄流水账）
1. 扫一遍项目现有 README、构建配置文件及既有规范文件（如有）。
2. 补齐 `project-map.md` 的核心业务一句话、锁定技术栈真实版本号、认证透传方式与高风险公共区域（严控 **≤ 120 行**）。
3. 补齐 `glossary.md` 中 3–8 个最容易混淆的核心领域术语。
4. 为每个注册端更新 `domains/<alias>/domain.yaml` 中的真实 `verify_commands`（确保本地可直接运行），并将该项目专属红线精炼写入 `domains/<alias>/rules.md` 末尾「项目定制条款」一节（严控 **≤ 120 行**）。

### 第 4 步：体检收口
运行 `vibe doctor`，确认 `0 error(s), 0 warning(s)` 后向用户汇报：
- 已挂载模式与识别到的端列表；
- 后续常用起手命令：`vibe new <slug> --type feat|fix|perf|refactor|hotfix|spike --domains ...`（日常也可直接口头描述需求，由 AI 自动定性并执行 `vibe` 命令）；
- 可选安装无痕本地提交兜底钩子：`vibe hook install`（写入 `.git/hooks/pre-commit`，零仓库污染，防误提交密钥）。
