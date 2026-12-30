/* Minh Đức — trang quản trị Kênh (#/quan-ly).
 * Sửa trên một bản nháp lưu trong trình duyệt; bấm "Lưu lên GitHub" để ghi js/channels.js
 * (cần mã GitHub của chủ trang), hoặc tải file về rồi tự thay. */
(function () {
  'use strict';
  const A = window.MDApp;
  if (!A) return;
  const { $, $$, esc, norm, icon, toast, store, MD } = A;
  const DAY = 86400000;
  const IDLE_DAYS = 60;
  const GROUPS = MD.groups || [{ id: 'phim-le', name: 'Phim lẻ' }];
  const groupName = (id) => (GROUPS.find((g) => g.id === id) || GROUPS[0]).name;
  const AUTO = ['channelId', 'avatar', 'lastVideo', 'checkedAt', 'missing'];
  const ui = { tab: 'all', search: '', rankAll: false, idleAll: false };

  /* ---------- Bản nháp, nhật ký, so sánh ---------- */
  const list = () => MD.allChannels.map((c) => Object.assign({}, c));
  const sig = (arr) => JSON.stringify((arr || []).map((c) => { const o = Object.assign({}, c); AUTO.concat('channel').forEach((k) => delete o[k]); return o; }));
  const isDirty = () => { const d = store.get('ch_draft', null); if (!d) return false; const s = sig(list()); return s !== sig(A.BASE_CHANNELS) && s !== store.get('ch_saved_sig', ''); };
  const changeCount = () => {
    const base = new Map(A.BASE_CHANNELS.map((c) => [c.id, sig([c])])); const cur = list(); let n = 0;
    cur.forEach((c, i) => { if (base.get(c.id) !== sig([c]) || (A.BASE_CHANNELS[i] || {}).id !== c.id) n++; });
    A.BASE_CHANNELS.forEach((c) => { if (!cur.some((x) => x.id === c.id)) n++; });
    return n;
  };
  function commit(next, text) {
    const log = store.get('ch_log', []);
    log.unshift({ at: Date.now(), text, before: list().map((c) => { const o = Object.assign({}, c); if (o.avatarCustom && o.avatarCustom.length > 2000) o.avatarCustom = '(ảnh)'; return o; }) });
    store.set('ch_log', log.slice(0, 30));
    store.set('ch_draft', next);
    A.refreshChannels();
  }
  const gh = () => Object.assign({ repo: A.CFG.reportRepo || '', token: '', ytKey: '' }, store.get('gh', {}));

  /* ---------- Số phút xem trong 30 ngày (lịch sử trên máy này / tài khoản đồng bộ) ---------- */
  function watchMinutes() {
    const h = A.rawHistory(); const movies = A.allMovies(); const since = Date.now() - 30 * DAY; const per = {};
    let any = false;
    for (const id in h) {
      const e = h[id]; if (e.del || e.at < since) continue;
      const m = movies.find((x) => x.id === id); if (!m || !m.channel) continue;
      per[m.channel] = (per[m.channel] || 0) + (e.t || 0) / 60; any = true;
    }
    return { per, any };
  }
  const moviesOf = (id) => A.allMovies().filter((m) => m.channel === id).length;
  const idleDays = (c) => (c.lastVideo ? Math.floor((Date.now() - new Date(c.lastVideo).getTime()) / DAY) : null);
  const isHibernating = (c) => c.enabled !== false && (c.missing || (idleDays(c) !== null && idleDays(c) > IDLE_DAYS));
  const fmtDate = (s) => (s ? s.split('-').reverse().join('-') : '—');

  /* ---------- GitHub ---------- */
  const b64e = (str) => btoa(unescape(encodeURIComponent(str)));
  const b64d = (b) => decodeURIComponent(escape(atob(String(b).replace(/\n/g, ''))));
  async function ghApi(path, opts = {}) {
    const g = gh();
    const r = await fetch(`https://api.github.com/repos/${g.repo}/${path}`, Object.assign({}, opts, {
      headers: Object.assign({ Accept: 'application/vnd.github+json', Authorization: `Bearer ${g.token}` }, opts.body ? { 'Content-Type': 'application/json' } : {})
    }));
    if (!r.ok && r.status !== 204) { let m = r.status; try { m = (await r.json()).message || m; } catch (e) { /* bỏ qua */ } throw new Error(m); }
    return r.status === 204 ? null : r.json();
  }
  function parseList(code, name) {
    const i = code.indexOf(`window.${name}`); const a = code.indexOf('[', i); const b = code.lastIndexOf(']');
    return { header: code.slice(0, i), items: JSON.parse(code.slice(a, b + 1)) };
  }
  async function saveToGitHub() {
    const g = gh(); if (!g.token || !g.repo) { toast('Chưa kết nối GitHub'); return; }
    const btn = $('#ghSave'); if (btn) { btn.disabled = true; btn.textContent = 'Đang lưu…'; }
    try {
      const file = await ghApi('contents/js/channels.js?ref=main');
      const remote = parseList(b64d(file.content), 'MD_CHANNELS');
      const out = list().map((c) => {
        const r = remote.items.find((x) => x.id === c.id) || {}; const o = Object.assign({}, c);
        A.mergeAuto(o, r);
        delete o.channel; return o;
      });
      const code = `${remote.header}window.MD_CHANNELS = [\n${out.map((o) => '  ' + JSON.stringify(o)).join(',\n')}\n];\n`;
      const n = changeCount();
      await ghApi('contents/js/channels.js', { method: 'PUT', body: JSON.stringify({ message: `Quản trị: cập nhật kênh (${n} thay đổi)`, content: b64e(code), sha: file.sha, branch: 'main' }) });
      store.set('ch_saved_sig', sig(list()));
      toast('Đã lưu lên GitHub. Trang sẽ cập nhật sau khoảng 1 phút.');
    } catch (e) { toast('Lưu không được: ' + e.message); }
    render();
  }
  async function runUpdater() {
    try {
      await ghApi('actions/workflows/update-movies.yml/dispatches', { method: 'POST', body: JSON.stringify({ ref: 'main' }) });
      toast('Đã bắt đầu cập nhật. Khoảng 2–5 phút sau có kết quả.');
    } catch (e) { toast('Không chạy được: ' + e.message); }
  }

  /* ---------- YouTube (tùy chọn, cần mã API trên máy này) ---------- */
  function parseInput(v) {
    v = String(v || '').trim(); let m;
    if ((m = v.match(/youtube\.com\/(@[\w.\-]+)/i)) || (m = v.match(/^(@[\w.\-]+)$/))) return { handle: m[1], url: 'https://www.youtube.com/' + m[1] };
    if ((m = v.match(/channel\/(UC[\w-]{22})/)) || (m = v.match(/^(UC[\w-]{22})$/))) return { channelId: m[1], url: 'https://www.youtube.com/channel/' + m[1] };
    if (/^[\w.\-]{3,}$/.test(v)) return { handle: '@' + v, url: 'https://www.youtube.com/@' + v };
    return {};
  }
  async function ytLookup(p) {
    const key = gh().ytKey; if (!key) throw new Error('nokey');
    const qs = p.channelId ? `id=${p.channelId}` : `forHandle=${encodeURIComponent(p.handle)}`;
    const r = await fetch(`https://www.googleapis.com/youtube/v3/channels?part=snippet&${qs}&key=${encodeURIComponent(key)}`);
    const d = await r.json(); if (!r.ok) throw new Error(d.error?.message || r.status);
    const it = d.items && d.items[0]; if (!it) throw new Error('notfound');
    const th = it.snippet.thumbnails || {};
    return { channelId: it.id, title: it.snippet.title, avatar: (th.medium || th.default || {}).url, about: (it.snippet.description || '').split('\n')[0].slice(0, 160) };
  }
  async function refreshAllAvatars() {
    const ids = list().filter((c) => c.channelId).map((c) => c.channelId);
    const key = gh().ytKey; if (!key) { toast('Cần mã API YouTube trên máy này (mục Kết nối bên dưới)'); return; }
    try {
      const got = new Map();
      for (let i = 0; i < ids.length; i += 50) {
        const r = await fetch(`https://www.googleapis.com/youtube/v3/channels?part=snippet&id=${ids.slice(i, i + 50).join(',')}&maxResults=50&key=${encodeURIComponent(key)}`);
        const d = await r.json(); if (!r.ok) throw new Error(d.error?.message || r.status);
        (d.items || []).forEach((it) => got.set(it.id, ((it.snippet.thumbnails || {}).medium || {}).url));
      }
      const today = new Date().toISOString().slice(0, 10);
      const next = list().map((c) => (got.get(c.channelId) ? Object.assign(c, { avatar: got.get(c.channelId), checkedAt: today }) : c));
      commit(next, `Cập nhật ảnh ${got.size} kênh`); toast(`Đã cập nhật ảnh ${got.size} kênh`); render();
    } catch (e) { toast('Không cập nhật được: ' + e.message); }
  }

  /* ---------- Giao diện ---------- */
  const sw = (id, on, label) => `<span class="switch"><input type="checkbox" role="switch" data-toggle="${esc(id)}" ${on ? 'checked' : ''} aria-label="${esc(label)}"><span></span></span>`;

  function render() {
    const root = $('#adminRoot'); if (!root) return;
    const q = new URLSearchParams((location.hash.split('?')[1]) || '');
    if (q.get('sua') || q.has('them')) return renderForm(root, q.get('sua'));
    if (q.has('nhat-ky')) return renderLog(root);
    const all = list(); const on = all.filter((c) => c.enabled !== false);
    const withId = all.filter((c) => c.channelId).length;
    const noId = all.filter((c) => !c.channelId);
    const hib = all.filter(isHibernating);
    const checked = all.map((c) => c.checkedAt || '').sort().pop();
    const { per, any } = watchMinutes();
    const ranked = on.map((c) => ({ c, min: Math.round(per[c.id] || 0) })).filter((x) => x.min > 0).sort((a, b) => b.min - a.min);
    const keep = store.get('ch_keep', []);
    const idle = any ? on.filter((c) => !(per[c.id] > 0.5) && !keep.includes(c.id)) : [];
    const g = gh(); const connected = !!(g.token && g.repo); const dirty = isDirty();
    const max = ranked.length ? ranked[0].min : 1;

    root.innerHTML = `<div class="admin">
      <header class="admin__head"><h1 class="page-title">Kênh</h1><p class="lead">Thêm, sửa, tắt kênh, đổi ảnh · lưu vào js/channels.js trên GitHub</p></header>

      ${dirty ? `<div class="box box--save"><div><strong>${changeCount()} thay đổi chưa lưu</strong><p class="lead">Đang có hiệu lực trên máy này. Lưu để mọi người cùng thấy.</p></div>
        <div class="box__actions">${connected ? '<button class="btn btn--primary" id="ghSave">Lưu lên GitHub</button>' : '<button class="btn btn--primary" id="dlCh">Tải file channels.js</button>'}<button class="btn btn--ghost" id="discard">Bỏ thay đổi</button></div></div>` : ''}

      <div class="stats">
        <div class="stat"><span class="stat__k">Kênh đang hiện</span><span class="stat__v">${on.length} / ${all.length}</span><span class="stat__h">${on.length === all.length ? 'Tất cả đều bật' : `${all.length - on.length} kênh đang tắt`}</span></div>
        ${GROUPS.map((gr) => `<div class="stat"><span class="stat__k">${esc(gr.name)}</span><span class="stat__v">${all.filter((c) => (c.group || 'phim-le') === gr.id).length}</span><span class="stat__h">${A.allMovies().filter((m) => all.some((c) => c.id === m.channel && (c.group || 'phim-le') === gr.id)).length} phim</span></div>`).join('')}
        <div class="stat"><span class="stat__k">Có mã kênh</span><span class="stat__v">${withId} / ${all.length}</span><span class="stat__h">Có mã thì không tốn 100 đơn vị tìm kênh</span></div>
      </div>

      <section class="box box--info">
        <h2>Tự lấy mã kênh và ảnh từ YouTube</h2>
        <p class="lead">${noId.length ? `${noId.length} kênh chưa có mã: ${noId.map((c) => esc(c.name)).join(', ')}.` : 'Tất cả kênh đã có mã.'}</p>
        <p class="big"><span>≈ ${noId.reduce((s, c) => s + (c.handle ? 1 : 100), 0)}</span> đơn vị / 10.000 mỗi ngày</p>
        <div class="box__actions">
          <button class="btn ${noId.length ? 'btn--primary' : ''}" id="runNow" ${connected ? '' : 'disabled'}>${noId.length ? 'Lấy mã ngay' : 'Đã đủ mã'}</button>
          <button class="btn" id="avatars">Cập nhật ảnh tất cả (≈${Math.max(1, Math.ceil(withId / 50))} đv)</button>
        </div>
        <p class="lead small">Công cụ tự lấy phim chạy lúc 5 giờ sáng mỗi ngày, tự điền mã kênh, ảnh kênh và ngày ra phim mới nhất vào js/channels.js, nên điện thoại, TV và máy tính đều dùng chung.${connected ? '' : ' Kết nối GitHub (cuối trang) để bấm chạy ngay.'}</p>
      </section>

      <section class="box box--warm">
        <h2>Kênh “ngủ đông”</h2>
        <p class="lead">Kênh ${IDLE_DAYS} ngày không ra phim mới, hoặc không còn trên YouTube. Kiểm tra mỗi sáng cùng lúc lấy phim: <strong>không tốn thêm đơn vị</strong>. Lần kiểm tra trước: ${checked ? fmtDate(checked) : 'chưa chạy'}.</p>
        <p class="big big--warm"><span>${hib.length}</span> kênh đang bật bị ngủ đông</p>
        <div class="box__actions">
          <button class="btn" id="runNow2" ${connected ? '' : 'disabled'}>Kiểm tra ${all.length} kênh ngay (≈${Math.ceil(on.length / 50) + on.length} đv)</button>
          ${hib.length ? `<button class="btn btn--primary" id="offHib">Tắt ${hib.length} kênh ngủ đông</button>` : ''}
        </div>
        ${hib.length ? `<p class="lead small">Ngủ đông: ${hib.map((c) => `${esc(c.name)}${c.missing ? ' (không còn trên YouTube)' : ` (${idleDays(c)} ngày)`}`).join(', ')}</p>` : ''}
      </section>

      <section class="box">
        <h2>Xếp hạng kênh · 30 ngày</h2>
        <p class="lead">Phút xem trên máy này${A.CFG.firebase ? ' và các máy đã đồng bộ cùng tài khoản' : ''}.</p>
        ${ranked.length ? `<ol class="rankbars">${(ui.rankAll ? ranked : ranked.slice(0, 8)).map((x, i) => `<li><span class="rb__n">${i + 1}</span><span class="rb__name">${esc(x.c.name)}</span><span class="rb__bar"><span style="width:${Math.max(4, Math.round((x.min / max) * 100))}%"></span></span><span class="rb__min">${x.min}′</span></li>`).join('')}</ol>
          ${ranked.length > 8 ? `<button class="btn" id="rankAll">${ui.rankAll ? 'Thu gọn' : `Xem tất cả ${ranked.length} kênh`}</button>` : ''}` : '<p class="lead small">Chưa có dữ liệu xem trong 30 ngày.</p>'}
        ${idle.length ? `<hr class="sep"><h3>Không ai xem 30 ngày <span class="muted">${idle.length} kênh</span></h3>
          <p class="lead small">Tắt bớt để tiết kiệm đơn vị YouTube: mỗi kênh tốn khoảng 1–2 đơn vị mỗi lần cập nhật phim mới.</p>
          <div class="idle">${(ui.idleAll ? idle : idle.slice(0, 8)).map((c) => `<div class="idle__row"><span><strong>${esc(c.name)}</strong><br><span class="muted">0 phút · phim mới nhất ${fmtDate(c.lastVideo)}</span></span><span class="box__actions"><button class="btn btn--primary" data-off="${esc(c.id)}">Tắt</button><button class="btn" data-keep="${esc(c.id)}">Giữ</button></span></div>`).join('')}</div>
          <div class="box__actions">${idle.length > 8 && !ui.idleAll ? `<button class="btn" id="idleAll">Xem thêm ${idle.length - 8} kênh</button>` : ''}<button class="btn btn--primary" id="offIdle">Tắt cả ${idle.length} kênh</button></div>` : ''}
      </section>

      <section class="box">
        <h2>Danh sách kênh</h2>
        <p class="lead">Thứ tự ở đây = thứ tự trong app</p>
        <div class="box__actions"><a class="btn" href="#/quan-ly?nhat-ky=1">↰ Lịch sử</a><a class="btn btn--primary" href="#/quan-ly?them=1">+ Thêm kênh</a></div>
        <div class="seg" role="tablist">
          ${[['all', 'Tất cả', all.length]].concat(GROUPS.map((gr) => [gr.id, gr.name, all.filter((c) => (c.group || 'phim-le') === gr.id).length])).concat([['off', 'Đang tắt', all.length - on.length]])
            .map(([id, name, n]) => `<button role="tab" aria-selected="${ui.tab === id}" data-tab="${id}">${esc(name)} <span>${n}</span></button>`).join('')}
        </div>
        <label class="sr" for="chSearch">Tìm kênh</label><input class="input" id="chSearch" type="search" placeholder="Tìm kênh…" value="${esc(ui.search)}">
        <div class="chlist" id="chList"></div>
      </section>

      <section class="box">
        <h2>Kết nối</h2>
        <p class="lead small">Chỉ lưu trên trình duyệt của máy này. Mã GitHub nên là loại <em>fine-grained</em>, chỉ cho repo ${esc(g.repo || 'minhductv')}, quyền <strong>Contents: Read and write</strong> và <strong>Actions: Read and write</strong>.</p>
        <form class="form" id="ghForm">
          <label class="field"><span>Repo GitHub</span><input class="input" name="repo" value="${esc(g.repo)}" placeholder="tên-tài-khoản/minhductv"></label>
          <label class="field"><span>Mã GitHub (token)</span><input class="input" name="token" type="password" autocomplete="off" value="${esc(g.token)}" placeholder="github_pat_…"></label>
          <label class="field full"><span>Mã API YouTube cho trình duyệt (không bắt buộc, dùng cho “Tự lấy mã”, “Cập nhật ảnh”)</span><input class="input" name="ytKey" type="password" autocomplete="off" value="${esc(g.ytKey)}" placeholder="AIza…"></label>
          <div class="full box__actions"><button class="btn btn--primary" type="submit">Lưu kết nối</button>${connected ? '<button class="btn btn--ghost" type="button" id="ghClear">Xóa kết nối</button>' : ''}</div>
        </form>
      </section>
    </div>`;

    renderList();
    bind(all, hib, idle);
  }

  function renderList() {
    const box = $('#chList'); if (!box) return;
    const all = list(); const t = norm(ui.search);
    const shown = all.filter((c) => (ui.tab === 'all' || (ui.tab === 'off' ? c.enabled === false : (c.group || 'phim-le') === ui.tab)) && (!t || norm(c.name + ' ' + (c.handle || '') + ' ' + (c.note || '')).includes(t)));
    const canMove = ui.tab === 'all' && !t;
    box.innerHTML = shown.length ? shown.map((c) => {
      const i = all.findIndex((x) => x.id === c.id);
      return `<div class="chrow ${c.enabled === false ? 'is-off' : ''}">
        ${A.avatar(c)}
        <span class="chrow__body"><strong>${esc(c.name)}</strong><span class="muted">${esc(c.handle || (c.channelId ? 'Có mã kênh' : c.find ? 'Tìm theo tên' : 'Chưa có link'))} · ${esc(groupName(c.group))} · ${moviesOf(c.id)} phim${c.lastVideo ? ' · mới nhất ' + fmtDate(c.lastVideo) : ''}${c.ytName && norm(c.ytName) !== norm(c.name) ? ' · YouTube: ' + esc(c.ytName) : ''}${c.note ? ' · ' + esc(c.note) : ''}</span></span>
        ${sw(c.id, c.enabled !== false, (c.enabled !== false ? 'Tắt ' : 'Bật ') + c.name)}
        <a class="btn" href="#/quan-ly?sua=${encodeURIComponent(c.id)}">Sửa</a>
        ${canMove ? `<span class="chrow__move"><button class="icon-btn" data-up="${i}" aria-label="Đưa ${esc(c.name)} lên" ${i === 0 ? 'disabled' : ''}>↑</button><button class="icon-btn" data-down="${i}" aria-label="Đưa ${esc(c.name)} xuống" ${i === all.length - 1 ? 'disabled' : ''}>↓</button></span>` : ''}
      </div>`;
    }).join('') : '<p class="lead small">Không có kênh nào.</p>';
    $$('[data-toggle]', box).forEach((el) => el.onchange = () => {
      const next = list(); const c = next.find((x) => x.id === el.dataset.toggle); c.enabled = el.checked;
      commit(next, `${el.checked ? 'Bật' : 'Tắt'} kênh ${c.name}`); toast(`${el.checked ? 'Đã bật' : 'Đã tắt'} ${c.name}`); render();
    });
    const move = (i, d) => { const next = list(); const [c] = next.splice(i, 1); next.splice(i + d, 0, c); commit(next, `Đổi thứ tự: ${c.name} ${d < 0 ? 'lên' : 'xuống'}`); render(); };
    $$('[data-up]', box).forEach((b) => b.onclick = () => move(+b.dataset.up, -1));
    $$('[data-down]', box).forEach((b) => b.onclick = () => move(+b.dataset.down, 1));
  }

  function bind(all, hib, idle) {
    const off = (ids, text) => { const next = list(); next.forEach((c) => { if (ids.includes(c.id)) c.enabled = false; }); commit(next, text); toast(text); render(); };
    const on = (id, fn) => { const el = $(id); if (el) el.onclick = fn; };
    on('#ghSave', saveToGitHub);
    on('#dlCh', () => A.download('channels.js', `/* Danh sách kênh của Minh Đức — xem giải thích các trường trong README. */\nwindow.MD_CHANNELS = [\n${list().map((c) => '  ' + JSON.stringify(c)).join(',\n')}\n];\n`, 'text/javascript'));
    on('#discard', () => { if (confirm('Bỏ mọi thay đổi chưa lưu trên máy này?')) { store.set('ch_draft', null); store.set('ch_custom', []); store.set('ch_hidden', []); A.refreshChannels(); render(); } });
    on('#runNow', runUpdater); on('#runNow2', runUpdater);
    on('#avatars', refreshAllAvatars);
    on('#offHib', () => off(hib.map((c) => c.id), `Tắt ${hib.length} kênh ngủ đông`));
    on('#offIdle', () => { if (confirm(`Tắt ${idle.length} kênh không ai xem 30 ngày?`)) off(idle.map((c) => c.id), `Tắt ${idle.length} kênh không ai xem`); });
    on('#rankAll', () => { ui.rankAll = !ui.rankAll; render(); });
    on('#idleAll', () => { ui.idleAll = true; render(); });
    $$('[data-off]').forEach((b) => b.onclick = () => off([b.dataset.off], `Tắt kênh ${all.find((c) => c.id === b.dataset.off).name}`));
    $$('[data-keep]').forEach((b) => b.onclick = () => { store.set('ch_keep', store.get('ch_keep', []).concat(b.dataset.keep)); render(); });
    $$('[data-tab]').forEach((b) => b.onclick = () => { ui.tab = b.dataset.tab; $$('[data-tab]').forEach((x) => x.setAttribute('aria-selected', x === b)); renderList(); });
    const s = $('#chSearch'); if (s) s.oninput = () => { ui.search = s.value; renderList(); };
    const f = $('#ghForm');
    if (f) f.onsubmit = (e) => { e.preventDefault(); store.set('gh', { repo: f.repo.value.trim(), token: f.token.value.trim(), ytKey: f.ytKey.value.trim() }); toast('Đã lưu kết nối trên máy này'); render(); };
    on('#ghClear', () => { store.set('gh', {}); toast('Đã xóa kết nối'); render(); });
  }

  /* ---------- Thêm / sửa kênh ---------- */
  function renderForm(root, editId) {
    const all = list(); const c = editId ? all.find((x) => x.id === editId) : null;
    if (editId && !c) { root.innerHTML = '<p class="lead">Không tìm thấy kênh.</p><a class="btn" href="#/quan-ly">← Danh sách kênh</a>'; return; }
    const v = c || { enabled: true, group: 'phim-le', lang: 'thuyet-minh', cats: [], color: '#5B8CFF' };
    const link = v.handle || v.channelId || '';
    root.innerHTML = `<div class="admin">
      <a class="btn btn--ghost" href="#/quan-ly">← Danh sách kênh</a>
      <header class="admin__head"><h1 class="page-title">${c ? 'Sửa kênh' : 'Thêm kênh'}</h1><p class="lead">Dán link kênh YouTube hoặc @tên kênh</p></header>
      <form class="box form" id="chEdit" autocomplete="off">
        <label class="field full"><span>Kênh YouTube (@tên hoặc link)</span><input class="input" name="link" value="${esc(link)}" placeholder="@mim2movies hoặc https://youtube.com/@…"><a id="openYt" class="link-out" href="${esc(v.url || '#')}" target="_blank" rel="noopener">Mở kênh trên YouTube ↗</a></label>
        <label class="field full"><span>Tên hiển thị trong app</span><input class="input" name="name" value="${esc(c ? c.name : '')}" placeholder="Để trống = tên kênh trên YouTube"></label>
        <div class="field full"><span>Mã kênh (UC…) <span class="muted">· không bắt buộc, có thì tiết kiệm hạn mức</span></span>
          <span class="inrow"><input class="input" name="channelId" value="${esc(v.channelId || '')}" placeholder="UCxxxxxxxxxxxxxxxxxxxxxx"><button class="btn" type="button" id="fetchId">Tự lấy mã</button></span>
          <span class="muted small" id="idHint">${gh().ytKey ? 'Nhập @tên kênh trước rồi bấm Tự lấy mã (1 đơn vị).' : 'Chưa có mã API YouTube trên máy này: để trống, công cụ tự lấy phim sẽ tự điền mỗi sáng.'}</span></div>
        <div class="field full"><span>Loại</span><div class="seg" role="radiogroup">${GROUPS.map((gr) => `<label><input type="radio" name="group" value="${gr.id}" ${(v.group || 'phim-le') === gr.id ? 'checked' : ''}><span>${esc(gr.name)}</span></label>`).join('')}</div></div>
        <label class="field full checkline"><input type="checkbox" name="enabled" ${v.enabled !== false ? 'checked' : ''}><span>Hiện kênh này trong app</span></label>
        <div class="field full"><span>Ảnh kênh</span>
          <div class="avatar-edit"><span id="avPrev"></span>
            <div><span class="box__actions"><label class="btn">Tải ảnh lên<input type="file" accept="image/*" id="avFile" class="sr"></label><button class="btn" type="button" id="avYt">Dùng ảnh YouTube</button></span>
            <span class="muted small">Ảnh vuông, app tự cắt tròn. Tự thu nhỏ còn 256×256.</span></div></div></div>
        <label class="field"><span>Ngôn ngữ thường dùng</span><select name="lang">${MD.languages.map((l) => `<option value="${l.id}" ${v.lang === l.id ? 'selected' : ''}>${esc(l.name)}</option>`).join('')}</select></label>
        <label class="field"><span>Màu nền ảnh đại diện</span><input class="input" type="color" name="color" value="${esc(v.color || '#5B8CFF')}" style="padding:4px"></label>
        <div class="field full"><span>Thể loại thường gặp</span><div class="checks">${MD.categories.map((k) => `<label><input type="checkbox" name="cats" value="${k.id}" ${(v.cats || []).includes(k.id) ? 'checked' : ''}>${esc(k.name)}</label>`).join('')}</div></div>
        <label class="field full"><span>Giới thiệu (hiện trên trang kênh)</span><input class="input" name="about" value="${esc(v.about || '')}" placeholder="VD: Phim lẻ hành động Mỹ, thuyết minh."></label>
        <label class="field full checkline"><input type="checkbox" name="official" ${v.official ? 'checked' : ''}><span>Kênh chính hãng</span></label>
        <label class="field full checkline"><input type="checkbox" name="focus" ${v.focus ? 'checked' : ''}><span>Chỉ lấy phim hành động, chiến tranh, viễn tưởng, siêu anh hùng <span class="muted">(bỏ phim tình cảm, hài, phim bộ chia phần)</span></span></label>
        <label class="field full"><span>Ghi chú (chỉ hiện ở đây)</span><textarea name="note" rows="3" placeholder="Ví dụ: kênh của KK Studio, ra phim mới thứ 3, thứ 5">${esc(v.note || '')}</textarea></label>
        <div class="field full"><span>Xem trước trong app</span><div class="preview" id="preview"></div></div>
        <div class="full box__actions"><button class="btn btn--primary" type="submit">${c ? 'Lưu thay đổi' : 'Thêm kênh'}</button><a class="btn btn--ghost" href="#/quan-ly">Hủy</a>${c ? '<button class="btn btn--danger" type="button" id="delCh">Xóa kênh</button>' : ''}</div>
      </form></div>`;

    const f = $('#chEdit');
    const state = { avatarCustom: v.avatarCustom || '', avatar: v.avatar || '', about: v.about || '', ytName: '' };
    const cur = () => {
      const p = parseInput(f.link.value);
      const name = f.name.value.trim() || state.ytName || (p.handle ? p.handle.slice(1) : 'kênh');
      return Object.assign({}, v, {
        name, short: initials(name), color: f.color.value, group: (f.querySelector('input[name=group]:checked') || {}).value || 'phim-le',
        enabled: f.enabled.checked, avatarCustom: state.avatarCustom || undefined, avatar: state.avatar || undefined
      });
    };
    const paint = () => {
      const x = cur(); const p = parseInput(f.link.value);
      $('#avPrev').innerHTML = A.avatar(x, 'avatar--lg avatar--round');
      const yt = $('#openYt'); yt.href = p.url || v.url || 'https://www.youtube.com'; yt.hidden = !(p.url || v.url);
      const n = editId ? moviesOf(editId) : 0;
      $('#preview').innerHTML = `<div class="ch">${A.avatar(x)}<span style="flex:1"><span class="ch__name">${esc(x.name)}</span><br><span class="ch__sub">${esc(groupName(x.group))} · ${n} phim${x.official ? ' · Chính hãng' : ''}</span></span>${x.enabled ? '' : '<span class="tag-off">Đang ẩn</span>'}</div>`;
    };
    f.oninput = paint; paint();

    $('#fetchId').onclick = async () => {
      const p = parseInput(f.link.value) ; const hint = $('#idHint');
      if (!p.handle && !p.channelId) { hint.textContent = 'Nhập @tên kênh trước.'; return; }
      hint.textContent = 'Đang lấy…';
      try {
        const r = await ytLookup(p);
        f.channelId.value = r.channelId; state.ytName = r.title; state.avatar = r.avatar || state.avatar; state.checkedAt = new Date().toISOString().slice(0, 10);
        if (!f.about.value && r.about) f.about.value = r.about;
        hint.textContent = `Đã lấy: ${r.title}`; paint();
      } catch (e) {
        hint.textContent = e.message === 'nokey' ? 'Chưa có mã API YouTube trên máy này (mục Kết nối). Để trống, công cụ sẽ tự điền mỗi sáng.' : e.message === 'notfound' ? 'Không tìm thấy kênh này trên YouTube.' : 'Không lấy được: ' + e.message;
      }
    };
    $('#avFile').onchange = (e) => {
      const file = e.target.files[0]; if (!file) return;
      const img = new Image(); const url = URL.createObjectURL(file);
      img.onload = () => {
        const s = Math.min(img.width, img.height); const cv = document.createElement('canvas'); cv.width = cv.height = 256;
        cv.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 256, 256);
        state.avatarCustom = cv.toDataURL('image/jpeg', 0.82); URL.revokeObjectURL(url); paint();
      };
      img.src = url;
    };
    $('#avYt').onclick = () => { state.avatarCustom = ''; paint(); if (!state.avatar) toast('Ảnh YouTube sẽ có sau khi lấy mã kênh hoặc sau lần cập nhật tự động'); };

    f.onsubmit = (e) => {
      e.preventDefault();
      const raw = f.link.value.trim(); const p = parseInput(raw);
      if (raw && !p.url) { toast('Link kênh chưa đúng. Dùng dạng @tenkenh hoặc youtube.com/@tenkenh'); return; }
      const idIn = f.channelId.value.trim();
      if (idIn && !/^UC[\w-]{22}$/.test(idIn)) { toast('Mã kênh phải bắt đầu bằng UC và dài 24 ký tự'); return; }
      const name = f.name.value.trim() || state.ytName || (p.handle ? p.handle.slice(1) : '');
      if (!name) { toast('Nhập tên kênh hoặc link kênh'); return; }
      const x = Object.assign({}, v, {
        id: c ? c.id : slug(name, all), name, short: initials(name), color: f.color.value,
        url: p.url || v.url || 'https://www.youtube.com/results?search_query=' + encodeURIComponent(name),
        about: f.about.value.trim(), official: f.official.checked, focus: f.focus.checked || undefined, note: f.note.value.trim() || undefined,
        group: (f.querySelector('input[name=group]:checked') || {}).value || 'phim-le', enabled: f.enabled.checked,
        lang: f.lang.value, cats: $$('input[name=cats]:checked', f).map((k) => k.value),
        avatarCustom: state.avatarCustom || undefined, avatar: state.avatar || undefined
      });
      delete x.handle; delete x.find; delete x.channelId;
      if (p.handle) x.handle = p.handle;
      if (idIn || p.channelId) x.channelId = idIn || p.channelId;
      if (!x.handle && !x.channelId) x.find = name;
      if (c && (c.channelId || '') !== (x.channelId || '')) { delete x.checkedAt; delete x.lastVideo; delete x.missing; }
      if (state.checkedAt) x.checkedAt = state.checkedAt;
      Object.keys(x).forEach((k) => x[k] === undefined && delete x[k]);
      const next = c ? all.map((y) => (y.id === c.id ? x : y)) : all.concat(x);
      commit(next, c ? `Sửa kênh ${x.name}` : `Thêm kênh ${x.name}`);
      toast(c ? 'Đã lưu' : `Đã thêm kênh ${x.name}`);
      location.hash = '#/quan-ly';
    };
    const del = $('#delCh');
    if (del) del.onclick = () => {
      if (!confirm(`Xóa hẳn kênh “${c.name}”? (Muốn tạm ẩn thì bỏ tick “Hiện kênh này trong app”.)`)) return;
      commit(all.filter((y) => y.id !== c.id), `Xóa kênh ${c.name}`); toast(`Đã xóa ${c.name}`); location.hash = '#/quan-ly';
    };
  }

  function renderLog(root) {
    const log = store.get('ch_log', []); const g = gh();
    root.innerHTML = `<div class="admin"><a class="btn btn--ghost" href="#/quan-ly">← Danh sách kênh</a>
      <header class="admin__head"><h1 class="page-title">Lịch sử thay đổi</h1><p class="lead">30 thay đổi gần nhất trên máy này. Bản đã lưu lên GitHub xem ở <a href="https://github.com/${esc(g.repo || 'sdboy4452caidau/minhductv')}/commits/main/js/channels.js" target="_blank" rel="noopener">lịch sử file trên GitHub ↗</a>.</p></header>
      ${log.length ? `<div class="box idle">${log.map((e, i) => `<div class="idle__row"><span><strong>${esc(e.text)}</strong><br><span class="muted">${new Date(e.at).toLocaleString('vi-VN')}</span></span>${e.before ? `<button class="btn" data-undo="${i}">Hoàn tác về trước bước này</button>` : ''}</div>`).join('')}</div>` : '<p class="lead">Chưa có thay đổi nào.</p>'}
    </div>`;
    $$('[data-undo]').forEach((b) => b.onclick = () => {
      const e = log[+b.dataset.undo]; if (!confirm(`Quay lại trạng thái trước “${e.text}”?`)) return;
      const cur = list();
      const before = e.before.map((c) => (c.avatarCustom === '(ảnh)' ? Object.assign({}, c, { avatarCustom: (cur.find((x) => x.id === c.id) || {}).avatarCustom }) : c));
      commit(before, `Hoàn tác: ${e.text}`); toast('Đã hoàn tác'); location.hash = '#/quan-ly';
    });
  }

  function initials(name) {
    const w = String(name).replace(/[^\p{L}\p{N} ]/gu, ' ').trim().split(/\s+/);
    return ((w[0] || '?')[0] + (w[1] ? w[1][0] : (w[0] || '?')[1] || '')).toUpperCase();
  }
  function slug(name, all) {
    const base = norm(name).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) || 'kenh';
    let id = base, i = 2; while (all.some((c) => c.id === id)) id = `${base}-${i++}`;
    return id;
  }

  window.MDAdmin = { render: () => render() };
  // app.js vẽ trang trước khi file này tải xong: mở thẳng #/quan-ly thì vẽ lại
  if (/^#\/quan-ly(?!.*tab=phim)/.test(location.hash)) A.route();
})();
