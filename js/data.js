/* Danh sách kênh, thể loại và ngôn ngữ của Minh Đức.
 * Kênh lấy theo "Danh sách kênh YouTube phim lẻ full".
 * url: trang kênh trên YouTube (khi chưa rõ địa chỉ @ thì dùng trang tìm kiếm). */
window.MD = {
  channels: [
    { id: 'mim2movies', name: 'MIM2Movies', short: 'M2', color: '#B4232A', url: 'https://www.youtube.com/@mim2movies',
      about: 'Phim lẻ hành động Mỹ, đặc nhiệm, bắn tỉa, chiến tranh. Thuyết minh tiếng Việt.', official: false },
    { id: 'public-media', name: 'Public Media', short: 'PM', color: '#2F4F8F', url: 'https://www.youtube.com/results?search_query=Public+Media+Phim+H%C3%A0nh+%C4%90%E1%BB%99ng+M%E1%BB%B9',
      about: 'Phim hành động Mỹ chiếu rạp, điệp viên, giải cứu con tin, sinh tồn. Thuyết minh.', official: false },
    { id: 'kk-studio', name: 'KK STUDIO - Phim Lẻ Hay', short: 'KK', color: '#6B3FA0', url: 'https://www.youtube.com/results?search_query=KK+STUDIO+phim+l%E1%BA%BB+h%C3%A0nh+%C4%91%E1%BB%99ng+thuy%E1%BA%BFt+minh',
      about: 'Phim lẻ chiếu rạp thuyết minh: hành động, chiến thuật, hình sự, võ thuật.', official: false },
    { id: 'asia-movie', name: 'ASIA MOVIE', short: 'AM', color: '#1F7A5C', url: 'https://www.youtube.com/results?search_query=Phim+%C4%90i%E1%BB%87n+%E1%BA%A2nh+Thuy%E1%BA%BFt+Minh+Vi%E1%BB%87t+Nam+ASIA+MOVIE',
      about: 'Phim khoa học viễn tưởng, quái vật khổng lồ, thảm họa. Thuyết minh / lồng tiếng.', official: false },
    { id: 'iqiyi', name: 'iQIYI Movie Vietnam', short: 'iQ', color: '#14A34A', url: 'https://www.youtube.com/@iQIYIMovieVietnam',
      about: 'Kênh chính hãng: phim điện ảnh mạng, lính đánh thuê, bắn tỉa, chống khủng bố, viễn tưởng. HD ổn định.', official: true },
    { id: 'youku', name: 'Youku Movie Vietnam', short: 'YK', color: '#1D6FD1', url: 'https://www.youtube.com/results?search_query=Youku+Movie+Vietnam',
      about: 'Kênh chính hãng: hành động hiện đại, chiến tranh, chống khủng bố, viễn tưởng. Vietsub & thuyết minh.', official: true },
    { id: 'wetv', name: 'Tencent / WeTV Vietnam', short: 'We', color: '#D9692B', url: 'https://www.youtube.com/results?search_query=WeTV+Vietnam+phim+l%E1%BA%BB',
      about: 'Kênh chính hãng: hành động quân sự, lính đặc công, giải cứu, viễn tưởng. Vietsub chuẩn.', official: true },
    { id: 'action-movie', name: 'ACTION MOVIE', short: 'AC', color: '#8F2F2F', url: 'https://www.youtube.com/results?search_query=ACTION+MOVIE+phim+l%E1%BA%BB+h%C3%A0nh+%C4%91%E1%BB%99ng+thuy%E1%BA%BFt+minh',
      about: 'Tổng hợp phim lẻ đột kích, đặc nhiệm, chống khủng bố, bắn súng. Thuyết minh / lồng tiếng.', official: false },
    { id: 'quoc-te', name: 'Kênh quốc tế (V Movies, FilmIsNow, The Asylum)', short: 'EN', color: '#4A4F63', url: 'https://www.youtube.com/@V_Movies',
      about: 'Phim bản quyền tiếng Anh. Bật phụ đề CC → Dịch tự động → Tiếng Việt để xem.', official: true },
    { id: 'review', name: 'Review & tóm tắt bom tấn', short: 'RV', color: '#5A2340', url: 'https://www.youtube.com/results?search_query=Cu%E1%BB%93ng+Phim+Review',
      about: 'Cuồng Phim, Phê Phim, W2W Movie, Gấu Review… tóm tắt bom tấn Hollywood 15–30 phút.', official: false }
  ],

  categories: [
    { id: 'hanh-dong', name: 'Hành động', color: '#7A2318' },
    { id: 'dac-nhiem', name: 'Đặc nhiệm', color: '#23324A' },
    { id: 'chien-tranh', name: 'Chiến tranh', color: '#3D4A22' },
    { id: 'vien-tuong', name: 'Viễn tưởng', color: '#3A2A5A' },
    { id: 'quai-vat', name: 'Quái vật & Thảm họa', color: '#1F4A44' },
    { id: 'vo-thuat', name: 'Võ thuật', color: '#6A4A12' },
    { id: 'hinh-su', name: 'Hình sự', color: '#33333F' },
    { id: 'ban-tia', name: 'Bắn tỉa', color: '#4A2A1F' },
    { id: 'sinh-ton', name: 'Sinh tồn', color: '#2F3F2A' },
    { id: 'review', name: 'Review bom tấn', color: '#5A2340' }
  ],

  languages: [
    { id: 'thuyet-minh', name: 'Thuyết minh', badge: 'tm' },
    { id: 'vietsub', name: 'Vietsub', badge: 'vs' },
    { id: 'long-tieng', name: 'Lồng tiếng', badge: 'lt' },
    { id: 'phu-de-en', name: 'Phụ đề EN', badge: 'en' }
  ]
};
