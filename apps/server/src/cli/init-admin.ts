import argon2 from 'argon2';
import { runMigrations } from '../db/client.js';
import { upsertAdminPassword } from '../repositories/userRepository.js';

async function main() {
  const args = process.argv.slice(2).filter((item) => item !== '--');
  const password = args[0] || process.env.ADMIN_PASSWORD;
  if (!password) {
    console.error('用法: pnpm init-admin -- <password>  或设置 ADMIN_PASSWORD 环境变量');
    process.exit(1);
  }

  runMigrations();
  const hash = await argon2.hash(password);
  upsertAdminPassword(hash);
  console.log('管理员密码已初始化/更新。');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
