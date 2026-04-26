# 单机自托管轻面板：最终可执行实施计划

## 1. 最终产品定位（一句话）

**这是一个部署在单机上的、以只读观察为主、只提供容器与少量白名单服务低风险操作的轻量服务器面板，用来减少“为了看一眼状态而 SSH 上去敲几条命令”的次数，而不是替代 CLI。**

---

## 2. 最终 MVP 范围与明确非目标

## 2.1 MVP 目标

MVP 只解决 3 件事：

1. **扫一眼**：快速判断机器、Docker 容器、少量关键服务是否正常
2. **点一下**：对容器/白名单服务执行少量可逆操作
3. **跳出去**：复制对应 CLI 命令，回到 SSH 深入处理

## 2.2 MVP 页面范围

### A. 登录页
- 单用户密码登录
- 首次启动初始化管理员密码
- 登录失败限流

### B. 总览页 `/`
展示以下信息，要求 5 秒内可扫完：
- 主机名、系统版本、启动时长、当前时间
- CPU 使用率
- 内存使用率
- 根分区磁盘使用率
- load average
- Docker 摘要：running / exited / total
- 关注服务摘要：watched / failed
- 最近异常提示（仅硬编码规则）
- 快捷入口（URL / SSH 命令提示 / 文档链接）

### C. Docker 页 `/docker`
展示：
- 容器列表
- 状态（running / exited / restarting 等）
- 镜像名
- 端口映射摘要
- 启动时间 / 运行时长
- 低风险操作：start / stop / restart
- 最近日志（最近 200 行，手动刷新）
- 复制 CLI 命令（如 `docker logs --tail 200 xxx`、`docker restart xxx`）

### D. 服务页 `/services`
仅展示两类服务：
- 用户关注服务（watched services）
- 当前 failed 的服务

每个服务支持：
- 查看状态
- restart（仅白名单）
- 查看最近日志（最近 200 行）
- 复制 CLI 命令（如 `journalctl -u xxx -n 200 --no-pager`、`systemctl restart xxx`）

> 注意：**不做全量 systemd 服务浏览器**。避免把产品做成 Cockpit 式系统控制台。

### E. 设置页 `/settings`
仅保留：
- 修改登录密码
- 管理关注服务名单
- 管理快捷入口
- 查看当前访问与权限状态提示（例如 Docker 可用/不可用、systemd 可用/不可用）

## 2.3 MVP 内部能力（有实现，但不一定单独做页面）

- 操作审计日志（至少记录登录成功、登录失败、容器操作、服务操作）
- 统一错误处理
- 权限自检
- 健康检查接口

## 2.4 明确非目标（本阶段坚决不做）

以下能力不属于 MVP，且不应在首版偷偷长出来：

### 安全边界外的高风险能力
- Web 终端 / 在线 SSH
- 任意命令执行
- 文件管理器
- 在线编辑配置文件
- Compose / `.env` / systemd unit 编辑
- 包管理安装与升级
- 防火墙、网络、用户、SSH key 管理

### 会把产品做胖的能力
- 多机纳管
- Agent 注册/升级体系
- 应用商店 / 一键部署
- 模板市场
- 长期时序监控
- 复杂告警中心
- 拓扑图
- 多租户 / 角色权限矩阵
- 批量操作

### 容易制造“伪全能”错觉的能力
- 独立日志中心
- 容器环境变量展示
- 文件系统浏览
- 容器内 exec
- Docker Compose 项目编排
- 完整 systemd unit 管理台

---

## 3. 推荐技术方案

## 3.1 总体技术选型

采用 **TypeScript 单仓库（monorepo-lite）**：
- **前端**：React + Vite + TypeScript + Tailwind CSS
- **后端**：Node.js + Fastify + TypeScript
- **数据存储**：SQLite（本地文件）
- **进程内共享类型**：Zod + 共享 types/schemas
- **命令执行**：Node `spawn`/`execFile`，严格固定命令与参数，不暴露 shell
- **系统信息采集**：优先读取 Linux 标准信息源与受控系统命令

## 3.2 为什么这样选

### 前端选 React + Vite
原因：
- 搭建快，适合空白项目起步
- 开发体验成熟
- 不强迫使用服务端渲染
- 对“内部轻工具面板”足够

### 后端选 Fastify
原因：
- 比 Express 更现代，性能和 schema 支持更好
- 路由与插件结构清晰，适合后续拆模块
- 很适合做一台机器上的本地 API 服务

### 数据存储选 SQLite
原因：
- 单机工具最适合
- 无需额外数据库服务
- 可存密码哈希、session、设置、快捷入口、关注服务、操作日志
- 备份和迁移简单

### 命令执行不选“任意 shell”，只选固定动作注册表
原因：
- 安全边界清晰
- 易于审计
- 易于测试
- 与“白名单动作”的产品理念一致

## 3.3 推荐依赖

### 前端
- `react`
- `react-router-dom`
- `@tanstack/react-query`
- `tailwindcss`
- `zod`
- `clsx`
- 可选：`shadcn/ui` 或少量 headless UI 组件

### 后端
- `fastify`
- `@fastify/cookie`
- `@fastify/cors`（如仅同源可不用开放）
- `zod`
- `better-sqlite3`
- `drizzle-orm` + `drizzle-kit`（或直接 SQL，也可先不上 ORM）
- `argon2`（密码哈希）
- `nanoid` 或 `crypto.randomUUID`
- `pino`

> 如果希望实现更快：数据库层可以先不用 ORM，直接 `better-sqlite3` + 手写 SQL。

## 3.4 系统信息采集方式（推荐）

### 主机信息
- `/etc/os-release`：系统版本
- `/proc/uptime`：运行时长
- `/proc/loadavg`：load average
- `/proc/meminfo`：内存信息
- `/proc/stat`：CPU 使用率采样
- `df -kP /`：根分区磁盘使用率
- `hostname`

### Docker 信息
优先使用 Docker CLI，固定参数调用：
- `docker ps -a --format '{{json .}}'`
- `docker inspect <container>`（仅在详情需要时）
- `docker logs --tail 200 <container>`
- `docker start|stop|restart <container>`

理由：
- 实现简单
- 与用户日常 CLI 一致
- 便于展示“底层执行的命令语义”

### systemd 信息
- `systemctl list-units --type=service --state=failed --no-pager --no-legend`
- `systemctl show <service> --no-pager`
- `journalctl -u <service> -n 200 --no-pager`
- `systemctl restart <service>`

### 为什么暂不接 Docker Engine API / D-Bus
- CLI 方案更直接，首版更快落地
- 对个人单机场景足够
- 权限与边界更容易理解

> 后续如果需要更强健和结构化数据，再替换到 Docker Engine API / systemd D-Bus。

## 3.5 部署建议

### MVP 推荐部署方式
**直接作为宿主机上的 systemd 服务运行**，不建议首版容器化部署。

原因：
- 首版需要读取 `/proc`、执行 `systemctl`、读取 `journalctl`、访问 `docker`
- 如果放进容器，权限映射会明显变复杂
- 宿主机直跑更符合 MVP 简化原则

### 默认监听方式
- 默认仅监听 `127.0.0.1:3000`
- 远程访问通过：
  - Tailscale / ZeroTier
  - 或 Nginx/Caddy 反向代理 + 认证

> **首版不内建 TLS**，默认认为运行在受控内网或通过反向代理暴露。

---

## 4. 目录结构建议

建议使用如下目录结构：

```text
joey_panel/
├─ apps/
│  ├─ web/
│  │  ├─ src/
│  │  │  ├─ app/
│  │  │  │  ├─ router.tsx
│  │  │  │  ├─ providers.tsx
│  │  │  │  └─ layout/
│  │  │  ├─ pages/
│  │  │  │  ├─ LoginPage.tsx
│  │  │  │  ├─ OverviewPage.tsx
│  │  │  │  ├─ DockerPage.tsx
│  │  │  │  ├─ ServicesPage.tsx
│  │  │  │  └─ SettingsPage.tsx
│  │  │  ├─ components/
│  │  │  │  ├─ layout/
│  │  │  │  ├─ overview/
│  │  │  │  ├─ docker/
│  │  │  │  ├─ services/
│  │  │  │  ├─ settings/
│  │  │  │  └─ common/
│  │  │  ├─ hooks/
│  │  │  ├─ api/
│  │  │  ├─ lib/
│  │  │  ├─ types/
│  │  │  └─ styles/
│  │  ├─ index.html
│  │  ├─ vite.config.ts
│  │  └─ package.json
│  │
│  └─ server/
│     ├─ src/
│     │  ├─ index.ts
│     │  ├─ app.ts
│     │  ├─ config/
│     │  ├─ db/
│     │  │  ├─ schema.ts
│     │  │  ├─ migrations/
│     │  │  └─ client.ts
│     │  ├─ routes/
│     │  │  ├─ auth.ts
│     │  │  ├─ overview.ts
│     │  │  ├─ docker.ts
│     │  │  ├─ services.ts
│     │  │  ├─ settings.ts
│     │  │  └─ health.ts
│     │  ├─ modules/
│     │  │  ├─ auth/
│     │  │  ├─ overview/
│     │  │  ├─ docker/
│     │  │  ├─ services/
│     │  │  ├─ settings/
│     │  │  ├─ audit/
│     │  │  └─ diagnostics/
│     │  ├─ collectors/
│     │  │  ├─ systemCollector.ts
│     │  │  ├─ dockerCollector.ts
│     │  │  ├─ systemdCollector.ts
│     │  │  └─ anomalyDetector.ts
│     │  ├─ actions/
│     │  │  ├─ commandRunner.ts
│     │  │  ├─ dockerActions.ts
│     │  │  └─ serviceActions.ts
│     │  ├─ repositories/
│     │  ├─ middleware/
│     │  ├─ utils/
│     │  └─ types/
│     ├─ package.json
│     └─ tsconfig.json
│
├─ packages/
│  └─ shared/
│     ├─ src/
│     │  ├─ schemas/
│     │  ├─ constants/
│     │  ├─ types/
│     │  └─ dto/
│     ├─ package.json
│     └─ tsconfig.json
│
├─ scripts/
│  ├─ dev.sh
│  ├─ build.sh
│  ├─ init-admin.ts
│  └─ doctor.ts
│
├─ docs/
│  ├─ deployment.md
│  ├─ permissions.md
│  └─ api.md
│
├─ package.json
├─ pnpm-workspace.yaml
└─ README.md
```

### 如果想更简单
也可以先不做 `packages/shared`，而是：
- `apps/server/src/shared`
- 前端通过 OpenAPI 或手工类型镜像

但从长期可维护性看，**共享 schema/types 更稳**。

---

## 5. API / 模块设计草案

## 5.1 核心模块划分

### 1) auth 模块
职责：
- 登录
- 登出
- session 管理
- 修改密码
- 登录限流

### 2) overview 模块
职责：
- 聚合主机、Docker、服务、异常、快捷入口摘要
- 返回总览页单个聚合接口

### 3) docker 模块
职责：
- 容器列表
- 容器详情（简版）
- 容器日志
- start/stop/restart 动作
- CLI 命令提示

### 4) services 模块
职责：
- 关注服务列表
- failed 服务列表
- 服务状态
- 服务日志
- restart 动作
- CLI 命令提示

### 5) settings 模块
职责：
- 关注服务管理
- 快捷入口管理
- 修改密码
- 权限状态提示

### 6) diagnostics / audit 模块
职责：
- 记录操作日志
- 服务可用性检测（docker / systemd / journal）
- 返回环境诊断信息

## 5.2 建议 API 草案

### 认证

#### `POST /api/auth/login`
请求：
```json
{ "password": "***" }
```
响应：
```json
{ "ok": true, "user": { "username": "admin" } }
```

#### `POST /api/auth/logout`
响应：
```json
{ "ok": true }
```

#### `GET /api/auth/me`
响应：
```json
{ "authenticated": true, "user": { "username": "admin" } }
```

#### `POST /api/auth/password`
请求：
```json
{ "currentPassword": "***", "newPassword": "***" }
```

---

### 总览

#### `GET /api/overview`
响应示例：
```json
{
  "host": {
    "hostname": "server-01",
    "os": "Ubuntu 24.04",
    "uptimeSec": 123456,
    "loadAvg": [0.21, 0.35, 0.40],
    "cpuPercent": 12,
    "memoryPercent": 61,
    "diskRootPercent": 73
  },
  "docker": {
    "available": true,
    "total": 8,
    "running": 7,
    "exited": 1
  },
  "services": {
    "watched": 4,
    "failed": 1
  },
  "anomalies": [
    {
      "level": "warn",
      "code": "DISK_HIGH",
      "message": "根分区使用率 73%"
    }
  ],
  "shortcuts": [
    {
      "id": "1",
      "title": "Grafana",
      "type": "url",
      "value": "http://localhost:3001"
    }
  ]
}
```

---

### Docker

#### `GET /api/docker/containers`
返回容器列表。

字段建议：
```json
[
  {
    "id": "a1b2c3",
    "name": "nginx",
    "image": "nginx:latest",
    "state": "running",
    "statusText": "Up 3 hours",
    "ports": ["80:80"],
    "startedAt": "2026-04-26T12:00:00Z",
    "cli": {
      "logs": "docker logs --tail 200 nginx",
      "restart": "docker restart nginx"
    }
  }
]
```

#### `GET /api/docker/containers/:name`
返回简版详情：
- 名称
- 镜像
- 状态
- 启动时间
- 端口
- restart policy（可选）

#### `GET /api/docker/containers/:name/logs?tail=200`
返回：
```json
{
  "name": "nginx",
  "tail": 200,
  "lines": ["..."]
}
```

#### `POST /api/docker/containers/:name/actions/start`
#### `POST /api/docker/containers/:name/actions/stop`
#### `POST /api/docker/containers/:name/actions/restart`
统一响应：
```json
{
  "ok": true,
  "message": "container restarted",
  "command": "docker restart nginx"
}
```

---

### 服务

#### `GET /api/services`
支持查询参数：
- `scope=watched`
- `scope=failed`
- `scope=merged`（前端默认）

返回示例：
```json
[
  {
    "name": "caddy.service",
    "scope": ["watched"],
    "activeState": "active",
    "subState": "running",
    "description": "Caddy web server",
    "canRestart": true,
    "cli": {
      "logs": "journalctl -u caddy.service -n 200 --no-pager",
      "restart": "systemctl restart caddy.service"
    }
  }
]
```

#### `GET /api/services/:name`
返回单服务状态。

#### `GET /api/services/:name/logs?tail=200`
返回最近日志。

#### `POST /api/services/:name/actions/restart`
前置校验：
- 必须在 watched services 白名单中

响应：
```json
{
  "ok": true,
  "message": "service restarted",
  "command": "systemctl restart caddy.service"
}
```

---

### 设置

#### `GET /api/settings/shortcuts`
#### `POST /api/settings/shortcuts`
#### `PUT /api/settings/shortcuts/:id`
#### `DELETE /api/settings/shortcuts/:id`

快捷入口数据结构建议：
```json
{
  "title": "SSH",
  "type": "command",
  "value": "ssh root@server -p 22"
}
```

#### `GET /api/settings/watched-services`
#### `POST /api/settings/watched-services`
#### `DELETE /api/settings/watched-services/:name`

#### `GET /api/settings/runtime-capabilities`
返回：
```json
{
  "docker": { "available": true, "message": "ok" },
  "systemd": { "available": true, "message": "ok" },
  "journal": { "available": true, "message": "ok" }
}
```

---

### 诊断 / 健康检查

#### `GET /api/health`
返回服务活性。

#### `GET /api/diagnostics`
返回权限和依赖可用性诊断，用于设置页展示。

## 5.3 数据表建议

### `users`
- `id`
- `username`
- `password_hash`
- `created_at`
- `updated_at`

### `sessions`
- `id`
- `user_id`
- `token_hash`
- `expires_at`
- `created_at`
- `last_seen_at`
- `ip`
- `user_agent`

### `watched_services`
- `id`
- `service_name`
- `created_at`

### `shortcuts`
- `id`
- `title`
- `type` (`url` / `command` / `doc`)
- `value`
- `sort_order`
- `created_at`
- `updated_at`

### `action_logs`
- `id`
- `actor`
- `target_type` (`docker_container` / `system_service` / `auth`)
- `target_name`
- `action`
- `command_preview`
- `success`
- `message`
- `created_at`

### 可选 `app_settings`
- `key`
- `value`

> 首版其实可以不做 `app_settings`，避免过度抽象。

## 5.4 后端内部接口建议

### `CommandRunner`
```ts
interface CommandRunner {
  run(cmd: string, args: string[], opts?: { timeoutMs?: number }): Promise<CommandResult>
}
```

要求：
- 禁止拼接字符串后交给 shell
- 统一超时
- 统一 stdout/stderr 截断策略
- 统一错误映射

### `DockerProvider`
```ts
interface DockerProvider {
  isAvailable(): Promise<boolean>
  listContainers(): Promise<DockerContainerSummary[]>
  getContainer(name: string): Promise<DockerContainerDetail>
  getLogs(name: string, tail: number): Promise<string[]>
  start(name: string): Promise<ActionResult>
  stop(name: string): Promise<ActionResult>
  restart(name: string): Promise<ActionResult>
}
```

### `ServiceProvider`
```ts
interface ServiceProvider {
  listFailed(): Promise<ServiceSummary[]>
  listWatched(names: string[]): Promise<ServiceSummary[]>
  getLogs(name: string, tail: number): Promise<string[]>
  restart(name: string): Promise<ActionResult>
}
```

### `AnomalyDetector`
```ts
interface AnomalyDetector {
  detect(input: OverviewInput): Anomaly[]
}
```

首版硬编码规则即可。

---

## 6. 安全模型与默认限制

## 6.1 总体原则

安全模型必须围绕下面 4 条：

1. **默认只允许单用户、本机/内网受控访问**
2. **不提供任意命令执行**
3. **所有写操作都必须是枚举好的固定动作**
4. **所有高风险写配置类能力都留在 CLI**

## 6.2 默认限制

### 访问限制
- 默认监听 `127.0.0.1`
- 默认假定用户通过 SSH 隧道、Tailscale、反向代理访问
- 不内建公网暴露方案

### 用户限制
- 仅单用户管理员
- 不做注册功能
- 首次初始化通过环境变量或初始化脚本设置密码

### 动作限制
- Docker 仅允许：`start` / `stop` / `restart`
- systemd 仅允许：`restart`
- systemd 动作仅限 `watched_services` 白名单
- 不支持传入自由命令、额外参数、服务过滤表达式

### 数据暴露限制
- 不展示容器环境变量
- 不展示 secrets
- 不展示完整 `docker inspect` 原文
- 不展示系统敏感文件内容
- 日志默认最多最近 200 行

### 审计限制
- 所有写操作都记日志
- 登录成功/失败记日志
- 审计日志仅本地存储

## 6.3 认证与会话建议

- 密码使用 `argon2` 哈希
- session 使用随机 token，服务端存 token hash
- cookie：`HttpOnly`、`SameSite=Strict`、可配置 `Secure`
- session 过期时间：7 天（可后续配置）
- 登出即删除 session
- 登录失败按 IP + 时间窗口限流

## 6.4 CSRF 与接口防护

因为使用 cookie session，建议：
- 所有写接口要求 `X-CSRF-Token`
- 登录后下发 CSRF token
- 所有非 GET 请求校验 origin / referer（同源场景）

## 6.5 命令执行安全要求

后端实现时必须遵守：
- 使用 `spawn` / `execFile`
- 参数列表分离，**不能字符串拼 shell**
- 服务名、容器名做严格格式校验
- 所有动作有超时（如 10 秒）
- 错误输出做安全截断，避免回传过大内容

建议的名称校验：
- 容器名：`^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,127}$`
- systemd 服务名：`^[a-zA-Z0-9@:_.-]+\.service$`

## 6.6 权限模型说明（务实版本）

这是一个单机管理面板，**首版不追求细粒度系统权限隔离**，而采用务实策略：

### 首版实现假设
后端进程运行在具备以下能力的宿主机环境中：
- 能读取 `/proc`
- 能执行 `docker` 命令
- 能执行 `systemctl` 和 `journalctl`

### 推荐文档中明确说明
- 这是给“受信任的个人/极客用户”使用的本机工具
- 如果宿主机权限不足，某些模块降级显示“不可用”
- 首版不承诺最小 Linux capability 隔离

### 后续强化方向（非 MVP）
- 专用系统用户运行
- 通过 `sudoers` 放行有限命令
- systemd sandbox 选项（`ProtectSystem` 等）
- Docker API 替代 docker group 方式

## 6.7 失败时的行为原则

- Docker 不可用：页面仍可打开，但 Docker 区块显示不可用
- systemd 不可用：服务页可打开，但显示无权限/不可用
- 某次操作失败：必须返回明确原因，不允许只返回“操作失败”

错误信息要可读，例如：
- `Docker daemon 不可达`
- `服务不在白名单中`
- `journalctl 权限不足`
- `目标容器不存在`

---

## 7. 按优先级排序的开发步骤（适合 coding-agent 直接执行）

下面按 **P0 → P1 → P2** 排序，建议严格按序落地。

## 7.1 P0：项目骨架与最小运行闭环

### Step 1. 初始化仓库与工具链
目标：让项目可启动、可构建、可检查。

实现项：
- 初始化 pnpm workspace
- 建立 `apps/web`、`apps/server`
- 配置 TypeScript、ESLint、Prettier
- 配置基础脚本：`dev`、`build`、`lint`
- 建立 `.env.example`
- 建立基础 README

交付标准：
- `pnpm install`
- `pnpm dev`
- 前后端都能启动

### Step 2. 后端基础设施
实现项：
- Fastify app 初始化
- 统一错误处理
- 请求日志
- 健康检查接口 `/api/health`
- SQLite 初始化
- migration 机制

交付标准：
- 访问 `/api/health` 返回 `ok`
- 程序启动时自动初始化 DB

### Step 3. 前端基础布局
实现项：
- React Router
- 登录页骨架
- 主布局（侧边栏 / 顶栏）
- 页面占位：Overview / Docker / Services / Settings

交付标准：
- 页面路由可跳转
- 未登录状态能跳到登录页

---

## 7.2 P1：先做认证与设置，建立可用产品外壳

### Step 4. 单用户认证
实现项：
- `users`、`sessions` 表
- 初始化管理员密码脚本：`scripts/init-admin.ts`
- 登录、登出、获取当前用户
- cookie session
- 登录失败限流

交付标准：
- 可以登录/登出
- 错误密码会被拒绝
- 刷新页面后 session 持续有效

### Step 5. 设置页 MVP
实现项：
- 修改密码
- watched services CRUD
- shortcuts CRUD
- runtime capabilities 检测接口

交付标准：
- 可新增/删除关注服务
- 可新增/编辑/删除快捷入口
- 可看到 Docker/systemd 是否可用

> 到这里为止，产品已有“可登录 + 可配置”的基础壳。

---

## 7.3 P2：先打通只读观察能力

### Step 6. 主机信息采集器
实现项：
- `/proc` 与 `df` 采集器
- CPU 采样逻辑（两次采样计算百分比）
- 内存、磁盘、load、uptime 聚合
- 主机名 / OS 解析

交付标准：
- `/api/overview` 中 host 字段完整返回

### Step 7. Docker 读取能力
实现项：
- Docker availability 检测
- 容器列表采集
- 容器简版详情
- 容器最近日志接口
- 返回 CLI 命令提示字段

交付标准：
- Docker 页可看到容器列表
- 可展开看最近 200 行日志

### Step 8. systemd 读取能力
实现项：
- failed 服务列表
- watched services 状态读取
- 服务日志读取
- 返回 CLI 命令提示字段

交付标准：
- 服务页可显示 watched + failed 服务
- 可查看最近日志

### Step 9. 总览页聚合
实现项：
- 聚合主机、Docker、服务、快捷入口
- 硬编码异常检测器

建议首版异常规则：
- `diskRootPercent >= 85` → warn/critical
- `memoryPercent >= 90` → warn/critical
- 有 exited 容器 → warn
- 有 failed 服务 → warn
- load average 超过 CPU 核数阈值 → warn

交付标准：
- 总览页一屏可看完核心状态

---

## 7.4 P3：再补最小可逆操作

### Step 10. Docker 动作能力
实现项：
- `start` / `stop` / `restart`
- 动作前校验目标容器名格式
- 操作日志写入 `action_logs`
- 前端确认弹窗

交付标准：
- 可对容器执行动作
- 成功/失败原因清晰展示
- 页面可刷新状态

### Step 11. 服务 restart 能力
实现项：
- 仅对 watched service 允许 `restart`
- 非白名单直接拒绝
- 写入操作日志

交付标准：
- 可重启白名单服务
- failed 但未纳入 watched 的服务不可直接重启

> 这条规则非常重要：**先看问题，再决定是否值得纳入白名单管理**。

---

## 7.5 P4：收尾与可交付化

### Step 12. 审计与错误体验打磨
实现项：
- 登录成功/失败审计
- 操作审计
- 统一错误消息映射
- 前端 toast / alert 统一风格

交付标准：
- 所有关键动作可追溯
- 用户能理解失败原因

### Step 13. 默认安全加固
实现项：
- CSRF token
- cookie 安全选项
- mutation 接口统一鉴权
- 容器名/服务名校验
- 命令超时

交付标准：
- 无裸奔 mutation 接口
- 无明显命令注入风险

### Step 14. 部署文档与运行脚本
实现项：
- `deployment.md`
- systemd service 示例
- 初始化命令说明
- 权限要求说明
- FAQ：Docker 不可用 / journal 不可用 / systemctl 权限不足

交付标准：
- 一台 Ubuntu 机器可按文档部署成功

---

## 7.6 如果资源更紧，允许的进一步收缩方案

如果实现时间非常紧，建议按下面顺序砍，而不是乱砍：

### 可先砍掉
1. 服务页动作，只保留服务只读
2. 审计日志页面（但后台仍应记录）
3. 异常提示细节，仅保留几个固定告警标签
4. 容器详情接口，先只做列表 + 日志抽屉

### 最后才砍的核心
1. 总览页
2. Docker 列表
3. 容器日志
4. 快捷入口
5. 登录认证

### 极限版 MVP
如果必须更小：
- 总览页
- Docker 页（列表 + restart + logs）
- 设置页（密码 + shortcuts）
- 服务页先只显示 failed 服务数，不提供管理界面

---

## 8. 哪些部分先用最简单方案实现，哪些预留扩展点

## 8.1 先用最简单方案实现

### A. 数据采集：轮询，不做实时推送
先实现：
- 前端每 5~10 秒轮询 `/api/overview`
- 日志手动刷新

不做：
- WebSocket
- SSE
- 实时 follow 日志

### B. 异常检测：硬编码规则
先实现：
- 几条固定阈值规则

不做：
- 自定义阈值
- 告警静默
- 通知渠道
- 告警规则编辑器

### C. systemd：只围绕 watched + failed
先实现：
- `watched services`
- `failed services`
- `restart`
- `tail logs`

不做：
- 全量 unit 浏览
- enable/disable
- start/stop/mask/unmask

### D. Docker：只做“够用信息”
先实现：
- 名称
- 镜像
- 状态
- 端口
- 启动时间
- start/stop/restart
- 最近日志

不做：
- 环境变量
- mounts 明细
- stats 实时曲线
- exec shell
- compose project 管理

### E. 认证：单用户本地密码
先实现：
- 单管理员账户
- 本地 session

不做：
- OAuth/OIDC
- LDAP
- 多用户 RBAC

### F. 部署：宿主机直跑
先实现：
- systemd service 方式

不做：
- Docker 一键部署
- k8s chart
- 多平台自动安装脚本

## 8.2 需要预留的扩展点

虽然首版要简单，但下面这些点建议在代码结构上预留接口，不必现在实现功能：

### A. Provider 抽象
为以下对象定义接口：
- `DockerProvider`
- `ServiceProvider`
- `SystemCollector`

以后可以替换底层实现：
- Docker CLI → Docker Engine API
- systemctl CLI → D-Bus
- 本机 → 远端 agent

### B. Action Registry
所有可执行动作统一注册，例如：
- `docker.restart`
- `service.restart`

这样以后新增动作时不会污染路由层。

### C. Anomaly Detector
把异常规则独立成模块，哪怕首版只是数组 + if 判断。
这样以后能平滑扩展到：
- 配置化阈值
- 更多对象类型
- 通知输出

### D. Shared Schema
API DTO 与校验 schema 放到共享包，避免前后端字段漂移。

### E. Runtime Capabilities
把“当前环境是否支持 Docker/systemd/journal”做成单独模块。
以后如果接入多种宿主环境，这一层非常重要。

---

## 9. 建议的 UI 与交互原则（实现时要遵守）

这部分虽然不是代码接口，但对产品成败很关键。

## 9.1 首页必须是结论优先，不是图表优先
优先显示：
- 机器正常/异常
- 容器是否有退出
- 服务是否有 failed
- 磁盘/内存是否逼近危险值

不要首版做：
- 大图表墙
- 大量动画卡片
- 低信息密度设计

## 9.2 所有动作都要“说清楚你到底干了什么”
例如重启容器时，前端确认弹窗里应显示：
- 目标：`nginx`
- 动作：`restart`
- 底层命令：`docker restart nginx`

服务同理：
- `systemctl restart caddy.service`

## 9.3 所有对象详情都提供“复制 CLI 命令”
这是极客友好细节，应该进 MVP：
- 复制日志命令
- 复制 restart 命令
- 复制 SSH 命令快捷入口

## 9.4 不做深层页面层级
建议一级导航仅保留：
- Overview
- Docker
- Services
- Settings

不要在 MVP 里做：
- 二级控制台
- 多层抽屉套弹窗
- 桌面式交互

---

## 10. 最终实施决策摘要

## 10.1 最终边界

**做：**
- 单机
- 单用户
- 只读观察优先
- Docker 容器管理
- 白名单服务 restart
- 最近日志
- 快捷入口
- 复制 CLI

**不做：**
- Web Shell
- 任意命令执行
- 文件/配置编辑
- Compose 编排
- 多机纳管
- 长期监控告警
- 大而全平台化能力

## 10.2 最推荐的首发版本内容

如果要发一个真正值得被每天打开的 v0.1，建议最终打包为：

1. 登录认证
2. 总览页
3. Docker 页（列表 + logs + start/stop/restart + 复制 CLI）
4. 服务页（watched + failed + logs + restart + 复制 CLI）
5. 设置页（密码 / watched services / shortcuts）
6. 最小审计与安全加固

## 10.3 最终产品心智

这个产品不是：
- 浏览器里的 Linux
- 低配 PaaS
- 迷你运维平台
- 家庭云应用商店

它应该始终是：

> **一个低打扰的观察窗 + 少量低风险快捷动作 + 到 CLI 的顺滑跳板。**

这就是本项目应坚持的 MVP 方向。
