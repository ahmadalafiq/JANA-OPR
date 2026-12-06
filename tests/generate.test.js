// Ujian untuk api/jana-opr-generate.js. Jalankan: npm test  (Node 18+, tiada pakej tambahan)
const test = require('node:test');
const assert = require('node:assert');

process.env.GEMINI_API_KEY = 'kunci-ujian';
const handler = require('../api/jana-opr-generate.js');
const { tidy, findForeign, sanitizeContext, LIMITS } = handler._test;

const GOOD = {
  isu: 'Isu program', objektif: ['Objektif satu'], implementasi: ['Langkah satu'],
  impak: { kekuatan: ['K'], kelemahan: ['W'], peluang: ['P'], cabaran: ['C'] },
  refleksi: 'Refleksi', tindakanSusulan: ['Tindakan'],
};
let fetchImpl;
global.fetch = (...a) => fetchImpl(...a);
const geminiOk = (out) => async () => ({
  ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(out) }] } }] }),
});

let ipSeq = 0;
function call(headers = {}, body = { context: { namaProgram: 'Program Ujian' } }) {
  const res = { code: 0, body: null, status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; }, setHeader() {} };
  const req = {
    method: 'POST', body,
    headers: { host: 'opr.vercel.app', origin: 'https://opr.vercel.app', 'x-real-ip': `10.0.0.${++ipSeq}`, ...headers },
  };
  return handler(req, res).then(() => res);
}

test('tolak permintaan tanpa Origin atau dari domain lain', async () => {
  fetchImpl = geminiOk(GOOD);
  assert.strictEqual((await call({ origin: undefined })).code, 403);
  assert.strictEqual((await call({ origin: 'https://lain.com' })).code, 403);
  assert.strictEqual((await call()).code, 200);
});

test('ALLOWED_ORIGIN membenarkan domain tambahan', async () => {
  fetchImpl = geminiOk(GOOD);
  process.env.ALLOWED_ORIGIN = 'https://a.com, https://b.com/';
  try {
    assert.strictEqual((await call({ origin: 'https://b.com' })).code, 200);
  } finally { delete process.env.ALLOWED_ORIGIN; }
});

test('had kadar: permintaan ke-9 dalam seminit ditolak', async () => {
  fetchImpl = geminiOk(GOOD);
  let last;
  for (let i = 0; i < 9; i++) last = await call({ 'x-real-ip': '9.9.9.9' });
  assert.strictEqual(last.code, 429);
});

test('namaProgram wajib', async () => {
  assert.strictEqual((await call({}, { context: {} })).code, 400);
});

test('perkataan asing mencetuskan satu janaan semula', async () => {
  let n = 0;
  fetchImpl = async (...a) => { n++; return geminiOk(n === 1 ? { ...GOOD, isu: 'Ada workshop' } : GOOD)(...a); };
  const r = await call();
  assert.strictEqual(r.code, 200);
  assert.strictEqual(n, 2);
  assert.strictEqual(r.body.isu, 'Isu program');
});

test('janaan semula dilangkau jika masa hampir tamat (kekal hasil pertama)', async () => {
  const realNow = Date.now;
  let n = 0;
  fetchImpl = async (...a) => {
    n++;
    const start = realNow();
    Date.now = () => start + 20000; // seolah-olah janaan pertama ambil 20 saat
    return geminiOk({ ...GOOD, isu: 'Ada workshop' })(...a);
  };
  try {
    const r = await call();
    assert.strictEqual(r.code, 200);
    assert.strictEqual(n, 1);
  } finally { Date.now = realNow; }
});

test('tidy memendekkan ikut had perkataan dan membuang markdown', () => {
  const long = Array.from({ length: 40 }, (_, i) => 'kata' + i).join(' ');
  const out = tidy('**' + long + '**', LIMITS.isu);
  assert.ok(out.split(' ').length <= LIMITS.isu.words);
  assert.ok(!out.includes('*'));
  assert.strictEqual(tidy('- 1. butiran', LIMITS.swot), '1. butiran');
});

test('findForeign abaikan perkataan yang ada dalam input pengguna', () => {
  assert.deepStrictEqual(findForeign(['Bengkel dan workshop'], 'tiada'), ['workshop']);
  assert.deepStrictEqual(findForeign(['Bengkel dan workshop'], 'Workshop Sains'), []);
});

test('sanitizeContext buang < > dan potong panjang', () => {
  const c = sanitizeContext({ namaProgram: '<b>Prog</b>' + 'x'.repeat(300) });
  assert.ok(!/[<>]/.test(c.namaProgram));
  assert.ok(c.namaProgram.length <= 140);
});
