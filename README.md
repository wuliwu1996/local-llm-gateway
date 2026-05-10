# Local LLM Gateway

A lightweight transparent proxy for routing LLM API requests from clients (Claude Cowork, Claude Desktop, Cursor, Continue, etc.) to upstream providers. Built with Node.js + TypeScript + Fastify.

## Features

- **URL Rewriting** — Map any client-facing path to any upstream API endpoint
- **Header Passthrough** — Authorization, x-api-key, and other headers forwarded as-is
- **Model Mapping** — Client-facing model names transparently mapped to upstream models
- **SSE Streaming** — Supports streaming responses (SSE) without buffering
- **Configuration UI** — Built-in Fastify-served web UI for managing routes

## Security

- **No API Key Storage** — The gateway never saves or displays API keys. Clients configure their own keys and send them via standard headers.
- **Header Redaction** — Sensitive headers (Authorization, Cookie, x-api-key) are always redacted in logs: `[REDACTED]`.
- **Local Only** — Listens on `127.0.0.1` by default, never on `0.0.0.0`.
- **Config Permissions** — Configuration file created with `0600` permissions (owner read/write only).
- **API Key Validation** — The system rejects any configuration that contains an `apiKey` field.

## Quick Start

```bash
npm install
npm run dev
```

Open http://127.0.0.1:8765 in your browser to access the configuration page.

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start in development mode with hot-reload (tsx watch) |
| `npm run build` | Compile TypeScript to JavaScript |
| `npm start` | Start production build |

## Build

```bash
npm install
npm run build
npm start
```
