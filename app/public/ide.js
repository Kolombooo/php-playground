'use strict';
const slot = Number(location.pathname.split('/').pop());
localStorage.setItem('slot', slot);
document.title = `PHP Playground #${slot}`;
document.getElementById('slotBadge').textContent = `Environment #${slot}`;

const $ = (id) => document.getElementById(id);
const base = `/api/slots/${slot}`;
const LANG = { php: 'php', html: 'html', css: 'css', js: 'javascript', json: 'json', md: 'markdown', sql: 'sql', txt: 'plaintext' };

let monaco, editor;
let files = [];                  // [{path,size}]
const models = new Map();        // path -> {model, dirty, timer}
let tabs = [];                   // {id, kind:'file'|'preview', path}
let active = null;               // tab id
const previews = new Map();      // path -> pane element

async function api(url, opts = {}) {
  const res = await fetch(base + url, {
    headers: opts.body ? { 'Content-Type': 'application/json' } : undefined,
    ...opts, body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}
const status = (t) => { $('status').textContent = t; };
const ext = (p) => p.split('.').pop();

// ---------- dialogs ----------
function dialog(title, { input, message, ok = 'OK' } = {}) {
  return new Promise((resolve) => {
    const dlg = $('dlg'); $('dlgTitle').textContent = title; $('dlgOk').textContent = ok;
    const body = $('dlgBody'); body.innerHTML = '';
    let field;
    if (input !== undefined) { field = document.createElement('input'); field.value = input; body.appendChild(field); }
    if (message) { const p = document.createElement('p'); p.textContent = message; body.appendChild(p); }
    const done = (v) => { dlg.close(); resolve(v); };
    $('dlgOk').onclick = () => done(field ? field.value.trim() : true);
    $('dlgCancel').onclick = () => done(null);
    dlg.oncancel = () => resolve(null);
    if (field) field.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); done(field.value.trim()); } };
    dlg.showModal(); if (field) { field.focus(); field.setSelectionRange(0, field.value.lastIndexOf('.') > 0 ? field.value.lastIndexOf('.') : field.value.length); }
  });
}

// ---------- files ----------
async function refreshFiles() {
  files = await api('/files');
  renderSidebar();
}
function renderSidebar() {
  const box = $('files'); box.innerHTML = '';
  for (const f of files) {
    const row = document.createElement('div');
    row.className = 'file' + (active === 'file:' + f.path ? ' active' : '');
    row.innerHTML = '<span class="name"></span><span class="act"><span title="Rename">&#9998;</span><span title="Delete">&#128465;</span></span>';
    row.querySelector('.name').textContent = f.path;
    row.onclick = () => openFile(f.path);
    const [ren, del] = row.querySelectorAll('.act span');
    ren.onclick = (e) => { e.stopPropagation(); renameFile(f.path); };
    del.onclick = (e) => { e.stopPropagation(); deleteFile(f.path); };
    box.appendChild(row);
  }
}
async function getModel(path) {
  if (models.has(path)) return models.get(path);
  const { content } = await api('/file?path=' + encodeURIComponent(path));
  const model = monaco.editor.createModel(content, LANG[ext(path)] || 'plaintext');
  const entry = { model, dirty: false, timer: null };
  model.onDidChangeContent(() => {
    entry.dirty = true; renderTabs(); status('Editing\u2026');
    clearTimeout(entry.timer); entry.timer = setTimeout(() => save(path).catch(() => {}), 1000);   // autosave
  });
  models.set(path, entry);
  return entry;
}
async function save(path) {
  const entry = models.get(path);
  if (!entry || !entry.dirty) return;
  clearTimeout(entry.timer);
  const content = entry.model.getValue();
  try {
    await api('/file', { method: 'PUT', body: { path, content } });
    if (entry.model.getValue() === content) entry.dirty = false;
    status(`Saved ${path}`); renderTabs();
  } catch (e) { status('Save failed: ' + e.message); throw e; }
}
const saveAll = () => Promise.all([...models.keys()].map(save));

async function openFile(path) {
  try { await getModel(path); } catch (e) { return status(e.message); }
  if (!tabs.some((t) => t.id === 'file:' + path)) tabs.push({ id: 'file:' + path, kind: 'file', path });
  activate('file:' + path);
}
async function newFile() {
  const name = await dialog('New file', { input: 'page.php', ok: 'Create' });
  if (!name) return;
  try {
    await api('/file', { method: 'PUT', body: { path: name, content: ext(name) === 'php' ? '<?php\n\n' : '' } });
    await refreshFiles(); await openFile(name);
  } catch (e) { await dialog('Could not create file', { message: e.message, ok: 'OK' }); }
}
async function renameFile(path) {
  const to = await dialog('Rename file', { input: path, ok: 'Rename' });
  if (!to || to === path) return;
  try {
    await save(path);
    await api('/rename', { method: 'POST', body: { from: path, to } });
    closeTab('file:' + path, true); closeTab('preview:' + path, true);
    disposeModel(path); await refreshFiles(); await openFile(to);
  } catch (e) { await dialog('Could not rename', { message: e.message }); }
}
async function deleteFile(path) {
  if (!(await dialog(`Delete ${path}?`, { message: 'This cannot be undone.', ok: 'Delete' }))) return;
  try {
    await api('/file?path=' + encodeURIComponent(path), { method: 'DELETE' });
    closeTab('file:' + path, true); closeTab('preview:' + path, true);
    disposeModel(path); await refreshFiles(); renderTabs();
  } catch (e) { await dialog('Could not delete', { message: e.message }); }
}
function disposeModel(path) {
  const m = models.get(path); if (!m) return;
  clearTimeout(m.timer); m.model.dispose(); models.delete(path);
}

// ---------- tabs ----------
function renderTabs() {
  const bar = $('tabs'); bar.innerHTML = '';
  for (const t of tabs) {
    const el = document.createElement('div');
    el.className = `tab ${t.kind === 'preview' ? 'preview' : ''} ${t.id === active ? 'active' : ''}`;
    const dirty = t.kind === 'file' && models.get(t.path)?.dirty;
    el.innerHTML = '<span class="label"></span>' + (dirty ? '<span class="dot">&#9679;</span>' : '') + '<span class="x" title="Close">&#10005;</span>';
    el.querySelector('.label').textContent = (t.kind === 'preview' ? '\u25B6 ' : '') + t.path;
    el.onclick = () => activate(t.id);
    el.querySelector('.x').onclick = (e) => { e.stopPropagation(); closeTab(t.id); };
    el.onauxclick = (e) => { if (e.button === 1) closeTab(t.id); };
    bar.appendChild(el);
  }
  renderSidebar();
}
function activate(id) {
  active = id;
  const tab = tabs.find((t) => t.id === id);
  document.querySelectorAll('.preview-pane').forEach((p) => p.classList.remove('show'));
  $('empty').style.display = tab ? 'none' : 'flex';
  $('editor').style.visibility = tab && tab.kind === 'file' ? 'visible' : 'hidden';
  if (tab && tab.kind === 'file') { editor.setModel(models.get(tab.path).model); editor.layout(); editor.focus(); }
  if (tab && tab.kind === 'preview') previews.get(tab.path).classList.add('show');
  renderTabs();
}
function closeTab(id, silent) {
  const i = tabs.findIndex((t) => t.id === id); if (i < 0) return;
  const [tab] = tabs.splice(i, 1);
  if (tab.kind === 'preview') { previews.get(tab.path)?.remove(); previews.delete(tab.path); }
  if (active === id && !silent) {
    const next = tabs[Math.min(i, tabs.length - 1)];
    if (next) activate(next.id); else { active = null; editor.setModel(null); activate(null); }
  } else renderTabs();
}

// ---------- preview ----------
function previewUrl(path) { return `/run/${slot}/${path.split('/').map(encodeURIComponent).join('/')}`; }
async function run(path) {
  if (!path) { const t = tabs.find((x) => x.id === active); path = t && t.path; }
  if (!path) return status('Open a file first');
  await saveAll();
  let pane = previews.get(path);
  if (!pane) {
    pane = document.createElement('div'); pane.className = 'preview-pane';
    pane.innerHTML = '<div class="preview-bar"><span class="url"></span><button class="reload" title="Reload">&#8635; Reload</button><button class="ext" title="Open in a new browser tab">&#8599; New tab</button></div><iframe></iframe>';
    pane.querySelector('.url').textContent = previewUrl(path);
    pane.querySelector('.reload').onclick = () => { pane.querySelector('iframe').src = previewUrl(path) + '?_=' + Date.now(); };
    pane.querySelector('.ext').onclick = () => window.open(previewUrl(path), '_blank');
    $('panes').appendChild(pane); previews.set(path, pane);
    tabs.push({ id: 'preview:' + path, kind: 'preview', path });
  }
  pane.querySelector('iframe').src = previewUrl(path);
  activate('preview:' + path);
  status(`Running ${path}`);
}

// ---------- menu ----------
$('menuBtn').onclick = (e) => { e.stopPropagation(); $('menu').classList.toggle('open'); };
document.addEventListener('click', () => $('menu').classList.remove('open'));
$('menu').addEventListener('click', async (e) => {
  const act = e.target.dataset.act; if (!act) return;
  if (act === 'home') return (location.href = '/');
  const files = act === 'resetFiles', msg = files
    ? 'All your files will be deleted and replaced with the starting files.'
    : 'Your database will be wiped and recreated with the original sample data.';
  if (!(await dialog(files ? 'Reset my files?' : 'Reset my database?', { message: msg, ok: 'Reset' }))) return;
  try {
    status('Resetting\u2026');
    await api('/reset', { method: 'POST', body: { what: files ? 'files' : 'database' } });
    if (files) { for (const p of [...models.keys()]) disposeModel(p); tabs.forEach((t) => t.kind === 'preview' && previews.get(t.path)?.remove()); previews.clear(); tabs = []; active = null; editor.setModel(null); await refreshFiles(); activate(null); }
    status('Reset done');
  } catch (err) { status('Reset failed'); dialog('Reset failed', { message: err.message }); }
});
$('newBtn').onclick = newFile;
$('runBtn').onclick = () => run();
window.addEventListener('beforeunload', (e) => { if ([...models.values()].some((m) => m.dirty)) { e.preventDefault(); e.returnValue = ''; } });

// ---------- boot ----------
require.config({ paths: { vs: '/vendor/monaco/vs' } });
require(['vs/editor/editor.main'], async () => {
  monaco = window.monaco;
  editor = monaco.editor.create($('editor'), {
    theme: 'vs-dark', automaticLayout: true, minimap: { enabled: false }, fontSize: 14,
    tabSize: 4, scrollBeyondLastLine: false, quickSuggestions: { other: true, comments: false, strings: true },
    suggestOnTriggerCharacters: true, model: null,
  });
  editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => { const t = tabs.find((x) => x.id === active); if (t && t.kind === 'file') save(t.path); });
  editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => run());
  registerCompletions();
  try {
    await refreshFiles();
    const first = files.find((f) => f.path === 'index.php') || files[0];
    if (first) await openFile(first.path); else activate(null);
    status('Ready \u2014 Ctrl+S saves, Ctrl+Enter runs');
  } catch (e) { status('Could not load: ' + e.message); }
});

function registerCompletions() {
  const C = window.PHP_COMPLETIONS, K = monaco.languages.CompletionItemKind;
  const snippetRule = monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet;
  monaco.languages.registerCompletionItemProvider('php', {
    triggerCharacters: ['>', '$', ':'],
    provideCompletionItems(model, pos) {
      const word = model.getWordUntilPosition(pos);
      const range = { startLineNumber: pos.lineNumber, endLineNumber: pos.lineNumber, startColumn: word.startColumn, endColumn: word.endColumn };
      const before = model.getValueInRange({ startLineNumber: pos.lineNumber, startColumn: 1, endLineNumber: pos.lineNumber, endColumn: pos.column });
      if (/->\s*\w*$/.test(before))
        return { suggestions: C.methods.map(([n, args]) => ({ label: n, kind: args.startsWith('(') ? K.Method : K.Property, insertText: args.startsWith('(') ? `${n}($0)` : n, insertTextRules: snippetRule, detail: args ? n + args : 'property', range })) };
      const out = [];
      for (const f of C.functions) out.push({ label: f.name, kind: K.Function, detail: f.name + f.sig, insertText: `${f.name}($0)`, insertTextRules: snippetRule, range });
      const snipNames = new Set(C.snippets.map((x) => x[0]));
      for (const k of C.keywords.filter((k) => !snipNames.has(k))) out.push({ label: k, kind: K.Keyword, insertText: k, range });
      for (const v of C.superglobals) out.push({ label: v, kind: K.Variable, insertText: v, range });
      for (const [label, body, doc] of C.snippets) out.push({ label, kind: K.Snippet, insertText: body, insertTextRules: snippetRule, documentation: doc, detail: doc, range });
      // variables already used in this file
      const seen = new Set(); for (const m of model.getValue().matchAll(/\$[A-Za-z_]\w*/g)) seen.add(m[0]);
      for (const v of seen) out.push({ label: v, kind: K.Variable, insertText: v, range });
      return { suggestions: out };
    },
  });
}
