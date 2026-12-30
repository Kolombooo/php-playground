'use strict';
const express = require('express');
const fs = require('fs/promises');
const path = require('path');
const crypto = require('crypto');
const mysql = require('mysql2/promise');

const WORKSPACES = process.env.WORKSPACES_DIR || '/workspaces';
const SAMPLE_SQL = process.env.SAMPLE_SQL || path.join(__dirname, 'sample.sql');
const SECRET = process.env.SLOT_SECRET || '';
const MYSQL_HOST = process.env.MYSQL_HOST || 'mysql';
const MYSQL_ROOT_PASSWORD = process.env.MYSQL_ROOT_PASSWORD || '';
const SLOTS = 50;
const MAX_FILE_BYTES = 256 * 1024;
const MAX_FILES = 100;
const ALLOWED_EXT = new Set(['php', 'html', 'css', 'js', 'json', 'txt', 'md', 'sql']);
const SEGMENT = /^[A-Za-z0-9_][A-Za-z0-9_.-]*$/;

if (!SECRET) { console.error('SLOT_SECRET is required'); process.exit(1); }

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '400kb' }));

const lastActive = new Array(SLOTS + 1).fill(0);

// Must match mysql/init-slots.sh
const dbPassword = (n) =>
  crypto.createHash('sha256').update(`${SECRET}:student_${n}`).digest('hex').slice(0, 32);

const slotDir = (n) => path.join(WORKSPACES, String(n));
const httpError = (status, message) => Object.assign(new Error(message), { status });

function validRelPath(rel) {
  if (typeof rel !== 'string' || rel.length > 120) throw httpError(400, 'Invalid file name');
  const parts = rel.split('/');
  if (parts.length > 4 || !parts.every((p) => SEGMENT.test(p) && !p.includes('..')))
    throw httpError(400, 'Use letters, numbers, _ - . in names (max 3 folders deep)');
  const ext = parts[parts.length - 1].split('.').pop();
  if (!parts[parts.length - 1].includes('.') || !ALLOWED_EXT.has(ext))
    throw httpError(400, `File type must be one of: ${[...ALLOWED_EXT].join(', ')}`);
  return parts.join('/');
}

async function safeAbs(n, rel, { forWrite = false } = {}) {
  rel = validRelPath(rel);
  const root = await fs.realpath(slotDir(n));
  const abs = path.join(root, rel);
  if (!abs.startsWith(root + path.sep)) throw httpError(400, 'Invalid path');
  // Refuse to follow symlinks anywhere along the way
  let real;
  try { real = await fs.realpath(forWrite ? path.dirname(abs) : abs); }
  catch (e) { if (e.code === 'ENOENT' && forWrite) return abs; if (e.code === 'ENOENT') throw httpError(404, 'Not found'); throw e; }
  const check = forWrite ? path.join(real, path.basename(abs)) : real;
  if (!check.startsWith(root + path.sep)) throw httpError(400, 'Invalid path');
  return abs;
}

async function ensureSlot(n) {
  const dir = slotDir(n);
  await fs.mkdir(path.join(dir, '.sessions'), { recursive: true });
  try {
    await fs.writeFile(path.join(dir, '.initialized'), '', { flag: 'wx' });
  } catch (e) { if (e.code === 'EEXIST') return; throw e; }
  await writeStarterFiles(n);
}

async function writeStarterFiles(n) {
  const tpl = await fs.readFile(path.join(__dirname, 'template', 'database.php.tpl'), 'utf8');
  const db = tpl.replaceAll('__SLOT__', String(n)).replaceAll('__PASSWORD__', dbPassword(n));
  await fs.writeFile(path.join(slotDir(n), 'database.php'), db);
  await fs.copyFile(path.join(__dirname, 'template', 'index.php.tpl'), path.join(slotDir(n), 'index.php'));
}

async function listFiles(n) {
  const root = slotDir(n);
  const out = [];
  async function walk(dir, prefix) {
    for (const e of await fs.readdir(dir, { withFileTypes: true })) {
      if (e.name.startsWith('.') || e.isSymbolicLink()) continue;
      if (e.isDirectory()) { if (prefix.split('/').length < 4) await walk(path.join(dir, e.name), `${prefix}${e.name}/`); }
      else if (e.isFile() && out.length < 500) {
        const st = await fs.stat(path.join(dir, e.name));
        out.push({ path: prefix + e.name, size: st.size });
      }
    }
  }
  await walk(root, '');
  return out.sort((a, b) => a.path.localeCompare(b.path));
}

async function resetFiles(n) {
  const dir = slotDir(n);
  for (const name of await fs.readdir(dir)) await fs.rm(path.join(dir, name), { recursive: true, force: true });
  await ensureSlot(n);
}

async function resetDatabase(n) {
  const sql = await fs.readFile(SAMPLE_SQL, 'utf8');
  const conn = await mysql.createConnection({
    host: MYSQL_HOST, user: 'root', password: MYSQL_ROOT_PASSWORD, multipleStatements: true,
  });
  try {
    await conn.query(`DROP DATABASE IF EXISTS \`slot_${n}\`; CREATE DATABASE \`slot_${n}\` CHARACTER SET utf8mb4; USE \`slot_${n}\`;`);
    await conn.query(sql);
  } finally { await conn.end(); }
}

// ---- API ----
const api = express.Router();

api.get('/slots', (req, res) => res.json(lastActive.slice(1)));

api.param('n', (req, res, next, v) => {
  const n = Number(v);
  if (!Number.isInteger(n) || n < 1 || n > SLOTS) return res.status(404).json({ error: 'No such slot' });
  req.slot = n;
  lastActive[n] = Date.now();
  ensureSlot(n).then(() => next(), next);
});

api.get('/slots/:n/files', async (req, res) => res.json(await listFiles(req.slot)));

api.get('/slots/:n/file', async (req, res) => {
  const abs = await safeAbs(req.slot, req.query.path);
  res.json({ path: req.query.path, content: await fs.readFile(abs, 'utf8') });
});

api.put('/slots/:n/file', async (req, res) => {
  const { path: rel, content } = req.body || {};
  if (typeof content !== 'string' || Buffer.byteLength(content) > MAX_FILE_BYTES)
    throw httpError(413, 'File too large (max 256 KB)');
  const abs = await safeAbs(req.slot, rel, { forWrite: true });
  let exists = true;
  try { await fs.access(abs); } catch { exists = false; }
  if (!exists && (await listFiles(req.slot)).length >= MAX_FILES) throw httpError(400, 'Too many files (max 100)');
  await fs.mkdir(path.dirname(abs), { recursive: true });
  await safeAbs(req.slot, rel, { forWrite: true });
  await fs.writeFile(abs, content);
  res.json({ ok: true });
});

api.delete('/slots/:n/file', async (req, res) => {
  await fs.rm(await safeAbs(req.slot, req.query.path));
  res.json({ ok: true });
});

api.post('/slots/:n/rename', async (req, res) => {
  const { from, to } = req.body || {};
  const a = await safeAbs(req.slot, from);
  const b = await safeAbs(req.slot, to, { forWrite: true });
  try { await fs.access(b); throw httpError(409, 'A file with that name already exists'); }
  catch (e) { if (e.status) throw e; }
  await fs.mkdir(path.dirname(b), { recursive: true });
  await fs.rename(a, b);
  res.json({ ok: true });
});

api.post('/slots/:n/reset', async (req, res) => {
  const what = req.body && req.body.what;
  if (what === 'files' || what === 'all') await resetFiles(req.slot);
  if (what === 'database' || what === 'all') await resetDatabase(req.slot);
  if (!['files', 'database', 'all'].includes(what)) throw httpError(400, 'what must be files, database or all');
  res.json({ ok: true });
});

// Express 4 does not catch async errors by itself
for (const layer of api.stack) {
  if (layer.route) for (const l of layer.route.stack) {
    const fn = l.handle;
    if (fn.length < 4) l.handle = (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
  }
}
app.use('/api', api);

// ---- Pages & assets ----
app.use('/vendor/monaco', express.static(path.join(__dirname, 'node_modules/monaco-editor/min'), { maxAge: '7d' }));
app.use('/static', express.static(path.join(__dirname, 'public')));
app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'public/index.html')));
app.get('/ide/:n', (req, res) => {
  const n = Number(req.params.n);
  if (!Number.isInteger(n) || n < 1 || n > SLOTS) return res.redirect('/');
  res.sendFile(path.join(__dirname, 'public/ide.html'));
});

app.use((err, req, res, next) => {
  const status = err.status || 500;
  if (status === 500) console.error(err);
  res.status(status).json({ error: status === 500 ? 'Server error' : err.message });
});

const port = Number(process.env.PORT || 3000);
app.listen(port, () => console.log(`IDE app listening on ${port}`));
