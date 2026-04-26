import { shortcutInputSchema, watchedServiceInputSchema } from '@joey-panel/shared';
import {
  addWatchedService,
  createShortcut,
  deleteShortcut,
  listShortcuts,
  listWatchedServices,
  removeWatchedService,
  updateShortcut,
} from '../../repositories/settingsRepository.js';
import { getRuntimeCapabilities } from '../../collectors/systemdCollector.js';
import { validateServiceName } from '../../utils/validation.js';

export function getWatchedServices() {
  return listWatchedServices();
}

export function createWatchedService(input: unknown) {
  const parsed = watchedServiceInputSchema.parse(input);
  return addWatchedService(validateServiceName(parsed.serviceName));
}

export function removeWatchedServiceByName(name: string) {
  removeWatchedService(validateServiceName(name));
}

export function getShortcuts() {
  return listShortcuts();
}

export function createShortcutItem(input: unknown) {
  const parsed = shortcutInputSchema.parse(input);
  return createShortcut(parsed);
}

export function updateShortcutItem(id: string, input: unknown) {
  const parsed = shortcutInputSchema.parse(input);
  return updateShortcut(id, parsed);
}

export function deleteShortcutItem(id: string) {
  deleteShortcut(id);
}

export async function getCapabilities() {
  return await getRuntimeCapabilities();
}
