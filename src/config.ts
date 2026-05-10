import * as fs from 'fs';
import type { AppConfig } from './types';
import { log, createDefaultConfig, getConfigDir, getConfigPath } from './utils';

function hasApiKeyField(obj: Record<string, unknown>): boolean {
  for (const key of Object.keys(obj)) {
    const normalized = key.toLowerCase().replace(/[_-]/g, '');
    if (normalized === 'apikey' || normalized === 'apikeys') return true;
  }
  return false;
}

export function loadConfig(): AppConfig {
  const configPath = getConfigPath();
  try {
    if (fs.existsSync(configPath)) {
      const raw = fs.readFileSync(configPath, 'utf-8');
      const config = JSON.parse(raw) as AppConfig;
      log('Configuration loaded from ' + configPath);
      return config;
    }
  } catch (err) {
    log(`Warning: Failed to load config, will create default: ${err}`);
  }

  const defaultConfig = createDefaultConfig();
  saveConfig(defaultConfig);
  return defaultConfig;
}

export function saveConfig(config: AppConfig): void {
  const configDir = getConfigDir();
  const configPath = getConfigPath();

  if (!fs.existsSync(configDir)) {
    fs.mkdirSync(configDir, { recursive: true });
  }

  fs.writeFileSync(configPath, JSON.stringify(config, null, 2), 'utf-8');

  try {
    fs.chmodSync(configPath, 0o600);
  } catch {
    // Windows may not support chmod
  }

  log('Configuration saved to ' + configPath);
}

export function validateConfig(config: AppConfig): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (hasApiKeyField(config as unknown as Record<string, unknown>)) {
    errors.push('Configuration must not contain apiKey field');
  }

  if (!config.server) {
    errors.push('server is required');
  } else {
    if (typeof config.server.host !== 'string' || config.server.host.length === 0) {
      errors.push('server.host must be a non-empty string');
    }
    if (typeof config.server.port !== 'number' || config.server.port < 1 || config.server.port > 65535) {
      errors.push('server.port must be a number between 1 and 65535');
    }
  }

  if (!Array.isArray(config.routes)) {
    errors.push('routes must be an array');
    return { valid: false, errors };
  }

  for (let i = 0; i < config.routes.length; i++) {
    const route = config.routes[i];

    if (!route.id || typeof route.id !== 'string') {
      errors.push(`routes[${i}].id is required and must be a non-empty string`);
    }

    if (!route.name || typeof route.name !== 'string') {
      errors.push(`routes[${i}].name is required and must be a non-empty string`);
    }

    if (!route.localPrefix || typeof route.localPrefix !== 'string' || !route.localPrefix.startsWith('/')) {
      errors.push(`routes[${i}].localPrefix must be a string starting with /`);
    }

    if (!route.targetBaseUrl || typeof route.targetBaseUrl !== 'string') {
      errors.push(`routes[${i}].targetBaseUrl is required`);
    } else {
      try {
        new URL(route.targetBaseUrl);
      } catch {
        errors.push(`routes[${i}].targetBaseUrl is not a valid URL`);
      }
    }


    if (typeof route.enabled !== 'boolean') {
      errors.push(`routes[${i}].enabled must be a boolean`);
    }

    if (hasApiKeyField(route as unknown as Record<string, unknown>)) {
      errors.push(`routes[${i}] must not contain apiKey field`);
    }
  }

  return { valid: errors.length === 0, errors };
}
