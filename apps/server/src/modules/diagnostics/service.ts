import { getRuntimeCapabilities } from '../../collectors/systemdCollector.js';

export async function getDiagnostics() {
  return await getRuntimeCapabilities();
}
