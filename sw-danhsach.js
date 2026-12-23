/* ============================================================
 * LƯU SẴN MÃ TRANG TRONG MÁY (service worker, bản 3.32 · mở rộng 3.36)
 * ============================================================
 * Dương báo 16/10/2026: lúc cao điểm trong khu công nghiệp sóng nghẽn, mở trang là trắng / đơ. Tệp này
 * giữ một bản của các trang dưới đây + vài tệp chúng cần ngay trong máy:
 *   - Mở trang: đưa NGAY bản trong máy, đồng thời lấy bản mới trên mạng về cất cho lần sau.
 *   - Chưa có bản trong máy (lần đầu): lấy từ mạng như bình thường.
 * 3.36: thêm trang chủ và hai trang trang chủ hay mở (phân công, quân số) — bấm ô nào là khung trang hiện ngay,
 * số thì đã có sẵn trong gói đầu (goi-dau.js). Tên tệp GIỮ NGUYÊN "sw-danhsach.js": đổi tên là đổi đăng ký đang có
 * trên máy người dùng.
 *
 * GIỚI HẠN CỐ Ý — đừng nới:
 *   - CHỈ đụng đúng các tệp trong TEP. Trang đăng ký, đón, dữ liệu tuyển… đi thẳng ra mạng như chưa có tệp này —
 *     đó là các trang ai cũng mở, không để ai dính bản cũ của trang mình không biết.
 *   - KHÔNG BAO GIỜ đụng lời gọi máy chủ (script.google.com, POST): khác nguồn, nên tự đi qua.
 *   - Không lưu dữ liệu lao động nào: chỉ lưu MÃ trang. Số liệu do trang tự nhớ như trước.
 *
 * HỆ QUẢ PHẢI BIẾT KHI TRIỂN KHAI: tải bản mới lên GitHub xong, người đã cài sẽ thấy bản mới từ LẦN MỞ THỨ
 * HAI (lần đầu vẫn là bản trong máy, bản mới được cất ngầm). Đổi BAN dưới đây khi muốn xoá sạch bản cũ.
 */
// 3.64: thêm vanphong.js + vanphong.css (khung Văn phòng ở trang chủ) — đổi BAN để máy đã cài bỏ bản trang chủ cũ.
// 3.64.1: thêm thanh-menu.js (thanh menu dùng chung trang chủ + các trang riêng).
// 3.65: thêm bang-chung.js (khuôn bảng chung + Chép / Tải Excel); vanphong.js có 🔑 Đổi mật khẩu.
// 3.66: trang chủ + thanh-menu.js + vanphong.js có ô 🔔 Thông báo của tôi. KHÔNG cất trungtam.html / trungtam-cau-hinh.js: đó là tệp của
//       hệ thông báo, để chúng luôn đi thẳng ra mạng (đổi địa chỉ hộp là có hiệu lực ngay).
// 3.66.1: chuông 🔔 có số đỏ ở góc phải thanh (thanh-menu.js + vanphong.css + trangchu.html) — đổi BAN để máy đã cài bỏ bản cũ.
// 3.66.2: thanh menu bỏ nhóm 🔔 Thông báo (thanh-menu.js) — đổi BAN.
// 3.68: 🏭 Nhà máy · thêm / sửa / khoá người · 📇 Đội của tôi · 🤝 CTV của tôi (vanphong.js + vanphong.css + thanh-menu.js + trangchu.html,
//       goi-may-chu.js thêm ct_ds vào cú chỉ đọc) — đổi BAN để máy đã cài bỏ bản cũ.
// 3.69: thanh-menu.js thêm việc 💬 Phản hồi công nhân (sang noibo.html của hệ công–lương — tệp đó KHÔNG cất) — đổi BAN.
// 3.70: 🏭 Nhà máy đang tuyển hiện người phụ trách + SĐT (vanphong.js + vanphong.css, goi-may-chu.js thêm lien_he_nha_may) — đổi BAN.
// 3.70.1: quanso.html ghi "đã bỏ tích ở báo cáo …" cho người ở mục Mới không còn tích sẵn — đổi BAN.
// 3.71: quanso.html — mục Mới có ✕ Không vào làm / 🚪 Nghỉ việc — đổi BAN.
// 3.72: quanso.html — khối 🔢 bắt ghi tên người nghỉ, gõ tên trùng người có tên thì nhắc + nút chuyển — đổi BAN.
// 3.74: quanso.html — ngày quên báo bị khoá, dải vàng khi ở ngày đã qua, hỏi lại khi gửi ngày đã qua — đổi BAN.
// 3.76: phancong.html — nút "✅ Chốt phân công", không gửi tin Zalo thì báo thường (không đỏ) — đổi BAN.
// 3.78: quanso.html — đổi ca: ô tìm hiện người ở ca khác để tích nhận, người ca kia đã nhận khoá "Sang ca khác" — đổi BAN.
// 3.81: danhsach.html — bấm Gửi rồi thoát: cất lượt gửi + tự hỏi lại bằng mã lượt, đối chiếu dấu với máy chủ; goi-may-chu.js giữ
//       kết nối cú ghi (keepalive) — đổi BAN để máy đã cài bỏ bản cũ.
// 3.82: quanso.html — khối 🔢 gõ tên người còn ở khối 📋 / mục Mới thì nhắc + nút chuyển một chạm (sổ biết người đó nghỉ) — đổi BAN.
// 3.82.1: quanso.html — câu nhắc / báo lỗi viết lại dễ hiểu — đổi BAN.
// 3.83: thanh-menu.js thêm việc 🩹 Sửa tình trạng đi làm (quản trị), goi-may-chu.js thêm qt_ll_tra vào cú chỉ đọc — đổi BAN.
// 3.84: quanso.html — mở nháp / đính chính mà có đề nghị nghỉ chưa trả lời thì được hỏi trước khi gửi — đổi BAN.
// 3.85: quanso.html — dòng ô 🔢 chắc là người đang có tên thì bị chặn, bảng duyệt có nút 👉 chuyển sang chạm tên — đổi BAN.
var BAN = 'ds-3.85.0';
var TEP = ['danhsach.html', 'trangchu.html', 'phancong.html', 'quanso.html',
           'cau-hinh.js', 'goi-may-chu.js', 'goi-dau.js', 'ngoai-zalo.js', 'vanphong.js', 'vanphong.css', 'thanh-menu.js',
           'bang-chung.js',
           'app-danhsach.webmanifest', 'icon-ds-192.png', 'icon-ds-512.png',
           'app-trangchu.webmanifest', 'icon-tc-192.png', 'icon-tc-512.png'];
// Trang được giữ sẵn — tệp dùng chung chỉ đưa bản trong máy khi chính các trang này xin.
var TRANG_GIU = ['danhsach.html', 'trangchu.html', 'phancong.html', 'quanso.html'];

function tenTep(url) { return url.pathname.split('/').pop(); }

self.addEventListener('install', function (e) {
  // Từng tệp một: thiếu một tệp trên GitHub (quên tải lên) thì các tệp kia vẫn được cất.
  e.waitUntil(caches.open(BAN).then(function (c) {
    return Promise.all(TEP.map(function (t) { return c.add(t).catch(function () {}); }));
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ds) {
    return Promise.all(ds.filter(function (k) { return k.indexOf('ds-') === 0 && k !== BAN; })
                         .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

/** Trang xin tệp này có phải một trong các trang được giữ sẵn không (bỏ ?… và #…). */
function tuTrangGiu(referrer) {
  var m = /\/([^\/?#]*)(\?|#|$)/.exec(String(referrer || '').replace(/^[a-z]+:\/\/[^\/]+/i, ''));
  return !!m && TRANG_GIU.indexOf(m[1]) >= 0;
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  var ten = tenTep(url);
  if (TEP.indexOf(ten) < 0) return;            // không phải tệp của mình → để trình duyệt tự lo
  // cau-hinh.js · goi-may-chu.js · goi-dau.js · ngoai-zalo.js là tệp DÙNG CHUNG với trang khác: chỉ đưa bản trong
  // máy khi một trang được giữ sẵn xin. Trang đăng ký / đón… xin thì đi thẳng ra mạng như chưa có tệp này.
  var rieng = TRANG_GIU.indexOf(ten) >= 0 || /\.webmanifest$/.test(ten) || /^icon-(ds|tc)-/.test(ten);
  if (!rieng && !tuTrangGiu(req.referrer)) return;

  // Khoá cất = đường dẫn KHÔNG kèm ?…, để danhsach.html?x=1 vẫn dùng chung một bản.
  var khoa = url.origin + url.pathname;
  e.respondWith(caches.open(BAN).then(function (c) {
    return c.match(khoa).then(function (cu) {
      var moi = fetch(req).then(function (r) {
        if (r && r.ok) c.put(khoa, r.clone());
        return r;
      });
      if (cu) {
        e.waitUntil(moi.catch(function () {}));
        return cu;
      }
      return moi;
    });
  }));
});
