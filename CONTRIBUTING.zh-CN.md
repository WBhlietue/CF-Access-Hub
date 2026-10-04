# 为 CF Access Hub Manager 贡献代码

🌐 [English](CONTRIBUTING.md) | **中文**

感谢你愿意花时间参与贡献！本文档说明本仓库的开发环境、代码约定，以及一个合格的 Pull Request 应该长什么样。

参与本项目即表示你同意遵守[行为准则](CODE_OF_CONDUCT.zh-CN.md)。

## 目录

- [参与方式](#参与方式)
- [开发环境](#开发环境)
- [代码约定](#代码约定)
- [分支与提交约定](#分支与提交约定)
- [数据库迁移](#数据库迁移)
- [PR 检查清单](#pr-检查清单)
- [报告安全问题](#报告安全问题)

## 参与方式

- **报告 Bug** —— 提 Issue，附上复现步骤、期望行为与实际行为，以及你的环境信息。
- **提出新功能** —— 先描述使用场景和它要解决的问题，再谈实现方案。
- **完善文档** —— README 或本文档的修正永远欢迎。
- **提交代码** —— PR 请保持单一主题。

> 本项目规模不大且风格明确。对于非平凡改动，请先开 Issue 对齐方向，再动手写代码。

### 报告 Bug

请尽量包含：

1. 你做了什么（确切的命令或界面操作）；
2. 你期望发生什么；
3. 实际发生了什么（报错信息、JSON 响应里的 `code`、日志）；
4. 你的 Node 版本，以及是在本地运行还是访问已部署的 Worker。

**切勿粘贴敏感信息** —— 不要贴 `API_TOKEN`、JWT 或完整的 `.env` 内容。

## 开发环境

### 环境要求

- Node.js >= 22.12.0
- 一个已启用 Zero Trust 的 Cloudflare 账号（只有涉及 Cloudflare API 的流程才需要）

### 步骤

```bash
git clone <your-repo-url>
cd cfaccess
npm i
cp .env.example .env      # 填入你自己的值
npm run db:migrate:local  # 准备本地 D1 数据库
npm run dev               # 启动 Astro 开发服务器
```

想要更接近线上的运行环境，可以使用：

```bash
npm run local             # 构建 + wrangler dev
```

提交 PR 前，请确认构建通过：

```bash
npm run build
```

## 代码约定

### 语言与类型

- 业务逻辑使用**纯 JavaScript**。
- 只有 Astro frontmatter（`---` 之间）和 `.ts` 文件才写 TypeScript。
- TypeScript 中不要造抽象：能用简单类型就用简单类型，不要发明 interface、type alias 或泛型。

### 前端

- 优先使用 `.astro` 组件。
- 使用**原生 HTML** 元素与能力（`details`、`dialog`、表单校验），不要用 `div` + 样式 + JS 去模拟。
- 尽量少写 JavaScript，能零 JS 就零 JS。
- 单个客户端 script 控制在 300 行以内，超出时重新考虑组件拆分。

### 结构

| 关注点 | 放在哪里 |
| --- | --- |
| Cloudflare API 调用 | `src/lib/Cloudflare/`（业务代码不得直接调用 SDK） |
| 数据库访问 | 只通过 `ExecuteQuery` |
| 业务逻辑 | `src/lib/<Domain>/` |
| 服务端变更 | `src/actions/` |
| 错误 | 通过 `src/lib/Errors.ts` 的 `Fail` / `Unwrap` / `ErrorResponse` 抛出 |
| 样式 | `src/styles/`（SCSS） |
| 页面 | `src/pages/` |

所有面向用户的失败都必须经过错误处理辅助函数，以保证映射到正确的 HTTP 状态码。不要在路由里直接返回裸字符串。

### 注释

代码保持简短、自解释，避免写只是复述代码的注释。

## 分支与提交约定

分支名：

```
feat/<简短描述>
fix/<简短描述>
docs/<简短描述>
```

提交信息使用同样前缀，例如：

```
feat: 拒绝删除面板自身的项目
fix: 策略更新失败时回滚成员记录
docs: 补充超级管理员规则说明
```

保持提交原子化：一个提交只做一件逻辑上的事。

## 数据库迁移

**不要修改已经应用过的迁移文件**，新增一个带序号的文件：

```
migrations/0002_add_created_at.sql
```

然后验证并应用：

```bash
npm run db:migrate:local    # 本地
npm run db:migrate:remote   # 远端（确定要应用到线上时再用）
```

任何改动表结构的 PR 都必须附带对应的迁移文件。

## PR 检查清单

- [ ] 改动聚焦单一主题，并说明了动机。
- [ ] `npm run build` 通过。
- [ ] 表结构变更附带迁移文件。
- [ ] 行为变化时同步更新文档（README / 本文档）。
- [ ] diff 中不含任何密钥、令牌或真实邮箱。

## 报告安全问题

发现安全问题时，请**不要**开公开 Issue，而是私下联系维护者，并附上问题描述、复现步骤与潜在影响。我们会尽快回复确认。联系方式 **WBhlietue@gmail.com**

---

再次感谢你的贡献！
