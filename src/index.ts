import Fastify from 'fastify';
import type { AppConfig } from './types';
import { loadConfig } from './config';
import { registerWebRoutes } from './web';
import { proxyHandler } from './proxy';
import { log } from './utils';

let currentConfig: AppConfig = loadConfig();

async function main(): Promise<void> {
  const fastify = Fastify({
    logger: false,
  });

  // Parse all request bodies as raw strings
  fastify.addContentTypeParser('*', { parseAs: 'string' }, function (_req, body, done) {
    done(null, body);
  });

  // Register web routes (/, /api/*)
  registerWebRoutes(fastify, currentConfig);

  // Catch-all proxy route — registered last so specific routes take precedence
  fastify.all('/*', async (request, reply) => {
    const fullUrl = request.url;
    const qIndex = fullUrl.indexOf('?');
    const path = qIndex >= 0 ? fullUrl.slice(0, qIndex) : fullUrl;

    // Safety check: these should not reach here
    if (path === '/' || path.startsWith('/api/')) {
      reply.status(404).send({ error: 'Not found' });
      return;
    }

    // Reload config on each proxy request so saved changes take effect
    try {
      currentConfig = loadConfig();
    } catch {
      // keep existing
    }

    return proxyHandler(request, reply, currentConfig);
  });

  const host = currentConfig.server?.host || '127.0.0.1';
  const port = currentConfig.server?.port || 8765;

  try {
    await fastify.listen({ host, port });
    log(`Server listening on http://${host}:${port}`);
    log(`Configuration page: http://${host}:${port}/`);
  } catch (err) {
    log(`Failed to start server: ${err}`);
    process.exit(1);
  }
}

process.on('SIGINT', () => { log('Shutting down...'); process.exit(0); });
process.on('SIGTERM', () => { log('Shutting down...'); process.exit(0); });

main();
