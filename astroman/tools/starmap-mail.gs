/**
 * Star map pictures from the site's order mails → Mars orders (Google Apps Script, runs in the mailbox that gets the mails).
 *
 * Every 5 minutes it looks for the site's mails "[ASTROMAN] Star Map order #17375 — …" that carry a PDF, finds the Mars
 * order with that site number (საიტი #17375), turns page 1 of each PDF into a picture and saves it on that order, the
 * same way Mars's "სურათის ან PDF-ის დამატება" button does. The register then shows it on the order.
 * Matching is by the site order number only, never by name. A mail whose order is not in Mars yet is tried again on the
 * next run (orders reach Mars a few minutes after the mail). Done mails get the Gmail label "mars-picture".
 *
 * It talks to the same backend web app as Mars (its existing "since" and "write" actions), so Code.gs does not change.
 *
 * Set up once (in the Google account that receives the order mails, e.g. info@astroman.ge):
 *   1. script.google.com → New project → paste this file.
 *   2. Fill MARS_URL and MARS_KEY below with the same web-app URL and secret key Mars uses (Mars → settings).
 *   3. Choose the function "setup" and press Run; allow access (Gmail, Drive, external requests).
 * After that it runs by itself. "run" does one pass now; its log (Executions) says what it did.
 */
const MARS_URL = '';   // the backend web-app URL Mars uses, ends with /exec
const MARS_KEY = '';   // the secret key Mars uses

const LABEL = 'mars-picture', LABEL_FAIL = 'mars-picture-failed';
const PIC_PART = 44000, PIC_PARTS = 4, PIC_SLOTS = 9;          // as in Mars: pieces under 45,000 characters, at most 4
const picKey = (id, k) => 'opic-' + id + (k > 1 ? '.' + k : '');
const SUBJECT_RE = /order\s*#\s*(\d+)/i;                       // "[ASTROMAN] Star Map order #17375 — …"

function setup() {
  conf_();
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'run').forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('run').timeBased().everyMinutes(5).create();
  label_(LABEL); label_(LABEL_FAIL);
  run();
}

function run() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(1000)) return;
  try { pass_(); } finally { lock.releaseLock(); }
}

function pass_() {
  const { url, key } = conf_();
  const threads = GmailApp.search('subject:"[ASTROMAN]" subject:order filename:pdf newer_than:4d -label:' + LABEL + ' -label:' + LABEL_FAIL, 0, 30);
  if (!threads.length) return;
  // recent Mars orders and pictures: site number → order
  let r;
  try { r = call_(url, key, { action: 'since', t: Date.now() - 45 * 864e5 }); }
  catch (e) { if (!/unknown action/.test(e.message)) throw e; r = call_(url, key, { action: 'all' }); }
  const bySite = {}, shift = {};
  (r.docs || []).forEach(x => {
    if (x.c === 'pos' && x.d && x.d.web && x.d.web.no && x.d.status !== 'void') bySite[String(x.d.web.no)] = { id: String(x.id), d: x.d };
    if (x.c === 'shift' && /^opic-/.test(String(x.id))) shift[String(x.id)] = x.d;
  });
  const done = label_(LABEL), fail = label_(LABEL_FAIL);
  threads.forEach(th => {
    let finished = true;
    th.getMessages().forEach(m => {
      const no = (SUBJECT_RE.exec(m.getSubject()) || [])[1];
      const pdfs = m.getAttachments({ includeInlineImages: false }).filter(a => /pdf/i.test(a.getContentType()) || /\.pdf$/i.test(a.getName()));
      if (!no || !pdfs.length) return;
      const o = bySite[no];
      if (!o) { finished = false; Logger.log('#' + no + ': no Mars order with this site number yet, will try again'); return; }
      const pics = [];
      for (let k = 1; k <= PIC_SLOTS; k++) { const p = shift[picKey(o.id, k)]; if (p) pics.push(p); }
      if (pics.some(p => p.by !== 'Gmail')) { Logger.log('#' + no + ': already has a picture added by hand, skipped'); return; }
      pdfs.forEach((a, i) => {
        const src = 'gmail:' + m.getId() + ':' + i;
        if (pics.some(p => p.src === src)) return;
        const img = pdfToImage_(a.copyBlob());
        if (!img) { finished = false; Logger.log('#' + no + ': could not turn ' + a.getName() + ' into a picture yet'); return; }
        let k = 1; while (k <= PIC_SLOTS && shift[picKey(o.id, k)]) k++;
        if (k > PIC_SLOTS) return;
        const base = picKey(o.id, k), parts = [];
        for (let j = 0; j < img.length; j += PIC_PART) parts.push(img.slice(j, j + PIC_PART));
        const at = new Date().toISOString(), ops = [];
        for (let j = 1; j < parts.length; j++) ops.push({ op: 'set', c: 'shift', id: base + '-' + j, d: { id: base + '-' + j, kind: 'opicp', pos: o.id, i: j, s: parts[j], at } });
        const head = { id: base, kind: 'opic', pos: o.id, no: o.d.no || '', site: no, n: parts.length, img: parts[0], at, by: 'Gmail', src, file: a.getName() };
        ops.push({ op: 'set', c: 'shift', id: base, d: head });   // the first piece last, so the register never sees half a picture
        write_(url, key, ops);
        shift[base] = head; pics.push(head);
        Logger.log('#' + no + ': picture ' + k + ' saved on Mars order ' + (o.d.no ? '№' + o.d.no : o.id));
      });
    });
    if (finished) th.addLabel(done);
    else if (Date.now() - th.getLastMessageDate().getTime() > 2 * 864e5) { th.addLabel(fail); Logger.log('Gave up on: ' + th.getFirstMessageSubject()); }
  });
}

// Page 1 of the PDF as a picture, through the thumbnail Google Drive makes for it. The temporary copy goes to the bin.
function pdfToImage_(blob) {
  const file = DriveApp.createFile(blob.setName('mars-starmap-tmp-' + Date.now() + '.pdf'));
  try {
    const auth = { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() };
    let link = '';
    for (let t = 0; t < 12 && !link; t++) {
      if (t) Utilities.sleep(4000);
      const r = UrlFetchApp.fetch('https://www.googleapis.com/drive/v3/files/' + file.getId() + '?fields=thumbnailLink', { headers: auth, muteHttpExceptions: true });
      if (r.getResponseCode() === 200) link = JSON.parse(r.getContentText()).thumbnailLink || '';
    }
    if (!link) return null;
    const base = /=s\d+[^/]*$/.test(link) ? link.replace(/=s\d+[^/]*$/, '') : link;
    for (const sz of [1600, 1400, 1200, 1000, 850, 700, 560]) {
      for (const suf of ['-rj', '']) {             // -rj asks for a JPEG, much smaller than PNG
        const r = UrlFetchApp.fetch(base + '=s' + sz + suf, { headers: auth, muteHttpExceptions: true });
        if (r.getResponseCode() !== 200) continue;
        const b = r.getBlob(), ct = String(b.getContentType() || '').split(';')[0];
        if (!/^image\//.test(ct)) continue;
        const d = 'data:' + ct + ';base64,' + Utilities.base64Encode(b.getBytes());
        if (d.length <= PIC_PART * PIC_PARTS) return d;
      }
    }
    return null;
  } finally { file.setTrashed(true); }
}

// The backend takes requests of at most ~28 KB, so records go in pieces it puts back together (as Mars sends them).
function write_(url, key, ops) {
  const REQ = 28000, PIECE = 7000, flat = [];
  ops.forEach(op => {
    const json = JSON.stringify(op.d);
    if (json.length <= REQ - 600) { flat.push(op); return; }
    const n = Math.ceil(json.length / PIECE);
    for (let i = 0; i < n; i++) flat.push({ op: 'part', c: op.c, id: String(op.id), i, n, s: json.slice(i * PIECE, (i + 1) * PIECE) });
  });
  let cur = [], size = 0;
  const send = () => { if (cur.length) call_(url, key, { action: 'write', ops: cur }); cur = []; size = 0; };
  flat.forEach(op => { const b = JSON.stringify(op).length + 20; if (cur.length && (size + b > REQ || cur.length >= 40)) send(); cur.push(op); size += b; });
  send();
}

function call_(url, key, body) {
  let last;
  for (let a = 0; a < 4; a++) {
    if (a) Utilities.sleep(2000 * a);
    const r = UrlFetchApp.fetch(url, { method: 'post', contentType: 'text/plain;charset=utf-8', payload: JSON.stringify(Object.assign({}, body, { key })), followRedirects: true, muteHttpExceptions: true });
    let j; try { j = JSON.parse(r.getContentText()); } catch (e) { last = new Error('backend did not answer with JSON (' + r.getResponseCode() + ')'); continue; }
    if (j.info || j.error === 'bad_body') { last = new Error('backend busy'); continue; }
    if (j.error) throw new Error(j.error);
    return j;
  }
  throw last;
}

function conf_() {
  const p = PropertiesService.getScriptProperties();
  const url = MARS_URL || p.getProperty('MARS_URL'), key = MARS_KEY || p.getProperty('MARS_KEY');
  if (!url || !key) throw new Error('Fill MARS_URL and MARS_KEY at the top of the script first');
  return { url, key };
}
function label_(n) { return GmailApp.getUserLabelByName(n) || GmailApp.createLabel(n); }
