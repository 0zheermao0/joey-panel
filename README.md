# Joey Panel

一个面向单机自托管场景的轻量服务器面板 MVP：
- 单用户密码登录
- Overview / Docker / Services / Settings 四页闭环
- SQLite 本地存储
- Docker / systemd 受控读取与最小动作能力
- Liquid Glass 风格 UI 打磨，更接近 Apple 2026 审美方向
- Docker 容器详情抽屉页与更友好的错误提示

## 技术栈

- 前端：React + Vite + TypeScript
- 后端：Fastify + TypeScript
- 存储：SQLite (`better-sqlite3`)
- 共享类型：Zod + shared package

## 快速开始

```bash
cp .env.example .env
pnpm install
pnpm init-admin -- your-password
pnpm dev
```

- Web: http://127.0.0.1:5173
- API: http://127.0.0.1:3000

## 可选初始化方式

也可以在 `.env` 中设置：

```env
ADMIN_PASSWORD=your-password
```

首次启动后会自动创建 `admin` 用户。

## 常用脚本

```bash
pnpm dev
pnpm build
pnpm typecheck
pnpm doctor
pnpm init-admin -- your-password
```

## 安全边界

- 默认只监听 `127.0.0.1`
- 单用户管理员模型
- 不支持任意命令执行
- Docker 仅支持 `start` / `stop` / `restart`
- systemd 仅支持对白名单 watched services 执行 `restart`
- 所有写操作要求登录 + CSRF Token

## 目录结构

```text
apps/
  server/   Fastify API + SQLite + collectors/actions
  web/      React/Vite 前端
packages/
  shared/   前后端共享 schemas/types/constants
scripts/    初始化与诊断脚本
docs/       部署/权限/API 文档
```

## 新增 UI / 交互改进

- 引入 Liquid Glass 风格视觉层：玻璃材质、柔和高光、半透明层次、轻量动态
- Docker 页新增容器详情抽屉：状态、镜像、端口、重启策略、CLI 提示、最近日志
- 错误提示从“原始报错”升级为“用户可理解提示 + 排查建议 + 技术细节”

## 说明

- 推荐宿主机直接运行，不建议首版容器化部署
- 若 Docker 或 systemd 权限不足，相关页面会降级或返回明确错误
- 当前 UI 重点是提升观感与信息组织，仍然坚持“少即是多、只做高频动作”的产品边界
