/* Minh Đức — giao diện sáng, màn chào khi mở app và hiệu ứng rơi theo mùa.
 * Chạy ngay sau thẻ <body> để không bị chớp nền tối và để màn chào hiện tức thì.
 * Mùa: xuân (hoa đào), hạ (hoa phượng), thu (lá vàng), đông (tuyết). */
(function () {
  var SEASONS = {
    xuan: { name: 'Mùa xuân', greet: 'Xuân sang, phim mới khai màn', colors: ['#F9A8C4', '#F48FB1', '#FFC9DA'], shape: 'petal', n: 16 },
    ha: { name: 'Mùa hè', greet: 'Hè rực đỏ, phim cháy màn hình', colors: ['#E8322B', '#FF5A3C', '#C81E1E'], shape: 'petal', n: 16 },
    thu: { name: 'Mùa thu', greet: 'Thu dịu dàng, nhâm nhi phim hay', colors: ['#E8A13A', '#D9731A', '#B5531B'], shape: 'leaf', n: 14 },
    dong: { name: 'Mùa đông', greet: 'Đông ấm áp bên phim hay', colors: ['#FFFFFF', '#FFFFFF', '#E3EEFF'], shape: 'snow', n: 26 }
  };

  // Mùa theo tháng (giờ Việt Nam không cần chính xác đến ngày)
  function current(pref) {
    if (SEASONS[pref]) return pref;
    var m = new Date().getMonth() + 1;
    return m === 12 || m <= 2 ? 'dong' : m <= 5 ? 'xuan' : m <= 8 ? 'ha' : 'thu';
  }

  var layer = null, lastPref = null;
  function apply(pref) {
    pref = pref || 'auto';
    var key = current(pref);
    document.body.setAttribute('data-season', key);
    if (pref === lastPref && (layer || pref === 'off')) return key;
    lastPref = pref;
    if (layer) { layer.remove(); layer = null; }
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (pref === 'off' || reduce) return key;
    var s = SEASONS[key];
    var n = window.innerWidth < 700 ? s.n : Math.round(s.n * 1.6);
    layer = document.createElement('div');
    layer.className = 'season';
    layer.setAttribute('aria-hidden', 'true');
    for (var i = 0; i < n; i++) {
      var p = document.createElement('i');
      var snow = s.shape === 'snow';
      var size = snow ? 4 + (i * 7) % 8 : 10 + (i * 5) % 8;
      p.className = 'season__p season__p--' + s.shape + (i % 2 ? ' season__p--b' : '');
      p.style.left = ((i * 37 + 11) % 100) + '%';
      p.style.width = size + 'px';
      p.style.height = (snow ? size : Math.round(size * 0.7)) + 'px';
      p.style.background = s.colors[i % s.colors.length];
      p.style.animationDuration = (snow ? 10 : 9) + (i * 3) % 7 + 's';
      p.style.animationDelay = '-' + ((i * 1.3) % 11).toFixed(1) + 's';
      layer.appendChild(p);
    }
    document.body.appendChild(layer);
    return key;
  }

  function look(settings) {
    var light = !settings || settings.light !== false;
    document.body.classList.toggle('light', light);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', light ? '#FFFFFF' : '#0A0B10');
  }

  // Áp dụng ngay từ cài đặt đã lưu, trước khi app.js tải xong
  var saved = {};
  try { saved = JSON.parse(localStorage.getItem('md_settings') || '{}') || {}; } catch (e) { saved = {}; }
  look(saved);
  var key = current(saved.season);
  document.body.setAttribute('data-season', key);

  // Màn chào: mỗi lần mở app hiện một lần, tắt khi trang đã sẵn sàng (ít nhất 0,9 giây)
  var splash = document.getElementById('splash');
  if (splash) {
    var seen = false;
    try { seen = sessionStorage.getItem('md_splash') === '1'; } catch (e) { /* bỏ qua */ }
    if (seen) splash.remove();
    else {
      var g = splash.querySelector('[data-greet]');
      if (g) g.textContent = SEASONS[key].greet;
      var t0 = Date.now();
      var done = false;
      var close = function () {
        if (done) return;
        done = true;
        setTimeout(function () {
          splash.classList.add('splash--out');
          setTimeout(function () { splash.remove(); }, 450);
          try { sessionStorage.setItem('md_splash', '1'); } catch (e) { /* bỏ qua */ }
        }, Math.max(0, 900 - (Date.now() - t0)));
      };
      if (document.readyState === 'complete') close();
      else window.addEventListener('load', close);
      setTimeout(close, 4000); // mạng chậm vẫn không bị kẹt ở màn chào
    }
  }

  window.MDSeason = { apply: apply, look: look, current: current, info: function (pref) { return SEASONS[current(pref)]; } };
})();
