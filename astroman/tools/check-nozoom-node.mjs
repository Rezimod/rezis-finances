// No zooming, without a browser: on a phone no field on any page or window of Mars, or in the register, may be under 16px (the iPhone zooms into it and stays),
// and both pages must carry the viewport and touch settings. Run after any change of styles.
//   JSDOM=<folder>/node_modules/jsdom node astroman/tools/check-nozoom-node.mjs
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const req = createRequire(import.meta.url); const { JSDOM } = req(process.env.JSDOM ? path.resolve(process.env.JSDOM) : 'jsdom');
const DIR = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'); let fails = 0;
const check = (n, ok, x) => { console.log((ok ? 'ok   ' : 'FAIL ') + n + (ok || x === undefined ? '' : ' → ' + JSON.stringify(x).slice(0, 600))); if (!ok) fails++; };
const flat = (s, W) => { let o = '', i = 0; while (i < s.length) { const k = s.indexOf('@media', i); if (k < 0) return o + s.slice(i); o += s.slice(i, k); const b = s.indexOf('{', k), q = s.slice(k + 6, b); let d = 1, j = b + 1; while (d && j < s.length) { if (s[j] === '{') d++; if (s[j] === '}') d--; j++; }
  const ok = q.split(',').some(p => !/print/.test(p) && [...p.matchAll(/\(([^()]+)\)/g)].every(m => { const c = m[1].replace(/\s/g, ''); let t; return (t = c.match(/^max-width:([\d.]+)px$/)) ? W <= +t[1] : (t = c.match(/^min-width:([\d.]+)px$/)) ? W >= +t[1] : /hover:none|pointer:coarse/.test(c); })); if (ok) o += flat(s.slice(b + 1, j - 1), W); i = j; } return o; };
for (const f of ['index.html', 'store/index.html']) {
  const s = fs.readFileSync(path.join(DIR, f), 'utf8'), vp = s.match(/<meta name="viewport" content="([^"]+)"/)[1];
  check(f + ': the page is held at its own size', /maximum-scale=1/.test(vp) && /user-scalable=no/.test(vp), vp);
  check(f + ': two fingers and the trackpad do not zoom', /'gesturestart'/.test(s) && /if\(e\.ctrlKey\)e\.preventDefault\(\)/.test(s) && !/touch-action:(manipulation|auto|pinch)/.test(s));
  const css = flat([...s.matchAll(/^<style[^>]*>([\s\S]*?)^<\/style>/gm)].map(m => m[1]).join('\n').replace(/\/\*[\s\S]*?\*\//g, ''), 390);
  // every field written anywhere in the code, inside every box that gives fields a size of their own
  const fields = new Set(['<input>', '<input class="input">', '<select></select>', '<select class="input"></select>', '<textarea class="input"></textarea>']);
  for (const m of s.matchAll(/<(input|select|textarea)\b([^>]*)>/g)) { const a = k => (m[2].match(new RegExp('\\b' + k + '="([^"$`]*)')) || [])[1]; if (/hidden|checkbox|radio|file|range|color|button|submit/.test(a('type') || '')) continue; fields.add(`<${m[1]}${['class', 'id', 'type', 'style'].map(k => a(k) ? ` ${k}="${a(k)}"` : '').join('')}>${m[1] === 'input' ? '' : `</${m[1]}>`}`); }
  const boxes = new Set(['']); for (const m of css.matchAll(/([^{}]+)\{[^{}]*font(?:-size)?:/g)) for (const p of m[1].split(',')) if (/(input|select|textarea)\b/.test(p)) { const c = [...p.matchAll(/\.([\w-]+)/g)].map(x => x[1]).filter(x => x !== 'input'); c.forEach(x => boxes.add(x)); if (c.length) boxes.add(c.join(' ')); }
  const inner = [...boxes].map(b => `<div class="${b}">${[...fields].join('')}</div>`).join('');
  const d = new JSDOM(`<!doctype html><html data-theme="light"><head><style>${css}</style></head><body><main id="main" class="marsPage">${inner}</main><div id="modalRoot"><div class="scrim"><div class="modal">${inner}</div></div></div></body></html>`).window;
  const bad = new Set(); let n = 0; for (const e of d.document.querySelectorAll('input,select,textarea')) { n++; const z = parseFloat(d.getComputedStyle(e).fontSize); if (!(z >= 16)) bad.add((e.parentElement.className || '-') + ' ' + e.outerHTML.slice(0, 80) + ' ' + z); }
  check(`${f}: all ${n} fields are 16px or more on a phone`, n > 50 && !bad.size, [...bad]); d.close();
}
console.log(fails ? fails + ' failed' : 'all passed'); process.exit(fails ? 1 : 0);
