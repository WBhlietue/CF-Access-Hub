# CF Access Hub Manager

用一个面板管理 Cloudflare Access 应用、策略和团队角色。

[English](README.md) | **中文**

[![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers-F38020?logo=cloudflare&logoColor=white)](https://workers.cloudflare.com/)
[![Astro](https://img.shields.io/badge/Astro-7-BC52EE?logo=astro&logoColor=white)](https://astro.build/)
[![D1](https://img.shields.io/badge/Database-Cloudflare%20D1-F38020?logo=cloudflare&logoColor=white)](https://developers.cloudflare.com/d1/)
[![Node](https://img.shields.io/badge/node-%3E%3D22.12.0-339933?logo=node.js&logoColor=white)](package.json)

CF Access Hub Manager 是一个自托管管理面板，适合在 Cloudflare Workers 上运行内部工具的团队。它通过 Cloudflare API 创建和修改 Access 应用、策略、受保护路径和邮箱白名单；项目、角色和成员关系存在 D1 里。其他 Worker 可以通过 Service Binding 询问面板：当前登录用户在这个项目里能做什么。

面板本身也受一个 Access 应用保护。它管理自己。

## 它做什么

- 连接项目时，自动创建 Access 应用和默认策略。
- 成员变化时，同步受保护路径和 Access 白名单。
- 用户、项目、角色和成员关系存入 Cloudflare D1。
- 通过 Service Binding 向其他 Worker 提供 `GetPermissions(jwt, projectID)`。

## 工作方式

```text
浏览器 ──▶ Cloudflare Access ──▶ 业务 Worker ──▶ Service Binding ──▶ 本面板
                                                                    ├─ Cloudflare API
                                                                    └─ D1
```

Access 相关的数据只存在 Cloudflare 侧，面板实时读写，不保存本地副本。项目角色和成员关系存在 D1。两边通过 `Project.appID` 和 `Project.aud` 关联。

## 快速开始

**前置要求**

- Node.js >= 22.12.0
- 已启用 Zero Trust 的 Cloudflare 账号
- 有 Workers 和 Access（Apps and Policies）编辑权限的 API Token

**1. 安装**

```bash
git clone <your-repo-url>
cd cfaccess
npm install
```

**2. 配置环境变量**

```bash
cp .env.example .env
```

填写 `.env`，字段说明见[环境变量](#环境变量)。

**3. 准备 Cloudflare**

如果 D1 数据库还不存在，先创建一次：

```bash
npm run db
```

把返回的 `database_id` 填到 `wrangler.jsonc` 的 `d1_databases[0]`。

确认 Worker 名称和面板自己的项目 ID 一致：

```jsonc
{
  "name": "cf-access-hub-manager",
  "vars": {
    "PROJECT_ID": "cf-access-hub-manager"
  }
}
```

**4. 初始化一次**

```bash
npm run init
```

它会部署 Worker、执行远程迁移、创建面板的 Access 应用，并写入超级管理员。只运行一次。

> `SUPER_ADMIN_EMAIL` 会成为唯一的超级管理员。之后不能在面板里转让或新增，运行 `init` 前先确认。

**5. 后续部署**

```bash
npm run deploy
```

**自定义域名：** Access 默认只覆盖 `*.workers.dev` 域名。先用 `workers.dev` 地址打开面板，在项目的 **Paths** 页面添加自定义域名，然后再通过自定义域名访问。

## 环境变量

`.env`（参考 [.env.example](.env.example)）：

| 变量 | 必填 | 说明 |
| --- | --- | --- |
| `ACCOUNT_ID` | 是 | Cloudflare 账号 ID |
| `API_TOKEN` | 是 | 有 Workers 和 Access 应用/策略编辑权限的 API Token |
| `SUPER_ADMIN_EMAIL` | 是 | 超级管理员邮箱，`init` 时写入，并加入面板 Access 策略。之后不能转让 |
| `SUPER_ADMIN_NAME` | 是 | 超级管理员显示名 |
| `TEAM_DOMAIN` | 是 | Zero Trust 团队域名，只填主机名（例如 `team.cloudflareaccess.com`） |

`npm run deploy` 会通过 `wrangler deploy --secrets-file .env` 注入这些变量，不需要写进 `wrangler.jsonc`。

## 常用命令

| 命令 | 作用 |
| --- | --- |
| `npm run dev` | 启动 Astro 开发服务器 |
| `npm run build` | 构建到 `dist/` |
| `npm run local` | 构建后用 `wrangler dev` 运行 |
| `npm run deploy` | 构建并部署到 Cloudflare |
| `npm run init` | 一次性初始化：部署、修正迁移配置、远程迁移、创建面板应用和超级管理员 |
| `npm run db` | 创建名为 `admins` 的 D1 数据库 |
| `npm run db:migrate:local` | 应用本地迁移 |
| `npm run db:migrate:remote` | 应用远程迁移 |
| `npm run generate-types` | 重新生成 Worker 环境类型 |

## 调用权限接口

在调用方的 `wrangler.jsonc` 里添加 Service Binding：

```jsonc
{
  "services": [
    {
      "binding": "ACCESS",
      "service": "cf-access-hub-manager",
      "entrypoint": "ServiceBinding"
    }
  ]
}
```

然后在受保护的 Worker 里调用：

```js
import { env } from "cloudflare:workers";

const jwt = request.headers.get("Cf-Access-Jwt-Assertion") ?? "";
const result = await env.ACCESS.GetPermissions(jwt, "my-protected-worker");

if (!result.success) {
  return new Response("Unauthorized", { status: 401 });
}

const { roleName, permission, username, email } = result.data;
```

成功时：

```json
{
  "success": true,
  "data": {
    "roleName": "videomanager",
    "permission": "vid:write",
    "username": "Jane Doe",
    "email": "jane@example.com"
  }
}
```

失败时：

```json
{ "success": false, "data": "nopermission" }
```

`permission` 的内容由业务项目自己决定：`vid:write`、`001001`、`rwx--` 都可以，面板只负责保存和原样返回。面板自己的写操作要求权限为 `*` 或 `write`。超级管理员固定返回 `roleName: "Super Admin"` 和 `permission: "*"`。

## 数据模型

完整表结构见 [`migrations/0001_tables.sql`](migrations/0001_tables.sql)。

| 表 | 存什么 | 说明 |
| --- | --- | --- |
| `Users` | 姓名、邮箱、超级管理员标记 | 邮箱是主键 |
| `Project` | 项目 ID、名称、描述、`appID`、`aud` | `appID` 和 `aud` 指向 Access 应用 |
| `ProjectRoles` | 角色名和权限内容 | 归属于单个项目 |
| `ProjectsMember` | 用户、角色、项目 | 一个用户在一个项目里只有一个角色 |

## 开发

```bash
npm run dev                 # Astro 开发服务器
npm run db:migrate:local    # 应用本地迁移
npm run local               # 构建 + wrangler dev
```

几条约定：

- 优先用 `.astro` 组件和原生 HTML（`dialog`、`details`、`commandfor`），少写自定义 JS 控件。
- 只有 Astro frontmatter 和 `.ts` 文件写 TypeScript，业务逻辑用纯 JavaScript。
- Cloudflare API 调用放在 `src/lib/Cloudflare/`，数据库访问统一走 `ExecuteQuery`。

完整说明见 [CONTRIBUTING.zh-CN.md](CONTRIBUTING.zh-CN.md)。

## 已知限制

- Cloudflare API 和 D1 写入不在同一个事务里。失败流程靠补偿操作回滚，仍可能留下部分数据。
- 删除面板自己的项目、最后一个超级管理员，或一个应用的最后一个路径，目前没有保护。
- 没有 Access 变更审计日志。
- `ExecuteQuery` 每次只执行一条语句，删除流程还没有使用 D1 批量事务。

## 贡献

欢迎提 Issue 和 PR。先读 [CONTRIBUTING.zh-CN.md](CONTRIBUTING.zh-CN.md)，并遵守[行为准则](CODE_OF_CONDUCT.zh-CN.md)。

## License

[MIT](LICENSE) © 2026 HakuRan
