import { createServer } from 'node:http';
import worker from './src/index.js';

const HOST = '127.0.0.1';
const PORT = Number(process.env.PORT || 8787);
const env = {
  davidaiworkgroqapikey: process.env.davidaiworkgroqapikey || '',
  geminiapikey: process.env.geminiapikey || '',
  GROQ_MODEL: process.env.GROQ_MODEL || 'openai/gpt-oss-120b',
  GEMINI_MODEL: process.env.GEMINI_MODEL || 'gemini-3.8-flash',
  ALLOWED_ORIGINS: process.env.ALLOWED_ORIGINS || 'http://127.0.0.1:4173,http://localhost:4173'
};

const server = createServer(async (incoming, outgoing) => {
  try {
    const chunks = [];
    for await (const chunk of incoming) chunks.push(chunk);
    const bodyBuffer = Buffer.concat(chunks);
    const headers = new Headers();
    for (const [key, value] of Object.entries(incoming.headers)) {
      if (Array.isArray(value)) headers.set(key, value.join(', '));
      else if (value !== undefined) headers.set(key, String(value));
    }
    const url = `http://${HOST}:${PORT}${incoming.url || '/'}`;
    const method = incoming.method || 'GET';
    const request = new Request(url, {
      method,
      headers,
      body: ['GET', 'HEAD'].includes(method) || bodyBuffer.length === 0 ? undefined : bodyBuffer,
      ...(bodyBuffer.length && !['GET', 'HEAD'].includes(method) ? { duplex: 'half' } : {})
    });
    const response = await worker.fetch(request, env);
    outgoing.writeHead(response.status, Object.fromEntries(response.headers.entries()));
    if (!response.body) { outgoing.end(); return; }
    const reader = response.body.getReader();
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      if (!outgoing.write(Buffer.from(value))) await new Promise(resolve => outgoing.once('drain', resolve));
    }
    outgoing.end();
  } catch (error) {
    outgoing.writeHead(500, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    outgoing.end(JSON.stringify({ error: 'Local development server failed to handle the request.' }));
    process.stderr.write(`${error?.stack || error}\n`);
  }
});

server.listen(PORT, HOST, () => {
  process.stdout.write(`DAVID AI STUDIO local API listening on http://${HOST}:${PORT}\n`);
  process.stdout.write('Loopback only. Do not expose this development server to the public internet.\n');
});
