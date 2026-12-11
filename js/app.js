/* Minh Đức — trang phim lẻ nhúng YouTube.
 * Không cần máy chủ: chạy được trên GitHub Pages hoặc mở thẳng index.html.
 * Lịch sử xem, vị trí đang xem, cài đặt, kênh theo dõi và phim tự thêm
 * được lưu trong trình duyệt (localStorage) của từng máy. */
(function () {
  'use strict';

  /* ================= Tiện ích ================= */
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const app = $('#app');
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd');
  const YT_ID = /^[A-Za-z0-9_-]{11}$/;

  function parseYouTubeId(input) {
    const s = String(input || '').trim();
    if (YT_ID.test(s)) return s;
    const m = s.match(/(?:youtu\.be\/|[?&]v=|\/embed\/|\/shorts\/|\/live\/|\/v\/)([A-Za-z0-9_-]{11})/);
    return m ? m[1] : null;
  }
  function fmtClock(sec) {
    sec = Math.max(0, Math.floor(sec || 0));
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    const pad = (n) => String(n).padStart(2, '0');
    return h ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
  }
  function fmtDur(sec) {
    if (!sec) return '';
    const h = Math.floor(sec / 3600), m = Math.round((sec % 3600) / 60);
    return h ? `${h}g ${m}p` : `${m} phút`;
  }
  function ago(ts) {
    const d = (Date.now() - ts) / 1000;
    if (d < 3600) return 'Vừa xem';
    if (d < 86400) return `${Math.floor(d / 3600)} giờ trước`;
    if (d < 172800) return 'Hôm qua';
    if (d < 604800) return `${Math.floor(d / 86400)} ngày trước`;
    return new Date(ts).toLocaleDateString('vi-VN');
  }
  let toastTimer;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
  }

  /* ================= Bộ icon Minh Đức =================
   * Nét 2px bo tròn, mỗi icon có đúng một chi tiết màu cam. */
  const ICONS = {
    home: ['M4 10.5L12 4l8 6.5V19a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z', 'M10.5 12.5v4.5l4-2.25z'],
    search: ['M10.5 4a6.5 6.5 0 1 0 0 13a6.5 6.5 0 1 0 0-13M15.5 15.5L20 20', 'M9.2 8.2v4.6l3.8-2.3z'],
    channel: ['M4 8h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1M8.5 3.5L12 7l3.5-3.5', 'M16 12a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0'],
    grid: ['M4 4h6v6H4zM4 14h6v6H4zM14 14h6v6h-6z', 'M14 4h6v6h-6z'],
    history: ['M3.5 12a8.5 8.5 0 1 0 2.5-6M3.5 4v4h4', 'M10.5 9v6l5-3z'],
    settings: ['M4 7h9M17 7h3M4 17h3M11 17h9', 'M15 5a2 2 0 1 0 0 4a2 2 0 1 0 0-4M9 15a2 2 0 1 0 0 4a2 2 0 1 0 0-4'],
    follow: ['M6 3h12v18l-6-4.5L6 21z', 'M11 6.5h2v6h-2zM9 8.5h6v2H9z'],
    play: ['M12 3a9 9 0 1 1-9 9', 'M10 8.5v7l6-3.5z'],
    trend: ['M3 18l6-6 4 4 6-7', 'M18.5 9a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0'],
    refresh: ['M20 12a8 8 0 1 1-2.3-5.7M20 4v4h-4', 'M10.5 12a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0'],
    trash: ['M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13', 'M11 11h2v6h-2z'],
    share: ['M12 15V5M8 9l4-4 4 4M5 13v6a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-6', 'M10.5 16.5h3v3h-3z'],
    flag: ['M5 21V4h11l-2 4 2 4H5', 'M8 6.5h3v3H8z'],
    later: ['M12 3a9 9 0 1 0 9 9M12 7v5l3 2', 'M17 2.5h2v3h3v2h-3v3h-2v-3h-3v-2h3z'],
    external: ['M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5', 'M19 3h2v2h-2z']
  };
  function icon(name, size = 20, color = 'currentColor') {
    const p = ICONS[name]; if (!p) return '';
    return `<svg class="ico" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><path d="${p[0]}" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="${p[1]}" fill="var(--orange)"/></svg>`;
  }
  function playIcon(size = 14, color = 'var(--ink)') {
    return `<svg class="ico" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4l13 8-13 8z" fill="${color}"/></svg>`;
  }
  function decorateIcons(root = document) {
    $$('[data-icon]', root).forEach((el) => { el.innerHTML = icon(el.dataset.icon, 18, 'var(--ink)'); });
    $$('[data-icon-label]', root).forEach((el) => {
      if (el.querySelector('svg')) return;
      const size = el.closest('.tabbar') ? 24 : 18;
      el.insertAdjacentHTML('afterbegin', icon(el.dataset.iconLabel, size));
    });
  }

  /* ================= Lưu trữ trong trình duyệt ================= */
  const SYNCED = ['history', 'follow', 'later', 'settings'];
  const store = {
    get(key, fallback) {
      try { const v = localStorage.getItem('md_' + key); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; }
    },
    set(key, val, fromSync) {
      try { localStorage.setItem('md_' + key, JSON.stringify(val)); } catch (e) { /* bộ nhớ đầy hoặc bị chặn */ }
      if (!fromSync && SYNCED.includes(key)) sync.schedule();
    }
  };
  const CFG = window.MD_CONFIG || {};
  const DEFAULT_SETTINGS = { resume: true, autoplay: true, lang: 'all', hideShort: false, large: false, light: true, season: 'auto' };
  let settings = Object.assign({}, DEFAULT_SETTINGS, store.get('settings', {}));
  const applyLook = () => { if (window.MDSeason) { MDSeason.look(settings); MDSeason.apply(settings.season); } };
  const saveSettings = () => { settings._at = Date.now(); store.set('settings', settings); document.body.classList.toggle('large', !!settings.large); applyLook(); };

  // Lịch sử: { id: {t, d, at, done} }; mục đã xóa giữ dấu {del:1, at} để đồng bộ giữa các máy
  const rawHistory = () => store.get('history', {});
  const getHistory = () => { const h = rawHistory(); const out = {}; for (const k in h) if (!h[k].del) out[k] = h[k]; return out; };
  function deleteHistory(ids) {
    const h = rawHistory(); const now = Date.now();
    ids.forEach((id) => { h[id] = { del: 1, at: now }; });
    store.set('history', h);
  }
  // Danh sách bật/tắt (theo dõi, xem sau): { id: thời điểm } — số dương là đang bật, số âm là đã tắt
  const listMap = (key) => { const v = store.get(key, {}); return Array.isArray(v) ? Object.fromEntries(v.map((id) => [id, 1])) : v; };
  const listIds = (key) => { const m = listMap(key); return Object.keys(m).filter((k) => m[k] > 0).sort((a, b) => m[b] - m[a]); };
  const inList = (key, id) => listMap(key)[id] > 0;
  function toggleList(key, id) { const m = listMap(key); const on = !(m[id] > 0); m[id] = on ? Date.now() : -Date.now(); store.set(key, m); return on; }
  const getFollows = () => listIds('follow');
  const getDurations = () => store.get('durations', {});
  const getCustom = () => store.get('custom', []);
  const getBroken = () => store.get('broken', {});

  function saveProgress(id, t, d, done) {
    const h = rawHistory();
    const prev = h[id] && !h[id].del ? h[id] : {};
    h[id] = { t: Math.floor(t || 0), d: Math.floor(d || prev.d || 0), at: Date.now(), done: !!done };
    const ids = Object.keys(h).sort((a, b) => h[b].at - h[a].at);
    ids.slice(400).forEach((k) => delete h[k]);
    store.set('history', h);
    if (d) { const ds = getDurations(); if (ds[id] !== Math.floor(d)) { ds[id] = Math.floor(d); store.set('durations', ds); } }
  }

  /* ================= Đồng bộ giữa các máy (Firebase, tùy chọn) =================
   * Bật bằng cách điền cấu hình Firebase vào js/config.js. */
  const sync = {
    user: null, db: null, timer: null, ready: false,
    enabled: () => !!(CFG.firebase && CFG.firebase.apiKey),
    schedule() { if (!sync.user) return; clearTimeout(sync.timer); sync.timer = setTimeout(sync.push, 3000); },
    async load() {
      if (sync.ready || !sync.enabled()) return sync.ready;
      const v = '10.12.2'; const base = `https://www.gstatic.com/firebasejs/${v}/`;
      for (const f of ['firebase-app-compat.js', 'firebase-auth-compat.js', 'firebase-firestore-compat.js']) {
        await new Promise((res, rej) => { const s = document.createElement('script'); s.src = base + f; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
      }
      firebase.initializeApp(CFG.firebase);
      sync.db = firebase.firestore();
      firebase.auth().onAuthStateChanged(async (u) => {
        sync.user = u || null;
        if (u) await sync.pull();
        if (location.hash.startsWith('#/cai-dat')) route();
      });
      try { await firebase.auth().getRedirectResult(); } catch (e) { /* bỏ qua */ }
      sync.ready = true; return true;
    },
    async signIn() {
      await sync.load();
      const p = new firebase.auth.GoogleAuthProvider();
      try { await firebase.auth().signInWithPopup(p); } catch (e) { await firebase.auth().signInWithRedirect(p); }
    },
    async signOut() { if (sync.ready) await firebase.auth().signOut(); },
    doc: () => sync.db.collection('users').doc(sync.user.uid),
    local: () => ({ history: rawHistory(), follow: listMap('follow'), later: listMap('later'), settings: store.get('settings', {}) }),
    merge(a, b) {
      const byAt = (x = {}, y = {}) => { const o = Object.assign({}, x); for (const k in y) { const A = o[k], B = y[k]; const ta = A && (A.at ?? Math.abs(A)), tb = B && (B.at ?? Math.abs(B)); if (A === undefined || tb > ta) o[k] = B; } return o; };
      return {
        history: byAt(a.history, b.history), follow: byAt(a.follow, b.follow), later: byAt(a.later, b.later),
        settings: ((b.settings || {})._at || 0) > ((a.settings || {})._at || 0) ? b.settings : a.settings
      };
    },
    // Lấy bản trên mạng, gộp với bản trên máy (mục nào mới hơn thì giữ), rồi ghi lại cả hai nơi
    async pull(quiet) {
      if (!sync.user) return;
      try {
        const snap = await sync.doc().get();
        const m = sync.merge(sync.local(), snap.exists ? snap.data() : {});
        ['history', 'follow', 'later', 'settings'].forEach((k) => m[k] && store.set(k, m[k], true));
        settings = Object.assign({}, DEFAULT_SETTINGS, store.get('settings', {}));
        document.body.classList.toggle('large', !!settings.large);
        applyLook();
        await sync.doc().set(Object.assign(m, { updatedAt: Date.now() }));
        sync.last = Date.now();
        if (!quiet) toast('Đã đồng bộ lịch sử');
      } catch (e) { if (!quiet) toast('Không đồng bộ được, sẽ thử lại sau'); }
    },
    push: () => sync.pull(true)
  };

  /* ================= Dữ liệu ================= */
  const MD = window.MD || { channels: [], categories: [], languages: [] };
  // Kênh: danh sách gốc (js/channels.js) + kênh thêm trên máy này − kênh đã xóa
  const BASE_CHANNELS = (MD.channels || []).slice();
  const AUTO_FIELDS = ['channelId', 'avatar', 'lastVideo', 'checkedAt', 'missing'];
  // Bản nháp của trang quản trị (ch_draft) — chưa lưu lên GitHub thì chỉ có trên máy này.
  // Các trường do công cụ tự lấy phim ghi (mã kênh, ảnh, ngày phim mới nhất) luôn lấy bản mới hơn.
  // Lấy các trường tự động từ bản mới hơn (theo checkedAt), trừ khi hai bản trỏ tới hai kênh khác nhau
  function mergeAuto(c, b) {
    if (!b || !((b.checkedAt || '') > (c.checkedAt || ''))) return false;
    if (c.channelId && b.channelId && c.channelId !== b.channelId) return false;
    AUTO_FIELDS.forEach((k) => { if (b[k] === undefined) delete c[k]; else c[k] = b[k]; });
    return true;
  }
  function channelList() {
    let d = store.get('ch_draft', null);
    if (!d) {
      const custom = store.get('ch_custom', []), hidden = store.get('ch_hidden', []);
      if (!custom.length && !hidden.length) return BASE_CHANNELS.map((c) => Object.assign({}, c));
      d = BASE_CHANNELS.concat(custom).map((c) => Object.assign({}, c, hidden.includes(c.id) ? { enabled: false } : {}));
    }
    return d.map((c) => {
      const b = BASE_CHANNELS.find((x) => x.id === c.id); if (!b) return c;
      if (mergeAuto(c, b) && b.handle && !c.handle) c.handle = b.handle;
      return c;
    });
  }
  function refreshChannels() {
    MD.allChannels = channelList();
    MD.channels = MD.allChannels.filter((c) => c.enabled !== false);
  }
  refreshChannels();
  const chanExists = (id) => MD.channels.some((c) => c.id === id);
  const chan = (id) => MD.channels.find((c) => c.id === id) || { id, name: id || 'Kênh khác', short: '?', color: '#4A4F63', url: '', about: '' };
  const cat = (id) => MD.categories.find((c) => c.id === id);
  const lang = (id) => MD.languages.find((l) => l.id === id) || { id, name: id || '', badge: 'lt' };

  function allMovies() {
    const map = new Map();
    (window.MD_MOVIES || []).forEach((m) => m && YT_ID.test(m.id) && map.set(m.id, Object.assign({}, m)));
    getCustom().forEach((m) => m && YT_ID.test(m.id) && map.set(m.id, Object.assign({ custom: true }, m)));
    const ds = getDurations();
    return Array.from(map.values()).filter((m) => !m.channel || chanExists(m.channel)).map((m) => Object.assign(m, { dur: m.duration || ds[m.id] || 0 }));
  }
  function visibleMovies() {
    return allMovies().filter((m) => {
      if (settings.lang !== 'all' && m.lang !== settings.lang) return false;
      if (settings.hideShort && m.dur && m.dur < 1200) return false;
      return true;
    });
  }
  const byNewest = (a, b) => String(b.added || '').localeCompare(String(a.added || ''));
  const byScore = (a, b) => (b.score || 0) - (a.score || 0) || (b.views || 0) - (a.views || 0) || byNewest(a, b);
  function fmtViews(n) {
    if (!n) return '';
    if (n >= 1e6) return (n / 1e6).toFixed(n >= 1e7 ? 0 : 1).replace('.', ',') + ' Tr lượt xem';
    if (n >= 1e3) return Math.round(n / 1e3) + 'N lượt xem';
    return n + ' lượt xem';
  }
  const thumb = (m, size = 'hqdefault') => m.poster || `https://i.ytimg.com/vi/${m.id}/${size}.jpg`;

  /* ================= Mẫu giao diện ================= */
  function card(m) {
    const h = getHistory()[m.id];
    const l = lang(m.lang);
    const pct = h && h.d && !h.done ? Math.min(100, Math.round((h.t / h.d) * 100)) : 0;
    return `<a class="card" href="#/xem/${m.id}">
      <div class="card__poster">
        ${m.poster ? `<img src="${esc(m.poster)}" alt="" loading="lazy">` : `<img class="card__blur" src="${esc(thumb(m, 'mqdefault'))}" alt="" loading="lazy"><img class="card__fit" src="${esc(thumb(m))}" alt="" loading="lazy">`}
        ${l.name ? `<span class="badge badge--${l.badge}">${esc(l.name)}</span>` : ''}
        ${m.score ? `<span class="score">★ ${Number(m.score).toFixed(1)}</span>` : ''}
        <span class="card__shade"><span class="hd">HD</span><span>${esc(fmtDur(m.dur))}</span></span>
        ${pct ? `<span class="card__progress"><span style="width:${pct}%"></span></span>` : ''}
      </div>
      <span class="card__title">${esc(m.title)}</span>
      <span class="card__meta">${esc(chan(m.channel).name)}${m.views ? ' · ' + fmtViews(m.views) : ''}</span>
    </a>`;
  }
  const grid = (list) => `<div class="grid">${list.map(card).join('')}</div>`;
  const secHead = (title, right = '', tag = 'h2', ic = '') => `<div class="sec__head"><${tag}>${ic}${esc(title)}</${tag}>${right}</div>`;
  const avatar = (c, cls = '') => (c.avatarCustom || c.avatar)
    ? `<span class="avatar ${cls}" style="background:${esc(c.color || '#4A4F63')}">${esc(c.short || '?')}<img src="${esc(c.avatarCustom || c.avatar)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()"></span>`
    : `<span class="avatar ${cls}" style="background:${esc(c.color || '#4A4F63')}">${esc(c.short || '?')}</span>`;

  function emptyBox(title, text, actions = '') {
    return `<div class="empty">${icon('play', 40)}<h2 style="margin:0">${esc(title)}</h2><p>${text}</p>${actions}</div>`;
  }
  function noMovies() {
    return emptyBox('Chưa có phim nào', 'Kho phim đang trống. Vào <strong>Quản lý phim</strong>, dán link YouTube của phim lẻ từ các kênh bên dưới để thêm vào trang.',
      '<a class="btn btn--primary" href="#/quan-ly">Thêm phim đầu tiên</a>');
  }

  function trendingPanel(list) {
    const top = list.slice().sort(byScore).slice(0, 10);
    const body = top.length
      ? `<ol class="rank">${top.map((m, i) => `<li><span class="rank__n">${i + 1}</span><a href="#/xem/${m.id}"><span class="rank__t">${esc(m.title)}</span><span class="rank__c">${esc(chan(m.channel).name)}</span></a>${m.score ? `<span class="rank__s">★ ${Number(m.score).toFixed(1)}</span>` : ''}</li>`).join('')}</ol>`
      : '<p class="lead">Chưa có dữ liệu.</p>';
    return `<section class="panel"><h2>${icon('trend', 20)}Đang thịnh hành</h2>${body}</section>`;
  }
  function categoriesPanel() {
    return `<section class="panel"><h2>${icon('grid', 20)}Thể loại</h2><div class="chips">${MD.categories.map((c) => `<a class="chip chip--round" href="#/the-loai/${c.id}">${esc(c.name)}</a>`).join('')}</div></section>`;
  }

  function resumeBar() {
    const h = getHistory();
    const movies = allMovies();
    const id = Object.keys(h).filter((k) => !h[k].done && h[k].t > 10).sort((a, b) => h[b].at - h[a].at)[0];
    if (!id) return '';
    const m = movies.find((x) => x.id === id) || { id, title: 'Video YouTube' };
    const e = h[id]; const pct = e.d ? Math.round((e.t / e.d) * 100) : 0;
    return `<a class="resume" href="#/xem/${id}">
      <span class="tag-live">ĐANG XEM DỞ</span><strong>${esc(m.title)}</strong>
      <span style="color:var(--muted)">Dừng ở ${fmtClock(e.t)}${e.d ? ` · còn ${fmtDur(e.d - e.t)}` : ''}</span>
      <span class="bar"><span style="width:${pct}%"></span></span>
      <span style="display:inline-flex;align-items:center;gap:6px;color:var(--blue);font-weight:700">${icon('play', 18)}Xem tiếp</span></a>`;
  }

  function pager(total, page, per, base) {
    const pages = Math.ceil(total / per);
    if (pages <= 1) return '';
    const link = (p, label = p) => p === page ? `<span class="on" aria-current="page">${label}</span>` : `<a href="${base}${base.includes('?') ? '&' : '?'}trang=${p}">${label}</a>`;
    const out = [];
    for (let p = 1; p <= pages; p++) {
      if (p === 1 || p === pages || Math.abs(p - page) <= 1) out.push(link(p));
      else if (out[out.length - 1] !== '<span>…</span>') out.push('<span>…</span>');
    }
    if (page < pages) out.push(`<a href="${base}${base.includes('?') ? '&' : '?'}trang=${page + 1}">Sau ›</a>`);
    return `<nav class="pager" aria-label="Phân trang">${out.join('')}</nav>`;
  }

  /* ================= Các trang ================= */
  const PER_PAGE = 20;

  function viewHome(q) {
    const list = visibleMovies();
    if (!allMovies().length) {
      app.innerHTML = `<div class="layout"><div class="layout__main">${noMovies()}${channelsSection()}</div><aside class="layout__side">${categoriesPanel()}</aside></div>`;
      return;
    }
    // Gợi ý: ưu tiên thể loại của phim đã xem
    const h = getHistory();
    const liked = new Set();
    allMovies().filter((m) => h[m.id]).forEach((m) => (m.cats || []).forEach((c) => liked.add(c)));
    const pool = list.filter((m) => !(h[m.id] && h[m.id].done));
    const scored = pool.map((m) => ({ m, s: (m.cats || []).filter((c) => liked.has(c)).length + Math.random() * 1.5 }));
    const suggest = scored.sort((a, b) => b.s - a.s).slice(0, 10).map((x) => x.m);

    const tab = q.get('kenh') || 'all';
    const used = MD.channels.filter((c) => list.some((m) => m.channel === c.id));
    const latestAll = list.filter((m) => tab === 'all' || m.channel === tab).sort(byNewest);
    const page = Math.max(1, parseInt(q.get('trang') || '1', 10));
    const latest = latestAll.slice((page - 1) * PER_PAGE, page * PER_PAGE);
    const tabLink = (id, name) => `<a class="chip ${tab === id ? 'on' : ''}" role="tab" aria-selected="${tab === id}" href="#/${id === 'all' ? '' : '?kenh=' + id}">${esc(name)}</a>`;

    app.innerHTML = `
      ${resumeBar()}
      <div class="layout" style="margin-top:20px">
        <div class="layout__main">
          ${suggest.length ? `<section class="sec" id="suggest">${secHead('Gợi ý cho bạn', `<button class="btn btn--ghost" id="reSuggest" style="min-height:36px">${icon('refresh', 16)}Làm mới</button>`)}${grid(suggest)}</section>` : ''}
          <section class="sec">
            ${secHead('Mới cập nhật', `<span class="link">${latestAll.length} phim</span>`)}
            <div class="chips" role="tablist" aria-label="Lọc theo kênh">${tabLink('all', 'Tất cả')}${used.map((c) => tabLink(c.id, c.name)).join('')}</div>
            ${latest.length ? grid(latest) : '<p class="lead">Không có phim phù hợp với bộ lọc hiện tại.</p>'}
            ${pager(latestAll.length, page, PER_PAGE, tab === 'all' ? '#/' : `#/?kenh=${tab}`)}
          </section>
        </div>
        <aside class="layout__side">${trendingPanel(list)}${categoriesPanel()}</aside>
      </div>`;
    const re = $('#reSuggest');
    if (re) re.onclick = () => viewHome(q);
  }

  function channelsSection(title = 'Kênh phim lẻ') {
    const movies = allMovies();
    return `<section class="sec">${secHead(title, '<a href="#/kenh">Tất cả kênh ›</a>')}<div class="channels">${MD.channels.map((c) => {
      const n = movies.filter((m) => m.channel === c.id).length;
      return `<a class="ch" href="#/kenh/${c.id}">${avatar(c)}<span><span class="ch__name">${esc(c.name)}</span><br><span class="ch__sub">${n} phim${c.official ? ' · Chính hãng' : ''}</span></span></a>`;
    }).join('')}</div></section>`;
  }

  function viewChannels() {
    app.innerHTML = `<div class="sec">${secHead('Kênh YouTube phim lẻ', '', 'h1', icon('channel', 22))}<p class="lead">Các kênh đăng phim lẻ full thuyết minh, vietsub. Bấm vào kênh để xem phim đã có trên Minh Đức.</p>
      <div class="channels">${MD.channels.map((c) => {
        const n = allMovies().filter((m) => m.channel === c.id).length;
        return `<a class="ch" href="#/kenh/${c.id}">${avatar(c)}<span><span class="ch__name">${esc(c.name)}</span><br><span class="ch__sub">${n} phim${c.official ? ' · Chính hãng' : ''}</span></span></a>`;
      }).join('')}</div></div>`;
  }

  function followBtn(id) {
    const on = inList('follow', id);
    return `<button class="btn ${on ? '' : 'btn--primary'}" data-follow="${esc(id)}" aria-pressed="${on}">${icon('follow', 18, on ? 'currentColor' : 'var(--ink)')}${on ? 'Đang theo dõi' : 'Theo dõi kênh'}</button>`;
  }
  function bindFollow(root = app) {
    $$('[data-follow]', root).forEach((b) => {
      b.onclick = () => {
        const id = b.dataset.follow; const on = toggleList('follow', id);
        toast(on ? `Đã theo dõi ${chan(id).name}` : `Đã bỏ theo dõi ${chan(id).name}`);
        b.outerHTML = followBtn(id); bindFollow(root);
      };
    });
  }

  function viewChannel(id) {
    const c = chan(id);
    const list = visibleMovies().filter((m) => m.channel === id).sort(byNewest);
    app.innerHTML = `<div class="sec">
      <div class="ch-hero">${avatar(c, 'avatar--lg')}
        <div class="ch-hero__info"><h1 class="page-title">${esc(c.name)}</h1><p class="lead">${esc(c.about)}</p><p class="lead">${list.length} phim trên Minh Đức${c.official ? ' · Kênh chính hãng' : ''}</p></div>
        <div class="ch-hero__actions">${followBtn(id)}${c.url ? `<a class="btn" href="${esc(c.url)}" target="_blank" rel="noopener">${icon('external', 18)}Mở trên YouTube</a>` : ''}</div>
      </div>
      ${secHead('Phim lẻ')}
      ${list.length ? grid(list) : emptyBox('Kênh này chưa có phim', 'Mở kênh trên YouTube, chọn phim lẻ full rồi dán link vào trang Quản lý phim.', '<a class="btn btn--primary" href="#/quan-ly">Thêm phim</a>')}
    </div>`;
    bindFollow();
  }

  function viewCategories() {
    const movies = visibleMovies();
    app.innerHTML = `<div class="sec">${secHead('Thể loại', '', 'h1', icon('grid', 22))}
      <div class="cats">${MD.categories.map((c) => `<a class="cat" href="#/the-loai/${c.id}" style="background:${c.color}">${esc(c.name)}<small>${movies.filter((m) => (m.cats || []).includes(c.id)).length} phim</small></a>`).join('')}</div>
      ${secHead('Ngôn ngữ')}
      <div class="chips">${MD.languages.map((l) => `<a class="chip" href="#/ngon-ngu/${l.id}">${esc(l.name)}</a>`).join('')}</div></div>`;
  }

  function viewList(title, list, sub = '', ic = '') {
    app.innerHTML = `<div class="layout"><div class="layout__main"><section class="sec">${secHead(title, `<span class="link">${list.length} phim</span>`, 'h1', ic)}${sub}${list.length ? grid(list) : emptyBox('Chưa có phim', 'Chưa có phim nào trong mục này.', '<a class="btn btn--primary" href="#/quan-ly">Thêm phim</a>')}</section></div><aside class="layout__side">${trendingPanel(visibleMovies())}${categoriesPanel()}</aside></div>`;
  }

  function viewSearch(q) {
    const term = (q.get('q') || '').trim();
    $('#q').value = term;
    const t = norm(term);
    const words = t.split(/\s+/).filter(Boolean);
    const hay = (m) => norm([m.title, m.original, chan(m.channel).name, lang(m.lang).name, (m.cats || []).map((c) => (cat(c) || {}).name).join(' '), m.desc].join(' '));
    const res = words.length ? visibleMovies().filter((m) => { const h = hay(m); return words.every((w) => h.includes(w)); }) : [];
    const chs = words.length ? MD.channels.filter((c) => words.every((w) => norm(c.name + ' ' + c.about).includes(w))) : [];
    const ytUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(term + ' phim lẻ full thuyết minh')}&sp=EgIYAg%253D%253D`;
    app.innerHTML = `<div class="sec">
      <h1 class="page-title">${term ? `Kết quả cho “${esc(term)}”` : 'Tìm kiếm'}</h1>
      ${chs.length ? `<div class="channels">${chs.map((c) => `<a class="ch" href="#/kenh/${c.id}">${avatar(c)}<span><span class="ch__name">${esc(c.name)}</span><br><span class="ch__sub">Kênh</span></span></a>`).join('')}</div>` : ''}
      ${res.length ? grid(res) : `<div class="empty"><p>${term ? 'Chưa có phim khớp trên Minh Đức.' : 'Nhập tên phim, kênh hoặc thể loại vào ô tìm kiếm.'}</p>${term ? `<a class="btn" href="${ytUrl}" target="_blank" rel="noopener">${icon('search', 18)}Tìm “${esc(term)}” trên YouTube (phim trên 20 phút)</a>` : ''}</div>`}
    </div>`;
  }

  function viewHistory(q) {
    const h = getHistory(); const movies = allMovies();
    const tab = q.get('tab') === 'xong' ? 'done' : 'watching';
    const ids = Object.keys(h).filter((k) => (tab === 'done' ? h[k].done : !h[k].done)).sort((a, b) => h[b].at - h[a].at);
    const item = (id) => {
      const e = h[id]; const m = movies.find((x) => x.id === id) || { id, title: 'Video YouTube', channel: '' };
      const pct = e.d ? Math.min(100, Math.round((e.t / e.d) * 100)) : 0;
      return `<div class="hist__item">
        <a class="hist__thumb" href="#/xem/${id}"><img src="${esc(thumb(m, 'mqdefault'))}" alt="" loading="lazy">${!e.done && pct ? `<span class="card__progress"><span style="width:${pct}%"></span></span>` : ''}</a>
        <div class="hist__body"><a class="hist__t" href="#/xem/${id}">${esc(m.title)}</a>
          <span class="hist__m">${esc(chan(m.channel).name)}${m.lang ? ' · ' + esc(lang(m.lang).name) : ''}</span>
          <span class="hist__at">${e.done ? 'Đã xem xong' : `Dừng ở ${fmtClock(e.t)}`} · ${ago(e.at)}</span></div>
        <button class="icon-btn" data-del="${id}" aria-label="Xóa khỏi lịch sử">${icon('trash', 18)}</button>
        <a class="icon-btn icon-btn--play" href="#/xem/${id}" aria-label="${e.done ? 'Xem lại' : 'Xem tiếp'}">${playIcon(14)}</a>
      </div>`;
    };
    const nWatching = Object.keys(h).filter((k) => !h[k].done).length;
    app.innerHTML = `<div class="sec" style="max-width:900px">
      ${secHead('Lịch sử xem', ids.length || nWatching ? '<button class="btn btn--danger" id="clearHist" style="min-height:36px">Xóa lịch sử</button>' : '', 'h1', icon('history', 22))}
      <div class="chips" role="tablist"><a class="chip ${tab === 'watching' ? 'on' : ''}" role="tab" aria-selected="${tab === 'watching'}" href="#/lich-su">Đang xem (${nWatching})</a><a class="chip ${tab === 'done' ? 'on' : ''}" role="tab" aria-selected="${tab === 'done'}" href="#/lich-su?tab=xong">Đã xem xong</a><a class="chip" href="#/xem-sau">Xem sau (${listIds('later').length})</a></div>
      ${ids.length ? `<div class="hist">${ids.map(item).join('')}</div>` : emptyBox('Chưa có gì ở đây', tab === 'done' ? 'Phim xem hết sẽ nằm ở đây.' : 'Phim bạn đang xem dở sẽ hiện ở đây. Mở lại là phát tiếp đúng chỗ đã dừng.', '<a class="btn btn--primary" href="#/">Về trang chủ</a>')}
      <p class="lead" style="font-size:13px">Lịch sử chỉ lưu trên trình duyệt của máy này.</p></div>`;
    $$('[data-del]').forEach((b) => b.onclick = () => { deleteHistory([b.dataset.del]); viewHistory(q); });
    const c = $('#clearHist');
    if (c) c.onclick = () => { if (confirm('Xóa toàn bộ lịch sử xem?')) { deleteHistory(Object.keys(getHistory())); viewHistory(q); toast('Đã xóa lịch sử'); } };
  }

  function viewLater() {
    const ids = listIds('later'); const movies = allMovies();
    const list = ids.map((id) => movies.find((m) => m.id === id) || { id, title: 'Video YouTube', channel: '' });
    app.innerHTML = `<div class="sec">${secHead('Xem sau', `<span class="link">${list.length} phim</span>`, 'h1', icon('later', 22))}
      ${list.length ? grid(list) : emptyBox('Danh sách Xem sau đang trống', 'Trong trang xem phim, bấm “Xem sau” để lưu phim muốn xem lúc khác.', '<a class="btn btn--primary" href="#/">Tìm phim</a>')}</div>`;
  }

  function viewFollow() {
    const f = getFollows();
    const list = visibleMovies().filter((m) => f.includes(m.channel)).sort(byNewest);
    app.innerHTML = `<div class="sec">${secHead('Kênh đang theo dõi', '', 'h1', icon('follow', 22))}
      ${f.length ? `<div class="channels">${f.map((id) => { const c = chan(id); return `<a class="ch" href="#/kenh/${id}">${avatar(c)}<span class="ch__name">${esc(c.name)}</span></a>`; }).join('')}</div>
        ${secHead('Phim mới từ kênh bạn theo dõi')}${list.length ? grid(list) : '<p class="lead">Các kênh này chưa có phim trên Minh Đức.</p>'}`
      : emptyBox('Bạn chưa theo dõi kênh nào', 'Vào trang một kênh và bấm “Theo dõi kênh” để gom phim mới của kênh đó vào đây.', '<a class="btn btn--primary" href="#/kenh">Xem các kênh</a>')}</div>`;
  }

  function sw(key, label, hint = '') {
    return `<label class="row"><span class="row__label">${esc(label)}${hint ? `<span class="row__hint">${esc(hint)}</span>` : ''}</span><span class="switch"><input type="checkbox" role="switch" data-set="${key}" ${settings[key] ? 'checked' : ''}><span></span></span></label>`;
  }
  function viewSettings() {
    app.innerHTML = `<div class="settings">
      ${secHead('Cài đặt', '', 'h1', icon('settings', 22))}
      <section class="group"><h2>Phát lại</h2><div class="rows">
        ${sw('resume', 'Nhớ vị trí đang xem', 'Mở lại phim là phát tiếp đúng chỗ đã dừng')}
        ${sw('autoplay', 'Tự phát phim kế tiếp', 'Hết phim sẽ chuyển sang phim cùng kênh')}
      </div></section>
      <section class="group"><h2>Nội dung</h2><div class="rows">
        <label class="row"><span class="row__label">Chỉ hiện phim<span class="row__hint">Lọc theo ngôn ngữ trên toàn trang</span></span>
          <select data-set="lang"><option value="all">Tất cả</option>${MD.languages.map((l) => `<option value="${l.id}" ${settings.lang === l.id ? 'selected' : ''}>${esc(l.name)}</option>`).join('')}</select></label>
        ${sw('hideShort', 'Ẩn video dưới 20 phút', 'Bỏ trailer và review ngắn (áp dụng cho phim đã biết thời lượng)')}
      </div></section>
      <section class="group"><h2>Giao diện</h2><div class="rows">
        ${sw('light', 'Giao diện sáng', 'Nền sáng tươi, dễ nhìn ban ngày. Tắt để dùng nền tối')}
        <label class="row"><span class="row__label">Hiệu ứng theo mùa<span class="row__hint">Xuân hoa đào, hè hoa phượng, thu lá vàng, đông tuyết rơi. Tự động đổi theo tháng</span></span>
          <select data-set="season">${[['auto', 'Tự động theo mùa'], ['xuan', 'Mùa xuân'], ['ha', 'Mùa hè'], ['thu', 'Mùa thu'], ['dong', 'Mùa đông'], ['off', 'Tắt hiệu ứng']].map(([v, n]) => `<option value="${v}" ${(settings.season || 'auto') === v ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
        ${sw('large', 'Chế độ chữ to', 'Chữ và nút lớn hơn, dễ đọc cho người lớn tuổi')}
        <label class="row"><span class="row__label">Giao diện TV<span class="row__hint">Điều khiển bằng remote (Fire TV, Android TV): nút mũi tên, OK, Back. Tự bật khi mở bằng app Minh Đức trên TV.</span></span><span class="switch"><input type="checkbox" role="switch" id="tvSwitch" ${tv.on ? 'checked' : ''}><span></span></span></label>
      </div></section>
      <section class="group"><h2>Đồng bộ giữa các máy</h2><div class="rows">
        ${sync.enabled()
          ? (sync.user
            ? `<div class="row"><span class="row__label">Đã đăng nhập: ${esc(sync.user.displayName || sync.user.email || '')}<span class="row__hint">Lịch sử, Xem sau, kênh theo dõi và cài đặt tự đồng bộ giữa điện thoại và máy tính</span></span><span style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" id="syncNow">Đồng bộ ngay</button><button class="btn btn--ghost" id="signOut">Đăng xuất</button></span></div>`
            : `<div class="row"><span class="row__label">Đăng nhập để đồng bộ<span class="row__hint">Dùng tài khoản Google. Xem dở trên điện thoại, mở máy tính xem tiếp đúng chỗ.</span></span><button class="btn btn--primary" id="signIn">Đăng nhập Google</button></div>`)
          : '<div class="row"><span class="row__label">Chưa bật<span class="row__hint">Chủ trang cần điền cấu hình Firebase vào js/config.js (xem README).</span></span></div>'}
      </div></section>
      <section class="group"><h2>Khác</h2><div class="rows">
        <div class="row"><span class="row__label">Bảng xếp hạng<span class="row__hint">Top 10 phim xem nhiều nhất</span></span><a class="btn" href="#/top">Xem Top 10</a></div>
        <div class="row"><span class="row__label">Quản lý phim<span class="row__hint">Thêm phim mới vào kho chung</span></span><a class="btn" href="#/quan-ly">Mở Quản lý</a></div>
      </div></section>
      <section class="group"><h2>Dữ liệu trên máy này</h2><div class="rows">
        <div class="row"><span class="row__label">Sao lưu<span class="row__hint">Lịch sử, kênh theo dõi, cài đặt và phim tự thêm</span></span>
          <span style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" id="backup">Tải bản sao lưu</button><label class="btn">Khôi phục<input type="file" accept="application/json" id="restore" class="sr"></label></span></div>
        <div class="row"><span class="row__label">Xóa lịch sử xem</span><button class="btn btn--danger" id="clearAll">Xóa</button></div>
      </div></section>
    </div>`;
    if (settings.lang === 'all') $('select[data-set="lang"]').value = 'all';
    $$('[data-set]').forEach((el) => el.onchange = () => {
      settings[el.dataset.set] = el.type === 'checkbox' ? el.checked : el.value;
      saveSettings(); toast('Đã lưu cài đặt');
    });
    $('#tvSwitch').onchange = (e) => { settings.tv = e.target.checked; saveSettings(); tv.apply(); toast(e.target.checked ? 'Đã bật giao diện TV' : 'Đã tắt giao diện TV'); };
    const si = $('#signIn'), so = $('#signOut'), sn = $('#syncNow');
    if (si) si.onclick = () => sync.signIn().catch(() => toast('Đăng nhập không thành công'));
    if (so) so.onclick = async () => { await sync.signOut(); toast('Đã đăng xuất'); viewSettings(); };
    if (sn) sn.onclick = () => sync.pull();
    $('#clearAll').onclick = () => { if (confirm('Xóa toàn bộ lịch sử xem?')) { deleteHistory(Object.keys(getHistory())); toast('Đã xóa lịch sử'); } };
    $('#backup').onclick = () => download('minhduc-sao-luu.json', JSON.stringify({ app: 'minhduc', v: 1, history: rawHistory(), follow: listMap('follow'), later: listMap('later'), ch_draft: store.get('ch_draft', null), ch_log: store.get('ch_log', []), settings, custom: getCustom(), durations: getDurations() }, null, 2), 'application/json');
    $('#restore').onchange = (ev) => readJson(ev.target.files[0], (d) => {
      if (!d || d.app !== 'minhduc') return toast('File không đúng định dạng sao lưu Minh Đức');
      ['history', 'follow', 'later', 'custom', 'durations', 'ch_custom', 'ch_hidden', 'ch_draft', 'ch_log'].forEach((k) => d[k] && store.set(k, d[k]));
      refreshChannels();
      if (d.settings) { settings = Object.assign({}, DEFAULT_SETTINGS, d.settings); saveSettings(); }
      toast('Đã khôi phục dữ liệu'); viewSettings();
    });
  }

  function download(name, text, type) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type }));
    a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function readJson(file, cb) {
    if (!file) return;
    const r = new FileReader();
    r.onload = () => { try { cb(JSON.parse(r.result)); } catch (e) { toast('Không đọc được file'); } };
    r.readAsText(file);
  }

  /* ---------- Quản lý phim ---------- */
  async function fetchVideoInfo(url) {
    const tries = [
      `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(url)}`,
      `https://noembed.com/embed?url=${encodeURIComponent(url)}`
    ];
    for (const u of tries) {
      try { const r = await fetch(u); if (r.ok) { const d = await r.json(); if (d && d.title) return d; } } catch (e) { /* thử nguồn khác */ }
    }
    return null;
  }
  function guessChannel(author) {
    const a = norm(author);
    const hit = MD.channels.find((c) => a && (norm(c.name).includes(a) || a.includes(norm(c.name).split(' ')[0])));
    return hit ? hit.id : '';
  }

  function manageTabs(tab) {
    return `<div class="chips" role="tablist" style="margin-bottom:18px"><a class="chip ${tab === 'kenh' ? 'on' : ''}" role="tab" aria-selected="${tab === 'kenh'}" href="#/quan-ly">${icon('channel', 16)} Kênh</a><a class="chip ${tab === 'phim' ? 'on' : ''}" role="tab" aria-selected="${tab === 'phim'}" href="#/quan-ly?tab=phim">${icon('play', 16)} Phim</a></div>`;
  }
  function viewManage() {
    const custom = getCustom();
    app.innerHTML = `<div class="sec">
      ${manageTabs('phim')}
      ${secHead('Quản lý phim', '', 'h1', icon('grid', 22))}
      <p class="lead">Dán link phim lẻ full từ YouTube. Phim thêm ở đây hiện ngay trên máy này. Để mọi người cùng thấy, bấm <strong>Tải file movies.js</strong> rồi thay file <code>js/movies.js</code> trong repo GitHub.</p>
      <form class="form" id="addForm">
        <label class="field full"><span>Link YouTube</span><input class="input" name="url" required placeholder="https://www.youtube.com/watch?v=…"></label>
        <label class="field"><span>Tên phim</span><input class="input" name="title" required placeholder="Tự điền khi dán link"></label>
        <label class="field"><span>Tên gốc / năm</span><input class="input" name="original" placeholder="VD: The Last Mission (2024)"></label>
        <label class="field"><span>Kênh</span><select name="channel" required><option value="">Chọn kênh…</option>${MD.channels.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select></label>
        <label class="field"><span>Ngôn ngữ</span><select name="lang">${MD.languages.map((l) => `<option value="${l.id}">${esc(l.name)}</option>`).join('')}</select></label>
        <label class="field"><span>Ảnh poster dọc (link, không bắt buộc)</span><input class="input" name="poster" type="url" placeholder="https://…/poster.jpg"></label>
        <label class="field"><span>Điểm (0–5)</span><input class="input" name="score" type="number" min="0" max="5" step="0.1" placeholder="4.5"></label>
        <div class="field full"><span>Thể loại</span><div class="checks">${MD.categories.map((c) => `<label><input type="checkbox" name="cats" value="${c.id}">${esc(c.name)}</label>`).join('')}</div></div>
        <label class="field full"><span>Mô tả</span><textarea name="desc" rows="3" placeholder="Tóm tắt ngắn, diễn viên…"></textarea></label>
        <div class="full" style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn btn--primary" type="submit">Thêm phim</button><span id="addMsg" class="lead" style="align-self:center"></span></div>
      </form>
      ${secHead(`Phim tự thêm trên máy này (${custom.length})`, `<span style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" id="exportJs">Tải file movies.js</button><label class="btn">Nhập phim từ JSON<input type="file" id="importJson" accept="application/json" class="sr"></label></span>`, 'h2')}
      ${custom.length ? `<div class="hist">${custom.slice().reverse().map((m) => `<div class="hist__item"><a class="hist__thumb" href="#/xem/${m.id}"><img src="${esc(thumb(m, 'mqdefault'))}" alt="" loading="lazy"></a><div class="hist__body"><span class="hist__t">${esc(m.title)}</span><span class="hist__m">${esc(chan(m.channel).name)} · ${esc(lang(m.lang).name)} · ${esc(m.id)}</span></div><button class="icon-btn" data-rm="${m.id}" aria-label="Xóa phim">${icon('trash', 18)}</button></div>`).join('')}</div>` : '<p class="lead">Chưa có phim tự thêm.</p>'}
    </div>`;

    const f = $('#addForm'); const msg = $('#addMsg');
    f.url.addEventListener('change', async () => {
      const id = parseYouTubeId(f.url.value);
      if (!id) { msg.textContent = 'Link chưa đúng dạng YouTube.'; return; }
      msg.textContent = 'Đang lấy thông tin video…';
      const info = await fetchVideoInfo(`https://www.youtube.com/watch?v=${id}`);
      if (info) {
        if (!f.title.value) f.title.value = info.title.replace(/\s*[|\-–]\s*(full|thuyết minh|vietsub).*$/i, '').trim() || info.title;
        if (!f.channel.value) f.channel.value = guessChannel(info.author_name);
        msg.textContent = `Video của kênh: ${info.author_name || 'không rõ'}`;
      } else msg.textContent = 'Không lấy được thông tin tự động, hãy điền tay.';
    });
    f.onsubmit = (e) => {
      e.preventDefault();
      const id = parseYouTubeId(f.url.value);
      if (!id) { msg.textContent = 'Link chưa đúng dạng YouTube.'; return; }
      const m = {
        id, title: f.title.value.trim(), original: f.original.value.trim() || undefined, channel: f.channel.value,
        cats: $$('input[name="cats"]:checked', f).map((x) => x.value), lang: f.lang.value,
        score: f.score.value ? Number(f.score.value) : undefined, poster: f.poster.value.trim() || undefined, desc: f.desc.value.trim() || undefined,
        added: new Date().toISOString().slice(0, 10)
      };
      const list = getCustom().filter((x) => x.id !== id); list.push(m); store.set('custom', list);
      toast(`Đã thêm “${m.title}”`); viewManage();
    };
    $$('[data-rm]').forEach((b) => b.onclick = () => { store.set('custom', getCustom().filter((x) => x.id !== b.dataset.rm)); viewManage(); });
    $('#exportJs').onclick = () => {
      const merged = allMovies().map(({ dur, custom, ...m }) => JSON.parse(JSON.stringify(m)));
      const body = merged.map((m) => '  ' + JSON.stringify(m)).join(',\n');
      download('movies.js', `/* Kho phim chung của Minh Đức — xuất từ trang Quản lý phim ngày ${new Date().toLocaleDateString('vi-VN')} */\nwindow.MD_MOVIES = [\n${body}\n];\n`, 'text/javascript');
    };
    $('#importJson').onchange = (ev) => readJson(ev.target.files[0], (d) => {
      const arr = Array.isArray(d) ? d : (d && d.custom) || [];
      const ok = arr.filter((m) => m && YT_ID.test(m.id) && m.title);
      const map = new Map(getCustom().map((m) => [m.id, m])); ok.forEach((m) => map.set(m.id, m));
      store.set('custom', Array.from(map.values())); toast(`Đã nhập ${ok.length} phim`); viewManage();
    });
  }

  /* ---------- Trang xem phim + YouTube IFrame API ---------- */
  let player = null; let tick = null; let ytReady = null;
  function loadYT() {
    if (window.YT && window.YT.Player) return Promise.resolve();
    if (!ytReady) {
      ytReady = new Promise((res) => {
        const prev = window.onYouTubeIframeAPIReady;
        window.onYouTubeIframeAPIReady = () => { if (prev) prev(); res(); };
        const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; document.head.appendChild(s);
      });
    }
    return ytReady;
  }
  function stopPlayer() {
    if (tick) { clearInterval(tick); tick = null; }
    if (player) {
      try { const t = player.getCurrentTime(), d = player.getDuration(); if (player.__id && t > 5) saveProgress(player.__id, t, d, d && t > d - 30); } catch (e) { /* chưa sẵn sàng */ }
      try { player.destroy(); } catch (e) { /* bỏ qua */ }
      player = null;
    }
  }
  function nextMovie(m) {
    const h = getHistory();
    const bad = getBroken();
    const list = visibleMovies().filter((x) => x.id !== m.id && !bad[x.id] && !x.broken && !(h[x.id] && h[x.id].done));
    return list.find((x) => x.channel === m.channel) || list.find((x) => (x.cats || []).some((c) => (m.cats || []).includes(c))) || list[0];
  }

  function movieUrl(id) { return location.origin + location.pathname + '#/xem/' + id; }
  function reportUrl(m, reason = '') {
    const repo = CFG.reportRepo || 'sdboy4452caidau/minhductv';
    const title = `Phim lỗi: ${m.title} (${m.id})`;
    const body = `Phim: ${m.title}\nMã video: ${m.id}\nLink: https://www.youtube.com/watch?v=${m.id}\nKênh: ${chan(m.channel).name}\n\nLỗi gặp phải: ${reason || '(mô tả: không phát được / sai tên / sai thể loại / video bị gỡ…)'}\n`;
    return `https://github.com/${repo}/issues/new?labels=phim-loi&title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`;
  }
  async function shareMovie(m) {
    const url = movieUrl(m.id); const text = `Xem phim “${m.title}” trên Minh Đức`;
    if (navigator.share) { try { await navigator.share({ title: m.title, text, url }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(url); toast('Đã chép link phim, dán vào Zalo hoặc Messenger để gửi'); }
    catch (e) { prompt('Chép link phim:', url); }
  }

  function viewWatch(id) {
    if (!YT_ID.test(id)) { app.innerHTML = emptyBox('Không tìm thấy phim', 'Đường dẫn phim không đúng.', '<a class="btn btn--primary" href="#/">Về trang chủ</a>'); return; }
    const m = allMovies().find((x) => x.id === id) || { id, title: 'Video YouTube', channel: '', cats: [] };
    const c = chan(m.channel); const l = lang(m.lang);
    const h = getHistory()[id];
    const start = settings.resume && h && !h.done && h.t > 10 ? h.t : 0;
    const firstCat = (m.cats || []).map(cat).filter(Boolean)[0];
    const related = visibleMovies().filter((x) => x.id !== id && x.channel === m.channel).slice(0, 8);
    const more = related.length < 8 ? visibleMovies().filter((x) => x.id !== id && x.channel !== m.channel && (x.cats || []).some((k) => (m.cats || []).includes(k))).slice(0, 8 - related.length) : [];
    const rel = related.concat(more);
    document.title = `${m.title} · Minh Đức`;

    app.innerHTML = `<div class="layout">
      <div class="layout__main" style="gap:18px">
        <nav class="crumbs" aria-label="Vị trí"><a href="#/">Trang chủ</a>›${firstCat ? `<a href="#/the-loai/${firstCat.id}">${esc(firstCat.name)}</a>›` : ''}<span style="color:var(--text)">${esc(m.title)}</span></nav>
        <div class="player"><div id="ytp"></div>
          <div class="resume-note" id="resumeNote" ${start ? '' : 'hidden'}>${icon('history', 18)}<span>Đang phát tiếp từ <strong>${fmtClock(start)}</strong></span><button type="button" id="fromStart">Xem từ đầu</button></div>
        </div>
        <div style="display:flex;flex-direction:column;gap:10px">
          <h1 class="page-title">${esc(m.title)}</h1>
          <div class="meta-row">${l.name ? `<span class="badge badge--${l.badge}">${esc(l.name)}</span>` : ''}<span class="hd">HD</span>${m.score ? `<span style="color:var(--blue);font-weight:700">★ ${Number(m.score).toFixed(1)}</span>` : ''}<span style="color:var(--muted)" id="metaDur">${m.dur ? '· ' + fmtDur(m.dur) : ''}${(m.cats || []).length ? ' · ' + (m.cats || []).map((k) => (cat(k) || {}).name).filter(Boolean).join(', ') : ''}${m.original ? ' · ' + esc(m.original) : ''}</span></div>
        </div>
        ${m.channel ? `<div class="ch-box">${avatar(c)}<a href="#/kenh/${c.id}" style="flex:1 1 200px;display:flex;flex-direction:column"><strong>${esc(c.name)}</strong><span style="font-size:13px;color:var(--muted)">${esc(c.about)}</span></a>${followBtn(c.id)}<a class="btn" href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener">${icon('external', 18)}Mở trên YouTube</a></div>` : `<div class="ch-box"><a class="btn" href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener">${icon('external', 18)}Mở trên YouTube</a></div>`}
        <div class="actions">
          <button class="btn btn--primary tv-only" id="tvPlay">${playIcon(16)}Xem toàn màn hình</button>
          <button class="btn" id="laterBtn" aria-pressed="${inList('later', id)}">${icon('later', 18)}<span>${inList('later', id) ? 'Đã lưu xem sau' : 'Xem sau'}</span></button>
          <button class="btn" id="shareBtn">${icon('share', 18)}Chia sẻ</button>
          <a class="btn btn--ghost" href="${esc(reportUrl(m))}" target="_blank" rel="noopener" id="reportBtn">${icon('flag', 18)}Báo phim lỗi</a>
        </div>
        ${m.desc ? `<p class="desc">${esc(m.desc)}</p>` : ''}
      </div>
      <aside class="layout__side">
        ${rel.length ? `<section class="sec">${secHead(related.length ? `Cùng kênh ${c.name}` : 'Phim liên quan')}<div class="related">${rel.map((x) => `<a class="rel" href="#/xem/${x.id}"><span class="rel__thumb"><img src="${esc(thumb(x, 'mqdefault'))}" alt="" loading="lazy"></span><span style="display:flex;flex-direction:column;gap:4px;min-width:0"><span class="rel__t">${esc(x.title)}</span><span class="rel__m">${esc(lang(x.lang).name)}${x.score ? ' · ★ ' + Number(x.score).toFixed(1) : ''}${x.dur ? ' · ' + fmtDur(x.dur) : ''}</span></span></a>`).join('')}</div></section>` : ''}
        ${trendingPanel(visibleMovies())}
      </aside></div>`;
    bindFollow();
    $('#laterBtn').onclick = (e) => {
      const on = toggleList('later', id); const b = e.currentTarget;
      b.setAttribute('aria-pressed', on); b.querySelector('span').textContent = on ? 'Đã lưu xem sau' : 'Xem sau';
      toast(on ? 'Đã thêm vào Xem sau' : 'Đã bỏ khỏi Xem sau');
    };
    $('#shareBtn').onclick = () => shareMovie(m);

    loadYT().then(() => {
      if (!$('#ytp')) return; // đã rời trang
      player = new YT.Player('ytp', {
        videoId: id,
        host: 'https://www.youtube-nocookie.com',
        playerVars: { start: Math.floor(start), rel: 0, playsinline: 1, modestbranding: 1, iv_load_policy: 3, hl: 'vi', cc_lang_pref: 'vi' },
        events: {
          onReady: (e) => {
            player.__id = id;
            if (tv.on) tv.enterPlayer(m, true);
            const d = e.target.getDuration();
            if (d) { saveDurOnly(id, d); const md = $('#metaDur'); if (md && !m.dur) md.textContent = '· ' + fmtDur(d) + md.textContent; }
          },
          onStateChange: (e) => {
            const t = e.target.getCurrentTime(), d = e.target.getDuration();
            tv.state(e.data);
            if (e.data === YT.PlayerState.PLAYING) {
              setTimeout(() => { const n = $('#resumeNote'); if (n) n.hidden = true; }, 4000);
              if (!tick) tick = setInterval(() => { try { const tt = player.getCurrentTime(), dd = player.getDuration(); if (tt > 5) saveProgress(id, tt, dd, false); } catch (err) { /* bỏ qua */ } }, 5000);
            } else { if (tick) { clearInterval(tick); tick = null; } }
            if (e.data === YT.PlayerState.PAUSED && t > 5) saveProgress(id, t, d, false);
            if (e.data === YT.PlayerState.ENDED) {
              saveProgress(id, d, d, true);
              const nx = settings.autoplay && nextMovie(m);
              if (nx) { toast(`Phát tiếp: ${nx.title}`); setTimeout(() => { location.hash = '#/xem/' + nx.id; }, 1500); }
            }
          },
          onError: () => {
            const bad = getBroken(); bad[id] = Date.now(); store.set('broken', bad);
            const p = $('.player');
            if (p) p.insertAdjacentHTML('beforeend', `<div class="empty" style="position:absolute;inset:0;border-radius:0;justify-content:center"><h2 style="margin:0">Video không phát được ở đây</h2><p>Kênh có thể đã tắt nhúng hoặc gỡ video.</p><span style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center"><a class="btn btn--primary" href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener">Xem trên YouTube</a><a class="btn" href="${esc(reportUrl(m, 'Video không phát được khi nhúng'))}" target="_blank" rel="noopener">Báo phim lỗi</a></span></div>`);
          }
        }
      });
    });
    $('#tvPlay').onclick = () => tv.enterPlayer(m, true);
    $('#fromStart').onclick = () => { try { player.seekTo(0, true); player.playVideo(); } catch (e) { /* chưa sẵn sàng */ } $('#resumeNote').hidden = true; };
  }
  function saveDurOnly(id, d) { const ds = getDurations(); if (!ds[id]) { ds[id] = Math.floor(d); store.set('durations', ds); } }

  /* ================= Điều hướng ================= */
  function route() {
    tv.exitPlayer(true);
    stopPlayer();
    const raw = location.hash.replace(/^#/, '') || '/';
    const [path, qs] = raw.split('?');
    const q = new URLSearchParams(qs || '');
    const parts = path.split('/').filter(Boolean).map(decodeURIComponent);
    document.title = 'Minh Đức · Phim lẻ hay';

    const [a, b] = parts;
    if (a !== 'tim') $('#q').value = '';
    document.body.classList.toggle('watching', a === 'xem');
    if (!a) viewHome(q);
    else if (a === 'xem') viewWatch(b);
    else if (a === 'kenh') b ? viewChannel(b) : viewChannels();
    else if (a === 'the-loai') {
      if (!b) viewCategories();
      else { const c = cat(b); viewList(c ? c.name : 'Thể loại', visibleMovies().filter((m) => (m.cats || []).includes(b)).sort(byNewest), '', icon('grid', 22)); }
    }
    else if (a === 'ngon-ngu') {
      const l = lang(b);
      viewList(`Phim ${l.name}`, allMovies().filter((m) => m.lang === b && !(settings.hideShort && m.dur && m.dur < 1200)).sort(byNewest));
    }
    else if (a === 'top') viewList('Top 10 phim lẻ', visibleMovies().sort(byScore).slice(0, 10), '', icon('trend', 22));
    else if (a === 'tim') viewSearch(q);
    else if (a === 'lich-su') viewHistory(q);
    else if (a === 'theo-doi') viewFollow();
    else if (a === 'xem-sau') viewLater();
    else if (a === 'cai-dat') viewSettings();
    else if (a === 'quan-ly') {
      if (q.get('tab') === 'phim' || !window.MDAdmin) viewManage();
      else { app.innerHTML = manageTabs('kenh') + '<div id="adminRoot"></div>'; window.MDAdmin.render($('#adminRoot'), q); }
    }
    else app.innerHTML = emptyBox('Không tìm thấy trang', 'Trang bạn tìm không có.', '<a class="btn btn--primary" href="#/">Về trang chủ</a>');

    // đánh dấu mục đang mở
    const cur = '#/' + (a || '');
    $$('.menu a, .util a, .tabbar a').forEach((el) => {
      const href = el.getAttribute('href');
      const on = a === 'ngon-ngu' ? href === '#/ngon-ngu/' + b : (href === '#/' ? !a : href === cur || href === '#/' + a);
      el.classList.toggle('active', on);
      if (on) el.setAttribute('aria-current', 'page'); else el.removeAttribute('aria-current');
    });
    decorateIcons(app);
    window.scrollTo(0, 0);
    tv.afterRoute(a);
  }

  /* ================= Giao diện TV: điều khiển bằng remote =================
   * Tự bật trong app Minh Đức cho Fire TV / Android TV (chuỗi nhận dạng "MinhDucTV"),
   * trình duyệt Silk trên Fire TV (AFT), hoặc khi bật trong Cài đặt. */
  const tv = {
    on: false, fs: false, hideTimer: null, movie: null,
    detect: () => /MinhDucTV|AFT[A-Z]|Android TV|GoogleTV|BRAVIA|SmartTV|Tizen|Web0S/i.test(navigator.userAgent),
    apply() {
      tv.on = settings.tv === undefined ? tv.detect() : !!settings.tv;
      document.body.classList.toggle('tv', tv.on);
      if (tv.on) document.body.classList.add('large');
      else document.body.classList.toggle('large', !!settings.large);
    },
    focusables(root = document) {
      return $$('a[href], button:not([disabled]), input:not([type=hidden]):not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])', root)
        .filter((el) => { if (el.closest('[hidden], .tabbar, .skip')) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden'; });
    },
    afterRoute(a) {
      if (!tv.on) return;
      setTimeout(() => {
        const first = (a === 'xem' && $('#tvPlay')) || $('#app .card') || tv.focusables(app)[0];
        if (first) { first.focus({ preventScroll: true }); window.scrollTo(0, 0); }
      }, 60);
    },
    move(dir) {
      const cur = document.activeElement && document.activeElement !== document.body ? document.activeElement : null;
      const list = tv.focusables();
      if (!cur) { const f = $('#app .card') || list[0]; if (f) f.focus(); return; }
      const c = cur.getBoundingClientRect(); const cx = c.left + c.width / 2, cy = c.top + c.height / 2;
      let best = null, bestScore = Infinity;
      for (const el of list) {
        if (el === cur || cur.contains(el) || el.contains(cur)) continue;
        const r = el.getBoundingClientRect(); const x = r.left + r.width / 2, y = r.top + r.height / 2;
        let main, side;
        if (dir === 'down') { if (r.top < c.bottom - 4) continue; main = r.top - c.bottom; side = Math.abs(x - cx); }
        else if (dir === 'up') { if (r.bottom > c.top + 4) continue; main = c.top - r.bottom; side = Math.abs(x - cx); }
        else if (dir === 'right') { if (r.left < c.right - 4) continue; main = r.left - c.right; side = Math.abs(y - cy); }
        else { if (r.right > c.left + 4) continue; main = c.left - r.right; side = Math.abs(y - cy); }
        const score = Math.max(0, main) + side * (dir === 'up' || dir === 'down' ? 0.6 : 2.5);
        if (score < bestScore) { bestScore = score; best = el; }
      }
      if (best) {
        best.focus({ preventScroll: true });
        best.scrollIntoView({ block: 'center', inline: 'nearest' });
      } else if (dir === 'up') window.scrollTo(0, 0);
    },
    /* ---- Trình phát toàn màn hình ---- */
    enterPlayer(m, play) {
      const p = $('.player'); if (!p) return;
      tv.movie = m || tv.movie; tv.fs = true;
      p.classList.add('tv-fs'); document.body.classList.add('tv-playing');
      if (!$('#tvBar')) p.insertAdjacentHTML('beforeend', `<div class="tvbar" id="tvBar"><div class="tvbar__title">${esc((tv.movie || {}).title || '')}</div><div class="tvbar__line"><span id="tvState">${playIcon(22, 'var(--text)')}</span><span id="tvTime">0:00</span><span class="tvbar__track"><span id="tvProg"></span></span><span id="tvDur">0:00</span></div><div class="tvbar__hint">OK: phát / dừng · ◀ ▶: tua 10 giây · ▲ ▼: tua 1 phút · Back: thoát</div></div>`);
      if (document.activeElement) document.activeElement.blur();
      if (play && player && player.playVideo) { try { player.playVideo(); } catch (e) { /* chưa sẵn sàng */ } }
      tv.showBar();
      clearInterval(tv.timeTimer); tv.timeTimer = setInterval(tv.paintTime, 1000);
    },
    exitPlayer(silent) {
      if (!tv.fs) return false;
      tv.fs = false; clearInterval(tv.timeTimer);
      const p = $('.player'); if (p) p.classList.remove('tv-fs');
      document.body.classList.remove('tv-playing');
      if (!silent) { try { player && player.pauseVideo(); } catch (e) { /* bỏ qua */ } const b = $('#tvPlay'); if (b) b.focus(); }
      return true;
    },
    showBar() {
      const bar = $('#tvBar'); if (!bar) return;
      bar.classList.add('show'); tv.paintTime();
      clearTimeout(tv.hideTimer); tv.hideTimer = setTimeout(() => bar.classList.remove('show'), 4000);
    },
    paintTime() {
      if (!player || !player.getCurrentTime) return;
      try {
        const t = player.getCurrentTime(), d = player.getDuration() || 0;
        const tt = $('#tvTime'), dd = $('#tvDur'), pr = $('#tvProg');
        if (tt) tt.textContent = fmtClock(t); if (dd) dd.textContent = fmtClock(d); if (pr) pr.style.width = (d ? (t / d) * 100 : 0) + '%';
      } catch (e) { /* bỏ qua */ }
    },
    state(s) {
      const el = $('#tvState'); if (!el || !window.YT) return;
      el.innerHTML = s === YT.PlayerState.PLAYING ? '<svg class="ico" width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3v14H7zM14 5h3v14h-3z" fill="var(--text)"/></svg>' : playIcon(22, 'var(--text)');
      if (s !== YT.PlayerState.PLAYING) tv.showBar();
    },
    seek(sec) {
      try { const d = player.getDuration(); const t = Math.max(0, Math.min(d - 2, player.getCurrentTime() + sec)); player.seekTo(t, true); } catch (e) { /* bỏ qua */ }
      tv.showBar(); setTimeout(tv.paintTime, 300);
    },
    toggle() {
      try { if (player.getPlayerState() === YT.PlayerState.PLAYING) player.pauseVideo(); else player.playVideo(); } catch (e) { /* bỏ qua */ }
      tv.showBar();
    },
    // Gọi từ app Android khi app vào nền: lưu vị trí đang xem
    saveNow() {
      try { if (player && player.__id) { const t = player.getCurrentTime(), d = player.getDuration(); if (t > 5) saveProgress(player.__id, t, d, false); } } catch (e) { /* bỏ qua */ }
    },
    // Gọi từ app Android khi bấm nút Back: trả về true nếu trang tự xử lý
    back() {
      if (tv.exitPlayer()) return true;
      if (location.hash && location.hash !== '#/' && location.hash !== '#') { history.back(); return true; }
      return false;
    },
    key(k) {
      if (tv.fs) {
        if (k === 'Enter' || k === ' ' || k === 'MediaPlayPause' || k === 'MediaPlay' || k === 'MediaPause') tv.toggle();
        else if (k === 'ArrowLeft') tv.seek(-10);
        else if (k === 'ArrowRight') tv.seek(10);
        else if (k === 'ArrowUp' || k === 'MediaFastForward') tv.seek(k === 'ArrowUp' ? 60 : 30);
        else if (k === 'ArrowDown' || k === 'MediaRewind') tv.seek(k === 'ArrowDown' ? -60 : -30);
        else if (k === 'Escape' || k === 'GoBack' || k === 'BrowserBack' || k === 'Backspace') tv.exitPlayer();
        else return false;
        return true;
      }
      const map = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
      const ae = document.activeElement;
      const typing = ae && (ae.tagName === 'TEXTAREA' || (ae.tagName === 'INPUT' && !/checkbox|radio|range|color|file/.test(ae.type)));
      if (map[k]) {
        if (typing && (k === 'ArrowLeft' || k === 'ArrowRight')) return false;
        if (ae && ae.tagName === 'SELECT' && (k === 'ArrowUp' || k === 'ArrowDown')) return false;
        tv.move(map[k]); return true;
      }
      if (k === 'Enter' && ae && ae.tagName === 'INPUT' && /checkbox|radio/.test(ae.type)) { ae.click(); return true; }
      if ((k === 'MediaPlayPause' || k === 'MediaPlay') && $('#tvPlay')) { tv.enterPlayer(null, true); return true; }
      if ((k === 'Escape' || k === 'GoBack' || k === 'BrowserBack') && !typing) return tv.back();
      return false;
    }
  };
  window.MDTV = tv;
  document.addEventListener('keydown', (e) => {
    if (!tv.on && !tv.fs) return;
    if (tv.key(e.key)) { e.preventDefault(); e.stopPropagation(); }
  }, true);

  /* ================= Dùng chung với trang quản trị (js/admin.js) ================= */
  window.MDApp = { mergeAuto, $, $$, esc, norm, icon, toast, store, MD, BASE_CHANNELS, refreshChannels, allMovies, rawHistory, lang, avatar, download, readJson, route, CFG,
    rerender: () => route() };

  /* ================= Khởi động ================= */
  document.body.classList.toggle('large', !!settings.large);
  applyLook();
  tv.apply();
  $('#year').textContent = new Date().getFullYear();
  decorateIcons();
  $('#searchForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const v = $('#q').value.trim();
    location.hash = '#/tim?q=' + encodeURIComponent(v);
    $('#q').blur();
  });
  window.addEventListener('hashchange', route);
  if (sync.enabled()) sync.load().catch(() => { /* không tải được Firebase */ });
  window.addEventListener('pagehide', stopPlayer);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && sync.user && Date.now() - (sync.last || 0) > 60000) sync.pull(true);
    if (document.visibilityState === 'hidden' && player && player.__id) {
      try { const t = player.getCurrentTime(), d = player.getDuration(); if (t > 5) saveProgress(player.__id, t, d, false); } catch (e) { /* bỏ qua */ }
    }
  });
  route();
})();
