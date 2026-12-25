---
title: "Poka"
description: "面向软件工程 Method 的无状态校验 CLI，只消费标准文件，用代码门禁守住设计与实现边界。"
publishDate: 2026-12-24
isFeatured: true
---

![Poka](./cover.jpg)

`Poka` 是一个用 Go 编写的无状态软件工程校验 CLI。它只做确定性的格式检查、架构边界核对与离线可视化，不生成业务内容，也不持有任何运行状态。

所有输入都采用通用标准文件，包括 Markdown、YAML、Prisma / SQL、OpenAPI 与 HTML。即使以后从仓库里移走 `Poka`，剩下的文档、设计规格和业务代码依然独立可读，不会被私有格式绑定。

## 解决的问题

在 AI 参与写代码的仓库里，文档和代码很容易在几轮迭代后各走各路。

- 架构文档画了一套分层，实际代码早已跨层乱引用
- OpenAPI 定义的接口和后端真实路由悄悄漂移
- 发布前的版本号、变更日志和产物校验全靠人工记忆
- 每次靠 LLM 重新通读全仓做审查，既慢又不稳定

正如在 [关于 RAG 与数据边界的讨论](/blog/why-rag-fails-without-data-layer/) 中提到的，凡是能明确写出规则的检查，都应该交给稳定、秒级、可复现的确定性 CLI 来做。

## 四阶段解耦校验

四个阶段完全独立，仓库可以按需启用其中任意一项，也可以通过 `poka check` 自动发现并汇总执行，输出统一退出码与 JSON 报告。

### 业务模型

`poka model check` 负责检查 `business-model.md` 的标题结构、空章节、本地断链以及可选的禁词和篇幅约束，不介入语义判断。

### 系统设计

`poka design check` 严格校验 `architecture.yaml`、Prisma / SQL Schema 与 OpenAPI 3.x，支持整仓或单文件独立检查。`poka design render` 可将设计规格渲染成单文件离线的多标签交互 HTML 视图，方便人和团队直接评审架构。

### 实现核对

`poka verify` 以设计文件为唯一真源，自动核对仓库实际目录边界、跨语言分层禁止导入（支持 TS/JS、Go、Python、Rust）、通用正则约束以及 OpenAPI 路由覆盖率。

### 发布交付

`poka release check` 校验 `release.yaml` 的 SemVer 版本号、CHANGELOG 条目、必需产物及 SHA-256，并支持叠加干净 Git 状态与 Tag 检查。

## 设计原则

`Poka` 打包为静态单二进制，不需要后台常驻服务，也不发明专有 DSL。它同时面向人与 Agent 设计，既能输出可读诊断和离线架构视图，也能通过 `--json` 和确定退出码直接接入 CI 或 Agent 循环。

它和 [Andon](/projects/andon/) 的分工很清晰。`Andon` 负责 GitHub Data 规则、角色边界与合并门禁，`Poka` 负责仓库内部从设计规格到代码与发布的一致性核对。

## 当前状态

目前在真实项目仓库中持续使用并按需打磨规则，暂未公开仓库。待核心规则与跨语言检查进一步稳定后开源发布。
