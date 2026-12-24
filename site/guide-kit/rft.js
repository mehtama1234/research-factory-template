/* Research factory house-kit pages. Every value comes from data/guide.json, written by scripts/build_site.py from the
   repository's own files. States: loading (skeleton), error (+retry), empty (no data in the JSON), populated.
   Nothing is ever POSTed. */
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var GHOST = '<span class="ghost-val">— · not wired</span>';
  var val = function (v) { return v == null || v === '' ? GHOST : esc(v); };
  var human = function (s) { return String(s == null ? '' : s).replace(/_/g, ' ').toLowerCase(); };
  var ROOT = document.body.getAttribute('data-root') || '';
  var DATA = ROOT + 'data/guide.json';
  /* label floor: the kit draws some text at 12-15 units; the figure is scaled to fit, so lift it to stay >= 13px on screen */
  var label13 = function (svg) { return svg.replace(/font-size="(1[2-5])"/g, function (m, n) { return 'font-size="' + (+n < 14 ? 13 : +n + 1) + '"'; }); };

  function getJSON(url) {
    return fetch(url, { headers: { Accept: 'application/json' }, cache: 'no-store' }).then(function (r) {
      if (!r.ok) throw new Error(url + ' answered ' + r.status);
      return r.json();
    });
  }
  function loading() {
    $('#main').setAttribute('aria-busy', 'true');
    $('#live').textContent = 'Loading the site data…';
    $('#data').innerHTML = '<div class="state" data-state="loading"><p class="eyebrow">Loading data/guide.json</p><div class="skel" aria-hidden="true"></div></div>';
  }
  function failed(err, retry) {
    $('#main').removeAttribute('aria-busy');
    $('#live').textContent = 'Could not load. ' + err.message;
    $('#data').innerHTML = '<div class="state notice" data-state="error" role="alert"><div><p class="eyebrow">Error</p><p style="margin:4px 0 0">The site data did not load: <code>' + esc(err.message) + '</code>. Rebuild it with <code>python3 scripts/build_site.py</code>.</p></div><button type="button" class="cta" id="retry">Retry</button></div>';
    var cap = $('#cap'); if (cap) cap.textContent = 'FIG. 1 — not drawn: the site data did not load.';
    $('#retry').addEventListener('click', retry);
    $('#retry').focus();
  }
  function done(html, msg) {
    $('#main').removeAttribute('aria-busy');
    $('#data').innerHTML = html;
    $('#live').textContent = msg;
  }
  function empty(title, body) {
    return '<div class="state notice ghostbox" data-state="empty"><div><p class="eyebrow">Empty</p><h3 style="margin-top:4px">' + esc(title) + '</h3><p style="margin:8px 0 0">' + body + '</p></div></div>';
  }
  function isEmpty(d) { return !d || !(d.stages && d.stages.length); }
  function emptyAll() {
    var cap = $('#cap'); if (cap) cap.textContent = 'FIG. 1 — not drawn: data/guide.json holds no stages.';
    var fig = $('#fig'); if (fig) fig.innerHTML = '';
    return empty('No stages in the site data', '<code>data/guide.json</code> has no <code>stages</code>. The build reads them from the <code>go</code> script; run <code>python3 scripts/build_site.py</code>.');
  }
  function legend(items) {
    return '<ul class="legend">' + items.map(function (s) {
      return '<li><a href="' + esc(s.href) + '" class="' + (s.focus ? 'focus' : '') + '"><span class="tg">' + esc(s.tag) + '</span><span><span class="nm">' + esc(s.name) + '</span><span class="tm">' + (s.ghost ? '— · not wired' : esc(s.value)) + '</span></span></a></li>';
    }).join('') + '</ul>';
  }
  function table(caption, head, rows) {
    return '<div class="tbl-wrap"><table><caption class="eyebrow" style="text-align:left;padding:12px">' + caption + '</caption><thead><tr>' + head.map(function (h) { return '<th scope="col">' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>';
  }
  function sec(id, eyebrow, h2, body, lead) {
    return '<section id="' + id + '" class="sec" style="padding-top:24px" aria-labelledby="' + id + '-h"><p class="eyebrow">' + eyebrow + '</p><h2 id="' + id + '-h">' + h2 + '</h2>' + (lead ? '<p class="lead">' + lead + '</p>' : '') + '<div style="margin-top:24px">' + body + '</div></section>';
  }
  function stage(d, file) { return (d.stages || []).filter(function (s) { return s.file === file; })[0] || null; }

  /* ---------- FIG. 1: the template as a scale model ---------- */
  function hero(d) {
    var b = d.briefs || [], fa = d.factory || {}, rp = d.reports || {}, ci = d.ci || {};
    var cleared = b.filter(function (x) { return x.claims_allowed === true; }).length;
    var passed = b.filter(function (x) { return x.validate_exit === 0; }).length;
    var ex = stage(d, 'experiments/run_all.py'), pp = stage(d, 'pipeline/run_pipeline.py'), sb = stage(d, 'scripts/build_site.py'), vs = stage(d, 'scripts/verify_site.py');
    var st = [
      { tag: '01', variant: 'flask', name: 'Experiments', value: ex && ex.present ? ex.lines + ' lines' : null, ghost: !(ex && ex.present), href: '#stages' },
      { tag: '02', variant: 'pipes', name: 'Pipeline', value: pp && pp.present ? pp.lines + ' lines' : null, ghost: !(pp && pp.present), href: '#stages' },
      { tag: '03', variant: 'sheets', name: 'First-principles briefs', value: b.length + ' packets · ' + passed + ' pass why-ladder', href: '#briefs' },
      { tag: '04', variant: 'gate', name: 'Meaning review gate', value: cleared + ' of ' + b.length + ' cleared for claims', focus: true, href: ROOT + 'evidence/#briefs' },
      { tag: '05', variant: 'container', name: 'Verified reports', value: rp.ingest_script_present ? rp.records + ' records' : null, ghost: !rp.ingest_script_present, href: '#reports' },
      { tag: '06', variant: 'press', name: 'Factory', value: fa.manifest_present ? fa.projects + ' projects' : null, ghost: !fa.manifest_present, href: ROOT + 'factory/' },
      { tag: '07', variant: 'building', name: 'Site build', value: sb && sb.present ? 'kit ' + d.kit + ' · ' + (d.pages || []).length + ' pages' : null, ghost: !(sb && sb.present), href: '#stages' },
      { tag: '08', variant: 'tower', name: 'CI & verify', value: vs && vs.present ? (ci.inputs || []).length + ' workflow inputs' : null, ghost: !(vs && vs.present), href: ROOT + 'factory/#ci' }
    ];
    var floor = Guide.floor({
      cols: 4, rows: [st.slice(0, 4), st.slice(4)], G: 100, padTop: 24, padR: 20, extraR: 200,
      alt: 'Scale model of the research factory template: eight stations from experiments to CI; dashed hatched stations have no file in the tree; the meaning review gate is drawn in rust.',
      leaders: [
        { n: '04', label: 'MEANING REVIEW', value: cleared + ' of ' + b.length + ' briefs cleared', x: 72, y: 30, z: 46, dx: 70, dy: -34, len: 24 },
        { n: '', label: 'claims_allowed', value: b.length ? (cleared ? 'true on ' + cleared : 'false on all ' + b.length) : '—', x: 72, y: 60, z: 10, dx: 60, dy: 34, len: 24 }
      ]
    });
    var tb = Guide.svg('titleblock', { dwg: 'RFT-01', rev: 'A', scale: 'NTS', status: cleared ? cleared + ' CLEARED' : 'HELD', w: Math.max(300, Math.min(440, (($('#tb') || {}).clientWidth || 440))) });
    return { svg: label13(floor), tb: label13(tb), legend: legend(st), cleared: cleared, n: b.length, ghosts: st.filter(function (s) { return s.ghost; }).length };
  }

  function stagesTable(d) {
    return table('go · run_if_exists stages', ['Stage', 'Runs', 'In tree'], (d.stages || []).map(function (s) {
      return '<tr><td>' + esc(s.label) + '<br><span class="cap">go:' + esc(s.go_line) + '</span></td><td><code>' + esc(s.file) + '</code></td><td>' + (s.present ? '<span class="pill">present · ' + esc(s.lines) + ' lines</span>' : GHOST) + '</td></tr>';
    }));
  }
  function briefsTable(d, focus) {
    var b = d.briefs || [];
    if (!b.length) return empty('No briefs', 'No <code>docs/first-principles/*.packet.json</code> in the tree.');
    return table('docs/first-principles · *.packet.json', ['Brief', 'Why-ladder', 'Fundamental limit', 'Review', 'Claims'], b.map(function (x) {
      return '<tr><td>' + esc(x.title) + '<br><code>' + esc(x.file) + '</code></td><td>' + (x.validate_exit == null ? GHOST : '<span class="pill">exit ' + esc(x.validate_exit) + '</span>') + '</td><td>' + val(human(x.fundamental_limit)) + '</td><td>' + val(human(x.review_status)) + '</td><td><span class="pill' + (focus && x.claims_allowed !== true ? ' focus' : '') + '">' + esc(String(x.claims_allowed)) + '</span></td></tr>';
    }));
  }
  function reportsBlock(d) {
    var r = d.reports || {};
    if (!r.schema) return empty('No report schema', 'No <code>reports/verified/schema.json</code> in the tree.');
    return '<div class="card"><p class="eyebrow">' + esc(r.schema) + '</p><dl class="kv"><dt>title</dt><dd>' + val(r.title) + '</dd><dt>required fields</dt><dd class="num">' + esc((r.required || []).length) + '</dd><dt>topic id pattern</dt><dd><code>' + val(r.topic_pattern) + '</code></dd><dt>verification levels</dt><dd>' + esc((r.levels || []).map(human).join(' · ')) + '</dd><dt>records in tree</dt><dd class="num">' + esc(r.records) + '</dd><dt>ingest script</dt><dd>' + (r.ingest_script_present ? '<code>scripts/ingest_report.py</code>' : GHOST) + '</dd></dl></div>';
  }

  var pages = {
    home: function run() {
      loading();
      getJSON(DATA).then(function (d) {
        if (isEmpty(d)) return done(emptyAll(), 'No data.');
        var h = hero(d);
        $('#fig').innerHTML = h.svg;
        $('#tb').innerHTML = h.tb;
        $('#legend').innerHTML = h.legend;
        $('#cap').textContent = 'FIG. 1 — The template as a scale model, read from data/guide.json. ' + h.ghosts + ' dashed hatched stations have no file in the tree. Rust: the meaning review gate, ' + h.cleared + ' of ' + h.n + ' briefs cleared.';
        $('#herostat').innerHTML = '<span class="pill">' + esc((d.stages || []).filter(function (s) { return s.present; }).length + ' of ' + (d.stages || []).length) + ' go stages in tree</span> <span class="pill focus">' + esc(h.cleared + ' of ' + h.n) + ' cleared</span>';
        done('<div data-state="populated">' + sec('stages', 'Single-command entrypoint', 'What <em>./go</em> would run', stagesTable(d), 'The <code>go</code> script skips any stage whose file is missing; ghosts below are those skipped stages.') +
          sec('briefs', 'First-principles packets', 'Briefs <em>awaiting review</em>', briefsTable(d, false)) +
          sec('reports', 'Report ingestion', 'Verified <em>reports</em>', reportsBlock(d)) + '</div>', 'Loaded ' + (d.stages || []).length + ' stages.');
      }, function (e) { failed(e, run); });
    },
    factory: function run() {
      loading();
      getJSON(DATA).then(function (d) {
        if (isEmpty(d)) return done(emptyAll(), 'No data.');
        var f = d.factory || {}, ci = d.ci || {}, cd = f.code_defaults || {};
        var man = '<div class="card' + (f.manifest_present ? '' : '') + '"><p class="eyebrow">factory/manifest.json · factory/state.json</p><dl class="kv"><dt>manifest</dt><dd>' + (f.manifest_present ? 'present' : GHOST) + '</dd><dt>state</dt><dd>' + (f.state_present ? 'present' : GHOST) + '</dd><dt>projects</dt><dd class="num">' + val(f.projects) + '</dd><dt>project_count</dt><dd class="num">' + val(f.project_count) + '</dd><dt>waves</dt><dd class="num">' + val(f.waves) + '</dd><dt>statuses</dt><dd>' + (f.statuses ? esc(JSON.stringify(f.statuses)) : GHOST) + '</dd><dt>verify-only</dt><dd>' + (f.verify ? '<span class="pill' + (f.verify.exit ? ' focus' : '') + '">exit ' + esc(f.verify.exit) + '</span> <span class="cap">' + esc(f.verify.output) + '</span>' : GHOST) + '</dd></dl></div>';
        var defs = table('factory/run_factory.py · used when the manifest omits them', ['Constant', 'Default', 'Line'], Object.keys(cd).map(function (k) { return '<tr><td><code>' + esc(k) + '</code></td><td class="n">' + val(cd[k].value) + '</td><td><code>' + esc(cd[k].file + ':' + cd[k].line) + '</code></td></tr>'; }));
        var ws = table('factory/worker_schema.json', ['Field', 'Required', 'Allowed'], (f.worker_fields || []).map(function (k) {
          var allowed = k === 'track' ? (f.track_enum || []).join(' · ') : k === 'status' ? (f.status_enum || []).join(' · ') : k === 'summary' && f.summary_max ? '≤ ' + f.summary_max + ' chars' : '';
          return '<tr><td><code>' + esc(k) + '</code></td><td>' + ((f.worker_required || []).indexOf(k) >= 0 ? 'yes' : 'no') + '</td><td>' + esc(allowed) + '</td></tr>';
        }));
        var inputs = table(esc(ci.reusable || 'reusable workflow') + ' · workflow_call inputs', ['Input', 'Default'], (ci.inputs || []).map(function (i) { return '<tr><td><code>' + esc(i.name) + '</code></td><td>' + (i.default ? '<code>' + esc(i.default) + '</code>' : '<span class="cap">empty</span>') + '</td></tr>'; }));
        var callers = table('callers · commands handed to the reusable workflow', ['Where', 'Command', 'Target in tree'], (ci.callers || []).map(function (c) { return '<tr><td><code>' + esc(c.file + ':' + c.line) + '</code></td><td><code>' + esc(c.cmd) + '</code></td><td>' + (c.target_present ? '<span class="pill">present</span>' : GHOST) + '</td></tr>'; }));
        done('<div data-state="populated">' + sec('manifest', 'Manifest & state', 'The manifest the waves <em>run from</em>', man) +
          sec('defaults', 'Code defaults', 'Batch size and <em>retries</em>', defs) +
          sec('worker', 'Worker contract', 'What a worker <em>must return</em>', ws) +
          sec('ci', 'Reusable CI', 'One workflow, <em>many callers</em>', inputs + '<div style="margin-top:24px">' + callers + '</div>') + '</div>', 'Loaded the factory.');
      }, function (e) { failed(e, run); });
    },
    evidence: function run() {
      loading();
      getJSON(DATA).then(function (d) {
        if (isEmpty(d)) return done(emptyAll(), 'No data.');
        var cs = d.catches || [];
        var catches = cs.map(function (c) {
          return '<article class="catch' + (c.focus ? ' focus' : '') + '" id="' + esc(c.id) + '"><p class="eyebrow">' + esc(c.verdict) + ' · computed at build</p><h3>' + esc(c.title) + '</h3><div class="vs"><div><p class="eyebrow">README says</p><p class="n">' + esc(c.claim.value) + '</p><p class="path">' + esc(c.claim.file) + ':' + esc(c.claim.line) + '</p></div><div><p class="eyebrow">Tree says</p><p class="n code">' + esc(c.code.value) + '</p><p class="path">' + esc(c.code.unit) + '</p></div></div><blockquote>' + esc(c.claim.text) + '</blockquote><p class="cap">' + esc(c.code.how) + '</p></article>';
        }).join('');
        var fx = d.corrected || [];
        if (!catches) catches = '<div class="notice"><p style="margin:0">No open mismatches: every README line checked here now agrees with the tree.</p></div>';
        if (fx.length) catches += '<div><h3>Corrected</h3><ul class="legend" style="margin-top:12px">' + fx.map(function (c) { return '<li style="display:flex;gap:10px;align-items:baseline;padding:4px 0"><span class="tg">OK</span><span><span class="nm">' + esc(c.title) + '</span><span class="tm">' + esc(c.file) + ':' + esc(c.line) + ' · now matches the tree</span></span></li>'; }).join('') + '</ul></div>';
        var read = table('files read by scripts/build_site.py', ['File', 'sha256'], (d.read || []).map(function (r) { return '<tr><td><code>' + esc(r.file) + '</code></td><td><code>' + esc(r.sha256.slice(0, 16)) + '…</code></td></tr>'; }));
        var pins = table('evidence pins in the packets', ['Brief source', 'Pinned sha256', 'Still matches'], (d.briefs || []).map(function (b) { return '<tr><td><code>' + val(b.source) + '</code></td><td><code>' + esc(String(b.source_sha256 || '').slice(0, 16)) + '…</code></td><td>' + (b.source_sha256_now == null ? GHOST : '<span class="pill">' + (b.source_sha256 === b.source_sha256_now ? 'yes' : 'no') + '</span>') + '</td></tr>'; }));
        done('<div data-state="populated">' + sec('catches', 'Honesty checks · ' + cs.length + ' still open · ' + fx.length + ' corrected', 'Claim against <em>tree</em>', '<div class="grid">' + catches + '</div>') +
          sec('briefs', 'Meaning review', 'No brief is <em>cleared</em> yet', briefsTable(d, false) + '<div style="margin-top:24px">' + pins + '</div>') +
          sec('read', 'Provenance', 'Every file <em>read</em>', read) + '</div>', 'Loaded ' + cs.length + ' checks.');
      }, function (e) { failed(e, run); });
    }
  };

  var mb = $('.menu-btn'), nav = $('#nav');
  if (mb) mb.addEventListener('click', function () { var o = nav.classList.toggle('open'); mb.setAttribute('aria-expanded', String(o)); });
  var page = document.body.getAttribute('data-page');
  if (pages[page]) pages[page]();
})();
