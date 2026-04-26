import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

function findRoot(start: string): string {
  let current = start;
  while (true) {
    if (fs.existsSync(path.join(current, 'pnpm-workspace.yaml'))) {
      return current;
    }
    const parent = path.dirname(current);
    if (parent === current) {
      return start;
    }
    current = parent;
  }
}

const fileDir = path.dirname(fileURLToPath(import.meta.url));
export const repoRoot = findRoot(process.cwd()) || findRoot(path.resolve(fileDir, '../../../..'));
