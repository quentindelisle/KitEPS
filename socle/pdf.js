/* =====================================================================
   PDF aller-retour par Pronote — socle N'EPS v1.10 (repris de Sauvetage 2)
   1. NPDF : petit générateur de PDF sans dépendance
   A4 portrait, coordonnées en points depuis le HAUT de la page.
   Texte Helvetica / Helvetica-Bold (WinAnsi : accents français), traits,
   rectangles, cercles, images JPEG (canvas), liens cliquables, QR codes
   (lib/qrcode.js) et données cachées (NEPSDATA) pour réimporter le fichier
   dans l'appli. Pas d'emoji : ils sont retirés du texte.
   ===================================================================== */
'use strict';
const NPDF = (function(){
const W = 595.28, H = 841.89;
/* largeurs Helvetica (AFM) des caractères 32 à 126 */
const WR = [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
const WB = [278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584];
/* caractères hors Latin-1 présents dans WinAnsi */
const WIN = { '€':0x80, '‚':0x82, '„':0x84, '…':0x85, 'Œ':0x8C, '‘':0x91, '’':0x92, '“':0x93, '”':0x94, '•':0x95, '–':0x96, '—':0x97, '™':0x99, 'œ':0x9C, 'Ÿ':0x9F };
const SPECW = { 0x80:556, 0x82:222, 0x84:333, 0x85:1000, 0x8C:1000, 0x91:222, 0x92:222, 0x93:333, 0x94:333, 0x95:350, 0x96:556, 0x97:1000, 0x99:1000, 0x9C:944, 0x9F:667,
  0xA0:278, 0xAB:556, 0xBB:556, 0xB0:400, 0xB7:278, 0xD7:584, 0xB2:333, 0xB3:333, 0xBD:834, 0xBC:834, 0xE6:889, 0xC6:1000, 0xDF:611 };
const REPL = { '→':'->', '←':'<-', '≈':'~', '≤':'<=', '≥':'>=', '−':'-', '✓':'v', '✔':'v', '✗':'x', '✘':'x', '\u202F':' ', '\u2009':' ', '\u2002':' ', '\u2003':' ', '′':"'", '″':'"', '⇄':'<->' };
/* texte → codes WinAnsi (chaîne d'octets) */
function enc(s){
  s = String(s == null ? '' : s).replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\uFE0F\u200D\u20E3]/gu, '').replace(/[→←≈≤≥−✓✔✗✘\u202F\u2009\u2002\u2003′″⇄]/g, c => REPL[c]);
  let o = '';
  for (const ch of s) { const c = ch.codePointAt(0);
    if (WIN[ch]) o += String.fromCharCode(WIN[ch]);
    else if (c < 256) o += c === 10 || c === 9 ? ' ' : ch;
    else { const b = ch.normalize('NFD')[0]; o += b.charCodeAt(0) < 128 ? b : '?'; } }
  return o.replace(/ {2,}/g, ' ');
}
function cw(c, bold){
  if (c >= 32 && c <= 126) return (bold ? WB : WR)[c - 32];
  if (SPECW[c]) return SPECW[c] * (bold && c >= 0xA0 ? 1.05 : 1);
  if (c >= 0xC0) { const b = String.fromCharCode(c).normalize('NFD')[0].charCodeAt(0); if (b < 127) return (bold ? WB : WR)[b - 32]; }
  return 556;
}
const widthEnc = (e, size, bold) => { let w = 0; for (let i = 0; i < e.length; i++) w += cw(e.charCodeAt(i), bold); return w * size / 1000; };
const width = (s, size, bold) => widthEnc(enc(s), size, bold);
const pstr = e => '(' + e.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)') + ')';
const n2 = v => (Math.round(v * 100) / 100).toString();
function rgb(c){ if (!c) return [0, 0, 0]; if (Array.isArray(c)) return c; const h = c.replace('#', ''), f = h.length === 3 ? h.split('').map(x => x + x).join('') : h;
  return [0, 2, 4].map(i => parseInt(f.substr(i, 2), 16) / 255); }
const col = (c, fill) => rgb(c).map(n2).join(' ') + (fill ? ' rg' : ' RG');
/* coupe un texte en lignes de largeur maxW */
function lines(s, size, bold, maxW){
  const out = [];
  String(s == null ? '' : s).split('\n').forEach(par => {
    const words = par.split(/ +/); let cur = '';
    words.forEach(w => { const t = cur ? cur + ' ' + w : w;
      if (!cur || width(t, size, bold) <= maxW) { cur = t; return; }
      out.push(cur); cur = w;
      while (width(cur, size, bold) > maxW && cur.length > 1) { let k = cur.length; while (k > 1 && width(cur.slice(0, k), size, bold) > maxW) k--; out.push(cur.slice(0, k)); cur = cur.slice(k); } });
    out.push(cur); });
  return out;
}

function Page(doc){ this.doc = doc; this.ops = []; this.links = []; this.imgs = []; }
Page.prototype = {
  text(x, y, s, o = {}){   // y = ligne de base
    const size = o.size || 10, e = enc(s), w = widthEnc(e, size, o.bold);
    if (o.align === 'center') x -= w / 2; else if (o.align === 'right') x -= w;
    this.ops.push(`BT /${o.bold ? 'F2' : 'F1'} ${n2(size)} Tf ${col(o.color || '#1d2430', true)} ${n2(x)} ${n2(H - y)} Td ${pstr(e)} Tj ET`);
    return w;
  },
  /* paragraphe : renvoie le y sous le dernier texte */
  para(x, y, w, s, o = {}){
    const size = o.size || 10, lh = o.lh || size * 1.32, L = lines(s, size, o.bold, w);
    L.forEach((l, i) => this.text(o.align === 'center' ? x + w / 2 : o.align === 'right' ? x + w : x, y + size + i * lh, l, o));
    return y + size * 0.3 + L.length * lh;
  },
  rect(x, y, w, h, o = {}){
    const lw = o.lw != null ? o.lw : 0.8, r = o.r || 0;
    let p = '';
    if (r) { const k = 0.5523 * r, X = x, Y = H - y - h;
      p = `${n2(X + r)} ${n2(Y)} m ${n2(X + w - r)} ${n2(Y)} l ${n2(X + w - r + k)} ${n2(Y)} ${n2(X + w)} ${n2(Y + r - k)} ${n2(X + w)} ${n2(Y + r)} c ${n2(X + w)} ${n2(Y + h - r)} l ${n2(X + w)} ${n2(Y + h - r + k)} ${n2(X + w - r + k)} ${n2(Y + h)} ${n2(X + w - r)} ${n2(Y + h)} c ${n2(X + r)} ${n2(Y + h)} l ${n2(X + r - k)} ${n2(Y + h)} ${n2(X)} ${n2(Y + h - r + k)} ${n2(X)} ${n2(Y + h - r)} c ${n2(X)} ${n2(Y + r)} l ${n2(X)} ${n2(Y + r - k)} ${n2(X + r - k)} ${n2(Y)} ${n2(X + r)} ${n2(Y)} c h`; }
    else p = `${n2(x)} ${n2(H - y - h)} ${n2(w)} ${n2(h)} re`;
    const f = o.fill, s = o.stroke;
    this.ops.push(`q ${n2(lw)} w ${f ? col(f, true) : ''} ${s ? col(s) : ''} ${p} ${f && s ? 'B' : f ? 'f' : 'S'} Q`);
  },
  line(x1, y1, x2, y2, o = {}){
    this.ops.push(`q ${n2(o.lw || 0.8)} w ${col(o.color || '#1d2430')} ${o.dash ? `[${o.dash.join(' ')}] 0 d` : ''} 1 J ${n2(x1)} ${n2(H - y1)} m ${n2(x2)} ${n2(H - y2)} l S Q`);
  },
  poly(pts, o = {}){
    if (pts.length < 2) return;
    this.ops.push(`q ${n2(o.lw || 1.2)} w ${col(o.color || '#1d2430')} 1 J 1 j ${o.dash ? `[${o.dash.join(' ')}] 0 d` : ''} ${pts.map((p, i) => `${n2(p[0])} ${n2(H - p[1])} ${i ? 'l' : 'm'}`).join(' ')} S Q`);
  },
  circle(x, y, r, o = {}){
    const k = 0.5523 * r, Y = H - y;
    const p = `${n2(x + r)} ${n2(Y)} m ${n2(x + r)} ${n2(Y + k)} ${n2(x + k)} ${n2(Y + r)} ${n2(x)} ${n2(Y + r)} c ${n2(x - k)} ${n2(Y + r)} ${n2(x - r)} ${n2(Y + k)} ${n2(x - r)} ${n2(Y)} c ${n2(x - r)} ${n2(Y - k)} ${n2(x - k)} ${n2(Y - r)} ${n2(x)} ${n2(Y - r)} c ${n2(x + k)} ${n2(Y - r)} ${n2(x + r)} ${n2(Y - k)} ${n2(x + r)} ${n2(Y)} c h`;
    this.ops.push(`q ${n2(o.lw || 0.8)} w ${o.fill ? col(o.fill, true) : ''} ${o.stroke ? col(o.stroke) : ''} ${p} ${o.fill && o.stroke ? 'B' : o.fill ? 'f' : 'S'} Q`);
  },
  /* img = { bytes (JPEG), w, h } (voir NPDF.canvasJPEG) */
  image(img, x, y, w, h){ if (!img) return; const name = this.doc.addImage(img); this.ops.push(`q ${n2(w)} 0 0 ${n2(h)} ${n2(x)} ${n2(H - y - h)} cm /${name} Do Q`); },
  link(x, y, w, h, url){ this.links.push([x, H - y - h, x + w, H - y, url]); },
  /* QR code : renvoie false si le texte est trop long */
  qr(x, y, size, txt, level){
    if (!window.qrcode) return false;
    let q; try { q = qrcode(0, level || 'M'); q.addData(txt); q.make(); } catch(e){ return false; }
    const n = q.getModuleCount(), m = size / (n + 2); let p = '';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) { if (!q.isDark(r, c)) continue; let e = c; while (e + 1 < n && q.isDark(r, e + 1)) e++;
      p += `${n2(x + (c + 1) * m)} ${n2(H - y - (r + 2) * m)} ${n2((e - c + 1) * m + 0.02)} ${n2(m + 0.02)} re `; c = e; }
    this.ops.push(`q 1 1 1 rg ${n2(x)} ${n2(H - y - size)} ${n2(size)} ${n2(size)} re f 0 0 0 rg ${p}f Q`);
    return n;
  }
};

function Doc(meta = {}){ this.meta = meta; this.pages = []; this.images = []; this.hidden = null; }
Doc.prototype = {
  page(){ const p = new Page(this); this.pages.push(p); return p; },
  addImage(img){ const i = this.images.indexOf(img); if (i >= 0) return 'Im' + (i + 1); this.images.push(img); return 'Im' + this.images.length; },
  data(s){ this.hidden = String(s); },
  bytes(){
    const chunks = [], offs = []; let len = 0;
    const put = x => { const b = typeof x === 'string' ? latin1(x) : x; chunks.push(b); len += b.length; };
    const objs = [];   // [num, header string, streamBytes|null]
    const reserve = () => objs.push(null) && objs.length;
    const set = (n, s, st) => { objs[n - 1] = [n, s, st || null]; };
    const cat = reserve(), pages = reserve(), f1 = reserve(), f2 = reserve(), info = reserve();
    set(f1, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
    set(f2, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
    const imNums = this.images.map(img => { const n = reserve(); set(n, `<< /Type /XObject /Subtype /Image /Width ${img.w} /Height ${img.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${img.bytes.length} >>`, img.bytes); return n; });
    const xo = imNums.length ? `/XObject << ${imNums.map((n, i) => `/Im${i + 1} ${n} 0 R`).join(' ')} >>` : '';
    const kids = this.pages.map(pg => {
      const c = latin1(pg.ops.join('\n')), cn = reserve(), pn = reserve();
      set(cn, `<< /Length ${c.length} >>`, c);
      const annots = pg.links.map(l => { const an = reserve(); set(an, `<< /Type /Annot /Subtype /Link /Rect [${l.slice(0, 4).map(n2).join(' ')}] /Border [0 0 0] /A << /S /URI /URI ${pstr(enc(l[4]))} >> >>`); return an; });
      set(pn, `<< /Type /Page /Parent ${pages} 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 ${f1} 0 R /F2 ${f2} 0 R >> ${xo} >> /Contents ${cn} 0 R${annots.length ? ` /Annots [${annots.map(a => a + ' 0 R').join(' ')}]` : ''} >>`);
      return pn; });
    set(pages, `<< /Type /Pages /Kids [${kids.map(k => k + ' 0 R').join(' ')}] /Count ${kids.length} >>`);
    let dn = 0;
    if (this.hidden) { dn = reserve(); const d = latin1('NEPSDATA:' + this.hidden + '#END-NEPS'); set(dn, `<< /Length ${d.length} >>`, d); }
    set(cat, `<< /Type /Catalog /Pages ${pages} 0 R${dn ? ` /NEPSData ${dn} 0 R` : ''} >>`);
    const m = this.meta, dt = new Date(), z = v => String(v).padStart(2, '0');
    set(info, `<< /Title ${pstr(enc(m.title || 'Document'))} /Author ${pstr(enc(m.author || ''))} /Creator ${pstr(enc(m.creator || "N'EPS"))} /CreationDate (D:${dt.getFullYear()}${z(dt.getMonth() + 1)}${z(dt.getDate())}${z(dt.getHours())}${z(dt.getMinutes())}${z(dt.getSeconds())}) >>`);
    put('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
    objs.forEach(([n, s, st]) => { offs[n] = len; put(`${n} 0 obj\n${s}\n`); if (st) { put('stream\n'); put(st); put('\nendstream\n'); } put('endobj\n'); });
    const xref = len;
    put(`xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + objs.map(([n]) => String(offs[n]).padStart(10, '0') + ' 00000 n \n').join(''));
    put(`trailer\n<< /Size ${objs.length + 1} /Root ${cat} 0 R /Info ${info} 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
    const out = new Uint8Array(len); let o = 0; chunks.forEach(b => { out.set(b, o); o += b.length; }); return out;
  },
  blob(){ return new Blob([this.bytes()], { type:'application/pdf' }); }
};
function latin1(s){ const b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i) & 255; return b; }

/* canvas → image JPEG pour le PDF */
function canvasJPEG(cv, q){
  const url = cv.toDataURL('image/jpeg', q || 0.9), bin = atob(url.split(',')[1]), b = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
  return { bytes:b, w:cv.width, h:cv.height };
}
/* données cachées d'un PDF (fichier ou octets) */
async function extract(src){
  const buf = src instanceof Uint8Array ? src : new Uint8Array(await src.arrayBuffer());
  let s = ''; const step = 1 << 15; for (let i = 0; i < buf.length; i += step) s += String.fromCharCode.apply(null, buf.subarray(i, i + step));
  const a = s.lastIndexOf('NEPSDATA:'); if (a < 0) return null;
  const b = s.indexOf('#END-NEPS', a); return b < 0 ? null : s.slice(a + 9, b);
}
const isPDF = async f => { const h = new Uint8Array(await f.slice(0, 5).arrayBuffer()); return String.fromCharCode(...h) === '%PDF-'; };

/* objet → texte compact sans caractère spécial (deflate + base64url), pour un lien ou le PDF */
async function pack(obj){
  let raw = new TextEncoder().encode(JSON.stringify(obj)), flag = 'J';
  if (window.CompressionStream) { try { raw = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()); flag = 'Z'; } catch(e){} }
  let bin = ''; for (let i = 0; i < raw.length; i += 0x8000) bin += String.fromCharCode.apply(null, raw.subarray(i, i + 0x8000));
  return flag + btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
async function unpack(str){
  str = String(str || '').trim(); const flag = str[0], b64 = str.slice(1).replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64 + '==='.slice((b64.length + 3) % 4)); let b = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
  if (flag === 'Z') { if (!window.DecompressionStream) throw new Error('Appareil trop ancien pour ouvrir ce fichier'); b = new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()); }
  else if (flag !== 'J') throw new Error('Données non reconnues');
  return JSON.parse(new TextDecoder().decode(b));
}
/* enregistrer ou partager un fichier (PDF, ZIP) */
async function saveFile(blob, name){
  try { const f = new File([blob], name, { type:blob.type });
    if (navigator.canShare && navigator.canShare({ files:[f] }) && /Android|iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent) && 'ontouchend' in document) { await navigator.share({ files:[f], title:name }); return; }
  } catch(e){ if (e && e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
}
/* nom de fichier sans caractère gênant */
const fileName = s => String(s).normalize('NFC').replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\uFE0F\u200D]/gu, '').replace(/[\\/:*?"<>|#&%'’]+/g, '').replace(/\s+/g, ' ').trim();

/* ZIP sans compression (les PDF sont déjà compacts) : files = [{ name, bytes }] */
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
function zip(files){
  const parts = [], cent = []; let off = 0; const d = new Date();
  const dt = ((d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1)) & 0xFFFF, dd = (((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate()) & 0xFFFF;
  files.forEach(f => {
    const nm = new TextEncoder().encode(f.name), b = f.bytes, c = crc32(b);
    const h = new DataView(new ArrayBuffer(30));
    [[0, 0x04034b50, 4], [4, 20, 2], [6, 0x0800, 2], [8, 0, 2], [10, dt, 2], [12, dd, 2], [14, c, 4], [18, b.length, 4], [22, b.length, 4], [26, nm.length, 2], [28, 0, 2]].forEach(([o, v, s]) => s === 4 ? h.setUint32(o, v, true) : h.setUint16(o, v, true));
    const ch = new DataView(new ArrayBuffer(46));
    [[0, 0x02014b50, 4], [4, 20, 2], [6, 20, 2], [8, 0x0800, 2], [10, 0, 2], [12, dt, 2], [14, dd, 2], [16, c, 4], [20, b.length, 4], [24, b.length, 4], [28, nm.length, 2], [30, 0, 2], [32, 0, 2], [34, 0, 2], [36, 0, 2], [38, 0, 4], [42, off, 4]].forEach(([o, v, s]) => s === 4 ? ch.setUint32(o, v, true) : ch.setUint16(o, v, true));
    parts.push(new Uint8Array(h.buffer), nm, b); cent.push(new Uint8Array(ch.buffer), nm); off += 30 + nm.length + b.length; });
  const cs = cent.reduce((a, x) => a + x.length, 0), e = new DataView(new ArrayBuffer(22));
  [[0, 0x06054b50, 4], [4, 0, 2], [6, 0, 2], [8, files.length, 2], [10, files.length, 2], [12, cs, 4], [16, off, 4], [20, 0, 2]].forEach(([o, v, s]) => s === 4 ? e.setUint32(o, v, true) : e.setUint16(o, v, true));
  return new Blob([...parts, ...cent, new Uint8Array(e.buffer)], { type:'application/zip' });
}

return { zip, W, H, doc:m => new Doc(m), width, lines, canvasJPEG, extract, isPDF, pack, unpack, saveFile, fileName };
})();

/* =====================================================================
   2. L'aller-retour (config `maison:{ titre, situation:{ titre, champs:[{ id, label, type:'texte'|'long'|'critere', requis }] } }`)
   Prof → élève : un PDF par élève (ses résultats, ses critères à travailler, sa situation corrigée) avec un lien
   …/#eleve=… et les mêmes données cachées dans le fichier. L'élève ouvre le lien, ou importe le PDF dans l'appli.
   Élève → prof : « Mon PDF à rendre » ; l'enseignant importe les fichiers reçus, apprécie, renvoie.
   Le paquet ne contient que cet élève : ni code enseignant, ni camarade, ni bilan de classe, ni remarque privée.
   ===================================================================== */
const MZ = CFG.maison && CFG.maison.on !== false ? { titre:'Mon travail', ...(CFG.maison === true ? {} : CFG.maison) } : null;
const MZ_SIT = MZ && MZ.situation !== false ? { titre:'Ma situation', ...(MZ.situation || {}) } : null;
if (MZ_SIT) MZ_SIT.champs = MZ_SIT.champs || [ ...(CRIT_F.length ? [{ id:'critere', label:'Le critère que je travaille', type:'critere', requis:true }] : [{ id:'critere', label:'Ce que je veux améliorer', type:'texte', requis:true }]),
  { id:'materiel', label:'Matériel et installation', type:'long' }, { id:'deroule', label:'Déroulement', type:'long', requis:true }, { id:'reussi', label:'C\'est réussi si…', type:'long', requis:true },
  { id:'facile', label:'Pour rendre plus facile', type:'long' }, { id:'dur', label:'Pour rendre plus difficile', type:'long' } ];
const MZ_AP = ['À reprendre', 'En progrès', 'Réussi', 'Très réussi'];
const MZ_KEEP = new Set(['_pj', '_pjc', '_bc', '_al', '_rl', '_in', '_en', '_te']);
const fullName = sid => { const s = student(sid) || {}; return [s.nom, s.prenom].filter(Boolean).join(' ') || (S.own && S.own.sid === sid && S.own.nm) || nameOf(sid); };
const dateFR = ts => ts ? new Date(ts).toLocaleDateString('fr-FR', { day:'numeric', month:'long', year:'numeric' }) : '';
const mzText = (v, k = 1500) => String(v == null ? '' : v).slice(0, k);
const mzSitClean = o => { const v = {}; (MZ_SIT ? MZ_SIT.champs : []).forEach(c => { if (o && o[c.id]) v[c.id] = mzText(o[c.id]); }); return v; };

/* ---------- Paquet d'un élève ---------- */
const mzKeep = k => !!fieldById(k) || MZ_KEEP.has(k) || k.startsWith('_ct_');
function elevePacket(sid){
  const n = curLesson(), p = buildSeance(n, [sid]);
  ['pin', 'bc', 'pp', 'ro', 'hist'].forEach(k => delete p[k]);
  p.k = 'eleve'; p.rt = 0; p.sid = sid; p.nm = fullName(sid); p.at = now(); p.rs = {}; p.ls = {};
  lessonsUpTo(S.settings.nbLessons).forEach(l => { const r = res(l, sid); if (!r) return;
    const v = {}; Object.keys(r.v || {}).filter(mzKeep).forEach(k => v[k] = r.v[k]);
    if (v._rl) v._rl = { ...v._rl, m:[sid] };
    p.rs[l] = v; p.ls[l] = [lesson(l).title || '', lesson(l).tries, r.ts || 0]; });
  if (S.sits[sid]) p.si = S.sits[sid];
  return p;
}
const eleveLink = payload => { const u = appURL(); return u ? u.replace(/#.*$/, '') + '#eleve=' + payload : ''; };
function applyEleve(p){
  if (isProf()) throw new Error('PDF d\'un élève : à ouvrir sur son appareil');
  if (!p.sid || !Array.isArray(p.st)) throw new Error('Données incomplètes');
  const cid = p.cid + '~' + p.sid, old = ROOT.classes[cid]?.sits?.[p.sid];
  if (!ROOT.role) ROOT.role = 'eleve';
  applySeance({ ...p, k:'seance', cid });
  S.own = { cid:p.cid, sid:p.sid, nm:mzText(p.nm, 80), at:p.at || now() };
  S.results = {}; Object.entries(p.rs || {}).forEach(([l, v]) => { const x = (p.ls || {})[l] || []; S.results[l] = { [p.sid]:{ v, ts:x[2] || now(), s:1 } }; const L = lesson(l); L.title = x[0] || ''; L.tries = x[1] || L.tries; });
  /* la situation écrite ici reste, sauf si celle du PDF est plus récente ; l'appréciation reçue s'ajoute */
  const si = p.si; S.sits = {}; const mine = old && (!si || old.at > si.at) ? old : si; if (mine) S.sits[p.sid] = { ...mine, ap:si && si.ap ? si.ap : mine.ap };
  save(); go('home'); toast(`👋 ${S.own.nm}`, 3500); return 'done';
}

/* ---------- Retour : la situation de l'élève ---------- */
const sitPacket = () => ({ k:'sit', a:CFG.id, an:CFG.name, cid:S.own.cid, sid:S.own.sid, nm:S.own.nm, v:mzSitClean(S.sits[S.own.sid]?.v), at:S.sits[S.own.sid]?.at || now() });
function applySit(p){
  if (!isProf() || !UI.profUnlocked) throw new Error('Situation d\'un élève : à ouvrir dans l\'interface prof');
  const c = ROOT.classes[p.cid]; if (!c) throw new Error(`${mzText(p.nm, 60)} : classe inconnue sur cette tablette`);
  if (!c.students.some(s => s.id === p.sid)) throw new Error(`${mzText(p.nm, 60)} : élève absent de la classe`);
  c.sits = c.sits || {}; const old = c.sits[p.sid];
  if (old && old.at > p.at) throw new Error(`${mzText(p.nm, 60)} : une version plus récente est déjà là`);
  c.sits[p.sid] = { v:mzSitClean(p.v), at:+p.at || now(), rc:old && old.at === p.at ? old.rc : now(), ap:old && old.ap ? old.ap : null };
  save(); toast(`✓ ${mzText(p.nm, 60)}`); return 'done';
}
async function packetOfPDF(f){
  if (!(await NPDF.isPDF(f))) throw new Error('Ce fichier n\'est pas un PDF');
  const d = await NPDF.extract(f); if (!d) throw new Error('Ce PDF ne vient pas de l\'appli'); return NPDF.unpack(d);
}

/* ---------- Mise en page ---------- */
const PL = 40, PW = NPDF.W - 80, PB = 60;
const mzLight = (c, k) => { const h = c.replace('#', ''), v = [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16)); return '#' + v.map(x => Math.round(x + (255 - x) * k).toString(16).padStart(2, '0')).join(''); };
const mzFit = (s, w, size, bold) => { s = String(s ?? ''); if (NPDF.width(s, size, bold) <= w) return s; while (s.length > 1 && NPDF.width(s + '…', size, bold) > w) s = s.slice(0, -1); return s + '…'; };
function mzFlow(title, sub){
  const doc = NPDF.doc({ title:`${CFG.name} · ${title}`, author:CFG.author || 'N\'EPS' });
  const F = { doc, pg:null, y:0,
    page(){ F.pg = doc.page(); const first = doc.pages.length === 1, h = first ? 62 : 28; F.pg.rect(0, 0, NPDF.W, h, { fill:CFG.color, lw:0 }); F.pg.rect(0, h, NPDF.W, 4, { fill:CFG.accent, lw:0 });
      if (first) { F.pg.text(PL, 29, mzFit(title, PW - 150, 18, true), { size:18, bold:true, color:'#ffffff' }); F.pg.text(PL, 48, mzFit(sub, PW, 10), { size:10, color:'#ffffff' }); F.pg.text(NPDF.W - PL, 29, CFG.short || CFG.name, { size:11, bold:true, color:'#ffffff', align:'right' }); }
      else F.pg.text(PL, 18, mzFit(`${title} · ${sub}`, PW, 9.5, true), { size:9.5, bold:true, color:'#ffffff' });
      F.y = h + 24; return F.pg; },
    need(h){ if (F.y + h > NPDF.H - PB) F.page(); return F.pg; },
    title(t, h = 60){ F.need(h); F.pg.text(PL, F.y + 13, t, { size:13, bold:true, color:CFG.color }); F.pg.line(PL, F.y + 19, NPDF.W - PL, F.y + 19, { color:mzLight(CFG.color, .6) }); F.y += 28; },
    para(s, o = {}){ const size = o.size || 10, L = NPDF.lines(mzPlain(s), size, o.bold, PW - (o.dx || 0)); L.forEach(l => { F.need(size * 1.4); F.pg.text(PL + (o.dx || 0), F.y + size, l, { ...o, size }); F.y += size * 1.35; }); F.y += 3; },
    /* encadré : titre + texte, coupé proprement si le texte est long */
    box(t, s, min = 0){ let L = s ? NPDF.lines(mzPlain(s), 10.5, false, PW - 24) : []; do { const room = Math.floor((NPDF.H - PB - F.y - 34) / 14); if (room < Math.min(3, Math.max(1, L.length))) F.page();
        const k = Math.max(1, Math.floor((NPDF.H - PB - F.y - 34) / 14)), part = L.slice(0, k), h = Math.max(L.length > k ? 0 : min, 28 + part.length * 14); if (F.y + h > NPDF.H - PB) F.page();
        F.pg.rect(PL, F.y, PW, h, { fill:'#f6f9fe', stroke:mzLight(CFG.color, .6), r:6 }); F.pg.text(PL + 12, F.y + 16, t, { size:10, bold:true, color:CFG.color });
        part.forEach((l, i) => F.pg.text(PL + 12, F.y + 32 + i * 14, l, { size:10.5 })); F.y += h + 8; L = L.slice(k); } while (L.length); },
    table(cols, rows, o = {}){ const size = 9, rh = 18, tot = cols.reduce((s, c) => s + c.w, 0), W = cols.map(c => c.w / tot * PW), T = cols.map((c, i) => { const L = NPDF.lines(c.t, size, true, W[i] - 8); return L.length > 3 ? [L[0], L[1], mzFit(L.slice(2).join(' '), W[i] - 8, size, true)] : L; }), hh = 9 + Math.max(...T.map(L => L.length)) * 11;
      const head = () => { let x = PL; F.pg.rect(PL, F.y, PW, hh, { fill:mzLight(CFG.color, .86), lw:0 }); T.forEach((L, i) => { L.forEach((l, k) => F.pg.text(x + 5, F.y + 13 + k * 11, l, { size, bold:true })); x += W[i]; }); F.y += hh; };
      F.need(hh + rh); head(); rows.forEach((r, i) => { if (F.y + rh > NPDF.H - PB) { F.page(); head(); } if (i % 2) F.pg.rect(PL, F.y, PW, rh, { fill:'#f5f7fb', lw:0 }); let x = PL;
        r.forEach((c, j) => { F.pg.text(x + 5, F.y + 12.5, mzFit(mzPlain(c), W[j] - 8, size, !j), { size, bold:!j }); x += W[j]; }); F.y += rh; }); F.y += 10; } };
  F.page(); return F;
}
/* pas d'émoji ni de balise dans le PDF ; ✓ et ✗ deviennent des mots */
const mzPlain = s => String(s ?? '').replace(/✓|✔/g, 'oui').replace(/✗|✘/g, 'non');
function mzEnd(F, note){ const D = F.doc, N = D.pages.length; D.pages.forEach((pg, i) => { pg.line(PL, NPDF.H - 38, NPDF.W - PL, NPDF.H - 38, { color:'#c9d3e0', lw:.5 }); pg.text(PL, NPDF.H - 24, note, { size:7.5, color:'#5b6478' }); pg.text(NPDF.W - PL, NPDF.H - 24, `${CFG.name} v${APP_VERSION} · page ${i + 1}/${N}`, { size:7.5, color:'#5b6478', align:'right' }); }); return D.bytes(); }

/* ---------- Ce que l'élève retrouve (écran et PDF) ---------- */
const mzLessons = sid => lessonsUpTo(S.settings.nbLessons).filter(n => res(n, sid) && FIELDS.some(f => lessonVal(n, sid, f) != null));
const mzFields = sid => FIELDS.filter(f => f.show && shownF(f) && mzLessons(sid).some(n => lessonVal(n, sid, f) != null));
/* dernier état connu de chaque critère : 1 acquis, 0 à travailler */
function mzCrits(sid){
  return CRIT_F.filter(f => f.show && shownF(f)).map(f => { for (let n = S.settings.nbLessons; n >= 1; n--) { const v = res(n, sid)?.v?.[f.id]; if (v == null) continue;
    const a = f.per === 'try' ? [...v].reverse().find(x => Array.isArray(x) && x.some(y => y != null)) : v; if (Array.isArray(a) && a.some(y => y != null)) return { f, n, a }; } return null; }).filter(Boolean);
}
/* résultats des modules : [titre, [lignes]] */
function mzExtras(sid){
  const E = [], N = S.settings.nbLessons;
  if (BC) { const L = lessonsUpTo(N).flatMap(n => bcLoops(n, sid).map(l => ({ n, l, f:fieldById(l.f) }))).filter(x => x.f); if (L.length) E.push(['Mes petites boucles', L.map(({ n, l, f }) => `${SEANCE ? '' : `Leçon ${n} · `}${f.criteres[l.i]} : ${bcEx(f, l.i).n}${l.ap == null ? '' : l.ap ? ' (critère gagné)' : ' (à retravailler)'}`)]); }
  if (CAT) { const I = catItems(), st = x => lessonsUpTo(N).reduce((m, n) => Math.max(m, cell(n, sid, '_ct_' + x.id) || 0), 0), V = I.filter(x => st(x) === 2), R = I.filter(x => st(x) !== 2); if (V.length) E.push([CAT.titre, [`Validé : ${V.map(x => `${x.n} ${x.d}`.trim()).join(', ')}`, ...(R.length ? [`À tenter : ${R.map(x => `${x.n} ${x.d}`.trim()).join(', ')}`] : [])]]); }
  if (TOOLS_ON.allure) { const L = lessonsUpTo(N).flatMap(n => (cell(n, sid, '_al') || []).map(a => `${SEANCE ? '' : `Leçon ${n} · `}${a.p} % de VMA sur ${a.d} m : écart moyen ${fmtN(alMean(a.e) / 10)} s par plot`)); if (L.length) E.push(['Mes allures', L]); }
  if (TOOLS_ON.enchainement) { const e = enOf([sid], N); if (e.f.length) E.push(['Mon enchaînement', e.f.map((id, k) => `${k + 1}. ${enIt(id).n} (${enIt(id).niv})`)]); }
  if (TOOLS_ON.terrain) { const L = lessonsUpTo(N).flatMap(n => cell(n, sid, '_te') || []), s = teS(); if (L.length) E.push(['Mes impacts', s.Z.map((z, i) => `${z} : ${L.filter(p => (p[1] < s.b[0] ? 0 : p[1] < s.b[1] ? 1 : 2) === i).length} sur ${L.length}`)]); }
  return E;
}

/* ---------- PDF prof → élève ---------- */
async function elevePDF(sid){
  const p = elevePacket(sid), payload = await NPDF.pack(p), link = eleveLink(payload), F = mzFlow(fullName(sid), `${className()} · ${dateFR(now())}`), ls = mzLessons(sid), fs = mzFields(sid), si = S.sits[sid];
  if (si && si.ap) { F.title('L\'avis de ton enseignant'); if (si.ap.lv) F.para(`${MZ_SIT ? MZ_SIT.titre : 'Travail'} : ${MZ_AP[si.ap.lv - 1]}`, { bold:true, size:11 }); if (si.ap.tx) F.para(si.ap.tx, { size:11 }); F.y += 6; }
  if (fs.length) { F.title('Mes résultats', 90);
    for (let i = 0; i < fs.length; i += 5) { const G = fs.slice(i, i + 5); F.table([{ t:SEANCE ? 'Séance' : 'Leçon', w:1 }, ...G.map(f => ({ t:f.label, w:1.2 }))], [...ls.map(n => [SEANCE ? dateFR(res(n, sid)?.ts).slice(0, 12) || '1' : `Leçon ${n}`, ...G.map(f => fmtF(f, lessonVal(n, sid, f)))]),
      ...(G.some(f => targetOf(sid, f) != null) ? [['Ma cible', ...G.map(f => targetOf(sid, f) != null ? fmtF(f, targetOf(sid, f)) : '')]] : [])]); } }
  const C = mzCrits(sid); if (C.length) { F.title('Mes critères', 80); C.forEach(({ f, a }) => { F.need(30); F.para(f.label, { bold:true }); f.criteres.forEach((c, i) => { if (a[i] == null) return; F.need(16); F.pg.circle(PL + 8, F.y + 6, 3.4, { fill:a[i] ? '#1E8E3E' : '#C25A00', lw:0 }); F.para(`${c} : ${a[i] ? 'acquis' : 'à travailler'}${!a[i] && (f.conseils || [])[i] ? `. ${f.conseils[i]}` : ''}`, { dx:18 }); }); F.y += 4; }); }
  mzExtras(sid).forEach(([t, L]) => { F.title(t, 60); L.forEach(l => F.para(l)); F.y += 4; });
  if (si) { F.title(MZ_SIT ? MZ_SIT.titre : 'Mon travail', 80); (MZ_SIT ? MZ_SIT.champs : []).forEach(c => { if (si.v[c.id]) F.box(c.label, si.v[c.id]); }); }
  if (MZ_SIT) { const qr = link && link.length <= 1600, h = qr ? 176 : 92; F.need(h + 10); const pg = F.pg, y = F.y; pg.rect(PL, y, PW, h, { fill:mzLight(CFG.accent, .88), stroke:CFG.accent, r:8 }); pg.text(PL + 14, y + 22, `À faire : ${MZ_SIT.titre}`, { size:13, bold:true });
    const w = PW - (qr ? 180 : 28); let yy = y + 32;
    if (link) { pg.rect(PL + 14, yy, 150, 24, { fill:CFG.color, r:6, lw:0 }); pg.text(PL + 89, yy + 16, 'Ouvrir mon appli', { size:11, bold:true, color:'#ffffff', align:'center' }); pg.link(PL + 14, yy, 150, 24, link); yy += 32; }
    pg.para(PL + 14, yy, w, link ? 'Si le bouton ne marche pas : ouvre l\'appli, choisis Élève, puis Recevoir, et importe ce PDF.' : 'Ouvre l\'appli, choisis Élève, puis Recevoir, et importe ce PDF.', { size:9 });
    if (qr) pg.qr(NPDF.W - PL - 167, y + 9, 158, link, 'L'); F.y += h + 10; }
  F.doc.data(payload); return mzEnd(F, `Document personnel de ${fullName(sid)}`);
}
/* ---------- PDF élève → prof ---------- */
async function sitPDF(){
  const sid = S.own.sid, si = S.sits[sid] || { v:{} }, F = mzFlow(S.own.nm, `${className()} · ${MZ_SIT.titre} · ${dateFR(si.at)}`);
  MZ_SIT.champs.forEach(c => F.box(c.label, si.v[c.id] || '', 40)); F.box('Avis de l\'enseignant', '', 110);
  F.doc.data(await NPDF.pack(sitPacket())); return mzEnd(F, 'À déposer sur Pronote');
}
const mzName = (sid, x) => NPDF.fileName(`${fullName(sid)} - ${x || CFG.short}`) + '.pdf';
const mzSave = (bytes, name) => NPDF.saveFile(new Blob([bytes], { type:'application/pdf' }), name);

/* ---------- Écrans de l'élève ---------- */
function mzHome(){
  const o = S.own, sid = o.sid, si = S.sits[sid], ls = mzLessons(sid), fs = mzFields(sid), need = mzCrits(sid).flatMap(({ f, a }) => a.map((x, i) => x === 0 ? { f, i } : null).filter(Boolean));
  return `<div class="card strong center"><h2>👋 ${esc(o.nm)}</h2><b>${esc(className())} · ${dateFR(o.at)}</b></div>
    ${si && si.ap ? `<div class="card"><h3>🧑‍🏫 L'avis de ton enseignant</h3>${si.ap.lv ? tagC(['r', 'o', 'b', 'v'][si.ap.lv - 1], MZ_AP[si.ap.lv - 1]) : ''}${si.ap.tx ? `<p class="mz-t">${esc(si.ap.tx)}</p>` : ''}</div>` : ''}
    ${MZ_SIT ? `<button class="home-btn saisie mz-go" data-action="go" data-view="sit"><span class="ico">✍️</span>${esc(MZ_SIT.titre)}${si && si.at ? ' ✓' : ''}</button>` : ''}
    ${fs.length ? `<div class="card scroll-x"><h3>📊 Mes résultats</h3><table class="tbl"><thead><tr><th></th>${ls.map(n => `<th>${SEANCE ? '' : 'L' + n}</th>`).join('')}<th>🎯</th></tr></thead><tbody>${fs.map(f => `<tr><td class="nm">${esc(f.label)}</td>${ls.map(n => `<td>${esc(fmtF(f, lessonVal(n, sid, f)))}</td>`).join('')}<td>${targetOf(sid, f) != null ? esc(fmtF(f, targetOf(sid, f))) : ''}</td></tr>`).join('')}</tbody></table></div>` : ''}
    ${need.length ? `<div class="card"><h3>🎯 À travailler</h3>${need.map(x => BC ? bcExCard({ ...bcEx(x.f, x.i), n:x.f.criteres[x.i] + ' ➜ ' + bcEx(x.f, x.i).n }) : `<p><b>${esc(x.f.criteres[x.i])}</b> ${esc((x.f.conseils || [])[x.i] || '')}</p>`).join('')}</div>` : ''}
    ${mzExtras(sid).map(([t, L]) => `<div class="card"><h3>${esc(t)}</h3>${L.map(l => `<p>${esc(l)}</p>`).join('')}</div>`).join('')}
    <div class="btn-row center-row">${CFG.fiches.length ? icoBtn('📖', 'Fiches', 'data-action="fiches"') : ''}${icoBtn('📥', 'Recevoir', 'data-action="go" data-view="receive"')}</div>`;
}
function mzSitView(m){
  if (!S.own || !MZ_SIT) return go('home');
  const sid = S.own.sid, v = S.sits[sid]?.v || {}, need = new Set(mzCrits(sid).flatMap(({ f, a }) => f.criteres.filter((_, i) => a[i] === 0)));
  setTop(MZ_SIT.titre, S.own.nm, '<button class="btn small" data-action="go" data-view="home">🏠</button>');
  const crits = [...new Set(CRIT_F.filter(f => f.show && shownF(f)).flatMap(f => f.criteres))].sort((a, b) => need.has(b) - need.has(a));
  m.innerHTML = MZ_SIT.champs.map(c => `<div class="card mx-f"><h3>${esc(c.label)}${c.requis ? ' <span class="mz-r" aria-label="à remplir">•</span>' : ''}</h3>${c.type === 'critere'
      ? `<div class="filters">${crits.map(k => `<button class="chip ${v[c.id] === k ? 'on' : ''}" data-action="mzCrit" data-c="${esc(c.id)}" data-v="${esc(k)}">${need.has(k) ? '🎯 ' : ''}${esc(k)}</button>`).join('')}</div>`
      : c.type === 'texte' ? `<input type="text" class="mz-in" maxlength="200" data-c="${esc(c.id)}" aria-label="${esc(c.label)}" value="${esc(v[c.id] || '')}">` : `<textarea class="mz-in" rows="3" maxlength="1500" data-c="${esc(c.id)}" aria-label="${esc(c.label)}">${esc(v[c.id] || '')}</textarea>`}</div>`).join('')
    + '<div class="btn-row center-row"><button class="btn primary big keep-txt" data-action="mzOut">📄 Mon PDF à rendre</button></div>';
}
const mzPut = (c, t) => { const sid = S.own.sid, o = S.sits[sid] || { v:{} }; S.sits[sid] = { ...o, v:{ ...o.v, [c]:mzText(t) }, at:now() }; save(); };

/* ---------- Écran du prof ---------- */
function profMaison(){
  const st = sortedStudents(), R = st.filter(s => S.sits[s.id]);
  return mxHead('maison', MZ_SIT ? `<span class="pill strong">📥 ${R.length}/${st.length}</span><span class="pill">✎ ${R.filter(s => S.sits[s.id].ap).length}</span>` : '')
    + `<div class="card"><div class="btn-row"><button class="btn primary keep-txt" data-action="mzAll" ${st.length ? '' : 'disabled'}>📤 Un PDF par élève (.zip)</button>${MZ_SIT ? `<label class="btn keep-txt">📥 Récupérer les PDF des élèves<input type="file" id="mz-files" accept=".pdf,application/pdf" multiple hidden></label>` : ''}</div>${appURL() ? '' : '<p><b>⚠️ Appli pas encore en ligne : les PDF n\'auront pas de lien.</b></p>'}<div id="mz-log" aria-live="polite">${MX.log || ''}</div></div>`
    + mxTable(['Élève', 'Son PDF', ...(MZ_SIT ? [esc(MZ_SIT.titre), 'Avis'] : [])], st.map(s => { const x = S.sits[s.id]; return [band(s.id) + esc(fullName(s.id)), icoBtn('📄', 'PDF de ' + esc(fullName(s.id)), `data-action="mzOne" data-sid="${s.id}"`), ...(MZ_SIT ? [x ? `<button class="btn small keep-txt" data-action="mzRead" data-sid="${s.id}">👁 ${dateFR(x.at)}</button>` : '–', x && x.ap ? tagC(['r', 'o', 'b', 'v'][(x.ap.lv || 1) - 1], x.ap.lv ? MZ_AP[x.ap.lv - 1] : '✎') : x ? '✎' : ''] : [])]; }));
}
function mzRead(sid){
  const x = S.sits[sid]; let lv = x.ap?.lv || 0;
  const m = modal(`<div class="btn-row spread"><h2 style="margin:0">${esc(fullName(sid))}</h2><button class="btn ghost" data-x>Fermer</button></div>${MZ_SIT.champs.map(c => `<div class="bc-ex"><h4>${esc(c.label)}</h4><p class="mz-t">${esc(x.v[c.id] || '—')}</p></div>`).join('')}
    <h3>Mon avis</h3><div class="filters">${MZ_AP.map((a, i) => `<button class="chip" data-lv="${i + 1}">${a}</button>`).join('')}</div><label class="mx-f"><textarea rows="3" id="mz-ap" maxlength="800" aria-label="Appréciation">${esc(x.ap?.tx || '')}</textarea></label>
    <div class="btn-row spread"><button class="btn keep-txt" data-pdf>📄 PDF corrigé</button><button class="btn primary" data-ok>Enregistrer</button></div>`, { wide:true });
  const show = () => m.querySelectorAll('[data-lv]').forEach(b => b.classList.toggle('on', +b.dataset.lv === lv)); show();
  m.querySelectorAll('[data-lv]').forEach(b => b.onclick = () => { lv = +b.dataset.lv === lv ? 0 : +b.dataset.lv; show(); });
  const keep = () => { const tx = m.querySelector('#mz-ap').value.trim(); x.ap = lv || tx ? { lv, tx, at:now() } : null; save(); };
  m.querySelector('[data-x]').onclick = closeModal; m.querySelector('[data-ok]').onclick = () => { keep(); closeModal(); rerender(); };
  m.querySelector('[data-pdf]').onclick = async () => { keep(); closeModal(); rerender(); await ACT.mzOne({ sid }); };
}
if (MZ) {
  addTab('bilans', 'maison', 'PDF par Pronote', '📄', 'bilanL');
  AIDE.maison = { t:'PDF aller-retour par Pronote', p:'Chaque élève reçoit un PDF avec ses résultats. Chez lui, il ouvre l\'appli depuis ce PDF, écrit sa situation et te la rend en PDF.', o:'Continuer le travail hors du gymnase, sans compte à créer et sans adresse d\'élève.',
    r:['📤 prépare un PDF par élève dans un dossier .zip. Envoie à chacun le sien par Pronote.', 'L\'élève touche « Ouvrir mon appli » : ses résultats sont là. Si le lien ne marche pas, il importe le PDF dans l\'appli (Recevoir).', 'Il écrit sa situation puis touche « Mon PDF à rendre », et le dépose sur Pronote.', '📥 récupère les PDF, plusieurs à la fois. Chacun se range chez le bon élève.', '👁 pour lire et donner ton avis. « PDF corrigé » lui renvoie ton retour.'],
    e:'Leçon 4 : tu envoies les PDF. Leçon 5 : chaque élève essaie en petite boucle la situation qu\'il a écrite.', a:'Le PDF contient le nom et les résultats d\'un seul élève : vérifie le destinataire. Le PDF se rend tel quel : une photo ou une impression ne peut pas être récupérée.' };
  const run = async fn => { try { await fn(); } catch(e){ console.warn(e); toast('⚠️ ' + e.message, 4500); } };
  Object.assign(ACT, {
    mzOne: d => run(async () => mzSave(await elevePDF(d.sid), mzName(d.sid))),
    mzAll: () => run(async () => { const L = sortedStudents(), F = [], seen = {}; for (const s of L) { let nm = mzName(s.id); if (seen[nm]) nm = nm.replace(/\.pdf$/, ` (${++seen[nm]}).pdf`); else seen[nm] = 1; F.push({ name:nm, bytes:await elevePDF(s.id) }); }
      await NPDF.saveFile(NPDF.zip(F), NPDF.fileName(`${CFG.short} - ${className()} - PDF élèves`) + '.zip'); toast(`✓ ${F.length} PDF`); }),
    mzRead: d => mzRead(d.sid),
    mzCrit: d => { mzPut(d.c, d.v); rerender(); },
    mzOut: () => run(async () => { const sid = S.own.sid, v = S.sits[sid]?.v || {}, miss = MZ_SIT.champs.filter(c => c.requis && !(v[c.id] || '').trim()); if (miss.length) return toast('À remplir : ' + miss.map(c => c.label).join(', '), 3500);
      await mzSave(await sitPDF(), mzName(sid, MZ_SIT.titre)); }) });
  document.addEventListener('input', e => { const t = e.target; if (t.classList && t.classList.contains('mz-in') && S.own) mzPut(t.dataset.c, t.value); });
  document.addEventListener('change', async e => { if (e.target.id !== 'mz-files') return; const L = [...e.target.files]; e.target.value = ''; let ok = 0; const bad = [];
    for (const f of L) { try { const p = await packetOfPDF(f); if (p.k !== 'sit') throw new Error('ce n\'est pas une situation d\'élève'); await applyPacket(p); ok++; } catch(er){ bad.push(`${f.name} : ${er.message}`); } }
    MX.log = `<p><b>✓ ${ok} récupéré(s)</b></p>${bad.map(b => `<p>⚠️ ${esc(b)}</p>`).join('')}`; rerender(); });
  MODS.push({ homeOwn:() => S.own ? mzHome() : '', views:{ sit:mzSitView }, tabs:{ maison:profMaison }, packet:{ eleve:applyEleve, sit:applySit }, files:{ pdf:packetOfPDF }, hide:[['maison', '📄 PDF aller-retour (Pronote)']],
    demoEnd:() => { if (!MZ_SIT) return; S.students.slice(0, 2).forEach((s, i) => { const f = CRIT_F[0], v = {}; MZ_SIT.champs.forEach(c => { v[c.id] = c.type === 'critere' && f ? f.criteres[0] : { materiel:'4 plots et un partenaire.', deroule:'5 passages chacun. Le partenaire observe et dit ce qu\'il voit.', reussi:'4 passages réussis sur 5.', facile:'Réduire la vitesse.', dur:'Enchaîner deux passages sans arrêt.' }[c.id] || (c.requis ? 'Exemple' : ''); }); S.sits[s.id] = { v:mzSitClean(v), at:now() - 864e5, rc:now(), ap:i ? { lv:3, tx:'Situation claire. Pense à dire où se place l\'observateur.', at:now() } : null }; }); } });
  /* lien du PDF : …/#eleve=… (à l'ouverture, ou appli déjà ouverte) */
  const fromHash = () => { const m = location.hash.match(/^#eleve=(.+)$/); if (!m) return; try { history.replaceState(null, '', location.pathname + location.search); } catch(e){}
    run(async () => { await applyPacket(await NPDF.unpack(decodeURIComponent(m[1]))); render(); }); };
  window.addEventListener('DOMContentLoaded', () => setTimeout(fromHash, 60)); window.addEventListener('hashchange', fromHash);
}
