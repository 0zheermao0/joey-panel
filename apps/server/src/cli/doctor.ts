import { runMigrations } from '../db/client.js';
import { getRuntimeCapabilities } from '../collectors/systemdCollector.js';

async function main() {
  runMigrations();
  const capabilities = await getRuntimeCapabilities();
  console.log(JSON.stringify(capabilities, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
