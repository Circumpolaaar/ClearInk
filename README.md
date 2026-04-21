# ClearInk

ClearInk 是一个面向小说创作流程的自动生成器首版项目，包含后端 API 与前端创作工作台。

- 后端：Fastify + Prisma + SQLite
- 前端：React + Vite
- 领域能力：项目、章节、版本、Skill、记忆、生成任务、一致性检查、记忆压缩
- 生成能力：支持 mock / OpenAI / Azure OpenAI，多 provider 可切换

## 功能特性

- 项目与章节管理：支持创建、更新、删除与列表查询
- 章节版本管理：支持版本化内容存储与读取
- 技能系统：支持 Skill 创建、绑定与删除
- 记忆系统：支持项目记忆写入、删除、压缩
- 生成任务：支持生成任务提交、结果查询、LLM 调用审计
- 一致性检查：支持章节内容一致性检查
- 可靠回退：真实模型不可用时可按配置回退到 mock

## 技术栈

- Runtime: Node.js + TypeScript
- API: Fastify
- Database: Prisma + SQLite
- Web: React + Vite
- Test: Vitest（API）

## 目录结构

```text
.
├─ apps/
│  ├─ api/   # 后端 API 与 Prisma 数据模型
│  └─ web/   # 前端创作工作台
├─ DESIGN.md
├─ novel-generator-requirements.md
└─ README.md
```

## 环境要求

- Node.js 20+
- npm 10+

## 快速开始

### 1. 安装依赖

```bash
npm install
```

### 2. 配置环境变量（API）

Windows PowerShell:

```powershell
cd apps/api
copy .env.example .env
cd ../..
```

macOS / Linux:

```bash
cd apps/api
cp .env.example .env
cd ../..
```

### 3. 初始化数据库（API）

```bash
cd apps/api
npm run prisma:generate
npm run prisma:migrate
npm run prisma:migrate:deploy
cd ../..
```

说明：

- `prisma:migrate` 使用 `prisma db push`，适合本地快速对齐 schema。
- `prisma:migrate:deploy` 按 migrations 初始化或升级数据库，适合新环境与标准化部署。
- 若数据库已存在但未纳入 migration 历史，需要先做 baseline，再执行 deploy。

若本地 `dev.db` 曾由 `prisma db push` 初始化，可执行：

```bash
cd apps/api
npx prisma migrate resolve --applied 20260420110000_init
npx prisma migrate resolve --applied 20260420114500_llm_audit
npx prisma migrate resolve --applied 20260421113000_memory_name
npm run prisma:migrate:deploy
cd ../..
```

### 4. 启动开发服务

启动 API：

```bash
npm run dev
```

启动前端（新终端）：

```bash
npm run dev:web
```

- API: http://localhost:3000
- Web: http://localhost:5173

## 常用命令

在仓库根目录执行：

```bash
npm run dev       # 启动 API 开发服务
npm run dev:web   # 启动 Web 开发服务
npm run test      # 运行 API 测试
npm run check     # TypeScript 类型检查（API + Web）
npm run build     # 构建 API + Web
```

## 配置说明（LLM）

API 通过环境变量切换生成 provider：

- `LLM_PROVIDER=mock`：始终使用本地 mock 生成
- `LLM_PROVIDER=openai`：调用 OpenAI 兼容接口
- `LLM_PROVIDER=azure-openai`：调用 Azure OpenAI

常用配置：

- `LLM_MODEL`：模型名称
- `LLM_STRICT_PROVIDER=false`：真实 provider 失败时自动回退 mock（默认行为）
- `LLM_STRICT_PROVIDER=true`：真实 provider 失败时直接报错
- `LLM_REQUEST_TIMEOUT_MS=45000`：单次调用超时（毫秒）
- `OPENAI_API_KEY`、`OPENAI_BASE_URL`
- `AZURE_OPENAI_API_KEY`、`AZURE_OPENAI_ENDPOINT`、`AZURE_OPENAI_DEPLOYMENT`、`AZURE_OPENAI_API_VERSION`

模板文件见 `apps/api/.env.example`。

## API 概览

- 健康检查：`GET /health`
- 主要前缀：`/api/v1`

已实现接口（节选）：

- `POST /api/v1/projects`
- `GET /api/v1/projects`
- `PATCH /api/v1/projects/:projectId`
- `DELETE /api/v1/projects/:projectId`
- `POST /api/v1/projects/:projectId/chapters`
- `PATCH /api/v1/chapters/:chapterId`
- `DELETE /api/v1/chapters/:chapterId`
- `GET /api/v1/chapters/:chapterId/versions`
- `POST /api/v1/generation/jobs`
- `GET /api/v1/generation/jobs/:jobId/result`
- `GET /api/v1/generation/jobs/:jobId/llm-calls`
- `POST /api/v1/skills`
- `DELETE /api/v1/skills/:skillId`
- `POST /api/v1/projects/:projectId/skills:bind`
- `POST /api/v1/projects/:projectId/memory`
- `DELETE /api/v1/projects/:projectId/memory`
- `POST /api/v1/projects/:projectId/memory:compress`
- `POST /api/v1/projects/:projectId/consistency:check`

## 质量保障

- API 集成测试：Vitest
- 类型检查：TypeScript（API + Web）
- 构建校验：生产构建脚本

## 需求文档

- `novel-generator-requirements.md`

## 备注

首版保留本地 mock 生成引擎（`apps/api/src/engine.ts`）作为兜底，同时提供可切换的 LLM Provider 层，便于在不改路由的前提下接入真实模型。

## License

当前仓库未声明 License，如需开源发布，建议补充 LICENSE 文件。
