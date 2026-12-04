/* Danh sách kênh của Minh Đức — dùng cho trang web và cho công cụ tự lấy phim.
 *
 * Cách sửa nhanh: vào trang "Quản lý phim" → mục Kênh → thêm/xóa kênh → bấm
 * "Tải file channels.js", rồi thay file này trong repo.
 *
 * Mỗi kênh:
 *   id        mã ngắn, không dấu (vd. "mim2movies")
 *   name      tên hiển thị; short: 2 ký tự trên ảnh đại diện; color: màu ảnh đại diện
 *   url       trang kênh trên YouTube; about: giới thiệu ngắn; official: kênh chính hãng
 *   handle    địa chỉ @ trên YouTube (nếu biết) — hoặc channelId (mã UC…) — hoặc find (tên để tìm)
 *   group     loại kênh: phim-le | review | quoc-te
 *   enabled   false = tắt (ẩn khỏi trang, công cụ không lấy phim); note: ghi chú quản trị
 *   avatarCustom  ảnh tự tải lên (ưu tiên hơn ảnh YouTube)
 *   channelId, avatar, lastVideo, checkedAt, missing  do công cụ tự lấy phim điền
 *   lang      ngôn ngữ mặc định: thuyet-minh | vietsub | long-tieng | phu-de-en
 *   cats      thể loại mặc định khi không đoán được từ tiêu đề
 *   minMinutes / maxMinutes / maxPerChannel   (không bắt buộc) bộ lọc riêng của kênh
 */
window.MD_CHANNELS = [
  {"id": "mim2movies", "name": "MIM2Movies", "short": "M2", "color": "#B4232A", "url": "https://www.youtube.com/@mim2movies", "about": "Phim lẻ hành động Mỹ, đặc nhiệm, bắn tỉa, chiến tranh. Thuyết minh tiếng Việt.", "official": false, "handle": "@mim2movies", "lang": "thuyet-minh", "cats": ["hanh-dong"], "group": "phim-le", "enabled": true},
  {"id": "public-media", "name": "Public Media", "short": "PM", "color": "#2F4F8F", "url": "https://www.youtube.com/results?search_query=Public+Media+Phim+H%C3%A0nh+%C4%90%E1%BB%99ng+M%E1%BB%B9", "about": "Phim hành động Mỹ chiếu rạp, điệp viên, giải cứu con tin, sinh tồn. Thuyết minh.", "official": false, "find": "Public Media phim hành động", "lang": "thuyet-minh", "cats": ["hanh-dong"], "group": "phim-le", "enabled": true},
  {"id": "kk-studio", "name": "KK STUDIO - Phim Lẻ Hay", "short": "KK", "color": "#6B3FA0", "url": "https://www.youtube.com/results?search_query=KK+STUDIO+phim+l%E1%BA%BB+h%C3%A0nh+%C4%91%E1%BB%99ng+thuy%E1%BA%BFt+minh", "about": "Phim lẻ chiếu rạp thuyết minh: hành động, chiến thuật, hình sự, võ thuật.", "official": false, "find": "KK STUDIO - Phim Lẻ Hay", "lang": "thuyet-minh", "cats": ["hanh-dong"], "group": "phim-le", "enabled": true},
  {"id": "asia-movie", "name": "ASIA MOVIE", "short": "AM", "color": "#1F7A5C", "url": "https://www.youtube.com/results?search_query=Phim+%C4%90i%E1%BB%87n+%E1%BA%A2nh+Thuy%E1%BA%BFt+Minh+Vi%E1%BB%87t+Nam+ASIA+MOVIE", "about": "Phim khoa học viễn tưởng, quái vật khổng lồ, thảm họa. Thuyết minh / lồng tiếng.", "official": false, "find": "Phim Điện Ảnh Thuyết Minh Việt Nam ASIA MOVIE", "lang": "thuyet-minh", "cats": ["vien-tuong"], "group": "phim-le", "enabled": true},
  {"id": "iqiyi", "name": "iQIYI Movie Vietnam", "short": "iQ", "color": "#14A34A", "url": "https://www.youtube.com/@iQIYIMovieVietnam", "about": "Kênh chính hãng: phim điện ảnh mạng, lính đánh thuê, bắn tỉa, chống khủng bố, viễn tưởng. HD ổn định.", "official": true, "handle": "@iQIYIMovieVietnam", "lang": "vietsub", "cats": ["hanh-dong"], "group": "phim-le", "enabled": true},
  {"id": "youku", "name": "Youku Movie Vietnam", "short": "YK", "color": "#1D6FD1", "url": "https://www.youtube.com/results?search_query=Youku+Movie+Vietnam", "about": "Kênh chính hãng: hành động hiện đại, chiến tranh, chống khủng bố, viễn tưởng. Vietsub & thuyết minh.", "official": true, "find": "Youku Movie Vietnam", "lang": "vietsub", "cats": ["hanh-dong"], "group": "phim-le", "enabled": true},
  {"id": "wetv", "name": "Tencent / WeTV Vietnam", "short": "We", "color": "#D9692B", "url": "https://www.youtube.com/results?search_query=WeTV+Vietnam+phim+l%E1%BA%BB", "about": "Kênh chính hãng: hành động quân sự, lính đặc công, giải cứu, viễn tưởng. Vietsub chuẩn.", "official": true, "find": "WeTV Vietnam phim lẻ", "lang": "vietsub", "cats": ["hanh-dong"], "group": "phim-le", "enabled": true},
  {"id": "action-movie", "name": "ACTION MOVIE", "short": "AC", "color": "#8F2F2F", "url": "https://www.youtube.com/results?search_query=ACTION+MOVIE+phim+l%E1%BA%BB+h%C3%A0nh+%C4%91%E1%BB%99ng+thuy%E1%BA%BFt+minh", "about": "Tổng hợp phim lẻ đột kích, đặc nhiệm, chống khủng bố, bắn súng. Thuyết minh / lồng tiếng.", "official": false, "find": "ACTION MOVIE phim lẻ hành động thuyết minh", "lang": "thuyet-minh", "cats": ["hanh-dong"], "group": "phim-le", "enabled": true},
  {"id": "quoc-te", "name": "Kênh quốc tế (V Movies, FilmIsNow, The Asylum)", "short": "EN", "color": "#4A4F63", "url": "https://www.youtube.com/@V_Movies", "about": "Phim bản quyền tiếng Anh. Bật phụ đề CC → Dịch tự động → Tiếng Việt để xem.", "official": true, "handle": "@V_Movies", "lang": "phu-de-en", "cats": ["hanh-dong"], "group": "quoc-te", "enabled": true},
  {"id": "review", "name": "Review & tóm tắt bom tấn", "short": "RV", "color": "#5A2340", "url": "https://www.youtube.com/results?search_query=Cu%E1%BB%93ng+Phim+Review", "about": "Cuồng Phim, Phê Phim, W2W Movie, Gấu Review… tóm tắt bom tấn Hollywood 15–30 phút.", "official": false, "find": "Cuồng Phim Review", "lang": "thuyet-minh", "cats": ["review"], "minMinutes": 10, "maxMinutes": 45, "maxPerChannel": 40, "group": "review", "enabled": true}
];
