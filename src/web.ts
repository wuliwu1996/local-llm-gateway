import { type FastifyInstance } from 'fastify';
import type { AppConfig } from './types';
import { loadConfig, saveConfig, validateConfig } from './config';
import { log } from './utils';

const HTML_PAGE = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Local LLM Gateway - Configuration</title>
<style>
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;background:#f5f5f5;color:#333;padding:24px;max-width:960px;margin:0 auto}
h1{font-size:24px;margin-bottom:8px}
.subtitle{color:#666;font-size:14px;margin-bottom:24px}
.route-card{background:#fff;border:1px solid #ddd;border-radius:8px;padding:16px;margin-bottom:12px}
.route-card:hover{border-color:#bbb}
.route-header{display:flex;align-items:center;gap:12px;margin-bottom:12px;flex-wrap:wrap}
.route-header .id-input{font-family:monospace;font-size:13px;font-weight:600;border:1px solid #ccc;border-radius:4px;padding:4px 8px;width:200px}
.route-header .enabled-label{display:flex;align-items:center;gap:4px;font-size:13px;cursor:pointer;user-select:none}
.route-header .delete-btn{margin-left:auto;background:#fef2f2;color:#d32f2f;border:1px solid #fecaca;border-radius:4px;padding:4px 12px;cursor:pointer;font-size:13px}
.route-header .delete-btn:hover{background:#fee2e2}
.route-field{display:flex;gap:12px;margin-bottom:8px;align-items:center;flex-wrap:wrap}
.route-field label{font-size:13px;color:#666;min-width:90px;flex-shrink:0}
.route-field input,.route-field select{flex:1;min-width:200px;border:1px solid #ccc;border-radius:4px;padding:6px 8px;font-size:13px}
.route-field input:focus,.route-field select:focus{outline:none;border-color:#4a90d9;box-shadow:0 0 0 2px rgba(74,144,217,.2)}
.route-mappings{margin-top:8px}
.route-mappings label{font-size:13px;color:#666;display:block;margin-bottom:6px}
.mapping-row{display:flex;align-items:center;gap:6px;margin-bottom:4px}
.mapping-row input{flex:1;min-width:120px;border:1px solid #ccc;border-radius:4px;padding:5px 8px;font-size:12px;font-family:monospace}
.mapping-row input:focus{outline:none;border-color:#4a90d9;box-shadow:0 0 0 2px rgba(74,144,217,.2)}
.mapping-arrow{color:#999;font-size:14px;flex-shrink:0}
.remove-mapping-btn{background:#fef2f2;color:#d32f2f;border:1px solid #fecaca;border-radius:4px;padding:2px 8px;cursor:pointer;font-size:14px;line-height:1.4}
.remove-mapping-btn:hover{background:#fee2e2}
.add-mapping-btn{background:#f5f5f5;color:#666;border:1px dashed #ccc;border-radius:4px;padding:4px 12px;cursor:pointer;font-size:12px;margin-top:2px}
.add-mapping-btn:hover{background:#eee;color:#333}
.actions{display:flex;gap:12px;margin:20px 0;flex-wrap:wrap;align-items:center}
.actions button,.add-btn{padding:8px 20px;border-radius:6px;border:1px solid #ccc;cursor:pointer;font-size:14px;background:#fff}
.actions button:hover,.add-btn:hover{background:#f0f0f0}
.actions .save-btn{background:#4a90d9;color:#fff;border-color:#4a90d9}
.actions .save-btn:hover{background:#357abd}
.actions .save-btn:disabled{opacity:.6;cursor:not-allowed}
#save-status{margin-top:8px;font-size:13px;padding:8px 12px;border-radius:4px;display:none}
#save-status.success{background:#f0fdf4;color:#166534;border:1px solid #bbf7d0;display:block}
#save-status.error{background:#fef2f2;color:#991b1b;border:1px solid #fecaca;display:block}
.usage{margin-top:24px;background:#fff;border:1px solid #ddd;border-radius:8px;padding:16px}
.usage h3{font-size:16px;margin-bottom:12px}
.usage code{display:block;background:#f8f8f8;border:1px solid #eee;border-radius:4px;padding:8px 12px;margin:6px 0;font-size:13px;word-break:break-all}
.usage p{font-size:13px;color:#666;margin:4px 0}
.empty-msg{color:#999;font-size:14px;text-align:center;padding:24px}
.header-bar{display:flex;justify-content:space-between;align-items:center;margin-bottom:16px}
.loading{text-align:center;padding:40px;color:#999}
.error-banner{background:#fef2f2;color:#991b1b;border:1px solid #fecaca;border-radius:8px;padding:16px;margin-bottom:16px}
</style>
</head>
<body>
<h1>Local LLM Gateway</h1>
<p class="subtitle">Configuration Manager &mdash; Routes are matched by longest prefix. Edit below and click Save.</p>

<div id="app">
  <div class="loading">Loading configuration...</div>
</div>

<div id="save-status"></div>

<div class="usage">
  <h3>使用说明（以下以anthropic举例）</h3>

  <p><strong>一、单一路由（最简单）：</strong></p>
  <p>配置一个路由，Local Prefix = <code>/anthropic</code> Target URL 指向你的上游 API。</p>
  <code>http://127.0.0.1:8765/anthropic</code>
  <p>在 Claude Cowork / Claude Desktop 中将此设为 Base URL，API Key 填写上游密钥。</p>

  <p style="margin-top:12px"><strong>二、多模型供应商（推荐）：</strong></p>
  <p>每个供应商配置一个路由，Local Prefix 使用嵌套路径区分，Target URL 指向各供应商提供的 Anthropic 兼容接口：</p>
  <table style="width:100%;border-collapse:collapse;font-size:13px;margin:8px 0">
    <tr style="background:#f0f0f0">
      <th style="padding:6px 10px;border:1px solid #ddd;text-align:left">路由 ID</th>
      <th style="padding:6px 10px;border:1px solid #ddd;text-align:left">Local Prefix</th>
      <th style="padding:6px 10px;border:1px solid #ddd;text-align:left">Target URL（Anthropic 接口）</th>
      <th style="padding:6px 10px;border:1px solid #ddd;text-align:left">Model Mapping 示例</th>
    </tr>
    <tr>
      <td style="padding:6px 10px;border:1px solid #ddd"><code>deepseek</code></td>
      <td style="padding:6px 10px;border:1px solid #ddd"><code>/deepseek/anthropic</code></td>
      <td style="padding:6px 10px;border:1px solid #ddd"><code>https://api.deepseek.com/anthropic</code></td>
      <td style="padding:6px 10px;border:1px solid #ddd"><code>claude-3-5-sonnet → deepseek-chat</code></td>
    </tr>
    <tr style="background:#fafafa">
      <td style="padding:6px 10px;border:1px solid #ddd"><code>minimax</code></td>
      <td style="padding:6px 10px;border:1px solid #ddd"><code>/minimax/anthropic</code></td>
      <td style="padding:6px 10px;border:1px solid #ddd"><code>https://api.minimax.chat/anthropic</code></td>
      <td style="padding:6px 10px;border:1px solid #ddd"><code>claude-3-5-sonnet → minmax-text-01</code></td>
    </tr>
    <tr>
      <td style="padding:6px 10px;border:1px solid #ddd"><code>kimi</code></td>
      <td style="padding:6px 10px;border:1px solid #ddd"><code>/kimi/anthropic</code></td>
      <td style="padding:6px 10px;border:1px solid #ddd"><code>https://api.moonshot.cn/anthropic</code></td>
      <td style="padding:6px 10px;border:1px solid #ddd"><code>claude-3-5-sonnet → moonshot-v1-8k</code></td>
    </tr>
    <tr style="background:#fafafa">
      <td style="padding:6px 10px;border:1px solid #ddd"><code>glm</code></td>
      <td style="padding:6px 10px;border:1px solid #ddd"><code>/glm/anthropic</code></td>
      <td style="padding:6px 10px;border:1px solid #ddd"><code>https://open.bigmodel.cn/anthropic</code></td>
      <td style="padding:6px 10px;border:1px solid #ddd"><code>claude-3-5-sonnet → glm-4-plus</code></td>
    </tr>
  </table>
  <p>注意：Target URL 需填入各供应商实际提供的 Anthropic 兼容接口地址，以上为常见格式，请以官方文档为准。</p>
  <p>然后在 Claude Cowork / Claude Desktop 中创建不同的 Project 或配置，每个使用不同的 Base URL：</p>
  <code>http://127.0.0.1:8765/deepseek/anthropic</code>
  <code>http://127.0.0.1:8765/minimax/anthropic</code>
  <code>http://127.0.0.1:8765/kimi/anthropic</code>
  <code>http://127.0.0.1:8765/glm/anthropic</code>
  <p>API Key 分别填写对应供应商的密钥。Model 可自定义填写，真实模型对应供应商提供的真实模型不能有误。配置完毕，服务会自动映射到实际模型。</p>

</div>

<script>
const API = {};
API.getConfig = () => fetch('/api/config').then(r => { if (!r.ok) throw new Error('Failed to load config'); return r.json(); });
API.saveConfig = (config) => fetch('/api/config', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(config) }).then(r => r.json());

function createEmptyRoute() {
  return { id: '', name: '', localPrefix: '/', targetBaseUrl: 'https://', enabled: true, modelMappings: {} };
}

function esc(s) {
  if (!s) return '';
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');
}

let currentConfig = null;

function updateRoute(index, field, value) {
  if (!currentConfig) return;
  currentConfig.routes[index][field] = value;
}

function renderApp(config) {
  const host = (config.server && config.server.host) || '127.0.0.1';
  const port = (config.server && config.server.port) || 8765;
  const routes = config.routes || [];

  let html = '<div class="header-bar"><span>Server: <strong>' + host + ':' + port + '</strong></span>';
  html += '<button class="add-btn" onclick="addRoute()">+ Add Route</button></div>';

  if (routes.length === 0) {
    html += '<div class="empty-msg">No routes configured.</div>';
  } else {
    html += '<div id="route-list">';
    routes.forEach((route, i) => {
      html += '<div class="route-card" data-index="' + i + '">';
      html += '<div class="route-header">';
      html += '<input class="id-input" type="text" value="' + esc(route.id) + '" placeholder="route-id" oninput="updateRoute(' + i + ', ' + "'id'" + ', this.value)" />';
      html += '<label class="enabled-label"><input type="checkbox" ' + (route.enabled ? 'checked' : '') + ' onchange="updateRoute(' + i + ', ' + "'enabled'" + ', this.checked)" /> Enabled</label>';
      html += '<button class="delete-btn" onclick="deleteRoute(' + i + ')">Delete</button>';
      html += '</div>';

      html += '<div class="route-field"><label>Name</label><input type="text" value="' + esc(route.name) + '" placeholder="Display name" oninput="updateRoute(' + i + ', ' + "'name'" + ', this.value)" /></div>';
      html += '<div class="route-field"><label>Local Prefix</label><input type="text" value="' + esc(route.localPrefix) + '" placeholder="/anthropic" oninput="updateRoute(' + i + ', ' + "'localPrefix'" + ', this.value)" /></div>';
      html += '<div class="route-field"><label>Target URL</label><input type="text" value="' + esc(route.targetBaseUrl) + '" placeholder="https://api.deepseek.com" oninput="updateRoute(' + i + ', ' + "'targetBaseUrl'" + ', this.value)" /></div>';

      html += '<div class="route-mappings">';
      html += '<label>Model Mappings</label>';
      html += '<div class="mapping-rows">';
      var mapKeys = Object.keys(route.modelMappings || {});
      for (var mi = 0; mi < mapKeys.length; mi++) {
        var mk = mapKeys[mi];
        var mv = route.modelMappings[mk];
        html += '<div class="mapping-row">';
        html += '<input type="text" value="' + esc(mk) + '" placeholder="配置模型名" onchange="updateMapping(' + i + ', ' + mi + ', ' + "'client'" + ', this.value)" />';
        html += '<span class="mapping-arrow">→</span>';
        html += '<input type="text" value="' + esc(mv) + '" placeholder="真实模型名" oninput="updateMapping(' + i + ', ' + mi + ', ' + "'actual'" + ', this.value)" />';
        html += '<button class="remove-mapping-btn" onclick="removeMapping(' + i + ', ' + mi + ')">×</button>';
        html += '</div>';
      }
      html += '<button class="add-mapping-btn" onclick="addMapping(' + i + ')">+ 添加映射</button>';
      html += '</div></div>';
      html += '</div>';
    });
    html += '</div>';
  }

  html += '<div class="actions">';
  html += '<button class="save-btn" onclick="saveConfig()" id="save-btn">Save Configuration</button>';
  html += '</div>';

  document.getElementById('app').innerHTML = html;
}

function addRoute() {
  if (!currentConfig) return;
  currentConfig.routes.push(createEmptyRoute());
  renderApp(currentConfig);
}

function deleteRoute(index) {
  if (!currentConfig) return;
  const name = currentConfig.routes[index].name || currentConfig.routes[index].id || 'unnamed';
  if (!confirm('Delete route "' + name + '"?')) return;
  currentConfig.routes.splice(index, 1);
  renderApp(currentConfig);
}

function addMapping(routeIndex) {
  if (!currentConfig) return;
  const mappings = currentConfig.routes[routeIndex].modelMappings;
  let key = 'new-model';
  let counter = 1;
  while (key in mappings) { counter++; key = 'new-model-' + counter; }
  mappings[key] = '';
  renderApp(currentConfig);
}

function removeMapping(routeIndex, mappingIndex) {
  if (!currentConfig) return;
  const route = currentConfig.routes[routeIndex];
  const keys = Object.keys(route.modelMappings);
  delete route.modelMappings[keys[mappingIndex]];
  renderApp(currentConfig);
}

function updateMapping(routeIndex, mappingIndex, field, value) {
  if (!currentConfig) return;
  const route = currentConfig.routes[routeIndex];
  const keys = Object.keys(route.modelMappings);
  const oldKey = keys[mappingIndex];
  if (field === 'client') {
    const val = route.modelMappings[oldKey];
    // 按原始顺序重建对象，替换旧 key 为新 key，避免顺序错乱
    const newMappings = {};
    for (let k = 0; k < keys.length; k++) {
      const key = keys[k];
      newMappings[key === oldKey ? value : key] = route.modelMappings[key];
    }
    route.modelMappings = newMappings;
    renderApp(currentConfig); // 重渲染 DOM，保持映射索引同步
  } else if (field === 'actual') {
    route.modelMappings[oldKey] = value;
  }
}

function saveConfig() {
  // 先让当前聚焦的输入框失焦，确保 onchange 事件全部触发完毕
  if (document.activeElement && document.activeElement.tagName === 'INPUT') {
    document.activeElement.blur();
  }
  const btn = document.getElementById('save-btn');
  btn.disabled = true;
  btn.textContent = 'Saving...';
  const status = document.getElementById('save-status');
  status.className = '';
  status.style.display = 'none';

  API.saveConfig(currentConfig).then(result => {
    btn.disabled = false;
    btn.textContent = 'Save Configuration';
    if (result.ok || result.error === undefined) {
      status.className = 'success';
      status.textContent = 'Configuration saved successfully!';
      status.style.display = 'block';
      setTimeout(() => { status.style.display = 'none'; }, 3000);
    } else {
      status.className = 'error';
      status.textContent = 'Error: ' + (result.error || JSON.stringify(result));
      status.style.display = 'block';
    }
  }).catch(err => {
    btn.disabled = false;
    btn.textContent = 'Save Configuration';
    status.className = 'error';
    status.textContent = 'Network error: ' + err.message;
    status.style.display = 'block';
  });
}
API.getConfig().then(config => {
  currentConfig = config;
  renderApp(config);
}).catch(err => {
  document.getElementById('app').innerHTML = '<div class="error-banner">Failed to load configuration: ' + esc(err.message) + '</div>';
});
</script>
</body>
</html>`;

export function registerWebRoutes(fastify: FastifyInstance, config: AppConfig): void {
  // GET / - HTML configuration page
  fastify.get('/', async (_req, reply) => {
    reply.type('text/html; charset=utf-8').send(HTML_PAGE);
  });

  // GET /api/config - load configuration
  fastify.get('/api/config', async (_req, reply) => {
    try {
      const loadedConfig = loadConfig();
      Object.assign(config, loadedConfig);
      reply.send(loadedConfig);
    } catch (err: any) {
      log('Error loading config: ' + err.message);
      reply.status(500).send({ error: 'Failed to load configuration' });
    }
  });

  // POST /api/config - save configuration
  fastify.post('/api/config', async (req, reply) => {
    try {
      // req.body may already be parsed by Fastify's default JSON parser (for application/json)
      // or be a raw string (via the '*' content type parser in index.ts)
      let parsed: unknown;
      if (typeof req.body === 'string') {
        try {
          parsed = JSON.parse(req.body);
        } catch {
          reply.status(400).send({ error: 'Invalid JSON body' });
          return;
        }
      } else {
        parsed = req.body;
      }
      const result = validateConfig(parsed as any);
      if (!result.valid) {
        reply.status(400).send({ error: 'Validation failed', details: result.errors });
        return;
      }
      saveConfig(parsed as any);
      Object.assign(config, parsed);
      reply.send({ ok: true });
    } catch (err: any) {
      log('Error saving config: ' + err.message);
      reply.status(500).send({ error: 'Failed to save configuration' });
    }
  });
}
