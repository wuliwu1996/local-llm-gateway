import * as os from 'os';
import * as path from 'path';
import type { AppConfig } from './types';

export function log(message: string): void {
  console.log(`[local-llm-gateway] ${new Date().toISOString()} ${message}`);
}

export function getConfigDir(): string {
  return path.join(os.homedir(), '.local-llm-gateway');
}

export function getConfigPath(): string {
  return path.join(getConfigDir(), 'config.json');
}

export function createDefaultConfig(): AppConfig {
  return {
    server: {
      host: '127.0.0.1',
      port: 8765,
    },
    routes: [
      {
        id: 'deepseek-anthropic',
        name: 'DeepSeek Anthropic',
        localPrefix: '/anthropic',
        targetBaseUrl: 'https://api.deepseek.com/anthropic',
        enabled: true,
        modelMappings: {
          'claude-3-5-sonnet-20241022': 'deepseek-v4-flash',
          'claude-3-7-sonnet-20250219': 'deepseek-v4-flash',
          'claude-sonnet-4-5': 'deepseek-v4-pro',
        },
      },
      {
        id: 'deepseek-openai',
        name: 'DeepSeek OpenAI',
        localPrefix: '/openai',
        targetBaseUrl: 'https://api.deepseek.com',
        enabled: true,
        modelMappings: {
          'gpt-4o': 'deepseek-v4-flash',
          'gpt-4.1': 'deepseek-v4-flash',
        },
      },
    ],
  };
}
