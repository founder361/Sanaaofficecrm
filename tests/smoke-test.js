const http = require('http');
const { spawn } = require('child_process');

const PORT = 3099;
const base = `http://127.0.0.1:${PORT}`;
const server = spawn(process.execPath, ['server.js'], {
  cwd: process.cwd(),
  env: { ...process.env, PORT: String(PORT) },
  stdio: ['ignore', 'pipe', 'pipe']
});

function request(path, options = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, base);
    const body = options.body ? JSON.stringify(options.body) : null;
    const req = http.request(url, {
      method: options.method || 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
        ...(body ? { 'Content-Length': Buffer.byteLength(body) } : {})
      }
    }, res => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const parsed = data ? JSON.parse(data) : {};
          if (res.statusCode >= 400) return reject(new Error(parsed.error || `HTTP ${res.statusCode}`));
          resolve(parsed);
        } catch (err) {
          reject(err);
        }
      });
    });
    req.on('error', reject);
    if (body) req.write(body);
    req.end();
  });
}

async function waitForServer() {
  for (let i = 0; i < 40; i++) {
    try {
      await request('/api/health');
      return;
    } catch (err) {
      await new Promise(resolve => setTimeout(resolve, 150));
    }
  }
  throw new Error('Server did not start');
}

(async () => {
  try {
    await waitForServer();
    const login = await request('/api/auth/login', { method: 'POST', body: { email: 'admin@sanaa.office', password: 'Sanaa@2026' } });
    if (!login.token) throw new Error('No token returned');
    const boot = await request('/api/bootstrap', { token: login.token });
    if (!boot.boards.length || !boot.crm.deals.length || !boot.employees.length) throw new Error('Seed data missing');
    const card = await request('/api/cards', {
      method: 'POST',
      token: login.token,
      body: { boardId: boot.boards[0].id, columnId: boot.columns.find(c => c.boardId === boot.boards[0].id).id, title: 'Smoke test card' }
    });
    if (!card.card.id) throw new Error('Card create failed');
    console.log('Smoke test passed');
  } catch (err) {
    console.error(err);
    process.exitCode = 1;
  } finally {
    server.kill('SIGTERM');
  }
})();
