const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const PORT = Number(process.env.PORT || 3000);
const API_KEY = process.env.LLM_API_KEY;
const MODEL = process.env.LLM_MODEL || 'gpt-4.1-mini';
const BASE_URL = (process.env.LLM_BASE_URL || 'https://api.openai.com/v1').replace(/\/+$/, '');
const PUBLIC_DIR = path.join(__dirname, 'public');
const MAX_BODY = 1_000_000;

const mimeTypes = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml' };

function sendJson(res, status, body) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  res.end(JSON.stringify(body));
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', chunk => {
      data += chunk;
      if (data.length > MAX_BODY) {
        reject(Object.assign(new Error('Request is too large.'), { status: 413 }));
        req.destroy();
      }
    });
    req.on('end', () => {
      try { resolve(JSON.parse(data || '{}')); }
      catch { reject(Object.assign(new Error('Request body must be valid JSON.'), { status: 400 })); }
    });
    req.on('error', reject);
  });
}

async function handleChat(req, res) {
  if (!API_KEY) return sendJson(res, 503, { error: 'LLM_API_KEY is not set. Add your provider key and restart the server.' });
  try {
    const body = await readJson(req);
    if (!Array.isArray(body.messages) || body.messages.length === 0) {
      return sendJson(res, 400, { error: 'Send at least one message.' });
    }
    const messages = body.messages.map(message => {
      if (!message || !['user', 'assistant'].includes(message.role) || typeof message.content !== 'string') {
        throw Object.assign(new Error('Messages must have a user or assistant role and text content.'), { status: 400 });
      }
      return { role: message.role, content: message.content.slice(0, 20_000) };
    });

    const upstream = await fetch(`${BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: { 'authorization': `Bearer ${API_KEY}`, 'content-type': 'application/json' },
      body: JSON.stringify({ model: MODEL, messages, temperature: 0.7 })
    });
    const result = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      const detail = result.error?.message || `Provider returned HTTP ${upstream.status}.`;
      return sendJson(res, 502, { error: `LLM request failed: ${detail}` });
    }
    const answer = result.choices?.[0]?.message?.content;
    if (typeof answer !== 'string' || !answer.trim()) {
      return sendJson(res, 502, { error: 'The LLM returned no text. Try again or choose another model.' });
    }
    sendJson(res, 200, { answer, model: result.model || MODEL });
  } catch (error) {
    sendJson(res, error.status || 502, { error: error.message || 'Could not reach the LLM provider.' });
  }
}

function serveStatic(req, res) {
  const pathname = new URL(req.url, 'http://localhost').pathname;
  const requested = pathname === '/' ? 'index.html' : decodeURIComponent(pathname).replace(/^\/+/, '');
  const file = path.resolve(PUBLIC_DIR, requested);
  if (!file.startsWith(PUBLIC_DIR + path.sep)) return sendJson(res, 403, { error: 'Forbidden.' });
  fs.readFile(file, (error, contents) => {
    if (error) return sendJson(res, 404, { error: 'Not found.' });
    res.writeHead(200, { 'content-type': mimeTypes[path.extname(file)] || 'application/octet-stream', 'x-content-type-options': 'nosniff' });
    res.end(contents);
  });
}

const server = http.createServer((req, res) => {
  if (req.method === 'POST' && req.url === '/api/chat') return handleChat(req, res);
  if (req.method === 'GET') return serveStatic(req, res);
  sendJson(res, 405, { error: 'Method not allowed.' });
});

server.listen(PORT, () => console.log(`Chatbot ready at http://localhost:${PORT}`));
