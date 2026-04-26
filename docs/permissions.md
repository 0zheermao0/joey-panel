# 权限说明

## 默认安全边界

- 默认监听 `127.0.0.1`
- 单用户管理员登录
- 不提供任意命令执行
- Docker 仅允许 `start` / `stop` / `restart`
- systemd 仅允许对 watched services 执行 `restart`

## 降级行为

- Docker 不可用：总览与设置页仍可打开，但 Docker 信息显示不可用
- systemd / journal 不可用：服务页会返回错误或显示不可用

## 常见问题

### Docker daemon 不可达
请确认当前运行用户可执行 `docker version`。

### journalctl 权限不足
请确认当前运行用户可读取 systemd 日志，例如加入合适组或按宿主机策略授权。

### systemctl 权限不足
若要执行服务 restart，请确保当前用户具备对应权限；否则建议只读使用。
