// Local test harness: runs Code.gs in Node with mocked Google services and serves Index.html.
// Usage: node dev/server.js  →  http://localhost:8787
const http = require('http');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');

const ROOT = path.join(__dirname, '..');
const PORT = Number(process.env.PORT) || 8787;
const DB_FILE = process.env.HQ_DB || path.join(__dirname, 'mock-db.json');
const LAN_IP = (Object.values(require('os').networkInterfaces()).flat()
  .find(i => i.family === 'IPv4' && !i.internal) || { address: 'localhost' }).address;

/* ---------- mock spreadsheet (persisted to dev/mock-db.json) ---------- */
let db = fs.existsSync(DB_FILE) ? JSON.parse(fs.readFileSync(DB_FILE, 'utf8')) : { sheets: {}, props: {} };
const save = () => fs.writeFileSync(DB_FILE, JSON.stringify(db));
const strip = v => (typeof v === 'string' && v.startsWith("'")) ? v.slice(1) : v;

function makeSheet(name) {
  const data = () => db.sheets[name];
  const chain = { setFontWeight() { return chain; }, setBackground() { return chain; }, setFontColor() { return chain; } };
  return {
    getDataRange: () => ({ getValues: () => data().length ? data().map(r => r.slice()) : [['']] }),
    appendRow: row => { data().push(row.map(strip)); save(); },
    getLastRow: () => data().length,
    getLastColumn: () => (data()[0] || []).length,
    setFrozenRows() {},
    getRange: (r, c, nr = 1, nc = 1) => Object.assign(Object.create(chain), {
      setValues(vals) {
        vals.forEach((row, i) => row.forEach((v, j) => {
          while (data().length < r + i) data().push([]);
          data()[r - 1 + i][c - 1 + j] = strip(v);
        }));
        save();
        return chain;
      }
    })
  };
}

const toSigned = buf => Array.from(buf).map(b => b > 127 ? b - 256 : b);
const toBuf = x => Array.isArray(x) ? Buffer.from(x.map(b => (b + 256) % 256)) : Buffer.from(String(x), 'utf8');

function fmtDate(d, tz, fmt) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
    timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false
  }).formatToParts(d).map(p => [p.type, p.value]));
  if (parts.hour === '24') parts.hour = '00';
  if (fmt === 'XXX') {
    const o = new Intl.DateTimeFormat('en-US', { timeZone: tz, timeZoneName: 'longOffset' }).formatToParts(d).find(p => p.type === 'timeZoneName').value;
    return o === 'GMT' ? '+00:00' : o.replace('GMT', '');
  }
  return fmt.replace('yyyy', parts.year).replace('MM', parts.month).replace('dd', parts.day)
    .replace('HH', parts.hour).replace('mm', parts.minute);
}

const mocks = {
  SpreadsheetApp: {
    getActiveSpreadsheet: () => ({
      getSheetByName: n => db.sheets[n] ? makeSheet(n) : null,
      insertSheet: n => { db.sheets[n] = []; save(); return makeSheet(n); }
    })
  },
  Utilities: {
    DigestAlgorithm: { SHA_256: 'sha256' },
    Charset: { UTF_8: 'utf8' },
    computeDigest: (alg, s) => toSigned(crypto.createHash('sha256').update(toBuf(s)).digest()),
    computeHmacSha256Signature: (v, k) => toSigned(crypto.createHmac('sha256', toBuf(k)).update(toBuf(v)).digest()),
    base64EncodeWebSafe: d => toBuf(d).toString('base64').replace(/\+/g, '-').replace(/\//g, '_'),
    base64DecodeWebSafe: s => toSigned(Buffer.from(String(s).replace(/-/g, '+').replace(/_/g, '/'), 'base64')),
    newBlob: bytes => ({ getDataAsString: () => toBuf(bytes).toString('utf8') }),
    formatDate: fmtDate,
    getUuid: () => crypto.randomUUID()
  },
  PropertiesService: {
    getScriptProperties: () => ({ getProperty: k => db.props[k] || null, setProperty: (k, v) => { db.props[k] = v; save(); } })
  },
  LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
  // LAN address (not localhost) so a phone on the same Wi-Fi can open the QR link while testing
  ScriptApp: { getService: () => ({ getUrl: () => `http://${LAN_IP}:${PORT}/` }) },
};

const CODE_FILE = path.join(ROOT, 'apps-script', 'Code.gs');
mocks.ContentService = {
  MimeType: { JSON: 'json' },
  createTextOutput: text => ({ setMimeType() { return this; }, getContent: () => text })
};

// Runs the real doPost() exactly like Google would, with a fresh script context per request.
function runPost(body) {
  if (fs.existsSync(DB_FILE)) db = JSON.parse(fs.readFileSync(DB_FILE, 'utf8')); // pick up outside edits (e.g. simulated form submits)
  const ctx = vm.createContext(Object.assign({ console, Date, JSON, Math }, mocks));
  vm.runInContext(fs.readFileSync(CODE_FILE, 'utf8') + '\n;globalThis.__post = doPost;', ctx);
  return ctx.__post({ postData: { contents: body } }).getContent();
}

http.createServer((req, res) => {
  if (req.method === 'POST' && req.url === '/__api') {
    let body = '';
    req.on('data', c => body += c);
    req.on('end', () => {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(runPost(body));
    });
    return;
  }
  const asset = /^\/([\w-]+\.(?:png|js))$/.exec(req.url.split('?')[0]);
  if (asset && fs.existsSync(path.join(ROOT, asset[1]))) {
    res.writeHead(200, { 'Content-Type': asset[1].endsWith('.js') ? 'text/javascript; charset=utf-8' : 'image/png' });
    return res.end(fs.readFileSync(path.join(ROOT, asset[1])));
  }
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'));
}).listen(PORT, '0.0.0.0', () => console.log(`HQ dev server on http://localhost:${PORT}  (phone: http://${LAN_IP}:${PORT})`));
