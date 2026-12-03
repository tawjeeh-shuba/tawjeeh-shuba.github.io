// كاتب Excel صغير بلا مكتبات خارجية (صفحة التصدير): ملف .xlsx حقيقي، أوراقه من اليمين إلى اليسار، وصف العناوين عريض ومثبَّت.
// sheets: [{ name, columns: [{ key, label, width?, num? }], rows: [{...}] }]. النصوص كما هي (UTF-8)، والأرقام أرقام.
const enc = new TextEncoder();
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
const colName = (i) => { let s = ''; i++; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
const safeSheet = (n, used) => {
  let s = String(n || 'ورقة').replace(/[\[\]:*?/\\]/g, ' ').trim().slice(0, 31) || 'ورقة';
  let k = s, i = 2; while (used.has(k)) k = s.slice(0, 28) + ' ' + i++;
  used.add(k); return k;
};

// يُبنى نص الورقة على دفعات من الصفوف مع إتاحة الخيط بين الدفعات (لا تتجمد الصفحة)؛ الناتج نفسه حرفاً بحرف كما لو بُني دفعة واحدة.
const tick = () => new Promise((r) => setTimeout(r, 0));
const BATCH_ROWS = 2000;
async function sheetChunks({ columns, rows }, step) {
  const cell = (v, r, c, style = 0) => {
    const ref = colName(c) + r;
    if (v == null || v === '') return '';
    if (typeof v === 'number' && Number.isFinite(v)) return `<c r="${ref}"${style ? ` s="${style}"` : ''}><v>${v}</v></c>`;
    if (typeof v === 'boolean') return `<c r="${ref}" t="inlineStr"${style ? ` s="${style}"` : ''}><is><t>${v ? 'نعم' : 'لا'}</t></is></c>`;
    return `<c r="${ref}" t="inlineStr"${style ? ` s="${style}"` : ''}><is><t xml:space="preserve">${esc(v)}</t></is></c>`;
  };
  const head = `<row r="1">${columns.map((c, i) => cell(c.label, 1, i, 1)).join('')}</row>`;
  const cols = `<cols>${columns.map((c, i) => `<col min="${i + 1}" max="${i + 1}" width="${c.width || Math.min(45, Math.max(10, String(c.label).length + 4))}" customWidth="1"/>`).join('')}</cols>`;
  const out = [enc.encode(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView rightToLeft="1" workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>${cols}<sheetData>${head}`)];
  for (let from = 0; from < rows.length; from += BATCH_ROWS) {
    const to = Math.min(rows.length, from + BATCH_ROWS); let part = '';
    for (let ri = from; ri < to; ri++) { const row = rows[ri]; part += `<row r="${ri + 2}">${columns.map((c, i) => cell(row[c.key], ri + 2, i)).join('')}</row>`; }
    out.push(enc.encode(part));
    await step(to - from);
  }
  out.push(enc.encode(`</sheetData>${rows.length ? `<autoFilter ref="A1:${colName(columns.length - 1)}${rows.length + 1}"/>` : ''}</worksheet>`));
  return join(out);
}
function join(parts) {
  let n = 0; for (const p of parts) n += p.length;
  const all = new Uint8Array(n); let o = 0; for (const p of parts) { all.set(p, o); o += p.length; }
  return all;
}

// ZIP مضغوط (deflate) بأداة المتصفح نفسها CompressionStream، وبلا ضغط (store) في المتصفحات القديمة — يُفتح في Excel وGoogle Sheets وNumbers
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = (b) => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
// الحساب نفسه على قطع (نحو ميغابايت) مع إتاحة الخيط بينها
const CRC_CHUNK = 1 << 20;
async function crc32Async(b) {
  let c = 0xFFFFFFFF;
  for (let from = 0; from < b.length; from += CRC_CHUNK) {
    const to = Math.min(b.length, from + CRC_CHUNK);
    for (let i = from; i < to; i++) c = CRC[(c ^ b[i]) & 0xFF] ^ (c >>> 8);
    if (to < b.length) await tick();
  }
  return (c ^ 0xFFFFFFFF) >>> 0;
}
const deflate = async (data) => new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());
// files: [[اسم، بايتات أو دالة غير متزامنة تُرجع البايتات]]؛ after(i): بعد إنهاء كل ملف
async function zip(files, after) {
  const parts = [], central = []; let off = 0;
  const can = typeof CompressionStream !== 'undefined';
  for (const [fi, [name, src]] of files.entries()) {
    const raw = typeof src === 'function' ? await src() : src;
    const nm = enc.encode(name), crc = await crc32Async(raw), sz = raw.length;
    const data = can ? await deflate(raw) : raw, method = can ? 8 : 0, csz = data.length;
    const lh = new DataView(new ArrayBuffer(30));
    lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, method, true);
    lh.setUint32(14, crc, true); lh.setUint32(18, csz, true); lh.setUint32(22, sz, true); lh.setUint16(26, nm.length, true);
    parts.push(new Uint8Array(lh.buffer), nm, data);
    const ch = new DataView(new ArrayBuffer(46));
    ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(10, method, true);
    ch.setUint32(16, crc, true); ch.setUint32(20, csz, true); ch.setUint32(24, sz, true); ch.setUint16(28, nm.length, true); ch.setUint32(42, off, true);
    central.push(new Uint8Array(ch.buffer), nm);
    off += 30 + nm.length + csz;
    await after?.(fi);
  }
  const cSize = central.reduce((a, b) => a + b.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, cSize, true); end.setUint32(16, off, true);
  return new Blob([...parts, ...central, new Uint8Array(end.buffer)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}

// opts.onProgress(i, n): تقدّم الكتابة (i من n وحدة؛ الوحدة صف أو ملف). الملف الناتج لا يتأثر بأي خيار.
export async function workbook(sheets, opts = {}) {
  const used = new Set(); const named = sheets.map((s) => ({ ...s, name: safeSheet(s.name, used) }));
  const x = (s) => enc.encode(s);
  const files = [
    ['[Content_Types].xml', x(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${named.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`)],
    ['_rels/.rels', x(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`)],
    ['xl/workbook.xml', x(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView/></bookViews><sheets>${named.map((s, i) => `<sheet name="${esc(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`)],
    ['xl/_rels/workbook.xml.rels', x(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${named.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${named.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`)],
    ['xl/styles.xml', x(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Arial"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Arial"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF1F5A4C"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf xfId="0"><alignment readingOrder="2"/></xf><xf xfId="0" fontId="1" fillId="2" applyFont="1" applyFill="1"><alignment horizontal="center" readingOrder="2"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`)],
    ...named.map((s, i) => [`xl/worksheets/sheet${i + 1}.xml`, () => sheetChunks(s, step)]),
  ];
  const total = sheets.reduce((a, s) => a + s.rows.length, 0) + files.length; let done = 0;
  const report = () => opts.onProgress?.(Math.min(done, total), total);
  const step = async (n) => { done += n; report(); await tick(); };
  report();
  return zip(files, async () => { done += 1; report(); await tick(); });
}

export function download(blob, filename) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = filename.endsWith('.xlsx') ? filename : filename + '.xlsx';
  document.body.append(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
}
