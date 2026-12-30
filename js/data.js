/* Thể loại và ngôn ngữ của Minh Đức. Danh sách kênh nằm trong js/channels.js. */
window.MD = {
  channels: window.MD_CHANNELS || [],

  groups: [
    { id: 'phim-le', name: 'Phim lẻ' },
    { id: 'review', name: 'Review' },
    { id: 'quoc-te', name: 'Quốc tế' }
  ],

  categories: [
    { id: 'hanh-dong', name: 'Hành động', color: '#7A2318' },
    { id: 'dac-nhiem', name: 'Đặc nhiệm', color: '#23324A' },
    { id: 'chien-tranh', name: 'Chiến tranh', color: '#3D4A22' },
    { id: 'vien-tuong', name: 'Viễn tưởng', color: '#3A2A5A' },
    { id: 'sieu-anh-hung', name: 'Siêu anh hùng', color: '#5A1E2E' },
    { id: 'quai-vat', name: 'Quái vật & Thảm họa', color: '#1F4A44' },
    { id: 'vo-thuat', name: 'Võ thuật', color: '#6A4A12' },
    { id: 'hinh-su', name: 'Hình sự', color: '#33333F' },
    { id: 'ban-tia', name: 'Bắn tỉa', color: '#4A2A1F' },
    { id: 'sinh-ton', name: 'Sinh tồn', color: '#2F3F2A' },
    { id: 'tam-ly-xa-hoi', name: 'Tâm lý xã hội', color: '#6A2C4D' },
    { id: 'hoat-hinh', name: 'Hoạt hình', color: '#2A6A8F' },
    { id: 'review', name: 'Review bom tấn', color: '#5A2340' }
  ],

  languages: [
    { id: 'thuyet-minh', name: 'Thuyết minh', badge: 'tm' },
    { id: 'vietsub', name: 'Vietsub', badge: 'vs' },
    { id: 'long-tieng', name: 'Lồng tiếng', badge: 'lt' },
    { id: 'phu-de-en', name: 'Phụ đề EN', badge: 'en' }
  ]
};
