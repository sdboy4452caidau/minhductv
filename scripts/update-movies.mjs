// Cập nhật kho phim Minh Đức từ các kênh YouTube.
// Chạy: YT_API_KEY=... node scripts/update-movies.mjs
// - Lấy video mới trong danh sách tải lên của từng kênh (data/sources.json)
// - Chỉ giữ video công khai, cho phép nhúng, đủ dài
// - Đoán ngôn ngữ và thể loại từ tiêu đề
// - Kiểm tra lại phim cũ, bỏ phim đã bị gỡ hoặc tắt nhúng
// - Ghi js/movies.js (giữ nguyên phim thêm tay)
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const KEY = process.env.YT_API_KEY;
const API = 'https://www.googleapis.com/youtube/v3/';
const MAX_AUTO = 800;
if (!KEY) { console.error('Thiếu YT_API_KEY'); process.exit(1); }

const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/sources.json'), 'utf8'));
// Danh sách kênh dùng chung với trang web (js/channels.js)
{
  const ctx = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'js/channels.js'), 'utf8'), ctx);
  cfg.sources = (ctx.window.MD_CHANNELS || [])
    .filter((c) => c.handle || c.channelId || c.find)
    .map((c) => ({ ...c, channel: c.id }));
}
const idsFile = path.join(ROOT, 'data/channel-ids.json');
const channelIds = fs.existsSync(idsFile) ? JSON.parse(fs.readFileSync(idsFile, 'utf8')) : {};
let quota = 0;

async function yt(endpoint, params, cost = 1) {
  quota += cost;
  const url = API + endpoint + '?' + new URLSearchParams({ ...params, key: KEY });
  const r = await fetch(url);
  const d = await r.json();
  if (!r.ok) throw new Error(`${endpoint}: ${d.error?.message || r.status}`);
  return d;
}

function loadMovies() {
  const code = fs.readFileSync(path.join(ROOT, 'js/movies.js'), 'utf8');
  const ctx = { window: {} };
  vm.runInNewContext(code, ctx);
  return Array.isArray(ctx.window.MD_MOVIES) ? ctx.window.MD_MOVIES : [];
}

const iso = (s) => { const m = /P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/.exec(s || '') || []; return (+m[1] || 0) * 86400 + (+m[2] || 0) * 3600 + (+m[3] || 0) * 60 + (+m[4] || 0); };
const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd');

function guessLang(title, fallback) {
  const t = norm(title);
  if (/long tieng/.test(t)) return 'long-tieng';
  if (/thuyet minh|\btm\b/.test(t)) return 'thuyet-minh';
  if (/vietsub|phu de|\bpd\b|\bsub\b/.test(t)) return 'vietsub';
  return fallback;
}
const CAT_WORDS = {
  'dac-nhiem': /dac nhiem|dac cong|biet kich|swat|dot kich|linh danh thue|giai cuu|con tin/,
  'chien-tranh': /chien tranh|chien truong|chien dich|\bwar\b|the chien|quan doi|tran chien/,
  'vien-tuong': /vien tuong|sci-?fi|tuong lai|nguoi may|robot|ngoai hanh tinh|vu tru|du hanh/,
  'quai-vat': /quai vat|quai thu|tham hoa|ca map|khung long|ran khong lo|ca sau|dong dat|song than/,
  'vo-thuat': /vo thuat|kung ?fu|cao thu|vo lam|quyen|chuong mon/,
  'hinh-su': /hinh su|canh sat|toi pham|tham tu|pha an|ma tuy|xa hoi den/,
  'ban-tia': /ban tia|sniper|xa thu/,
  'sinh-ton': /sinh ton|survival|thoat hiem|mac ket/,
  'hanh-dong': /hanh dong|action|dien rong|bao thu|sat thu/
};
function guessCats(title, fallback) {
  const t = norm(title);
  const cats = Object.keys(CAT_WORDS).filter((k) => CAT_WORDS[k].test(t));
  return cats.length ? cats : fallback;
}
function cleanTitle(raw) {
  let t = String(raw || '');
  t = t.replace(/[【\[(（][^】\])）]*[】\])）]/g, ' ');            // bỏ các cụm trong ngoặc
  t = t.split(/\s[|│｜]\s|\s\|\s?|\s-\s(?=.*(phim|full|thuyết|vietsub|hd))/i)[0];
  t = t.replace(/\b(phim lẻ|phim le|phim hành động|phim hay|full ?hd|full|thuyết minh|vietsub|lồng tiếng|trọn bộ|hd|4k|1080p|2024|2025|2026)\b/gi, ' ');
  t = t.replace(/[#|:\-–,]+\s*$/g, '').replace(/^\s*[#|:\-–,]+/g, '').replace(/\s{2,}/g, ' ').trim();
  return t.length >= 3 ? t : String(raw).trim();
}

async function resolveChannel(src) {
  const key = src.channelId || src.handle || src.find;
  if (channelIds[key]) return channelIds[key];
  let id = null, title = '';
  if (src.channelId) {
    const d = await yt('channels', { part: 'id,snippet', id: src.channelId });
    id = d.items?.[0]?.id; title = d.items?.[0]?.snippet?.title;
  } else if (src.handle) {
    const d = await yt('channels', { part: 'id,snippet', forHandle: src.handle });
    id = d.items?.[0]?.id; title = d.items?.[0]?.snippet?.title;
  } else {
    const d = await yt('search', { part: 'snippet', type: 'channel', q: src.find, maxResults: 1, regionCode: 'VN' }, 100);
    id = d.items?.[0]?.snippet?.channelId; title = d.items?.[0]?.snippet?.title;
  }
  if (id) { channelIds[key] = { id, title }; console.log(`Kênh ${key} → ${title} (${id})`); }
  return channelIds[key] || null;
}

async function uploadsOf(channelId, max) {
  const d = await yt('channels', { part: 'contentDetails', id: channelId });
  const pl = d.items?.[0]?.contentDetails?.relatedPlaylists?.uploads;
  if (!pl) return [];
  const ids = []; let page;
  while (ids.length < max) {
    const r = await yt('playlistItems', { part: 'contentDetails', playlistId: pl, maxResults: 50, ...(page ? { pageToken: page } : {}) });
    (r.items || []).forEach((it) => ids.push(it.contentDetails.videoId));
    page = r.nextPageToken; if (!page) break;
  }
  return ids.slice(0, max);
}

async function details(ids) {
  const out = new Map();
  for (let i = 0; i < ids.length; i += 50) {
    const d = await yt('videos', { part: 'snippet,contentDetails,status,statistics', id: ids.slice(i, i + 50).join(','), maxResults: 50 });
    (d.items || []).forEach((v) => out.set(v.id, v));
  }
  return out;
}
const playable = (v) => v && v.status?.privacyStatus === 'public' && v.status?.embeddable !== false && v.snippet?.liveBroadcastContent === 'none' && v.status?.uploadStatus === 'processed';

async function main() {
  const existing = loadMovies();
  const manual = existing.filter((m) => !m.auto);
  const live = new Set(cfg.sources.map((x) => x.channel));
  const oldAuto = new Map(existing.filter((m) => m.auto && live.has(m.channel)).map((m) => [m.id, m]));
  const removed = existing.filter((m) => m.auto && !live.has(m.channel)).length;
  if (removed) console.log(`Bỏ ${removed} phim của kênh đã xóa khỏi danh sách`);
  const manualIds = new Set(manual.map((m) => m.id));
  const fresh = new Map();

  for (const src of cfg.sources) {
    try {
      const ch = await resolveChannel(src);
      if (!ch) { console.warn(`Không tìm thấy kênh: ${src.handle || src.find}`); continue; }
      const ids = (await uploadsOf(ch.id, src.maxPerChannel || cfg.maxPerChannel || 100)).filter((id) => !manualIds.has(id));
      const info = await details(ids);
      const minS = (src.minMinutes ?? cfg.minMinutes ?? 60) * 60, maxS = (src.maxMinutes ?? 1e6) * 60;
      let n = 0;
      for (const id of ids) {
        const v = info.get(id); if (!playable(v)) continue;
        const dur = iso(v.contentDetails.duration); if (dur < minS || dur > maxS) continue;
        const t = v.snippet.title; const old = oldAuto.get(id) || {};
        fresh.set(id, {
          id, title: old.titleLocked ? old.title : cleanTitle(t), ytTitle: t, channel: src.channel,
          cats: old.cats && old.catsLocked ? old.cats : guessCats(t, src.cats || []),
          lang: guessLang(t, src.lang || 'thuyet-minh'), duration: dur,
          views: Number(v.statistics?.viewCount || 0), added: v.snippet.publishedAt.slice(0, 10),
          desc: (v.snippet.description || '').split('\n').slice(0, 4).join('\n').slice(0, 400) || undefined,
          auto: true
        });
        n++;
      }
      console.log(`${src.channel}: ${n} phim`);
    } catch (e) { console.warn(`Lỗi nguồn ${src.channel}: ${e.message}`); }
  }

  // Phim tự động cũ không còn trong danh sách mới: kiểm tra lại, giữ nếu còn xem được
  const leftover = [...oldAuto.keys()].filter((id) => !fresh.has(id));
  if (leftover.length) {
    const info = await details(leftover);
    let dropped = 0;
    for (const id of leftover) {
      const v = info.get(id);
      if (playable(v)) fresh.set(id, { ...oldAuto.get(id), views: Number(v.statistics?.viewCount || 0) });
      else dropped++;
    }
    if (dropped) console.log(`Bỏ ${dropped} phim đã bị gỡ hoặc tắt nhúng`);
  }
  // Kiểm tra cả phim thêm tay; chỉ đánh dấu, không xóa
  if (manual.length) {
    const info = await details(manual.map((m) => m.id));
    manual.forEach((m) => { if (!playable(info.get(m.id))) { m.broken = true; console.warn(`Phim thêm tay không xem được: ${m.title} (${m.id})`); } else delete m.broken; });
  }

  const auto = [...fresh.values()].sort((a, b) => b.added.localeCompare(a.added)).slice(0, MAX_AUTO);
  const all = [...manual, ...auto].map((m) => JSON.parse(JSON.stringify(m)));
  const header = fs.readFileSync(path.join(ROOT, 'js/movies.js'), 'utf8').split('window.MD_MOVIES')[0];
  const body = all.map((m) => '  ' + JSON.stringify(m)).join(',\n');
  fs.writeFileSync(path.join(ROOT, 'js/movies.js'), `${header}window.MD_MOVIES = [\n${body}\n];\n`);
  fs.writeFileSync(idsFile, JSON.stringify(channelIds, null, 2) + '\n');
  console.log(`Xong: ${manual.length} phim thêm tay + ${auto.length} phim tự động. Quota dùng ≈ ${quota} đơn vị.`);
}

main().catch((e) => { console.error(e); process.exit(1); });
