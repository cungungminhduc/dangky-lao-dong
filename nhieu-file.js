/**
 * 2.17.0 — 📤 GỬI NHIỀU FILE LƯƠNG MỘT LƯỢT (Dương chốt 15/12/2026, BAN-BAC.md).
 * Kế toán chọn một lúc file lương tháng của nhiều nhà máy → máy đọc từng file, tự nhận nhà máy + tháng theo chữ trong file → xếp bốn mục:
 *   ✅ gửi được ngay · ⚠ cần xem (có lý do, bấm "Tôi đã xem" hoặc mở xem riêng) · ❌ chưa gửi được · 📤 đã gửi.
 * Một nút gửi hết mục ✅, lần lượt từng file (máy chủ ghi có khoá chung, gửi song song chỉ bị báo bận). Không chốt tháng: ✅ Chốt hết vẫn là bước riêng.
 * Dùng lại bộ đọc, màn xem từng file và đường ghi kt_luu_nhap của noibo.html — không có luật tính nào ở đây. Nạp TRƯỚC khối script của noibo.html.
 */
/** dang: '' | 'doc' | 'gui' · mo = id file đang mở xem riêng · xong / tong = tiến độ lượt gửi. */
function nhieuMoi() { return { ds: [], so: 0, dang: '', dangKiem: false, mo: null, hien: null, xong: 0, tong: 0, vuaBo: null }; }
var nhieu = nhieuMoi();
var NHIEU_CHO_BAN = 5000;                                              // máy chủ báo bận (chưa ghi gì) → chờ rồi thử lại, tối đa 2 lần

/** Nút vào màn này: người làm lương, từ 2 công ty có lương trở lên. */
function coNhieu() {
  return lamPhan('luong') && !!trangThai.luoi && trangThai.luoi.cong_ty.filter(function (c) { return !c.chinh_thuc; }).length >= 2;
}
function moNhieu() { hien('mNhieu'); xetNhieu(); veNhieu(); }
function fileNhieu(id) { return nhieu.ds.filter(function (r) { return r.id === id; })[0]; }
function ctNhieu(ma) { return trangThai.luoi.cong_ty.filter(function (c) { return c.ma_ct === ma; })[0]; }
function kyNhieu(r) { var c = ctNhieu(r.ma_ct); return (c && c.ky.filter(function (k) { return k.ky === r.ky; })[0]) || null; }

// ---------------- ĐỌC FILE ----------------
/** Đọc lần lượt, nhả trang vẽ lại giữa hai file. */
function chonNhieuFile(files) {
  var ds = [].slice.call(files || []), luot = nhieu;
  if (!ds.length || nhieu.dang) return;
  if (typeof XLSX === 'undefined') { bao('nhieuBao', 'do', 'Không tải được bộ đọc Excel — kiểm mạng rồi tải lại trang (F5).'); return; }
  nhieu.dang = 'doc';
  (function mot(i) {
    if (luot !== nhieu) return;                                        // đã đăng xuất giữa chừng
    if (i >= ds.length) { nhieu.dang = ''; bao('nhieuBao', '', ''); xetNhieu(); veNhieu(); kiemTuyenNhieu(); return; }
    xetNhieu(); veNhieu();
    bao('nhieuBao', 'cho', '⏳ Đang đọc file ' + (i + 1) + '/' + ds.length + ': ' + e(ds[i].name) + '…');
    var doc1 = new FileReader(), xong = function (wb) {
      if (luot !== nhieu) return;
      themNhieu(wb, ds[i].name);
      setTimeout(function () { mot(i + 1); }, 0);
    };
    doc1.onload = function () {
      var wb = null;
      try { wb = XLSX.read(new Uint8Array(doc1.result), { type: 'array' }); } catch (x) { wb = null; }
      xong(wb);
    };
    doc1.onerror = function () { xong(null); };
    doc1.readAsArrayBuffer(ds[i]);
  })(0);
}
/** Thêm một sổ đã đọc (null = không mở được). Chọn lại file cùng tên, hoặc file thay cho file đang lỗi của đúng nhà máy + tháng → thay bản cũ trong danh sách. */
function themNhieu(wb, ten) {
  var r = { id: ++nhieu.so, ten_file: ten, wb: wb, kq: null, ma_ct: '', ky: '', pb: 0, oSua: [] };
  docNhieu(r);
  nhieu.ds = nhieu.ds.filter(function (x) {
    return x.xong || !(x.ten_file === ten || (x.tt === 'loi' && r.ma_ct && x.ma_ct === r.ma_ct && x.ky === r.ky));
  });
  nhieu.ds.push(r);
  return r;
}
/** Đọc (lại) một sổ: kết quả bộ đọc, nhà máy, tháng. Mọi điều đã đồng ý trước đó hết nghĩa. */
function docNhieu(r) {
  r.kq = null; r.loi = ''; r.daXem = {}; r.kt = null; r.ktLoi = ''; r.doiTuyen = []; r.gioKhac = null; r.daDoi = ''; r.nhac = ''; r.kyXoa = null;
  r.canKiem = false; r.canDo = false; r.lechTuyen = 0;
  if (!r.wb) { r.loi = 'Không mở được file này. Mở bằng Excel, lưu lại dạng .xlsx rồi chọn lại.'; return; }
  var ten = (r.wb.SheetNames || []).map(function (t) { return DocFileLuong.chuanTenTra(t); });
  if (!ten.some(function (t) { return t.indexOf('bang luong') >= 0; })) {
    r.loi = 'File không có trang Bảng lương. Chỗ này chỉ nhận file lương tháng (có cả Chấm công và Bảng lương).'; return;
  }
  var cacTrang = {}, kq;
  r.wb.SheetNames.forEach(function (t) { cacTrang[t] = bangTuTrang(r.wb.Sheets[t]); });
  try { kq = DocFileLuong.docFile(cacTrang, { ky: '' }); } catch (x) { r.loi = 'Không đọc được file này (' + String(x).substring(0, 120) + ').'; return; }
  r.ky = (kq.thong_tin && kq.thong_tin.ky) || '';
  r.ten_trong_file = String((kq.thong_tin && kq.thong_tin.ma_ct) || '');
  if (!r.ma_ct) {                                                     // tên trong file khớp ĐÚNG MỘT nhà máy mới tự nhận; còn lại để người chọn
    var dsTen = r.ten_trong_file ? r.ten_trong_file.split(', ') : [];
    var khop = dsTen.length !== 1 ? [] : trangThai.luoi.cong_ty.filter(function (c) {
      return DocFileLuong.coBan.khopCongTy(dsTen[0], { ten_ct: c.ten, ma_ct: c.ma_ct, ten_chay_luong: c.ten_chay_luong });
    });
    if (khop.length === 1) r.ma_ct = khop[0].ma_ct;
  } else {
    var c = ctNhieu(r.ma_ct);
    kq = DocFileLuong.docFile(cacTrang, { ma_ct: c.ma_ct, ky: '', ten_ct: c.ten, ten_chay_luong: c.ten_chay_luong });
  }
  kq.ten_file = r.ten_file;
  r.kq = kq;
  var k = kyNhieu(r);
  r.pb = k ? k.phien_ban || 0 : 0;
  r.canKiem = kq.ok && !!r.ma_ct;
}

// ---------------- XẾP MỤC ----------------
/** Tháng của đa số file trong lượt; ngang nhau thì tháng mới hơn. */
function thangNhieu() {
  var dem = {};
  nhieu.ds.forEach(function (r) { if (r.ky) dem[r.ky] = (dem[r.ky] || 0) + 1; });
  return Object.keys(dem).sort(function (a, b) { return dem[b] - dem[a] || (a < b ? 1 : -1); })[0] || '';
}
function xetNhieu() { var th = thangNhieu(); nhieu.ds.forEach(function (r) { xetFileNhieu(r, th); }); }
/** Đặt r.tt ('gui' | 'xem' | 'loi' | 'xong') và r.ly = các lý do phải xem [{ khoa, cau (html), chan }]. `chan` = không có nút "Tôi đã xem". */
function xetFileNhieu(r, thang) {
  r.ly = []; r.canChon = false;
  if (r.xong) { r.tt = 'xong'; return; }
  var loi = function (cau) { r.tt = 'loi'; r.cauLoi = cau; };
  if (r.loi) { loi(e(r.loi)); return; }
  var c = ctNhieu(r.ma_ct), kq = r.kq;
  if (!c) {
    r.tt = 'xem'; r.canChon = true;
    r.ly = [{ khoa: 'ct', chan: true, cau: r.ten_trong_file ? 'File ghi tên "' + e(r.ten_trong_file) + '", chưa khớp nhà máy nào trong danh sách.' : 'File không ghi tên nhà máy.' }];
    return;
  }
  if (c.chinh_thuc) { loi('Nhà máy chính thức chỉ tính giờ, không nhận file lương.'); return; }
  var k = kyNhieu(r);
  if (k && k.thang_chot_luc) { loi('Tháng ' + thangNam(r.ky) + ' của nhà máy này đã chốt. Muốn gửi lại thì mở khoá tháng trước.'); return; }
  if (!kq.ok) {
    loi('File còn ' + kq.loi.length + ' lỗi:<ul class="loi-ds">' + kq.loi.slice(0, 3).map(function (l) {
      return '<li>' + (l.o ? 'Ô <b>' + e(l.o) + '</b>' + (l.trang ? ' trang ' + e(l.trang) : '') + ': ' : '') + e(l.loi) + '</li>';
    }).join('') + (kq.loi.length > 3 ? '<li>… và ' + (kq.loi.length - 3) + ' lỗi nữa</li>' : '') + '</ul>');
    return;
  }
  var them = function (khoa, cau, chan) { if (chan || !r.daXem[khoa]) r.ly.push({ khoa: khoa, cau: cau, chan: !!chan }); };
  var trung = nhieu.ds.filter(function (x) { return x !== r && !x.xong && x.kq && x.kq.ok && x.ma_ct === r.ma_ct && x.ky === r.ky; });
  if (trung.length) them('trung', 'Có ' + (trung.length + 1) + ' file của cùng nhà máy, cùng tháng. Bỏ bớt, chỉ giữ một file đúng.', true);
  if (thang && r.ky !== thang) them('thang', 'File này là tháng <b>' + thangNam(r.ky) + '</b>, các file khác là tháng ' + thangNam(thang) + '.');
  var nghi = cauNghiKyNgan(kq, { ky: r.ky });
  if (nghi) them('tuan', e(nghi.replace(/ Lưu làm lương cả tháng \d+\?$/, '')) + ' Gửi ở đây là gửi lương cả tháng ' + Number(r.ky.substring(5)) + '.');
  r.xoa = r.kyXoa || (k && k.co_file ? [] : kySeXoa(c, r.ky));
  if (r.xoa.length) them('xoa|' + r.xoa.join(','), 'Mỗi nhà máy chỉ giữ ' + GIU_KY + ' tháng: gửi file này sẽ <b>xoá ' + chuXoa(r.xoa) + '</b>, công nhân không tra được tháng đó nữa.');
  if (r.gioKhac) {
    var g = r.gioKhac;
    them('gio', 'File đổi giờ của <b>' + g.so_nguoi_lech + ' người</b> so với bảng công hành chính đã gửi (' + g.tong_khac + ' chỗ). Gửi thì bảng công theo file này.' +
      '<ul class="loi-ds">' + g.khac.slice(0, 5).map(function (x) {
        return '<li>' + e(x.ten) + ': ' + e(x.o) + (x.chot !== '' ? ' · bảng công ' + e(String(x.chot)) + ' · file ' + e(String(x.file)) : '') + '</li>';
      }).join('') + (g.tong_khac > 5 ? '<li>… và ' + (g.tong_khac - 5) + ' chỗ nữa</li>' : '') + '</ul>');
  }
  if (r.daDoi) them('doi|' + r.pb, e(r.daDoi));
  var l = lechTuyenCua(kq, r.kt);
  r.lechTuyen = l.khac.length;
  if (r.lechTuyen) {
    them('tuyen', '<b>' + l.khac.length + ' người</b> ghi người tuyển khác hệ tuyển dụng:<ul class="loi-ds">' + l.khac.slice(0, 5).map(function (x) {
      return '<li>' + e(x.n.ten_hien) + ': file ghi "' + e(x.n.nguoi_tuyen || 'trống') + '" → hệ tuyển dụng: <b>' + e(x.chu) + '</b></li>';
    }).join('') + (l.khac.length > 5 ? '<li>… và ' + (l.khac.length - 5) + ' người nữa</li>' : '') + '</ul>');
  }
  r.tt = r.ly.length ? 'xem' : 'gui';
}

// ---------------- SO NGƯỜI TUYỂN ----------------
/** Hỏi lần lượt từng file như màn gửi một file. Hệ tuyển dụng không trả lời thì thôi hỏi các file sau — vẫn gửi được. */
function kiemTuyenNhieu() {
  var luot = nhieu, r = nhieu.ds.filter(function (x) { return x.canKiem && !x.xong; })[0];
  if (!r || nhieu.dangKiem) return;
  var kq = r.kq, nguoi = kq.nguoi.filter(function (n) { return n.cccd_tra; }).map(function (n) { return { cccd: n.cccd_tra, ten: n.nguoi_tuyen || '' }; });
  nhieu.dangKiem = true;
  veNhieu();
  goi({ hanh_dong: 'kt_kiem_tuyen', phien: trangThai.phien, thang: r.ky, ma_ct: r.ma_ct, nguoi: nguoi }, 60).then(function (x) {
    if (luot !== nhieu) return;
    nhieu.dangKiem = false;
    if (r.kq === kq) {                                                 // đọc lại file trong lúc chờ thì bỏ câu trả lời cũ, hỏi lại
      r.canKiem = false;
      if (x.ok) r.kt = x.nguoi || {};
      else nhieu.ds.forEach(function (y) { if (y === r || y.canKiem) { y.canKiem = false; y.ktLoi = x.loi || 'không trả lời'; } });
    }
    xetNhieu(); veNhieu();
    kiemTuyenNhieu();
  });
}
/** Không có id = mọi file đang lệch. */
function layTuyenNhieu(id) {
  if (nhieu.dang) return;
  nhieu.ds.forEach(function (r) {
    if ((id != null && r.id !== id) || r.xong || !r.kt || !r.kq) return;
    lechTuyenCua(r.kq, r.kt).khac.forEach(function (x) {
      r.doiTuyen.push({ i: x.i, cccd: x.n.cccd_tra, ten: x.n.ten_hien, cu: x.n.nguoi_tuyen || '', moi: x.chu });
      x.n.nguoi_tuyen = x.chu; r.kt[x.n.cccd_tra].khop = true;
    });
  });
  xetNhieu(); veNhieu();
}
function boTuyenNhieu(id) {
  var r = fileNhieu(id);
  if (!r || nhieu.dang) return;
  r.doiTuyen.forEach(function (d) { var n = r.kq.nguoi[d.i]; if (n) n.nguoi_tuyen = d.cu; if (r.kt[d.cccd]) r.kt[d.cccd].khop = false; });
  r.doiTuyen = []; delete r.daXem.tuyen;
  xetNhieu(); veNhieu();
}

// ---------------- NÚT TRÊN TỪNG FILE ----------------
function daXemNhieu(id) {
  var r = fileNhieu(id);
  if (!r || nhieu.dang) return;
  r.ly.forEach(function (l) { if (!l.chan) r.daXem[l.khoa] = true; });
  xetNhieu(); veNhieu();
}
function xemLaiNhieu(id) { var r = fileNhieu(id); if (!r || nhieu.dang) return; r.daXem = {}; xetNhieu(); veNhieu(); }
function boFileNhieu(id) {
  var r = fileNhieu(id);
  if (!r || nhieu.dang) return;
  nhieu.ds = nhieu.ds.filter(function (x) { return x !== r; });
  nhieu.vuaBo = r;
  xetNhieu(); veNhieu();
  bao('nhieuBao', 'cho', 'Đã bỏ file ' + e(r.ten_file) + ' khỏi danh sách này' + (r.xong ? ' (file đã gửi vẫn còn trên hệ thống)' : ', chưa gửi gì') + '. <button type="button" onclick="hoanBoNhieu()">↩ Lấy lại</button>');
}
function hoanBoNhieu() {
  if (!nhieu.vuaBo || nhieu.dang) return;
  nhieu.ds.push(nhieu.vuaBo); nhieu.vuaBo = null;
  bao('nhieuBao', '', ''); xetNhieu(); veNhieu(); kiemTuyenNhieu();
}
function chonCTNhieu(id, ma) {
  var r = fileNhieu(id);
  if (!r || !ma || nhieu.dang) return;
  r.ma_ct = ma; docNhieu(r);
  xetNhieu(); veNhieu(); kiemTuyenNhieu();
}
/** 👁 Mở xem riêng: đúng màn gửi một file (sửa ô lỗi, "Lấy tên này", xem phiếu từng người, chuyển lương tuần). Xong bấm ↩ là về lại lượt này. */
function moRiengNhieu(id) {
  var r = fileNhieu(id);
  if (!r || nhieu.dang || !r.wb || !r.ma_ct) return;
  var o = oThangCua(r.ma_ct, r.ky || ctNhieu(r.ma_ct).ky[0].ky);
  moTai(o.i, o.j, 'tu_nhan');
  trangThai.oSua = r.oSua.slice();
  trangThai.wbDoc = null;
  nhieu.mo = id;
  docWorkbook(r.wb, r.ten_file);
}
/** ↩ ở màn gửi một file. Trả true nếu đang xem riêng từ lượt nhiều file (đưa về lượt đó, mang theo ô vừa sửa / file vừa chọn lại). */
function veTuRiengNhieu() {
  var r = nhieu.mo == null ? null : fileNhieu(nhieu.mo), dt = trangThai.dangTai;
  if (!r) return false;
  if (!r.xong) {
    if (trangThai.wbDoc && dt && dt.ma_ct === r.ma_ct && !dt.laKyNgan) {
      r.wb = trangThai.wbDoc; r.ten_file = trangThai.tenFileDoc; r.oSua = (trangThai.oSua || []).slice();
    }
    docNhieu(r);
  }
  moNhieu();
  kiemTuyenNhieu();
  return true;
}
/** Gửi xong ở màn một file → file đó trong lượt coi như đã gửi. */
function daGuiRiengNhieu(kq, x) {
  var r = nhieu.mo == null ? null : fileNhieu(nhieu.mo);
  if (r) ghiXongNhieu(r, kq, x);
}
/** Dòng nhắc trên danh sách công ty khi lượt gửi nhiều file còn dở. */
function nhacNhieu() {
  var con = nhieu.ds.filter(function (r) { return !r.xong; }).length;
  if (nhieu.dang === 'gui') return '📤 Đang gửi nhiều file lương, đừng đóng trang. <button type="button" onclick="moNhieu()">Xem tới đâu rồi</button>';
  return con ? '📤 Lượt gửi nhiều file còn <b>' + con + ' file</b> chưa gửi. <button type="button" onclick="moNhieu()">Làm tiếp</button>' : '';
}

// ---------------- GỬI ----------------
function hoiGuiNhieu() {
  var ds = nhieu.ds.filter(function (r) { return r.tt === 'gui'; }), nguoi = 0, tong = 0, thay = 0;
  if (!ds.length || nhieu.dang || nhieu.dangKiem) return;
  ds.forEach(function (r) { var k = kyNhieu(r); nguoi += r.kq.nguoi.length; tong += r.kq.tong.tong_thuc_linh; if (k && k.co_luong) thay++; });
  hoi('<p><b>📤 Gửi ' + ds.length + ' file lương lên?</b></p><table class="bang-chot"><tr><th>Nhà máy</th><th>Tháng</th><th>Người</th><th>Thực lĩnh</th></tr>' +
      ds.map(function (r) {
        return '<tr><td>' + e(ctNhieu(r.ma_ct).ten) + '</td><td>' + thangNam(r.ky) + '</td><td>' + r.kq.nguoi.length + '</td><td>' + tien(r.kq.tong.tong_thuc_linh) + ' đ</td></tr>';
      }).join('') + '<tr><td colspan="2"><b>Cộng</b></td><td><b>' + nguoi + '</b></td><td><b>' + tien(tong) + ' đ</b></td></tr></table>' +
      (thay ? '<p class="viec-ke">⚠ ' + thay + ' nhà máy đã có phiếu lương tháng này: file mới sẽ <b>thay</b> phiếu cũ.</p>' : '') +
      '<p>Gửi xong công nhân xem được ngay. Máy gửi lần lượt; anh/chị làm việc khác được, chỉ cần <b>đừng đóng trang này</b>. File nào lỗi thì máy ghi lại rồi gửi tiếp file sau.</p>' +
      '<p class="ai">Chưa chốt tháng: kiểm xong thì chốt sau.</p>',
      '📤 Gửi ' + ds.length + ' file', 'Thôi, chưa gửi', function () { chayNhieu(ds); });
}
function goiNhieu(r, lan) {
  return goi({ hanh_dong: 'kt_luu_nhap', phien: trangThai.phien, ma_ct: r.ma_ct, ky: r.ky, phien_ban_ky: r.pb, ten_file: r.ten_file, nguoi: r.kq.nguoi, xoa_ky: r.xoa || [],
               gui_len: true, dong_y_gio: r.daXem.gio === true, o_sua: r.oSua,
               doi_tuyen: r.doiTuyen.length ? r.doiTuyen.map(function (x) { return { cccd: x.cccd, ten: x.ten, cu: x.cu, moi: x.moi }; }) : undefined }, 120).then(function (x) {
    if (x.ok || x.ma !== 'BAN' || lan >= 2) return x;                  // BẬN = máy chủ chưa ghi gì, thử lại an toàn. Mất mạng / hết giờ thì KHÔNG tự gửi lại (có thể đã ghi)
    return doiXem(NHIEU_CHO_BAN).then(function () { return goiNhieu(r, lan + 1); });
  });
}
function chayNhieu(ds) {
  if (nhieu.dang) return;
  var luot = nhieu;
  nhieu.dang = 'gui'; nhieu.tong = ds.length;
  (function mot(i) {
    if (luot !== nhieu) return;                                        // hết phiên / đăng xuất: dừng
    if (i >= ds.length) { ketThuc(); return; }
    var r = ds[i];
    nhieu.hien = r.id; nhieu.xong = i;
    veNhieu();
    bao('nhieuBao', 'cho', '⏳ Đang gửi ' + (i + 1) + '/' + ds.length + ': <b>' + e(ctNhieu(r.ma_ct).ten) + '</b>… Đừng đóng trang.');
    goiNhieu(r, 0).then(function (x) {
      if (luot !== nhieu) return;
      r.nhac = '';
      if (x.ok) ghiXongNhieu(r, r.kq, x);
      else if (x.ma === 'GIO_KHAC') r.gioKhac = { so_nguoi_lech: x.so_nguoi_lech, tong_khac: x.tong_khac, khac: x.khac || [] };
      else if (x.ma === 'SE_XOA_KY') r.kyXoa = x.ky_xoa;
      else if (x.ma === 'TAM' || x.ma === 'DA_DOI') r.canDo = true;   // chưa biết máy chủ đã ghi chưa → xem lại số trên máy chủ sau cả lượt
      else r.nhac = 'Chưa gửi được: ' + (x.loi || 'máy chủ không trả lời.');
      mot(i + 1);
    });
  })(0);
  function ketThuc() {
    nhieu.xong = ds.length - 1;
    bao('nhieuBao', 'cho', '⏳ Gửi xong lượt này, đang xem lại với máy chủ…');
    lamTuoiNhieu().then(function () {
      if (luot !== nhieu) return;
      nhieu.dang = ''; nhieu.hien = null;
      xetNhieu(); veNhieu();
      var xong = ds.filter(function (r) { return r.xong; }).length;
      bao('nhieuBao', xong === ds.length ? 'xanh' : 'cho', (xong ? '✅ Đã gửi <b>' + xong + '/' + ds.length + ' file</b>. Công nhân xem được trong 1–2 phút.' : '<b>Chưa gửi được file nào.</b>') +
          (xong < ds.length ? ' Còn <b>' + (ds.length - xong) + ' file</b> chưa lên, lý do ở ngay từng file bên dưới.' : ' Kiểm xong thì về danh sách để chốt tháng.'));
      if (xong) lenTrangCongNhan();
    });
  }
}
function ghiXongNhieu(r, kq, x) {
  r.xong = true; r.tt = 'xong';
  r.kqGui = { so_nguoi: x.so_nguoi || kq.nguoi.length, tong: x.tong_thuc_linh != null ? x.tong_thuc_linh : kq.tong ? kq.tong.tong_thuc_linh : null, luc: x.nhap_luc || '',
              them: cauTuChot(x.tu_chot) + khoiChi(x, r.ma_ct, r.ky) };
  r.wb = null; r.kq = null; r.doiTuyen = [];                           // nhả bộ nhớ: sổ Excel đã gửi không cần nữa
}
/** Lấy lại lưới: biết phiên bản mới, và file nào mất mạng giữa chừng thực ra đã ghi xong. */
function lamTuoiNhieu() {
  var luot = nhieu;
  return goi({ hanh_dong: 'kt_luoi', phien: trangThai.phien }).then(function (kq) {
    if (luot !== nhieu) return;
    if (kq.ok) { chuanLuoi(kq); trangThai.luoi = kq; }
    nhieu.ds.forEach(function (r) {
      if (r.xong || !r.kq || !r.ma_ct) return;
      if (!kq.ok) {
        if (r.canDo) r.nhac = 'Mạng trục trặc, chưa rõ file này đã lên chưa. Cứ bấm gửi lại: nếu đã lên rồi thì máy tự nhận ra, không gửi trùng.';
        return;
      }
      var k = kyNhieu(r), pb = k ? k.phien_ban || 0 : 0;
      if (pb !== r.pb) {
        if (r.canDo && k && k.ten_file === r.ten_file.substring(0, 120) && k.nhap_boi === trangThai.tk.ho_ten && k.so_nguoi === r.kq.nguoi.length && k.tong_thuc_linh === r.kq.tong.tong_thuc_linh) {
          ghiXongNhieu(r, r.kq, { nhap_luc: k.nhap_luc });
          return;
        }
        r.daDoi = 'Vừa có bản khác của nhà máy này được gửi lên. Gửi file này sẽ thay bản đó.';
        r.pb = pb; r.gioKhac = null; delete r.daXem.gio;
      } else if (r.canDo) r.nhac = 'Mạng trục trặc nên file này chưa lên. Bấm gửi lại.';
      r.canDo = false;
    });
  });
}

// ---------------- VẼ ----------------
var MUC_NHIEU = [['xem', '⚠ Cần xem trước khi gửi'], ['loi', '❌ Chưa gửi được'], ['gui', '✅ Gửi được ngay'], ['xong', '📤 Đã gửi']];
function theNhieu(r) {
  var c = ctNhieu(r.ma_ct), k = c ? kyNhieu(r) : null, khoa = nhieu.dang ? ' disabled' : '';
  var nut = function (viec, chu, lop) { return '<button type="button"' + (lop ? ' class="' + lop + '"' : '') + khoa + ' onclick="' + viec + '(' + r.id + ')">' + chu + '</button>'; };
  var h = '<div class="the nhieu-f"><h3>' + (c ? e(c.ten) : '❓ Chưa rõ nhà máy') + (r.ky ? ' — tháng ' + thangNam(r.ky) : '') + '</h3>';
  if (r.xong) {
    return h + '<p>' + r.kqGui.so_nguoi + ' người' + (r.kqGui.tong == null ? '' : ' · ' + tien(r.kqGui.tong) + ' đ') + (r.kqGui.luc ? ' · gửi lúc ' + e(r.kqGui.luc) : '') + '</p><p class="ai">' + e(r.ten_file) + '</p>' + r.kqGui.them + '</div>';
  }
  var docDuoc = !!(r.kq && r.kq.ok), luuY = [];
  if (docDuoc) h += '<p><b>' + r.kq.tong.so_nguoi + ' người · ' + tien(r.kq.tong.tong_thuc_linh) + ' đ</b></p>';
  h += '<p class="ai">' + e(r.ten_file) + '</p>';
  if (nhieu.dang === 'gui' && nhieu.hien === r.id) h += '<p><b>⏳ Đang gửi file này…</b></p>';
  if (r.nhac) h += '<div class="bao do">' + e(r.nhac) + '</div>';
  if (r.tt === 'loi') h += '<div class="bao do">' + r.cauLoi + '</div>';
  r.ly.forEach(function (l) { h += '<div class="bao cho">' + l.cau + '</div>'; });
  if (r.canChon) {
    h += '<label for="nhieuCT_' + r.id + '">File này của nhà máy nào?</label><select id="nhieuCT_' + r.id + '"' + khoa + ' onchange="chonCTNhieu(' + r.id + ',this.value)"><option value="">Chọn nhà máy…</option>' +
      trangThai.luoi.cong_ty.filter(function (x) { return !x.chinh_thuc; }).map(function (x) { return '<option value="' + e(x.ma_ct) + '">' + e(x.ten) + '</option>'; }).join('') + '</select>';
  }
  if (docDuoc) {
    if (k && k.co_luong) luuY.push('Nhà máy này đã có phiếu lương tháng ' + thangNam(r.ky) + ' (' + e(k.nhap_luc) + ' · ' + e(k.nhap_boi) + '). Gửi file này sẽ thay phiếu đó.');
    var ktt = r.kq.nguoi.filter(function (n) { return n.ky_nhan === 'KTT'; });
    if (ktt.length) luuY.push(ktt.length + ' người ghi KTT sẽ bị ẩn khỏi trang công nhân: ' + ktt.slice(0, 8).map(function (n) { return e(n.ten_hien); }).join(', ') + (ktt.length > 8 ? '…' : '') + '.');
    (r.kq.canh_bao || []).forEach(function (x) { luuY.push(e(x.loi)); });
    if (r.ktLoi) luuY.push('Chưa so được người tuyển với hệ tuyển dụng (' + e(r.ktLoi) + ').');
    var chua = lechTuyenCua(r.kq, r.kt).chua.length;
    if (chua) luuY.push(chua + ' người chưa có trong hệ tuyển dụng. Sau khi chốt tháng thì xác nhận người tuyển.');
    if (r.canKiem) h += '<p class="ai">⏳ Đang so người tuyển với hệ tuyển dụng…</p>';
  }
  if (r.doiTuyen.length) h += '<p>✅ Đã lấy người tuyển theo hệ tuyển dụng cho ' + r.doiTuyen.length + ' người. ' + nut('boTuyenNhieu', '↩ Hoàn tác') + '</p>';
  if (luuY.length) h += '<details class="nhom-n"><summary>ℹ ' + luuY.length + ' điều nên biết (vẫn gửi được)</summary><ul class="loi-ds">' + luuY.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul></details>';
  h += '<div class="nhieu-nut">';
  if (r.lechTuyen && !r.daXem.tuyen) h += nut('layTuyenNhieu', '✅ Lấy theo hệ tuyển dụng', 'chinh');
  if (r.tt === 'xem' && !r.ly.some(function (l) { return l.chan; })) h += nut('daXemNhieu', '👍 Tôi đã xem, cho gửi file này');
  if (r.tt === 'gui' && Object.keys(r.daXem).length) h += nut('xemLaiNhieu', '↩ Để lại, chưa gửi file này');
  if (r.wb && c && !r.loi && !c.chinh_thuc && !(k && k.thang_chot_luc)) h += nut('moRiengNhieu', r.tt === 'loi' ? '👁 Mở để sửa' : '👁 Mở xem riêng');
  return h + nut('boFileNhieu', '✖ Bỏ file này') + '</div></div>';
}
function veNhieu() {
  var nhom = {}, doi = nhieu.dangKiem || nhieu.ds.some(function (r) { return r.canKiem && !r.xong; });
  nhieu.ds.forEach(function (r) { (nhom[r.tt] = nhom[r.tt] || []).push(r); });
  var coLech = nhieu.ds.filter(function (r) { return r.tt === 'xem' && r.lechTuyen && !r.daXem.tuyen; });
  $('nhieuDs').innerHTML = (nhieu.ds.length ? '<div class="the nhieu-tom"><b>' + nhieu.ds.length + ' file</b><ul class="loi-ds">' +
      MUC_NHIEU.filter(function (m) { return nhom[m[0]]; }).map(function (m) { return '<li>' + m[1] + ': <b>' + nhom[m[0]].length + '</b></li>'; }).join('') + '</ul>' +
      (coLech.length > 1 ? '<p>' + coLech.length + ' file có người tuyển khác hệ tuyển dụng (hệ tuyển dụng là chuẩn).</p><button type="button" class="chinh rong"' + (nhieu.dang ? ' disabled' : '') +
        ' onclick="layTuyenNhieu()">✅ Lấy theo hệ tuyển dụng cho cả ' + coLech.length + ' file</button>' : '') + '</div>' : '') +
    MUC_NHIEU.map(function (m) {
      return nhom[m[0]] ? '<h2 class="nhieu-muc">' + m[1] + ' (' + nhom[m[0]].length + ')</h2>' + nhom[m[0]].map(theNhieu).join('') : '';
    }).join('');
  var so = (nhom.gui || []).length, nutGui = $('nutNhieuGui');
  nutGui.classList.toggle('an', !so && nhieu.dang !== 'gui');
  nutGui.disabled = !!nhieu.dang || doi || !so;
  nutGui.textContent = nhieu.dang === 'gui' ? '⏳ Đang gửi ' + (nhieu.xong + 1) + '/' + nhieu.tong + '…' : nhieu.dang === 'doc' ? '⏳ Đang đọc file…' : doi ? '⏳ Đang so người tuyển…'
    : '📤 Gửi ' + (so > 1 ? 'hết ' : '') + so + ' file';
  $('nhieuNut').classList.toggle('an', !!nhieu.dang);
  $('nhieuNut').textContent = nhieu.ds.length ? '📂 Chọn thêm file' : '📂 Chọn các file Excel';
}
