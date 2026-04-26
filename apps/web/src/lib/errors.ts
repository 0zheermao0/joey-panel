import { ApiError } from '../api/client';

export interface UserFacingError {
  title: string;
  message: string;
  hint?: string;
  technical?: string;
}

function includesAny(source: string, needles: string[]) {
  const lower = source.toLowerCase();
  return needles.some((needle) => lower.includes(needle.toLowerCase()));
}

export function getUserFacingError(error: unknown): UserFacingError {
  if (error instanceof ApiError) {
    const message = error.message || '请求失败';
    const code = error.code || '';

    if (error.status === 401) {
      return {
        title: '登录状态已失效',
        message: '当前会话不可用，请重新登录后再继续操作。',
        hint: '如果你刚修改了密码，建议刷新页面并重新登录。',
      };
    }

    if (code === 'SERVICE_NOT_WATCHED') {
      return {
        title: '服务操作被拒绝',
        message: '该服务尚未加入 watched services 白名单，所以不能直接从面板重启。',
        hint: '先去 Settings 把它加入关注服务名单，再返回这里执行 restart。',
      };
    }

    if (code === 'INVALID_CONTAINER_NAME') {
      return {
        title: '容器名称无效',
        message: '当前请求中的容器名称格式不合法。',
        hint: '请从容器列表重新进入详情页，避免手动拼接链接。',
      };
    }

    if (code === 'INVALID_SERVICE_NAME') {
      return {
        title: '服务名称无效',
        message: '服务名称格式不合法，必须以 .service 结尾。',
        hint: '例如：caddy.service、docker.service。',
      };
    }

    if (code === 'COMMAND_TIMEOUT') {
      return {
        title: '系统命令执行超时',
        message: '后端等待系统返回结果超时了，这通常意味着目标服务卡住或宿主机正忙。',
        hint: '可以稍后重试；如果持续出现，建议 SSH 到主机手动排查。',
        technical: message,
      };
    }

    if (includesAny(message, ['spawn docker enoent', '未找到命令：docker'])) {
      return {
        title: 'Docker 当前不可用',
        message: '宿主机未安装 Docker，或后端进程无法在 PATH 中找到 docker 命令。',
        hint: '请确认目标 Linux 主机已安装 Docker，并且运行 Joey Panel 的用户可以执行 docker。',
        technical: message,
      };
    }

    if (includesAny(message, ['spawn systemctl enoent', 'system has not been booted with systemd'])) {
      return {
        title: 'systemd 当前不可用',
        message: '当前系统不是 systemd 环境，或后端进程无法调用 systemctl。',
        hint: 'Services 页面适用于 systemd 主机；如果你在 macOS 或容器里运行，这是预期现象。',
        technical: message,
      };
    }

    if (includesAny(message, ['spawn journalctl enoent', 'no journal files were opened'])) {
      return {
        title: 'journal 日志不可读',
        message: '当前环境无法读取 systemd journal，可能是 journalctl 不存在或权限不足。',
        hint: '请确认宿主机支持 journalctl，并检查 Joey Panel 运行用户是否有读取日志的权限。',
        technical: message,
      };
    }

    if (includesAny(message, ['cannot connect to the docker daemon', 'is the docker daemon running', 'permission denied while trying to connect to the docker daemon socket'])) {
      return {
        title: '无法连接 Docker daemon',
        message: 'Docker 已安装，但当前 daemon 不可达，或 Joey Panel 进程无权访问 docker socket。',
        hint: '确认 Docker 服务已启动，并将运行 Joey Panel 的用户加入 docker 组，或改为通过受控 sudo 方式执行。',
        technical: message,
      };
    }

    if (includesAny(message, ['permission denied', 'access denied', 'failed to connect to bus'])) {
      return {
        title: '权限不足',
        message: '当前后端进程缺少访问系统资源或执行该命令的权限。',
        hint: '请检查 Joey Panel 服务用户是否能读取 /proc、调用 docker、systemctl 与 journalctl。',
        technical: message,
      };
    }

    if (includesAny(message, ['no such container', 'no such object'])) {
      return {
        title: '容器不存在',
        message: '目标容器已经不存在，或名称与当前宿主机状态不一致。',
        hint: '返回 Docker 列表刷新一次，再重新进入详情页。',
        technical: message,
      };
    }

    if (includesAny(message, ['unit', 'could not be found'])) {
      return {
        title: '服务不存在',
        message: '目标 systemd 服务当前不存在，或名称已变更。',
        hint: '检查 Settings 中的 watched services 是否仍然有效。',
        technical: message,
      };
    }

    return {
      title: '操作未完成',
      message,
      hint: error.status >= 500 ? '这更像是服务端问题；可以稍后重试，或查看后端日志。' : '请检查当前宿主机状态，必要时回到 CLI 继续处理。',
    };
  }

  if (error instanceof Error) {
    return {
      title: '发生未知错误',
      message: error.message,
      hint: '如果问题可稳定复现，建议查看浏览器控制台和后端日志。',
    };
  }

  return {
    title: '发生未知错误',
    message: '未能解析错误详情。',
  };
}

export function getUserFacingErrorMessage(error: unknown) {
  return getUserFacingError(error).message;
}
