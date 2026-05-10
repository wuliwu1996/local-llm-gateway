export const SENSITIVE_HEADERS = [
  'authorization',
  'cookie',
  'x-api-key',
  'set-cookie',
  'x-custom-auth',
] as const;

export const HOP_BY_HOP_HEADERS = [
  'host',
  'content-length',
  'connection',
  'keep-alive',
  'proxy-authenticate',
  'proxy-authorization',
  'te',
  'trailer',
  'transfer-encoding',
  'upgrade',
  'accept-encoding',
] as const;

export interface RouteConfig {
  id: string;
  name: string;
  localPrefix: string;
  targetBaseUrl: string;
  enabled: boolean;
  modelMappings: Record<string, string>;
}

export interface ServerConfig {
  host: string;
  port: number;
}

export interface AppConfig {
  server: ServerConfig;
  routes: RouteConfig[];
}
