/* Kho phim chung của Minh Đức — ai vào trang cũng thấy.
 *
 * Cách thêm phim nhanh: mở trang "Quản lý phim" (#/quan-ly), dán link YouTube,
 * điền thông tin rồi bấm "Tải file movies.js". Thay file này bằng file vừa tải
 * và đưa lên GitHub là xong.
 *
 * Mỗi phim:
 *   id       mã video YouTube (11 ký tự, phần sau "watch?v=")
 *   title    tên phim tiếng Việt
 *   original tên gốc + năm (không bắt buộc)
 *   channel  id kênh trong js/data.js (vd: "mim2movies", "iqiyi")
 *   cats     danh sách id thể loại (vd: ["hanh-dong", "chien-tranh"])
 *   lang     "thuyet-minh" | "vietsub" | "long-tieng" | "phu-de-en"
 *   score    điểm 0–5 (không bắt buộc)
 *   desc     mô tả ngắn (không bắt buộc)
 *   added    ngày thêm, dạng "2026-12-04"
 *
 * Ví dụ:
 * { id: "dQw4w9WgXcQ", title: "Tên phim", channel: "mim2movies",
 *   cats: ["hanh-dong"], lang: "thuyet-minh", score: 4.5, added: "2026-12-04" },
 */
window.MD_MOVIES = [
];
