import { spawn } from 'node:child_process';
import { AppError } from '../utils/errors.js';

export interface CommandResult {
  stdout: string;
  stderr: string;
  exitCode: number;
}

function trimOutput(value: string, maxLength = 16000): string {
  return value.length > maxLength ? value.slice(0, maxLength) + '\n...[truncated]' : value;
}

export async function runCommand(
  cmd: string,
  args: string[],
  opts: { timeoutMs?: number } = {},
): Promise<CommandResult> {
  const timeoutMs = opts.timeoutMs ?? 10_000;

  return await new Promise<CommandResult>((resolve, reject) => {
    const child = spawn(cmd, args, {
      stdio: ['ignore', 'pipe', 'pipe'],
      shell: false,
      env: process.env,
    });

    let stdout = '';
    let stderr = '';

    const timer = setTimeout(() => {
      child.kill('SIGTERM');
      reject(new AppError(504, 'COMMAND_TIMEOUT', `命令执行超时：${cmd}`));
    }, timeoutMs);

    child.stdout.on('data', (chunk) => {
      stdout += chunk.toString('utf8');
    });

    child.stderr.on('data', (chunk) => {
      stderr += chunk.toString('utf8');
    });

    child.on('error', (error) => {
      clearTimeout(timer);
      reject(new AppError(500, 'COMMAND_EXEC_ERROR', `命令执行失败：${error.message}`));
    });

    child.on('close', (exitCode) => {
      clearTimeout(timer);
      const result = {
        stdout: trimOutput(stdout.trimEnd()),
        stderr: trimOutput(stderr.trimEnd()),
        exitCode: exitCode ?? 1,
      };

      if (result.exitCode !== 0) {
        reject(
          new AppError(
            400,
            'COMMAND_FAILED',
            result.stderr || result.stdout || `命令失败：${cmd} ${args.join(' ')}`,
          ),
        );
        return;
      }

      resolve(result);
    });
  });
}
