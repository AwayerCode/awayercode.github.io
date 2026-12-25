---
title: "Andon"
description: "基于 GitHub 的无状态 Data 规则与多角色协作 CLI，用代码守住状态、范围与合并边界。"
publishDate: 2026-12-25
isFeatured: true
---

<video controls muted playsinline preload="metadata" poster="/videos/andon-poster.jpg">
  <source src="/videos/andon.mp4" type="video/mp4" />
</video>

`Andon` 是一个用 Go 编写的无状态 GitHub Data 规则与多角色协作 CLI，用来守住多角色 Agent 与人类工程师在同一仓库协作时的确定性边界。

它不在本地保存任务状态、缓存或锁文件，只依赖 `git` 和 `gh`。GitHub 上的 Issues、PRs、Reviews、Comments 与 CI 结果就是唯一的持久化事实仓库（Data），人和 Agent 面向同一份数据协作。

## 解决的问题

多 Agent 并行改代码时，真正容易出问题的通常不是单次代码生成，而是缺少硬边界。

- 本地状态文件和远端仓库脱节，重启或换机后进度丢失
- 多个执行角色同时改同一片文件，互相覆盖、冲突不断
- Agent 跳过评审或用原始命令直接合并，质量门禁形同虚设
- 反复返工却没人拦住，Token 和时间消耗在死循环里

`Andon` 遵循 [模型越强越需要 Harness](/blog/stronger-models-need-harness/) 的思路。它不预先写死重流程，也不替模型包办步骤，而是把状态规则、权限边界和合入门禁写成可执行代码，让无状态角色实例围绕 Data 状态彼此解耦地认领、交付与回写。

## 核心模型

### Data

每条 Issue 通过正交标签表达阶段与执行状态。阶段分为 `task::design`、`task::implement`、`task::verify`，执行状态分为 `status::todo`、`status::in-progress`、`status::block`、`status::done`。配套返工次数上限（`reworkLimit`）、YAML 契约校验、`scope` 改动范围核对，以及硬合入门禁（当前 `HEAD` 审查通过、CI 全绿且无冲突）。

### Team

通过 `andon auto` 按 Data 状态拉起并管理单机各角色并发数，自动拦截 `Implement` 角色之间的 `scope` 重叠。进程重启时自动修复孤儿 `status::in-progress` 任务，并清理已关闭任务遗留的 worktree。内置只读看板（`andon board`）与双页签终端界面（`Tasks | Agents`）。

### Agent

每个 Agent 以明确注入的 `ANDON_ROLE`（`design`、`implement` 或 `verify`）执行单一职责，单角色也可通过 `andon loop <role>` 无头循环认领就绪任务。配套 `andon hook pre-tool-use` 作为前置钩子，按角色拦截越权操作与绕过门禁的原始 `gh` 调用。

## 常用能力

- `andon init`、`andon setup`、`andon doctor` 与 `andon clear` 负责仓库接入与诊断，配置全部留在仓库本地（`andon.yaml` 与 `.agents/hooks.json`），不污染全局环境
- `andon auto` 按 Data 状态运行单机多角色协作，`andon loop <role>` 负责单角色无头循环认领
- `andon issue` 与 `andon pr` 统一校验任务字段、文件范围和合并条件，全部写命令支持 `--dry-run`
- `andon worktree setup` 通过写时复制把依赖目录同步进子 worktree，降低并行隔离的启动开销

## 当前状态

目前在个人真实工程项目中持续迭代，暂未公开仓库。待规则与长任务边界进一步收敛后开源发布。
