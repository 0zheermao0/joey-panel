import { CONTAINER_NAME_REGEX, SERVICE_NAME_REGEX } from '@joey-panel/shared';
import { AppError } from './errors.js';

export function validateContainerName(name: string): string {
  if (!CONTAINER_NAME_REGEX.test(name)) {
    throw new AppError(400, 'INVALID_CONTAINER_NAME', '容器名称格式无效');
  }
  return name;
}

export function validateServiceName(name: string): string {
  if (!SERVICE_NAME_REGEX.test(name)) {
    throw new AppError(400, 'INVALID_SERVICE_NAME', '服务名称格式无效，必须以 .service 结尾');
  }
  return name;
}
