# 部署说明

## 推荐方式

MVP 推荐直接作为宿主机上的 systemd 服务运行，不建议首版容器化部署。

## 前置要求

- Node.js 24+
- pnpm 10+
- Linux 宿主机
- 若需要 Docker/服务能力：当前用户需能执行 `docker` / `systemctl` / `journalctl`

## 启动步骤

1. `cp .env.example .env`
2. `pnpm install`
3. 初始化管理员密码：
   - `pnpm init-admin -- your-password`
   - 或在 `.env` 中设置 `ADMIN_PASSWORD` 后首次启动自动写入
4. 开发模式：`pnpm dev`
5. 生产构建：`pnpm build`

## systemd 服务示例

```ini
[Unit]
Description=Joey Panel
After=network.target

[Service]
Type=simple
WorkingDirectory=/opt/joey_panel
Environment=NODE_ENV=production
ExecStart=/usr/bin/node /opt/joey_panel/apps/server/dist/index.js
Restart=on-failure
User=your-user
Group=your-user

[Install]
WantedBy=multi-user.target
```

## 前端产物

当前 MVP 前后端分离开发。生产环境可单独部署 `apps/web/dist` 到 Nginx/Caddy，并将 `/api` 反代到 `127.0.0.1:3000`。
