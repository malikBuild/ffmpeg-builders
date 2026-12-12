// Shared engine for every builder page.
// A page calls FF.init({key, presets, keep, build}); build(S) returns
// {head, sum, vis, warn:[], cmds:[ [[part, why], ...] | {label, why, sh:{bash, ps, cmd}} ]}
const FF = (() => {
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const q = s => (s = String(s), /^[\w.\/:@+=,-]+$/.test(s) ? s : '"' + s.replace(/"/g, '\\"') + '"');
  const sec = s => {
    s = String(s ?? '').trim();
    if (!s) return NaN;
    return s.split(':').reduce((t, p) => t * 60 + parseFloat(p), 0);
  };
  const r2 = n => Math.round(n * 100) / 100;
  const fmtT = s => !isFinite(s) ? '?' : s >= 60
    ? Math.floor(s / 60) + ':' + String(r2(s % 60)).padStart(2, '0') : r2(s) + ' s';
  const nul = sh => sh === 'bash' ? '/dev/null' : 'NUL';
  const NL = { bash: ' \\\n  ', ps: ' `\n  ', cmd: ' ^\n  ' };
  const hex = (c, pre = '0x') => pre + String(c || '#ffffff').slice(1).toUpperCase();

  function lanes(rows, max, mark) {
    max = Math.max(max || 1, 0.001);
    const P = x => Math.max(0, Math.min(100, x / max * 100));
    const seg = ([c, s, e, t]) => c === 'tick'
      ? `<div class="sg tick" style="left:${P(s)}%" title="${esc(t || '')}"></div>`
      : e > s ? `<div class="sg ${c}" style="left:${P(s)}%;width:${P(e) - P(s)}%" title="${esc(t)}">${esc(t)}</div>` : '';
    const m = isFinite(mark) ? `<div class="mark" style="left:calc(${P(mark)}% - 1px)"></div>` : '';
    return rows.map(([l, segs]) => `<div class="lane"><span>${esc(l)}</span><div class="track">${segs.map(seg).join('')}${m}</div></div>`).join('');
  }
  const chips = list => '<div class="chips">' + list.map(([t, c]) =>
    t === '→' ? '<span aria-hidden="true">→</span>' : `<span class="chip ${c || ''}">${esc(t)}</span>`).join('') + '</div>';

  function cond(str) {
    return str.split('&').every(p => {
      const neg = p.includes('!='), [k, v] = p.split(neg ? '!=' : '=');
      const hit = v.split(',').includes(String(S[k]));
      return neg ? !hit : hit;
    });
  }

  let S = {}, D = {}, cfg;
  const fields = () => [...document.querySelectorAll('#f [id]')].filter(e =>
    /^(INPUT|SELECT|TEXTAREA)$/.test(e.tagName) && e.type !== 'file');
  const segs = () => [...document.querySelectorAll('.seg[data-k]')];

  function read() {
    for (const e of fields()) S[e.id] = e.value;
    for (const g of segs()) { const r = g.querySelector('input:checked'); if (r) S[g.dataset.k] = r.value; }
  }
  function write() {
    for (const e of fields()) if (S[e.id] != null) e.value = S[e.id];
    for (const g of segs()) { const r = g.querySelector(`input[value="${S[g.dataset.k]}"]`); if (r) r.checked = true; }
  }

  function render() {
    read();
    for (const g of segs()) for (const i of g.querySelectorAll('input[data-dis]')) i.disabled = cond(i.dataset.dis);
    for (const e of document.querySelectorAll('[data-show]')) e.hidden = !cond(e.dataset.show);
    const r = cfg.build({ ...S });
    $('state').textContent = r.head || '';
    $('state').title = r.sum || '';
    $('sum').textContent = r.sum || '';
    $('vis').innerHTML = r.vis || '';
    const txt = [], why = [];
    for (const c of r.cmds) {
      if (Array.isArray(c)) {
        txt.push('ffmpeg ' + c.map(p => p[0]).join(NL[S.sh]));
        why.push(...c);
      } else { txt.push(c.sh[S.sh]); why.push([c.label, c.why]); }
    }
    $('cmd').textContent = txt.join('\n\n');
    $('warn').textContent = (r.warn || []).join(' ');
    $('why').innerHTML = why.map(([c, w]) => `<tr><td>${esc(c.length > 34 ? c.slice(0, 32) + '…' : c)}</td><td>${esc(w)}</td></tr>`).join('');
    try { localStorage.setItem('ff:' + cfg.key, JSON.stringify(S)); localStorage.setItem('ff:sh', S.sh); } catch (e) {}
  }

  function probe(inp) {
    const files = [...inp.files];
    const one = f => new Promise(res => {
      if (f.type.startsWith('image/')) return res(NaN);
      const m = document.createElement(f.type.startsWith('audio/') ? 'audio' : 'video');
      m.preload = 'metadata';
      m.onloadedmetadata = () => { URL.revokeObjectURL(m.src); res(m.duration); };
      m.onerror = () => res(NaN);
      m.src = URL.createObjectURL(f);
    });
    const { to, dur, kind, list } = inp.dataset;
    Promise.all(files.map(one)).then(ds => {
      if (list) {
        const t = $(list), add = files.map((f, i) => f.name + (isFinite(ds[i]) ? ' | ' + r2(ds[i]) : ''));
        t.value = [t.value.trim(), ...add].filter(Boolean).join('\n');
      } else if (files[0]) {
        $(to).value = files[0].name;
        if (dur && isFinite(ds[0])) $(dur).value = r2(ds[0]);
        if (kind) {
          const k = files[0].type.split('/')[0], r = document.querySelector(`.seg[data-k="${kind}"] input[value="${k}"]`);
          if (r) r.checked = true;
        }
      }
      inp.value = '';
      render();
    });
  }

  function init(c) {
    cfg = c;
    $('out').innerHTML = `<section class="vis" aria-label="Preview"><p class="sum" id="sum"></p><div id="vis"></div></section>
<section class="cmd" aria-label="Command"><div class="bar"><div class="seg" data-k="sh" data-o="bash:Bash|ps:PowerShell|cmd:CMD" data-v="bash"></div><button type="button" class="pri" id="copy">Copy</button></div><pre id="cmd"></pre><p class="warn" id="warn"></p></section>
<section aria-label="Flags"><h2 style="font-size:24px;margin-bottom:8px">What each part does</h2><div class="scroll"><table><tbody id="why"></tbody></table></div></section>`;
    const f = $('f');
    f.insertAdjacentHTML('afterbegin', '<div class="presets" id="presets">' +
      (c.presets || []).map((p, i) => `<button type="button" data-p="${i}">${esc(p[0])}</button>`).join('') + '</div>');
    f.insertAdjacentHTML('beforeend', '<button type="button" id="reset">Reset to defaults</button>');
    for (const g of segs()) g.innerHTML = g.dataset.o.split('|').map(o => {
      const [v, l, dis] = o.split(':');
      return `<label><input type="radio" name="${g.dataset.k}" value="${v}"${dis ? ` data-dis="${dis}"` : ''}><span>${esc(l)}</span></label>`;
    }).join('');
    read();
    for (const g of segs()) S[g.dataset.k] = g.dataset.v;
    D = { ...S };
    try {
      Object.assign(S, JSON.parse(localStorage.getItem('ff:' + c.key) || '{}'));
      S.sh = localStorage.getItem('ff:sh') || S.sh;
    } catch (e) {}
    write();
    document.addEventListener('input', render);
    document.addEventListener('change', e => e.target.type === 'file' ? probe(e.target) : render());
    f.addEventListener('submit', e => e.preventDefault());
    $('presets').addEventListener('click', e => {
      const i = e.target.dataset.p;
      if (i == null) return;
      read();
      const keep = Object.fromEntries((c.keep || []).concat('sh').map(k => [k, S[k]]));
      S = { ...D, ...keep, ...c.presets[i][1] };
      write(); render();
    });
    $('reset').addEventListener('click', () => { S = { ...D, sh: S.sh }; write(); render(); });
    $('copy').addEventListener('click', async e => {
      const b = e.target;
      try { await navigator.clipboard.writeText($('cmd').textContent); b.textContent = 'Copied'; }
      catch (x) { b.textContent = 'Select and copy'; }
      setTimeout(() => b.textContent = 'Copy', 1600);
    });
    render();
  }

  return { init, esc, q, sec, fmtT, r2, nul, hex, lanes, chips };
})();
