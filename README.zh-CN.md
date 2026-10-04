# CF Access Hub Manager · Cloudflare Access 权限管理面板

> 用 Cloudflare API 管理访问控制，用 D1 管理业务权限。

🌐 [English](README.md) | **中文**




[![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers-F38020?logo=cloudflare&logoColor=white)](https://workers.cloudflare.com/)
[![Astro](https://img.shields.io/badge/Astro-7-BC52EE?logo=astro&logoColor=white)](https://astro.build/)
[![D1](https://img.shields.io/badge/Database-Cloudflare%20D1-F38020?logo=cloudflare&logoColor=white)](https://developers.cloudflare.com/d1/)
[![Node](https://img.shields.io/badge/node-%3E%3D22.12.0-339933?logo=node.js&logoColor=white)](package.json)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](CONTRIBUTING.zh-CN.md)

---

## 目录

- [这是什么](#这是什么)
- [为什么需要它](#为什么需要它)
- [核心设计：双轨制](#核心设计双轨制)
- [功能特性](#功能特性)
- [架构总览](#架构总览)
- [技术栈](#技术栈)
- [目录结构](#目录结构)
- [快速开始](#快速开始)
- [环境变量](#环境变量)
- [常用命令](#常用命令)
- [核心概念](#核心概念)
- [数据库结构](#数据库结构)
- [使用流程](#使用流程)
- [Service Binding：权限校验](#service-binding权限校验)
- [权限约定](#权限约定)
- [错误码](#错误码)
- [常见问题](#常见问题)
- [开发指南](#开发指南)
- [已知限制](#已知限制)
- [路线图](#路线图)
- [贡献指南](#贡献指南)
- [License](#license)

---

## 这是什么

**CF Access Hub Manager** 是一个部署在 Cloudflare Workers 上的权限管理面板。它把团队里所有「需要登录才能访问」的项目集中到一个地方管理：

- 通过 **Cloudflare API** 动态创建和调整 Access 应用、策略、受保护路径与邮箱白名单；
- 通过 **Cloudflare D1** 维护自己的一套「项目 — 职务 — 成员」权限体系；
- 通过 **Service Binding** 把「这个人在这条路径上到底是什么角色」告诉其他业务 Worker。

面板本身也由一个 Access 应用保护 —— 它管自己，也用自己，是个自举（bootstrap）系统。

## 为什么需要它

当团队里有十几个内部 Worker / 内部工具时，权限管理通常会变成这样：

- 每上一个新项目，都要手点 Zero Trust 控制台建 App、配 Policy、加邮箱；
- 「谁能进」和「进去之后能做什么」散落在各个项目的代码里，没人说得清；
- 想查「张三现在到底有哪些项目的权限」，只能一个个控制台翻。

本项目把前两件事收敛成一套流程，把第三件事变成一次数据库查询：

| 痛点 | 本项目的做法 |
| --- | --- |
| 建应用、配策略繁琐 | 新建项目时自动创建 Access 应用与默认策略 |
| 成员变更要两边改 | 面板内改成员，同步更新 Access 策略白名单 |
| 权限定义各写各的 | 统一用「职务 + 权限内容」表达，按项目自定义 |
| 业务项目重复实现鉴权 | 统一走 Service Binding 调本平台校验 |

## 核心设计：双轨制

整个系统由两条互相独立、又互相配合的轨道组成。

### 轨道一：访问控制（不落库）

**应用（App）、策略（Policy）、路径（Path）、邮箱成员（Email）全部通过 Cloudflare API 实时读写，数据库不保存副本。**

目的是保持单一数据源：Access 的真相永远只在 Cloudflare 侧，面板不维护可能过期的一致性缓存。

### 轨道二：业务权限（落库）

**项目（Project）、职务（ProjectRoles）、成员关系（ProjectsMember）、用户（Users）存入 Cloudflare D1。**

用来回答「谁在哪个项目里担任什么职务、拥有什么权限」这类 Access 本身无法表达的问题。

### 两者的关系

```
Cloudflare Access  ──▶  能不能进这个应用 / 路径      （访问控制）
本地权限体系        ──▶  进了之后在当前项目能做什么   （业务权限）
```

两者通过 `Project.appID` / `Project.aud` 关联：本地只保存引用和校验所需的 Audience，应用本体始终在 Cloudflare。

## 功能特性

| 模块 | 能力 |
| --- | --- |
| 🗂 **项目管理** | 创建、编辑、删除项目；创建时自动生成对应的 Cloudflare Access 应用 |
| 🛡 **路径管理** | 为项目添加、编辑、删除受 Access 保护的路径 |
| 👥 **成员管理** | 从系统用户中选择成员并授予项目内职务，同步更新 Access 策略邮箱白名单 |
| 🎭 **职务管理** | 每个项目可自定义职务名与权限内容，互不干扰 |
| 🙋 **用户管理** | 维护平台用户的姓名与邮箱；超级管理员由首次初始化决定，不可转让 |
| 📊 **数据概览** | 项目 / 职务 / 用户 / 成员数量统计与项目维度统计 |
| 🔌 **鉴权接口** | 通过 Worker 间 Service Binding 为其他受保护项目提供权限查询 |
| 🚫 **统一错误处理** | 失败信息映射为 HTTP 语义错误码，返回标准 JSON |

## 架构总览

```
                    ① 浏览器访问受保护路径
                             │
                             ▼
              ┌──────────────────────────────┐
              │  Cloudflare Access 认证页     │
              └──────────────┬───────────────┘
                             │ 通过后带上 Cf-Access-Jwt-Assertion
                             ▼
                  ┌────────────────────┐
                  │  业务 Worker        │
                  │（受保护的项目）      │
                  └─────────┬──────────┘
                            │ ② Service Binding RPC：GetPermissions(jwt, projectID)
                            ▼
   ┌─────────────────────────────────────────────────────────────┐
   │  CF Access Hub Manager（本平台，自身亦由 Access 保护）        │
   │                                                             │
   │   middleware.ts ──▶ CheckPermission ──▶ Astro Actions/Pages  │
   └───────┬──────────────────────────────────────────┬──────────┘
           │ ③ Cloudflare API                          │ ④ D1
           ▼                                           ▼
  Access App / Policy / Path / Email         Users / Project
                                             ProjectRoles / ProjectsMember
```

### 权限校验时序

```
业务 Worker                        本平台
    │
    ├─ Cf-Access-Jwt-Assertion ─┐
    ├─ projectID ───────────────┤
    │                           ▼
    │      env.ACCESS.GetPermissions(jwt, projectID)
    │                           │
    │                           ├─ 1. 查 Project.aud（不存在 → NOT_FOUND）
    │                           ├─ 2. 用 TEAM_DOMAIN 的 JWKS 验签 + 校验 iss / aud
    │                           ├─ 3. 取 payload.email → 查 Users
    │                           ├─ 4. 是超级管理员？→ roleName "Super Admin" / "*"
    │                           └─ 5. ProjectsMember ⋈ ProjectRoles 查询职务
    │                           │
    ◀── { success: true, data: { roleName, permission, username, email } } ─┘
    │
    └─ 业务项目自行解释 permission
```

## 技术栈

| 分类 | 选型 |
| --- | --- |
| 运行时 | Cloudflare Workers（`compatibility_date: 2026-09-15`） |
| 框架 | Astro 7（`output: "server"`）+ `@astrojs/cloudflare` |
| 数据 | Cloudflare D1（绑定名 `admins`） |
| 服务端逻辑 | Astro Actions + Middleware |
| 样式 | SCSS（`sass`） |
| 令牌校验 | `jose`（Remote JWKS + `jwtVerify`） |
| Cloudflare API | 官方 `cloudflare` SDK |
| 类型生成 | `wrangler types` |
| 脚本 | Node.js >= 22.12.0 + `tsx` |

## 目录结构

```
cfaccess/
├── src/
│   ├── actions/                 # Astro Actions：Project / Roles / Paths / User / Member
│   ├── components/
│   │   ├── Modals/              # 各业务表单弹窗（项目 / 角色 / 路径 / 成员 / 用户）
│   │   ├── Button.astro         # 基础组件
│   │   ├── Input.astro
│   │   ├── Modal.astro
│   │   └── SideBar.astro
│   ├── layout/                  # 页面布局
│   ├── lib/
│   │   ├── Cloudflare/
│   │   │   ├── access/          # 应用、路径、用户、策略的 API 封装
│   │   │   ├── worker/          # Worker 列表、自定义域名查询
│   │   │   └── Cloudflare.ts    # 客户端初始化
│   │   ├── Database/            # ExecuteQuery、错误格式化
│   │   ├── Projects/ Roles/ Members/ Users/ Paths/ Stats/
│   │   ├── Auth/                # 写权限判断
│   │   ├── CheckPermission.ts   # 权限校验核心
│   │   └── Errors.ts            # 错误码与 HTTP 状态映射
│   ├── pages/
│   │   ├── index.astro          # 概览
│   │   ├── users.astro          # 用户管理
│   │   ├── admins.astro         # 管理员
│   │   └── projects/
│   │       ├── index.astro
│   │       └── [slug]/          # 项目详情：概览 / 角色 / 路径 / 成员
│   ├── sql/                     # 调试用 SQL（select.sql / clear.sql）
│   ├── styles/                  # SCSS：main / card / modal / table
│   ├── middleware.ts            # 全局鉴权与项目校验
│   └── types.ts                 # 类型定义
├── migrations/                  # D1 迁移文件
├── scripts/
│   ├── init.js                  # 一次性初始化脚本
│   └── fix.js                   # 修正 wrangler 迁移路径
├── wrangler.jsonc
└── astro.config.mjs
```

## 快速开始

### 前置要求

- **Node.js** >= 22.12.0
- 一个已启用 **Cloudflare Zero Trust** 的账号
- 一个具备 **Workers** 与 **Access（Apps and Policies）** 编辑权限的 **API Token**
- （可选）用于自定义域名的域名接入

### 部署步骤

#### 1. 获取代码

```bash
git clone <your-repo-url>
cd cfaccess
npm i
```

#### 2. 准备 Cloudflare 侧信息

1. 进入 Cloudflare 后台启用 **Zero Trust Access**，记录 **Team Domain**。
2. 记录 **Account ID**。
3. 创建一个 API Token，授予 Worker 以及 Access 应用 / 策略的写权限。

#### 3. 配置环境变量

```bash
cp .env.example .env
```

将上一步拿到的字段填入 `.env`，并补齐管理员邮箱等信息，详见[环境变量](#环境变量)。

#### 4. 检查命名冲突

执行初始化前，请确保账号下**没有同名 Worker**。若有冲突，请先在 `wrangler.jsonc` 中修改以下两处，二者必须保持一致：

```jsonc
{
  "name": "cf-access-hub-manager",   // ① Worker 名称
  "vars": {
    "PROJECT_ID": "cf-access-hub-manager"  // ② 面板自身的项目 ID
  }
}
```

#### 5. 初始化（仅一次）

```bash
npm run init
```

该命令会依次执行：部署 → 修正迁移配置 → 远端数据库迁移 → 创建面板自身的 Access 应用与超级管理员。

> ⚠️ **`init` 只能执行一次。** 重复执行会重复创建 Access 应用并重跑初始化数据写入。
>
> ⚠️ 此处的 `SUPER_ADMIN_EMAIL` 将成为**唯一的超级管理员**，之后无法通过面板转让或新增，请确认填写无误。

#### 6. 后续部署

```bash
npm run deploy
```

### 可选：绑定自定义域名

1. 部署完成后，在 Worker 后台添加自定义域名。
2. 此时自定义域名还无法访问 —— 因为 Access 尚未覆盖它。
3. 先通过默认的 `*.workers.dev` 域名进入面板。
4. 在对应项目的 **Path** 中添加该自定义域名。
5. 之后即可正常访问自定义域名。

## 环境变量

`.env`（参考 [.env.example](.env.example)）：

| 变量 | 必填 | 说明 |
| --- | --- | --- |
| `ACCOUNT_ID` | ✅ | Cloudflare 账号 ID |
| `API_TOKEN` | ✅ | 具备 Workers 与 Access 应用 / 策略写权限的 API Token |
| `SUPER_ADMIN_EMAIL` | ✅ | 超级管理员邮箱，初始化时写入 `Users.isSuperAdmin`，同时写入面板 Access 应用的默认策略。**唯一，且初始化后不可转让** |
| `SUPER_ADMIN_NAME` | ✅ | 超级管理员显示名 |
| `TEAM_DOMAIN` | ✅ | Zero Trust Team Domain，用于拼接 JWKS 地址校验 JWT |

> `npm run deploy` 通过 `wrangler deploy --secrets-file .env` 注入这些值，因此它们不会出现在 `wrangler.jsonc` 中。

## 常用命令

| 命令 | 说明 |
| --- | --- |
| `npm run dev` | 启动 Astro 本地开发服务器 |
| `npm run build` | 构建产物到 `dist/` |
| `npm run preview` | 预览构建产物 |
| `npm run local` | 构建后用 `wrangler dev` 本地运行（更贴近线上环境） |
| `npm run deploy` | 构建并部署到 Cloudflare，密钥来自 `.env` |
| `npm run init` | 一次性初始化：部署 → 修正配置 → 远端迁移 → 写入初始数据 |
| `npm run db` | 创建 D1 数据库 `admins` |
| `npm run db:show` | 执行 `src/sql/select.sql` 查看当前数据 |
| `npm run db:migrate:local` | 本地执行数据库迁移 |
| `npm run db:migrate:remote` | 远端执行数据库迁移 |
| `npm run generate-types` | 生成 Worker 环境类型（`wrangler types`） |

## 核心概念

| 概念 | 英文 | 说明 |
| --- | --- | --- |
| **用户** | User | 系统中的用户，以邮箱唯一标识 |
| **项目** | Project | 一个 Worker 及其对应的 Access 应用 |
| **路径** | Path | 受 Access 保护的访问路径 |
| **职务** | Role | 访问人员在某个项目中的身份与权限 |
| **成员** | Member | 从系统用户中选择，并在该项目中赋予一个职务 |

一个用户可以在多个项目中担任不同职务，但**在同一个项目里只能有一个职务**。

## 数据库结构

数据库为 Cloudflare D1（绑定名 `admins`），共四张表，迁移文件见 [`migrations/0001_tables.sql`](migrations/0001_tables.sql)。

### Users — 平台用户

| 字段 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| `email` | text | PK, not null | 邮箱，登录与识别的唯一标识 |
| `name` | text | not null | 显示名 |
| `isSuperAdmin` | int | default 0 | 是否超级管理员。仅由首次初始化写入，面板不提供修改入口 |

### Project — 项目

| 字段 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| `projectID` | text | PK, not null | 项目唯一标识，等于对应 Worker 的 `name` |
| `name` | text | not null, unique | 项目名 |
| `appID` | text | not null | 关联的 Cloudflare Access App ID（仅存引用） |
| `description` | text | not null | 项目描述 |
| `aud` | text | not null | Access 应用的 Audience，用于校验 JWT |

### ProjectRoles — 项目内职务

| 字段 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| `roleID` | text | PK, not null | 职务唯一标识 |
| `projectID` | text | not null, FK → Project | 所属项目 |
| `roleName` | text | not null | 职务名 |
| `permissions` | text | not null | 该职务的权限内容 |

约束：`unique(roleID, projectID)`，同时被 `ProjectsMember` 作为复合外键引用。

### ProjectsMember — 项目成员关系

| 字段 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| `userEmail` | text | not null, FK → Users(email) | 用户邮箱 |
| `roleID` | text | not null | 职务 |
| `projectID` | text | not null, FK → Project | 项目 |

约束：`unique(userEmail, projectID)` —— **一个用户在一个项目里只能有一个职务**；复合外键 `(roleID, projectID)` 保证职务必须属于同一个项目。

### 表关系

```
Users ──< ProjectsMember >── Project
                 │
                 └──> ProjectRoles ──> Project
```

- 一个 Project 拥有多个 ProjectRoles。
- 一个 User 可通过 ProjectsMember 加入多个 Project，每个 Project 内只保留一个职务。
- `Project.appID` / `Project.aud` 指向 Cloudflare 侧的 Access 应用，本地不保存应用详情。

## 使用流程

### 控制台方（本项目）

1. **创建 Project** —— 自动在 Cloudflare 创建同名 Access 应用，并写入默认策略。
2. **创建 User** —— 登记需要被授权的人。
3. **创建 Roles** —— 每个职务包含 `roleName` 与 `permissions`，两者都可由你按项目自行定义。
4. **创建 Path** —— 声明这个项目里哪些路径需要保护。
5. **绑定 Member** —— 从用户中选择成员，授予该项目内的一个职务。

之后按同样的方式为其他项目添加 Member、Path 和 Roles 即可。

### 使用方（其他受保护的 Worker 项目）

1. 访问受保护的 Path 时，会先跳出 Access 的验证页面。
2. 从请求头取得 `Cf-Access-Jwt-Assertion`（JWT），连同自己的项目名（`wrangler.jsonc` 中的 `name`），通过 Service Binding 调用 `env.ACCESS.GetPermissions(jwt, projectName)`。
3. 该方法会自行校验 JWT 并取出邮箱，再在后台确认该用户是否拥有此项目的权限；有权限则返回其 `roleName` 与 `permission`。
4. 业务项目自行判断返回的权限信息，也可以直接使用 `roleName`。

## Service Binding：权限校验

本平台通过 **Worker 间 Service Binding** 暴露一个名为 `ServiceBinding` 的 RPC 入口（`src/fetch.ts`），其 `GetPermissions(jwt, projectID)` 方法内部调用 `CheckPermission` 完成验签与查库，返回 `Result`：

```ts
{ success: true, data: { roleName, permission, username, email } }
{ success: false, data: "<message>" }
```

### 调用方配置

在调用方项目的 `wrangler.jsonc` 中声明 Service Binding，并指定入口：

```jsonc
{
  "services": [
    {
      "binding": "ACCESS",
      "service": "cf-access-hub-manager", // 本平台 Worker 的 name
      "entrypoint": "ServiceBinding"
    }
  ]
}
```

### 调用示例

```js
import { env } from "cloudflare:workers";

const jwt = request.headers.get("Cf-Access-Jwt-Assertion") || "";
// projectID 为自己项目名，即 wrangler.jsonc 中的 name
const result = await env.ACCESS.GetPermissions(jwt, "my-protected-worker");

if (!result.success) {
  return new Response("Unauthorized", { status: 401 });
}

const { roleName, permission, username, email } = result.data;

// 简单场景：直接判断 roleName
// 复杂场景：自行解释 permission，如 "vid:write" / "001001" / "rwx--"
if (permission.includes("write")) {
  // ...
}
```

> 完整可运行的调用方示例（含 middleware 与页面）：[cf-access-test](https://github.com/WBhlietue/cf-access-test)。

### 调用签名

| 项目 | 值 |
| --- | --- |
| 入口 | `ServiceBinding` |
| 方法 | `GetPermissions(jwt, projectID)` |
| `jwt` | `Cf-Access-Jwt-Assertion` 请求头的值 |
| `projectID` | 调用方自己的项目名（其 `wrangler.jsonc` 中的 `name`） |

### 响应

成功（`success: true`）：

```json
{
  "success": true,
  "data": {
    "roleName": "videomanager",
    "permission": "vid:write",
    "username": "张三",
    "email": "zhangsan@example.com"
  }
}
```

超级管理员：

```json
{
  "success": true,
  "data": {
    "roleName": "Super Admin",
    "permission": "*",
    "username": "Admin",
    "email": "admin@example.com"
  }
}
```

失败（`success: false`，RPC 没有 HTTP 状态码，`data` 即纯文本信息，对应的错误码见[错误码](#错误码)）：

```json
{ "success": false, "data": "nopermission" }
```

### 校验逻辑

1. 根据 `projectID` 读取该项目的 `aud`；项目不存在则返回 `success: false`，`data` 为 `"project not found"`。
2. 使用 `TEAM_DOMAIN` 的 JWKS 校验 JWT 签名、issuer 与 audience；失败则返回 `success: false`，`data` 为具体校验错误信息。
3. 从 payload 中取出 `email`，确认用户存在。
4. 若用户是超级管理员，直接返回 `roleName = "Super Admin"`、`permission = "*"`。
5. 否则按 `(userEmail, projectID)` 联表查询职务；查不到则返回 `success: false`，`data` 为 `"nopermission"`。

## 权限约定

`roleName` 与 `permission` 是为不同平台预留的扩展字段：

- **项目简单时**，可以直接用 `roleName` 做判断，例如 `roleName === "videomanager"`。
- **项目复杂时**，可以自定义 `permission` 的写法，例如 `001001`、`rwx--`、`read write` 等等。

例如视频平台可以定义：

| roleName | permissions | 含义 |
| --- | --- | --- |
| `videomanager` | `vid:write` | 视频管理者 |
| `reporter` | `v:r` | 只读上报者 |

具体解释与鉴权实现由业务项目自行完成，本平台只负责管理，**不负责具体权限控制**。

> 面板自身的写操作要求当前用户在对应项目中拥有 `permissions` 为 `*` 或 `write` 的职务，判断逻辑见 `src/lib/Auth/CanWritePermission.ts`。

### 超级管理员

超级管理员是**一次性、不可转让**的身份：

- 只有初始化时 `.env` 中配置的 `SUPER_ADMIN_EMAIL` 会被写入为超级管理员（`isSuperAdmin = 1`）；
- 面板不提供任何「设为超级管理员」的入口 —— 新建与编辑用户只涉及姓名与邮箱，不触碰 `isSuperAdmin`；
- 超级管理员账号无法被删除，`RemoveUser` 会直接拒绝；
- 校验时超级管理员不受项目职务限制，直接获得 `roleName = "Super Admin"`、`permission = "*"`。

换言之，超级管理员就是**部署者身份**：谁在初始化时把自己的邮箱填进 `SUPER_ADMIN_EMAIL`，谁就是超级管理员，之后无法通过面板把这个身份转交或复制给其他人。

## 错误码

统一的错误响应格式为 `{ "code": "...", "message": "..." }`，映射规则见 [`src/lib/Errors.ts`](src/lib/Errors.ts)。

| code | HTTP 状态 | 触发场景 |
| --- | --- | --- |
| `FORBIDDEN` | 403 | 无权限（`nopermission`） |
| `UNAUTHORIZED` | 401 | JWT 缺失、过期、签名或声明校验失败 |
| `NOT_FOUND` | 404 | 项目 / 应用 / 策略 / 成员不存在 |
| `CONFLICT` | 409 | 名称重复、仍被引用而无法删除等冲突 |
| `INTERNAL_SERVER_ERROR` | 500 | 其他未归类的错误 |

## 常见问题

<details>
<summary><b>自定义域名绑定后打不开？</b></summary>

这是预期行为。Access 应用默认只覆盖 `*.workers.dev` 域名。请先通过 `workers.dev` 域名进入面板，在项目的 **Path** 中添加自定义域名，之后即可访问。
</details>

<details>
<summary><b>权限校验返回 <code>success: false</code>？</b></summary>

说明 JWT 校验没通过。依次检查：

1. 传入的 jwt 是否确实是 `Cf-Access-Jwt-Assertion` 请求头的值；
2. `TEAM_DOMAIN` 是否与签发该 JWT 的 Access 应用一致；
3. 传入的 JWT 是否属于**调用方自己项目**的应用（audience 必须匹配 `Project.aud`）；
4. 会话是否已过期（默认 `session_duration` 为 15 分钟）。
</details>

<details>
<summary><b>为什么 <code>init</code> 只能执行一次？</b></summary>

它会创建 Access 应用、写入超级管理员并执行迁移。重复执行会造成应用重复创建与数据重复初始化。若确实需要重来，请先在 Zero Trust 控制台删除对应应用，并清理数据库。
</details>

<details>
<summary><b>一个用户能在一个项目里担任两个职务吗？</b></summary>

不能。`ProjectsMember` 上有 `unique(userEmail, projectID)` 约束，一个用户在一个项目中只保留一个职务。如果需要复合权限，请把权限合并写在同一职务的 `permissions` 里。
</details>

<details>
<summary><b><code>permissions</code> 字段该写什么？</b></summary>

随便写，本平台不解释它的格式，只做透传。格式由业务项目自行约定。
</details>

<details>
<summary><b>能把超级管理员转给别人吗？</b></summary>

不能。超级管理员只在初始化时由 `.env` 中的 `SUPER_ADMIN_EMAIL` 写入，面板没有设置或转让入口，超级管理员账号也无法被删除。若确实需要更换，只能直接修改数据库中的 `Users.isSuperAdmin` 字段（不推荐，且属于手工操作）。
</details>

<details>
<summary><b>如何让某人拥有面板的管理权限？</b></summary>

把他在对应项目中的职务 `permissions` 设为 `*` 或 `write`。超级管理员（`isSuperAdmin = 1`）在校验时会直接获得 `*`。
</details>

## 开发指南

### 本地开发

```bash
npm run dev                      # Astro 开发服务器
npm run db:migrate:local         # 本地 D1 迁移
npm run local                    # 构建 + wrangler dev（更接近线上）
```

### 代码约定

- **组件**优先使用 `.astro`，尽量零 JS；用原生 HTML 元素（`details`、`dialog` 等）而不是 `div` + 样式模拟。
- **逻辑**使用纯 JavaScript；只有 Astro frontmatter 与 `.ts` 文件写 TypeScript。
- **云 API** 统一封装在 `src/lib/Cloudflare/`，业务层不直接调用 SDK。
- **数据库访问**统一通过 `ExecuteQuery`。
- **错误**通过 `Fail` / `Unwrap` / `ErrorResponse` 抛出，不要各自返回裸字符串。
- **样式**统一放在 `src/styles/`，使用 SCSS。

### 新增数据库迁移

在 `migrations/` 下按序号新增文件（如 `0002_xxx.sql`），然后：

```bash
npm run db:migrate:local    # 本地验证
npm run db:migrate:remote   # 远端应用
```

## 已知限制

- **跨系统非事务**：Cloudflare API 调用与 D1 写入不在同一事务中，流程依靠补偿回滚，失败时可能残留孤立数据（例如数据库中有行但 Access 应用已删除）。
- **自锁风险**：删除面板自身项目、删除最后一个超级管理员、删除应用的最后一个路径等自锁保护尚未实现。面板 Access 应用若被删除，只能在 Zero Trust 控制台手工重建。
- **无审计日志**：Access 的变更（谁改了哪个应用 / 策略 / 路径）目前没有留痕。
- **单语句执行**：`ExecuteQuery` 每次仅执行一条语句，删除类流程尚未使用 D1 批量事务。

详细待办见 [TODO.md](TODO.md)。

## 路线图

- [ ] **自锁保护** —— 拒绝删除面板自身项目、最后一个超级管理员、应用的最后一条路径
- [ ] **跨系统原子性** —— 补偿失败记录、幂等重试、D1 批量事务
- [ ] **审计日志** —— 记录 Access 侧的每一次变更
- [ ] **数据模型增强** —— `ProjectsMember` 索引、`created_at` / `updated_at`
- [ ] **可观测性** —— 统一错误码（已完成）、未认证响应体收敛、显式 Origin 校验

## 贡献指南

欢迎 Issue 与 PR。开发环境、代码约定与 PR 检查清单见 [CONTRIBUTING.zh-CN.md](CONTRIBUTING.zh-CN.md)。

参与本项目即表示你同意遵守[行为准则](CODE_OF_CONDUCT.zh-CN.md)。

## License

[MIT](LICENSE) © 2026 HakuRan
