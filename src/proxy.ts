import { type FastifyRequest, type FastifyReply } from 'fastify';
import { Readable } from 'stream';
import type { AppConfig, RouteConfig } from './types';
import { HOP_BY_HOP_HEADERS } from './types';
import { log } from './utils';

interface RouteMatch {
  route: RouteConfig;
  restPath: string;
}

function findMatchingRoute(path: string, routes: RouteConfig[]): RouteMatch | null {
  let bestMatch: RouteMatch | null = null;

  for (const route of routes) {
    if (!route.enabled) continue;
    const prefix = route.localPrefix;

    if (path === prefix || path.startsWith(prefix + '/') || path.startsWith(prefix + '?')) {
      const rest = path.slice(prefix.length);
      const normalizedRest = rest === '' ? '/' : rest;
      if (!bestMatch || prefix.length > bestMatch.route.localPrefix.length) {
        bestMatch = { route, restPath: normalizedRest };
      }
    }
  }

  return bestMatch;
}

function applyModelMapping(
  bodyStr: string,
  contentType: string,
  mappings: Record<string, string>,
): string {
  if (!contentType.toLowerCase().includes('json')) return bodyStr;
  try {
    const parsed = JSON.parse(bodyStr);
    if (parsed.model && typeof parsed.model === 'string' && mappings[parsed.model]) {
      const orig = parsed.model;
      parsed.model = mappings[parsed.model];
      log(`Model mapped: "${orig}" -> "${parsed.model}"`);
      return JSON.stringify(parsed);
    }
  } catch { /* not JSON */ }
  return bodyStr;
}

function normalizeRequestBody(body: unknown, contentType: string): string | undefined {
  if (body === undefined || body === null) return undefined;

  if (typeof body === 'string') return body;
  if (Buffer.isBuffer(body)) return body.toString('utf-8');

  // Fastify 会默认解析 application/json。代理转发前必须重新序列化，否则 fetch 会把对象变成 "[object Object]"。
  if (contentType.toLowerCase().includes('json')) {
    return JSON.stringify(body);
  }

  return String(body);
}

function buildForwardHeaders(
  reqHeaders: FastifyRequest['headers'],
): Record<string, string> {
  const fwd: Record<string, string> = {};
  for (const [key, value] of Object.entries(reqHeaders)) {
    if (!value) continue;
    const lowerKey = key.toLowerCase();
    if ((HOP_BY_HOP_HEADERS as readonly string[]).includes(lowerKey)) continue;
    fwd[key] = Array.isArray(value) ? value.join(', ') : String(value);
  }
  return fwd;
}

export async function proxyHandler(
  request: FastifyRequest,
  reply: FastifyReply,
  config: AppConfig,
): Promise<void> {
  const fullUrl = request.url;
  const qIndex = fullUrl.indexOf('?');
  const path = qIndex >= 0 ? fullUrl.slice(0, qIndex) : fullUrl;
  const queryString = qIndex >= 0 ? fullUrl.slice(qIndex) : '';
  const method = request.method;

  const match = findMatchingRoute(path, config.routes);
  if (!match) {
    reply.status(404).send({ error: 'No matching route found', path });
    return;
  }

  const { route, restPath } = match;
  const baseUrl = route.targetBaseUrl.replace(/\/+$/, '');
  const targetUrl = baseUrl + restPath + queryString;
  const forwardHeaders = buildForwardHeaders(request.headers);

  log(`--> ${method} ${path}`);
  log(`    Target: ${targetUrl}`);

  // 处理请求体：Fastify 可能返回原始字符串，也可能已经把 JSON 解析成对象。
  let finalBody: string | undefined;
  if (method !== 'GET' && method !== 'HEAD') {
    const contentType = (request.headers['content-type'] as string) || '';
    const rawBody = normalizeRequestBody(request.body, contentType);
    if (rawBody !== undefined) {
      finalBody = applyModelMapping(rawBody, contentType, route.modelMappings);
    }
  }

  try {
    const response = await fetch(targetUrl, {
      method,
      headers: forwardHeaders,
      body: finalBody,
    });

    // Hijack for streaming
    reply.hijack();

    reply.raw.statusCode = response.status;
    response.headers.forEach((value, key) => {
      if (!(HOP_BY_HOP_HEADERS as readonly string[]).includes(key.toLowerCase())) {
        reply.raw.setHeader(key, value);
      }
    });

    if (response.body) {
      const nodeStream = Readable.fromWeb(response.body as import('stream/web').ReadableStream);
      nodeStream.on('error', (err: Error) => {
        log(`Stream error: ${err.message}`);
        if (!reply.raw.destroyed) reply.raw.end();
      });
      nodeStream.pipe(reply.raw);
    } else {
      reply.raw.end();
    }
  } catch (err: any) {
    log(`Proxy error: ${err.message}`);
    if (!reply.raw.headersSent) {
      reply.status(502).send({ error: 'Proxy error: ' + err.message });
    } else {
      reply.raw.end();
    }
  }
}
