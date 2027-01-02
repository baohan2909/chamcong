# BÀN GIAO DỰ ÁN — NÓN SƠN chamcong PWA

> File này lưu **TOÀN BỘ ngữ cảnh** để Aroma mang sang đoạn chat mới.
> **Quy tắc bắt buộc:** mỗi khi làm thêm bất cứ việc gì, GHI NỐI TIẾP vào cuối file (mục 10 "NHẬT KÝ NỐI TIẾP") — KHÔNG xóa nội dung cũ.
> Khi sang chat mới: đính kèm file này + kết quả `full cấu trúc Supabase` (Mục 9).
>
> **Chốt ở phiên bản app: v16.75.**

---

## 0. CÁCH DÙNG FILE NÀY

- Đầu mỗi đoạn chat mới: gửi Claude file này + kết quả cấu trúc Supabase (Mục 9). Yêu cầu đọc kỹ trước khi làm.
- Sau mỗi việc, Claude **ghi nối tiếp** vào Mục 10 — không xóa cũ.
- Claude **không truy cập Supabase trực tiếp** → Aroma chạy mọi SQL.
- Claude **không giữ được file giữa các phiên** (thư mục làm việc reset) → mỗi phiên mới, nếu cần sửa code, Aroma gửi lại file liên quan (hoặc cả repo).

---

## 1. CON NGƯỜI & PHONG CÁCH LÀM VIỆC (Aroma)

- Aroma = **NS00490**, vai trò **ADMIN**, chủ hệ thống & lập trình viên **duy nhất** của Nón Sơn (chuỗi ~220 cửa hàng, ~540 nhân sự, bán mũ bảo hiểm + nón vải). Nằm trong bảng `quan_ly`.
- Làm chính trên **iPhone** (17 Pro Max), có test trên PC.
- Ngôn ngữ: **tiếng Việt**, xưng **anh** – gọi **em**. **Kết quả trước, giải thích sau, không dài dòng. Chỉ làm.**

### Nguyên tắc làm việc (Claude phải tuân thủ tuyệt đối)
1. **Đối chiếu / hỏi cấu trúc TRƯỚC khi làm.** Không chắc tầng dữ liệu (RPC trả gì, bảng có cột gì, hàm enforce gì) → nhờ Aroma chạy SQL probe (`pg_get_functiondef`, `information_schema`), **KHÔNG ĐOÁN**. Mọi bug đa tầng đã giải bằng cách đọc nguồn thật trước.
2. **Đọc code thật** (tên hàm/biến) trước khi sửa. Sửa **tối thiểu** (surgical) — không thêm tính năng không yêu cầu, không "cải thiện" lung tung, không đụng code lân cận.
3. **Mỗi dòng sửa truy ngược về 1 yêu cầu.** Khi liệt kê N việc/lỗi → fix đủ N **hoặc** bảng ✅/⚠️/❌ trung thực.
4. **Phân quyền theo độ rủi ro:** đụng dữ liệu thật / nhiều bản ghi / bảng pre-computed / luồng lõi / phân quyền → **xác nhận phạm vi với Aroma trước**, làm cuốn chiếu, chia phase.
5. **Thành thật** khi chẩn đoán sai. **Không emoji trong UI.** **Không over-format.**
6. **Lưu ý các hạng mục đang dở dang** (Mục 6) — qua đoạn mới làm tiếp đúng chỗ.
7. Sau mỗi việc: **bump version đủ chỗ** (Mục 2), **`node --check`** file JS, **cân bằng `{` `}`** cho CSS.

---

## 2. MÔI TRƯỜNG & STACK

- Repo: **`baohan2909/chamcong`** trên GitHub Pages. Supabase Pro **`yeyiduztwdcyguivomxq`** (AWS Sydney).
- **Tên miền riêng (15/12/2026): chamcong.nonson.vn** (thay chuyển hướng Cloudflare). `sw.js` (hằng `GOC`) và `manifest.json` đã dùng đường dẫn TƯƠNG ĐỐI — **KHÔNG đặt lại `/chamcong/` cố định** (vỡ app trên tên miền riêng). Link cũ baohan2909.github.io/chamcong/ tự chuyển sang.
- Kiến trúc file: trước đây 1 file `index.html` khổng lồ; **nay tách module** — `index.html` + `js/` (core, admin, pages, donhang, ai) + `css/`. Service worker `sw.js`.
- Thư mục làm việc Claude (chỉ trong-phiên, KHÔNG bền): `/home/claude/...`. File reset giữa các phiên.

### Quy tắc BUMP PHIÊN BẢN (mỗi lần đổi version = đồng bộ 5 chỗ, dùng 2 chữ số thập phân, vd v16.75)
1. `index.html`: `?v=X` (perl/sed toàn bộ — hiện **34 chỗ**, kiểm `grep -c '?v=16.75' index.html` = 34).
2. `index.html`: login text `· vX` (dòng ~48).
3. `index.html`: Account `vX · Bấm` (dòng ~2029).
4. `sw.js`: `CACHE_VERSION = 'nonson-vX'` (dòng ~15).
5. `js/core/02-system.js`: `'sys.cache_version': 'vX'` (dòng ~28).
- (Tùy chọn force toàn hệ thống: upsert `app_settings` key `sys.cache_version` qua SQL.)
- Dùng `perl -i -pe` với ranh giới chính xác để **không đụng comment**. Quy ước: sau `.9` lên bậc cao (15.9 → 16.0).

### Build & deploy
- **Build PATCH zip:** mỗi đợt sửa, zip **các file đã đổi** (giữ cấu trúc thư mục) → present_files. Aroma giải nén đè repo.
- File hay đụng (đợt sự vụ + phân quyền): `js/admin/05-bangiao-ql.js`, `js/pages/06-bangiao.js`, `js/admin/07-phanquyen.js`, `js/core/02-system.js`, `css/08-redesign.css`, `index.html`, `sw.js`.
- Output: `/mnt/user-data/outputs/` → zip → present_files.
- **Bẫy cwd:** `cat heredoc` với đường dẫn tuyệt đối KHÔNG tự `cd` — phải `cd` trước khi chạy `wc`/`node` tương đối.
- `.gs` của Apps Script: `node --check` không nhận đuôi `.gs` → copy sang `_check.js` rồi check.

---

## 3. DESIGN SYSTEM — RẤT QUAN TRỌNG (Aroma cực kỳ để ý thẩm mỹ)

> Có **3 bộ palette tách biệt**. Đừng trộn. Xuyên suốt: **TUYỆT ĐỐI KHÔNG MÀU TÍM ở bất kỳ đâu.**

### 3.1 App chamcong (giao diện chính — cái đang làm)
- **Nền sáng / trắng.**
- **Xanh chủ đạo (gradient):** `#1D9E75` → `#0F6E56`. Nav active `#0F6E56`. Tint nền nhạt: `#DCF3E8` / `#E1F5EE` / `#F4FBF8` / `#F0FDFA`.
- **KHÔNG MÀU TÍM.** Mọi badge "admin / quản lý" dùng **xanh dương** `#1D4ED8` trên nền `#DBEAFE` (thay cho tím). Nếu thấy tím ở đâu → coi là lỗi cần sửa.
- **Sự vụ + Phân quyền** dùng họ biến `--green` (`--green` / `--green-lt` / `--green-m`) cho đồng nhất.
- **Màu chức năng (semantic):**
  - Đỏ `#DC2626` — khẩn cấp / lỗi / quá hạn.
  - Cam `#F97316` / `#D97706` / `#C2410C` — cảnh báo / sắp hết hạn (countdown < 2h).
  - Hổ phách `#FEF3C7` nền · `#FCD34D` viền · `#92400E` chữ — badge "cửa hàng báo lại N lần".
  - Xanh lá — hợp lệ / đã duyệt.
- **Viền trái card sự vụ theo mức độ:** KHAN_CAP `#DC2626`, QUAN_TRONG `#F97316`, CAN_THIET `#1B4965`.
- **Icon:** SVG stroke (Lucide / Feather). **KHÔNG emoji trong UI** (ngoại trừ glyph trạng thái đã có sẵn như ✓ ⚠ và vài nhãn cũ).
- **Không over-format.** Admin panel dùng class `adm2-*`. **CSS mới cho admin → thêm vào `css/08-redesign.css`** (file này nằm trong gói build; `css/05-admin.css` KHÔNG nằm trong gói).

### 3.2 Design system CÁ NHÂN của Aroma (cho sản phẩm / tài liệu KHÁC — KHÔNG phải app chamcong)
- Nền **obsidian / navy**. Accent **gold `#CBA45A`** + **teal `#3FB6A8`**.
- Font: **Fraunces** (display), **Be Vietnam Pro** (body), **JetBrains Mono** (code/số liệu).
- Icon SVG **stroke trắng**. **Không emoji. Không tím.**

### 3.3 Tài liệu Word / báo cáo
- **Navy `#1B3A5C` / Teal `#0F6E56`**, font **Arial**.

---

## 4. KIẾN TRÚC AUTH & PHÂN QUYỀN (quan trọng — đang làm sâu)

### 4.1 Hai bảng tài khoản
- `nhan_vien` (PK `ma_nv`, role chủ yếu NV + vài QLBH) và `quan_ly` (PK `ma_ql`, role ADMIN/QLNS/QLBH...). Aroma NS00490 ở `quan_ly`.
- Đăng nhập: RPC `fn_dang_nhap(p_ma, p_password)` → `SESSION.ma`, `SESSION.vaiTro` (vai trò GỐC), `SESSION.cuaHangMa` (nếu CUA_HANG)...
- **Cửa hàng login:** `SESSION.vaiTro = 'CUA_HANG'`, `SESSION.ma = ma_ch`.

### 4.2 Vai trò & chức danh
- **`role` (enum `role_type`):** NV, CTV, QLNS, ADMIN, ADMINBH, CUA_HANG, QLBH, QLBHHCM, QLBHMD, QLBHMT, QLBHTTN, QLBHMDTTN, QLBHHNTB.
- **Cột M (Google Sheet) = chức danh chi tiết.** Trong DB lưu ở **`chuc_danh_m` (text, raw cột M)** — TÁCH BIỆT với `role` (enum). Mã cơ động: **CDSG** (cơ động Sài Gòn), **CDMT** (cơ động Miền Tây)... Ô trống = NV.
  - **Lý do tách:** `role` là enum cố định, không nhận CDSG/CDMT → nếu nhét cột M vào `role` sẽ bị ép về 'NV'. Vì vậy cột M raw đi vào `chuc_danh_m`.
- `quan_ly.khu_vuc_phu_trach` = ARRAY (vùng quản lý). `quan_ly.bo_phan` = NULL (không dùng).
- **6 khu vực** (phẳng, không phân cấp): **Hồ Chí Minh, Hà Nội, Bắc Trung Bộ, Trung Tây Nguyên, Đông Nam Bộ, Tây Nam Bộ.** (`nhan_vien.khu_vuc` + `quan_ly.khu_vuc_phu_trach` dùng cùng tên này.)
- **Chức danh hiệu dụng (đã chốt):** `COALESCE(NULLIF(chuc_danh_m,''), role::text)`. → ai có cột M thì theo cột M, không thì theo role.

### 4.3 Nguồn dữ liệu
- **Google Sheet = nguồn sự thật** cho thông tin nhân sự (cột M = chức danh). Supabase đồng bộ TỪ Sheet qua Apps Script `ChamCongSync.gs`.
- **"Ai thuộc chức danh nào" = Sheet** (cột M → `chuc_danh_m`). **"Chức danh được làm gì" = Supabase** (bảng `chuc_danh_quyen` + `quyen_ca_nhan`, do tab Phân quyền ghi).

### 4.4 Đồng bộ cột M — Apps Script `ChamCongSync.gs` (v9.48, ĐÃ SỬA)
- File `ChamCongSync.gs` đọc Sheet "DANH SÁCH NHÂN VIÊN" cột E(5)=ma_nv, F(6)=ho_ten, G(7)=chuc_vu, L(12)=mật khẩu, **M(13)=PHÂN QUYỀN/chức danh**, N(14)=avatar. (getValues 0-index: row[4], row[5], row[11], **row[12]**, row[13].)
- **Bug gốc đã fix:** trong `syncNhanVienToSupabase` + `syncQuanLyToSupabase`, cột M bị ép qua bộ lọc `validRoles` → CDSG/CDMT → 'NV', và **không gửi cột M raw**. **Fix (v9.48):** thêm đúng 1 dòng vào mỗi hàm, ngay sau `role: role,`:
  ```js
  chuc_danh_m: String(row[12] || '').trim().toUpperCase() || null,
  ```
- **BẮT BUỘC chạy FULL:** Apps Script → file `ChamCongSync.gs` → dán đè → Lưu → menu **🔄 Sync Supabase → 💪 ĐỒNG BỘ 2 CHIỀU — FULL** (`forceDongBoHaiChieu`, xóa hash → đẩy lại tất cả). Sync thường sẽ **bỏ qua** vì hash dữ liệu Sheet không đổi (chỉ đổi code).
- Kiểm: `SELECT ma_nv, role, chuc_danh_m FROM nhan_vien WHERE chuc_danh_m IS NOT NULL LIMIT 10;`
- 2 hàm batch DB `fn_sync_nhan_vien_batch` / `fn_sync_quan_ly_batch` phải ghi `chuc_danh_m` (đã có).
- Apps Script CFG: SUPABASE_URL `https://yeyiduztwdcyguivomxq.supabase.co`; SHEET_ID_CC `1q5_VVOhI9F5OD3_RnbRvWU5AC5mPhW6_tca1n3gTekY`; secret ở Script Property `SUPABASE_SECRET_KEY`. Project có nhiều .gs (Mã.gs, WebhookCC.gs, ChamCongSync.gs, Nhacchamcong.gs, MuanonSync.gs, TonKhoSync.gs...). `removeTriggers()` chỉ xóa trigger thuộc Mã.gs.

### 4.5 Phân quyền CỨNG hiện đang chạy (chưa thay bằng RBAC động)
- **Hub:** `HUB_GROUPS` trong `02-system.js` (~dòng 508), mỗi mục có `roles:[...]`, ADMIN thấy hết (`_hubItemVisible`).
- **Menu/nav:** dựng trong `02-system.js` (`khoiDongApp`, ~dòng 808–1009): `isQL=(QLNS||ADMIN)`, `isCH=CUA_HANG`, `isQLBH=(QLBH||startsWith 'QLBH')`, `isAdminAll=ADMIN`, `isNV=phần còn lại`.
- **Gate nhân sự:** `_canQuanLyNS()` = `vaiTro==='ADMIN' || vaiTro==='QLNS'`; `_chanQuanLyNS()` chặn nếu không phải. `taiNhanSu()` gọi `_chanQuanLyNS()` đầu hàm.
- Tóm tắt quyền cứng: ADMIN toàn quyền; QLNS = nhân sự/lịch ca HT/duyệt YC/giờ công HT/phiên BH/dashboard/QL bàn giao/QL mẫu nón; QLBH(+vùng) = phiên BH/dashboard/QL bàn giao/mẫu nón/bổ sung ca; NV/CTV/CHT/TC/CĐ = chấm công/giờ công mình/bản đồ/lịch ca mình/bổ sung ca/bàn giao ca/mẫu nón/KM/giao diện.

---

## 5. VIỆC ĐÃ LÀM (v15.9 → v16.75)

### 5.1 PHÂN QUYỀN — tab linh hoạt (nhóm + multi-select + autocomplete) — v16.73, ĐÃ XONG UI + BACKEND, CHƯA ÁP DỤNG (enforcement) + CHƯA RUNTIME-TEST
File `js/admin/07-phanquyen.js` (viết lại, ~731 dòng). Yêu cầu Aroma đã chốt:
- Chức danh hiển thị = **MÃ viết tắt cột M** (CDSG, CDMT...), bỏ tên đẹp map sẵn. Tên do Aroma đặt **chỉ ở cấp nhóm**.
- **Nhóm = thùng chứa linh hoạt:** 1 nhóm chứa NHIỀU chức danh (cột M) VÀ/HOẶC NHIỀU cá nhân; thêm thành viên bằng **gõ tên + gợi ý autocomplete** (như chấm công), không gõ mã.
- **Phân quyền hàng loạt:** tích chọn nhiều mục (chức danh/cá nhân) → 1 bảng quyền → áp 1 lần. UI inline, bỏ hết prompt thô.
- 6 khu vực trong `PQ_KHU_VUC`. State: `pqTree`, `pqGio[]` (giỏ multi-select), inline editors, `pqTimKq` (autocomplete debounce 250ms).

**Backend (Aroma ĐÃ chạy, xác nhận `fn_pq_tree` + `fn_pq_tim` chạy):** file `sql_dot4_phanquyen_p3.sql`. Hàm tên riêng `fn_pq_*` (KHÔNG đụng bản cũ):
- Bảng `nhom_thanh_vien(nhom, loai['chuc_danh'|'ca_nhan'], ma, ten_hien_thi, thu_tu, PK(nhom,loai,ma))`.
- `fn_pq_tree()` (dùng CTE, không temp-table): trả `{nhom:[...], chuc_danh_tu_do:[...]}`. Chức danh = `COALESCE(NULLIF(chuc_danh_m,''), role::text)`.
- `fn_pq_tim(p_kw, p_gioi_han=20)` autocomplete → `{chuc_danh:[...], nhan_su:[...]}`.
- `fn_pq_them_thanh_vien`, `fn_pq_xoa_thanh_vien`, `fn_pq_ap_nhieu(p_admin, p_targets jsonb, p_quyen, p_pham_vi, p_khu_vuc)` (loop targets → INSERT/UPDATE `chuc_danh_quyen` hoặc `quyen_ca_nhan`, ADMIN skip), `fn_nhom_doi_ten`, `fn_nhom_xoa`. Mọi hàm ghi guard `_check_role_admin_qlns(p_admin)`.

### 5.2 SỰ VỤ — 3 việc lớn — v16.74 → v16.75
> Luồng sự vụ: cửa hàng bàn giao ca có vấn đề → tạo `su_vu` → (giao người xử lý + deadline) → người xử lý "Đã xử lý xong" (`DA_XU_LY_XONG`) → cửa hàng/BQL "Xác nhận hoàn tất & đóng" (`HOAN_TAT`).

**VIỆC 1 — Khóa quyền đóng (✅ XONG, 2 lớp).**
- *Gốc:* `fn_su_vu_dong` KHÔNG kiểm tra vai trò → bất kỳ ai gọi cũng đóng được (cơ động Nguyễn Mạnh Tuấn NS00321 đóng được). Frontend còn hiện nút đóng cho cả người xử lý.
- *Fix backend (`fn_su_vu_dong`):* chỉ cho đóng nếu **Ban Quản lý** (`EXISTS(SELECT 1 FROM quan_ly WHERE ma_ql=p_ma_nv)`) **HOẶC cửa hàng liên quan** (`p_ma_nv = su_vu.ma_ch`). Cơ động/NV → trả lỗi `'Chỉ Ban Quản lý hoặc cửa hàng liên quan mới được đóng sự vụ'`. (QL đóng qua `bgqlHoanTat` với `p_vai_tro_dong='QUAN_LY'` vẫn chạy vì nằm trong `quan_ly`.)
- *Fix frontend (`06-bangiao.js` `bgSuVuCardHtml`):* nút "Xác nhận hoàn tất & đóng" chỉ hiện khi `DA_XU_LY_XONG && (laBanQuanLy || laCuaHang)`. `vaiTroDong` ghi đúng: CUA_HANG→TAI_KHOAN_CH, BQL→QUAN_LY, còn lại→TRUONG_CA.

**VIỆC 3 — Chống trùng sự vụ (✅ XONG).**
- *Gốc:* `fn_su_vu_create` plain INSERT — cửa hàng báo lại hôm sau → đẻ sự vụ mới → trùng + spam.
- *Fix (`fn_su_vu_create`, đổi RETURN uuid → jsonb `{id, trung, so_lan}`):* nếu đã có sự vụ ĐANG MỞ cùng `(ma_ch + loai + tieu_de)` (trạng thái NOT IN HOAN_TAT/HUY) → **KHÔNG tạo mới**, mà nối mô tả + `so_lan_bao_lai += 1` + ghi audit `'UPDATE_REPEAT'`. **Phải `DROP FUNCTION` trước** vì đổi kiểu trả về (lỗi 42P13 nếu không drop).
- Thêm cột `su_vu.so_lan_bao_lai int DEFAULT 1`, `su_vu.thoi_gian_bao_lai_cuoi timestamptz`.
- *Frontend:* badge "🔁 Cửa hàng đã báo lại N lần · cùng một sự vụ đang xử lý" trên thẻ; lúc gửi biên bản đếm tách "X sự vụ mới · Y cập nhật vào sự vụ đang mở" (helper `_demSv` đọc `r.data.trung`).

**VIỆC 2 — Tự động phân bổ + theo dõi (⚠️ MỚI XONG MỘT PHẦN).**
- ✅ **Tự gán deadline theo mức độ** (trong `fn_su_vu_create` khi tạo mới): KHAN_CAP **24h** · QUAN_TRONG **48h** · CAN_THIET (và khác) **7 ngày**. (Mapping do Aroma chốt.)
- ✅ **Đơn vị giao = "Ban Quản lý"** (set `nguoi_phu_trach_ten = 'Ban Quản lý'` khi tạo).
- ✅ **Countdown đủ ngày/giờ/phút/giây, chạy realtime mỗi giây** ở **CẢ 2 phía**:
  - Cửa hàng (`06-bangiao.js`): `_bgFmtConLai` luôn hiện đủ d/g/p/s; `bgSuVuTickCountdowns` + timer 1s; <2h cam, ≤0 đỏ.
  - Ban Quản lý (`05-bangiao-ql.js`): thêm `.bgql-dl-count` + `_bgqlFmtConLai` + `bgqlTickSvCountdowns` + `bgqlStartSvTimer/Stop` (gọi sau khi render list).
- ❌ **CHƯA: tự gán cơ động theo khu vực** (xem Mục 6).
- ❌ **CHƯA: 3 danh sách tách rõ** (đang xử lý / sắp hết hạn / quá hạn). Hiện chỉ có lọc trạng thái + nhãn "TRỄ" (`bgqlLaTre`: quá deadline HOẶC tạo >12h chưa QL phản hồi).
- ⚠️ **Điều chỉnh deadline / đổi người phụ trách:** chỉ **gián tiếp** qua modal "Cập nhật phản hồi" (có ô `datetime-local #bgql-ph-deadline` + chọn người xử lý), CHƯA có nút/công cụ riêng.

### 5.3 (Nền tảng cũ vẫn còn) RBAC nạp quyền session — v15.7
- `khoiDongApp()` gọi `pqLoadQuyenSession()` → `fn_get_quyen_user(SESSION.ma)` → set `window.SESSION_QUYEN[]`, `SESSION_PHAMVI`, `SESSION_KV`, `SESSION_KVPT[]`, `SESSION_MACH`, `SESSION_CHUCDANH`, `SESSION_QUYEN_READY`.
- Helper `coQuyen('phanhe.thaotac')` (ADMIN luôn true), `phamViData()`, `khuVucChoPhep()`. **CHƯA dùng để khống chế UI** — app chạy y như cũ (xem Mục 6).

### 5.4 Việc nhỏ đã xong các phiên trước (tham khảo)
- v15.0–15.3: bug thanh "Chọn nhiều" ở Sự vụ — gốc là toast `#_toast` (z-index 99999) sau khi mờ vẫn nhận chuột → tấm kính vô hình. Fix: `pointer-events:none` vĩnh viễn trong `showToast` (02-system.js) + `bgqlForceExitMultiSelect()` trong `goToPage()`.
- v15.9: tab Khẩn cấp xóa dữ liệu (chỉ NS00490; `js/admin/08-xoakhancap.js`; RPC `fn_admin_emergency_delete`, xác thực `mat_khau_plain` + chuỗi `XOA DU LIEU`).
- v16.71: fix mất chấm công — client CHỜ server xác nhận `success=true` mới báo thành công, retry 3 lần (backoff), thất bại thì KHÔNG ghi lịch sử giả (`_ccChamThatBai`). Test bằng tắt/bật wifi giữa lúc chấm.

---

## 6. VIỆC TỒN ĐỌNG / ĐANG DỞ (làm tiếp ở chỗ này)

### 6.1 [PHÂN QUYỀN] Enforcement — quyền set rồi NHƯNG CHƯA CÓ HIỆU LỰC (ưu tiên cao)
- *Triệu chứng Aroma gặp:* "set admin/quyền trong tab Phân quyền nhưng vẫn không duyệt công được".
- *Gốc (đã xác định trong `02-system.js`):* các chức năng kiểm tra **vai trò GỐC** (`SESSION.vaiTro`, vd `_canQuanLyNS()`), KHÔNG đọc `SESSION_QUYEN`. `pqLoadQuyenSession()` có nạp quyền nhưng comment ghi rõ *"chưa khống chế UI"*. `coQuyen()` tồn tại nhưng **chưa hàm nào gọi**.
- *Việc cần làm:* nối `coQuyen(...)` vào từng chức năng (hub/menu/nav + nút + gate như `taiNhanSu`), thay dần quyền cứng — **cuốn chiếu, nhóm admin trước**. Phải xử lý **timing**: quyền nạp **async** → dựng lại menu SAU khi `SESSION_QUYEN_READY`, nếu không sẽ ẩn nhầm. Cần cơ chế "chưa lưu quyền → tạm dùng quyền mặc định cũ" để không khóa nhầm người.
- *Cần Aroma cung cấp khi làm:* (1) `js/admin/07-phanquyen.js` để biết **mã quyền** (vd quyền "duyệt công" tên gì); (2) `pg_get_functiondef('fn_get_quyen_user')` để biết quyền trả dạng nào.
- *Phụ thuộc:* nên hoàn tất **cột M** (4.4) trước, để chức danh CDSG/CDMT hiện đúng trong Phân quyền.

### 6.2 [SỰ VỤ] Tự động phân bổ cho cơ động theo khu vực (chưa làm)
- *Yêu cầu Aroma:* khi sự vụ tạo → hệ thống tự gán **TẤT CẢ cơ động của khu vực** cửa hàng đó (mỗi khu vực ≥2 cơ động), hiển thị tên họ kèm "Ban Quản lý giao", các bạn **tự chia nhau, cùng kiểm soát**.
- **Quan trọng — Aroma đã làm rõ:** Aroma để **cột M = tên/mã chức danh** (CDSG/CDMT...), rồi vào **tab Phân quyền** gán quyền + khu vực. *Lưu ý:* gán trong Phân quyền chỉ là **cấp quyền truy cập** — **KHÔNG tự khiến sự vụ chảy về cơ động.** Routing là code riêng phải viết.
- *Chặn bởi 2 điều:*
  1. **Cột M phải có dữ liệu trong DB** (chạy FULL sync — Mục 4.4) để nhận diện CDSG/CDMT.
  2. **Đổi mô hình người xử lý từ 1 → NHIỀU người.** Hiện `su_vu.nguoi_xu_ly_ma` chỉ 1 mã; `fn_su_vu_xac_nhan_xong` chỉ cho đúng 1 người xác nhận. Cần bảng `su_vu_nguoi_xu_ly` (hoặc mảng) + sửa xác nhận thành `p_ma_nv IN (danh sách)`.
- *Cần chốt khi làm:* cơ động ↔ khu vực lấy ở đâu — `nhan_vien.khu_vuc` khớp `cua_hang.khu_vuc`, hay theo "khu vực phụ trách" gán trong Phân quyền cho chức danh CDSG/CDMT.

### 6.3 [SỰ VỤ] Việc 2 phần còn lại (chưa làm)
- 3 danh sách tách rõ: **đang xử lý / sắp hết hạn / quá hạn** (trong `05-bangiao-ql.js`).
- Nút/công cụ **chỉnh deadline** riêng; công cụ **đổi người phụ trách** riêng (hiện chỉ gián tiếp qua modal phản hồi).

### 6.4 [CHT] Chưa rõ
- Cửa hàng trưởng (CHT) đăng nhập thấy giao diện NV thường hay bán hàng? Quyết định mặc định cho CHT + phạm vi cửa hàng.

### 6.5 Tồn đọng cũ (không gấp)
- SePay bật lại API Key sau debug; SePay đối chiếu đơn (hoa hồng); Ahamove express dispatch `hoatoc` (BLOCKED: 3 quyết định kinh doanh + API key — COD cao, đồng bộ tồn kho, doanh thu đơn điều phối); push notification đơn hàng khi app CH đóng (cần VAPID); gộp sự vụ bàn giao; VietQR `DH_QR` còn TEST; camera/face-scan lỗi sâu iOS (Lockdown/Screen Time) — Aroma tự xử; `bh-toast` còn `pointer-events:auto` (nguy cơ ghost tương tự — chưa fix).

---

## 7. CẤU TRÚC SUPABASE — bảng & cột quan trọng (lấy đầy đủ theo Mục 9)

> Project ref `yeyiduztwdcyguivomxq`. ~66+ bảng. Dưới đây là cột hay dùng; cột chi tiết chạy query Mục 9.

- **`nhan_vien`** (PK `ma_nv`): ho_ten, **role (enum)**, **chuc_vu (text)**, **chuc_danh_m (text — raw cột M, dùng cho chức danh hiệu dụng & cơ động)**, mat_khau_hash, mat_khau_plain, da_doi_mk, ma_ch_mac_dinh, so_dien_thoai, email, ngay_vao_lam, trang_thai, **khu_vuc**, ten_ch_snapshot, avatar_url.
- **`quan_ly`** (PK `ma_ql`): ho_ten, **role (enum)**, **chuc_danh_m (text)**, mat_khau_hash, mat_khau_plain, da_doi_mk, **khu_vuc_phu_trach (ARRAY)**, so_dien_thoai, email, trang_thai, bo_phan(NULL).
- **`chuc_danh_quyen`** (PK `chuc_danh`): ten_hien_thi, quyen(jsonb), pham_vi(text), khu_vuc_phu_trach(jsonb), nhom, updated_at, updated_by.
- **`quyen_ca_nhan`** (PK `ma_nv`): ten_nv, quyen(jsonb), pham_vi, khu_vuc_phu_trach(jsonb).
- **`nhom_phan_quyen`** (PK `ten`): thu_tu.
- **`nhom_thanh_vien`**: nhom, loai('chuc_danh'|'ca_nhan'), ma, ten_hien_thi, thu_tu, PK(nhom,loai,ma).
- **`su_vu`** (PK `id` uuid): ban_giao_id, loai (TAI_SAN_KHONG_DAT/TIEN_LECH/HANG_CHENH...), ma_ch, ten_ch_snapshot, nguoi_tao_ma_nv/ten/chuc_vu, tieu_de, mo_ta, so_lieu(jsonb), anh_urls(ARRAY), muc_do(KHAN_CAP/QUAN_TRONG/CAN_THIET), trang_thai, **deadline_xu_ly (timestamptz)**, nguoi_phu_trach_ma_nv/ten, **nguoi_xu_ly_ma/ten/loai/ch (SINGLE — cần đổi sang nhiều cho 6.2)**, phan_hoi_xu_ly, phan_hoi_anh_urls, anh_phan_hoi, thoi_gian_tiep_nhan/bat_dau_xu_ly/phan_hoi/**xu_ly_xong**/dong, nguoi_dong_ma_nv/ten/vai_tro (CHECK ∈ TAI_KHOAN_CH/TRUONG_CA/QUAN_LY), ghi_chu_dong, ma_sv, **so_lan_bao_lai (int default 1)**, **thoi_gian_bao_lai_cuoi (timestamptz)**, da_escalate, created_at, updated_at.
  - **Trạng thái:** MOI_TAO → DA_TIEP_NHAN → DANG_XU_LY → DA_PHAN_HOI → DA_XU_LY_XONG → HOAN_TAT / HUY.
- **`su_vu_audit`**: su_vu_id, action (CREATE/UPDATE_REPEAT/RESPOND/PHAN_HOI...), ma_nv, ten_nv, vai_tro, noi_dung(jsonb) HOẶC payload(jsonb), created_at.
- **`su_vu_nguoi_xem`**: su_vu_id, ... (đếm số người xem).
- **`cham_cong`**: id, idempotency_key, ma_nv, ma_ch, loai(enum VAO_CA/RA_CA/VAO_GIUA_CA/RA_GIUA_CA), thoi_gian, lat, lng, khoang_cach_m, anh_url, ngay, xac_nhan, ma_ch_dieu_chinh, loai_dieu_chinh(enum), **nguon (text — gồm 'CO_DONG')**, device_info, ghi_chu, ten_ch_snapshot.
- **`gio_cong_ngay_ch`** (pre-computed): ma_nv, ngay, thu_tu, gio_vao/ra, loai_vao/ra, ma_ch_vao/ra, gio_cong, hop_le, ly_do_khong_hop_le, updated_at.
- **`tong_hop_thang`**: ma_nv, thang, so_ngay_cong, tong_gio_cong, break_phut.
- **`canh_bao`**: id, cham_cong_id, ma_nv, ma_ch, loai_canh_bao, noi_dung, gio_chamcong(time), ngay, trang_thai(DA_DUYET/TU_CHOI/CHO_DUYET/CHUA_GIAI_TRINH/DA_GIAI_TRINH), nguoi_duyet, ghi_chu_duyet.
- **`cua_hang`**: ma_ch, ten_ch, khu_vuc, lat, lng, dia_chi, trang_thai. **`app_settings`**: key, value(jsonb).

### RPC đã biết (không đầy đủ — lấy chi tiết Mục 9)
- **Auth/chung:** `fn_dang_nhap`, `fn_get_data_login`, `fn_doi_mat_khau_v2`, `fn_get_thong_bao`, `fn_get_all_settings`.
- **Phân quyền (cũ):** `fn_get_quyen_user(p_ma)`, `fn_save_quyen_chuc_danh`, `fn_list_chuc_danh`. Gate `_check_role_admin_qlns(p_admin)`.
- **Phân quyền (đợt mới `fn_pq_*`):** `fn_pq_tree`, `fn_pq_tim`, `fn_pq_them_thanh_vien`, `fn_pq_xoa_thanh_vien`, `fn_pq_ap_nhieu`, `fn_nhom_doi_ten`, `fn_nhom_xoa`.
- **Giờ công:** `fn_get_gio_cong_thang`, `fn_tong_hop_ngay`, `fn_ghi_cham_cong_v2(...,p_nguon)`, `fn_admin_sua_cham_cong`, `fn_duyet_canh_bao`, `fn_get_nhan_su_overview`, `fn_get_tong_hop_thang_all`, `fn_thong_ke_gio_cong_thang`.
- **Sự vụ:** `fn_su_vu_list(...,p_nguoi_xu_ly)`, `fn_su_vu_create` (→ jsonb, chống trùng + auto deadline), `fn_su_vu_tiep_nhan`, `fn_su_vu_bat_dau_xu_ly`, `fn_su_vu_phan_hoi` (2 overload — 8 tham số deadline bắt buộc; 12 tham số + nguoi_xu_ly_* deadline tùy chọn), `fn_su_vu_xac_nhan_xong(p_id,p_ma_nv,p_ten_nv)` (chỉ 1 người xử lý), `fn_su_vu_dong(p_id,p_ma_nv,p_ten_nv,p_vai_tro_dong,p_ghi_chu)` (đã chặn quyền), `fn_su_vu_huy`, `fn_su_vu_detail`, `fn_su_vu_delete`, `fn_su_vu_delete_bulk`, `fn_ban_giao_timeline_ql`. **Lưu ý: `fn_su_vu_hoan_tat` KHÔNG tồn tại** (comment cũ sai — QL đóng qua `fn_su_vu_dong`).
- **Khẩn cấp:** `fn_admin_emergency_delete(p_ma,p_password,p_tables[],p_confirm)`.

---

## 8. SQL GOM ĐỂ CHẠY LẠI CHO AN TOÀN (idempotent / CREATE OR REPLACE; có DROP khi đổi return type)

> Các file SQL đã giao gần đây — Aroma kiểm tra đã chạy chưa:
> - `sql_dot4_phanquyen_p3.sql` — bảng `nhom_thanh_vien` + các hàm `fn_pq_*` (Aroma đã chạy, xác nhận tree+tim chạy).
> - `sql_sync_cotM.sql` — 2 hàm batch ghi `chuc_danh_m` (đã chạy).
> - **`sql_su_vu_fix_quyen_trung.sql`** — gộp VIỆC 1 (khóa quyền đóng) + VIỆC 3 (chống trùng) + VIỆC 2 phần deadline. **Có `DROP FUNCTION fn_su_vu_create(...)` trước CREATE** (vì đổi uuid→jsonb). Nội dung chính:
>   - `ALTER TABLE su_vu ADD COLUMN IF NOT EXISTS so_lan_bao_lai int DEFAULT 1;`
>   - `ALTER TABLE su_vu ADD COLUMN IF NOT EXISTS thoi_gian_bao_lai_cuoi timestamptz;`
>   - `fn_su_vu_dong` — thêm chặn: `v_la_ql = EXISTS(quan_ly WHERE ma_ql=p_ma_nv)`, `v_la_ch = (p_ma_nv = su_vu.ma_ch)`, NOT cả hai → lỗi quyền.
>   - `DROP FUNCTION IF EXISTS public.fn_su_vu_create(uuid,text,text,text,text,text,text,text,text,jsonb,text[],text);`
>   - `fn_su_vu_create` → RETURNS jsonb `{id,trung,so_lan}`; tự gán `deadline_xu_ly` (24h/48h/7 ngày theo muc_do) + `nguoi_phu_trach_ten='Ban Quản lý'` khi tạo mới; gộp vào sự vụ cũ + `so_lan_bao_lai+1` + audit khi trùng.

### Kiểm tra nhanh sau khi chạy
```sql
-- VIỆC 1: phải trả lỗi quyền (NS00321 = cơ động)
SELECT id FROM su_vu WHERE trang_thai NOT IN ('HOAN_TAT','HUY') LIMIT 1;
SELECT fn_su_vu_dong('<uuid-thật>','NS00321','Test','TRUONG_CA');
-- Cột M:
SELECT ma_nv, role, chuc_danh_m FROM nhan_vien WHERE chuc_danh_m IS NOT NULL LIMIT 10;
```

> (Các gói SQL cũ vẫn cần kiểm tra đã chạy: bảng/hàm phân quyền cũ `chuc_danh_quyen` + `fn_get_quyen_user`/`fn_save_quyen_chuc_danh`/`fn_list_chuc_danh`; `su_vu.thoi_gian_xu_ly_xong` + `fn_su_vu_xac_nhan_xong`; `fn_admin_emergency_delete`. Nội dung gốc đã có trong các file SQL đã giao.)

---

## 9. CÁCH LẤY FULL CẤU TRÚC SUPABASE (đính kèm cho chat mới)

Chạy trên Supabase → SQL Editor, copy kết quả (Markdown) dán vào chat mới:

(a) Toàn bộ cột mọi bảng:
```sql
SELECT table_name, ordinal_position AS pos, column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_schema='public'
ORDER BY table_name, ordinal_position;
```
(b) Tất cả hàm RPC + tham số:
```sql
SELECT p.proname AS ten_ham, pg_get_function_identity_arguments(p.oid) AS tham_so
FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
WHERE n.nspname='public' ORDER BY p.proname;
```
(c) Định nghĩa đầy đủ 1 hàm (khi cần sửa):
```sql
SELECT pg_get_functiondef('TEN_HAM'::regproc);
```
(d) Enum:
```sql
SELECT t.typname, string_agg(e.enumlabel, ', ' ORDER BY e.enumsortorder) AS gia_tri
FROM pg_type t JOIN pg_enum e ON e.enumtypid=t.oid
JOIN pg_namespace n ON n.oid=t.typnamespace WHERE n.nspname='public'
GROUP BY t.typname ORDER BY t.typname;
```
→ Gửi (a) + (b) là đủ cho hầu hết việc; (c)/(d) khi đụng hàm/enum cụ thể.

---

## 10. NHẬT KÝ NỐI TIẾP (ghi thêm mỗi lần làm — KHÔNG xóa cũ)

- **v15.9** — Công cụ xóa dữ liệu khẩn cấp (tab Khẩn cấp, chỉ NS00490) + file bàn giao. SQL `fn_admin_emergency_delete` chờ chạy.
- **v16.71** — Fix mất chấm công: client chờ server xác nhận + retry, thất bại không ghi lịch sử giả.
- **v16.73** — Phân quyền: viết lại tab thành nhóm linh hoạt + multi-select + autocomplete (`07-phanquyen.js`). Backend `sql_dot4_phanquyen_p3.sql` (`fn_pq_*` + bảng `nhom_thanh_vien`) — Aroma đã chạy (tree+tim OK). **CHƯA runtime-test UI, CHƯA enforcement.**
- **v9.48 (ChamCongSync.gs)** — Fix đồng bộ cột M: thêm `chuc_danh_m` vào `syncNhanVienToSupabase` + `syncQuanLyToSupabase`. **CHỜ Aroma dán vào Apps Script + chạy ĐỒNG BỘ FULL + verify SELECT.**
- **v16.74 → v16.75 (Sự vụ)** —
  - VIỆC 1 ✅ khóa quyền đóng (backend `fn_su_vu_dong` + frontend ẩn nút).
  - VIỆC 3 ✅ chống trùng (`fn_su_vu_create` → jsonb, `so_lan_bao_lai`, badge "báo lại N lần").
  - VIỆC 2 ⚠️ một phần: ✅ auto deadline (24/48/7 ngày) + "Ban Quản lý" + countdown d/g/p/s realtime cả 2 phía. ❌ tự gán cơ động khu vực, ❌ 3 danh sách, ⚠️ chỉnh deadline/đổi người (chỉ gián tiếp).
  - SQL: `sql_su_vu_fix_quyen_trung.sql` (có DROP trước fn_su_vu_create vì đổi return type — đã sửa lỗi 42P13). **Aroma chạy lại cả file.**
- **Tồn đọng ưu tiên kế tiếp:** (1) Enforcement phân quyền — nối `coQuyen()` vào chức năng (cần `07-phanquyen.js` + `fn_get_quyen_user` def). (2) Hoàn tất cột M (FULL sync). (3) Sự vụ: tự gán cơ động khu vực (cần cột M + mô hình 1→nhiều người xử lý) + 3 danh sách + công cụ chỉnh deadline/đổi người.

---

*(Lần sau ghi tiếp ở đây: phiên bản — việc đã làm — SQL cần chạy — file đã build.)*

---

### ⏩ NỐI TIẾP (cập nhật đến v17.59 · 01/07/2026)

> **Lưu ý:** nhật ký trên dừng ở v16.75 (24/6). Quãng v16.76→v17.51 không ghi từng bản; mục này chốt **TRẠNG THÁI HIỆN TẠI** + chi tiết đợt gần nhất (v17.52→v17.59). Nguồn sự thật vẫn là Supabase + code repo.

**Kiến trúc auth (nhắc lại — quan trọng):** 2 bảng riêng `nhan_vien` (PK `ma_nv`, role NV/CTV, cột `chuc_danh_m` = chức danh viết tắt, **cơ động = `chuc_danh_m LIKE 'CD%'`** vd CDSG) + `quan_ly` (PK `ma_ql`, cột `role` = ADMIN/QLNS/QLBH). RPC admin tra `quan_ly` qua `role`. Không RLS, dùng SECURITY DEFINER + GRANT anon.

**HỆ ĐIỂM PHONG ĐỘ (mới — hoàn tất đợt này):**
- Kiến trúc: sự kiện trừ tính SỐNG từ dữ liệu gốc + bảng `diem_mien` (xóa điểm trừ = ghi 1 dòng miễn, giữ audit; bấm lại = khôi phục). Điểm = GREATEST(0, 10 − (số sự kiện − số miễn)) trong tháng. **Reset tự động theo tháng** (RPC mặc định tháng hiện tại).
- 5 máy dò (`fn_diem_su_kien_thang`): QUEN_RA (`cham_cong.nguon='AUTO_CLOSE'`), QUEN_VAO (`gio_cong_ngay_ch.ly_do_khong_hop_le='THIEU_VAO'`), THIEU_LICH (tuần T2–CN không có dòng `lich_ca`, deadline CN trước), THIEU_ANH (`muanon_tuan` đã kết thúc mà NV không có `muanon_baigui` SUBMITTED), THIEU_BANGIAO (CH có TC ngày đã qua mà không có `ban_giao` → TC đó −1). **Cơ động loại sạch** (`chuc_danh_m LIKE 'CD%'`).
- RPC: `fn_diem_chi_tiet(p_ma_nv,p_thang)`, `fn_diem_tat_ca(p_thang)`, `fn_toggle_mien_diem(p_ma_ql,p_ma_nv,p_loai,p_source_key,p_ngay,p_ly_do)` (chỉ ADMIN/QLNS), `fn_diem_nhan_vien` viết lại (thẻ Chấm công gọi, chỉ đọc field `diem`).
- **SQL:** `diem_he_thong.sql` (Aroma ĐÃ CHẠY). Trước đó `fn_diem_nhan_vien.sql` (bản baseline — đã bị bản mới thay).
- **UI:**
  - Thẻ điểm màn Chấm công (`page-chamcong`, `id="diem-card"`) + `taiDiemPhongDo()` trong `02-system.js` — ẩn nếu cơ động.
  - **Hub "ĐIỂM HỆ THỐNG"** (admin): file mới `js/admin/09-diem-hethong.js` (`diemHubOpen()`), launch trong menu phân hệ nhóm Nhân sự (`02-system.js`). Overlay: list hàng ngang (avatar·tên·thanh điểm·X/10, màu theo điểm), lọc khu vực, đổi tháng ‹›, bấm NV → xổ chi tiết + nút Xóa điểm trừ/Khôi phục.
  - **Thẻ điểm + lịch sử trừ tab Tài khoản** (`page-taikhoan`, `id="tk-diem-wrap"`) + `taiDiemTaiKhoan()` gọi trong `renderTaiKhoan()` — ẩn nếu cơ động.

**SỬA LỖI QUY TRÌNH đợt này:**
- **TC ra ca cuối ngày** (`08-truongca.js` `tcAskRaCaTransfer`): dialog 2 lối — *chuyển cho người còn ca* HOẶC nút **"Ra ca cuối ngày — đóng cửa hàng"** (không chuyển, gọi `tcRaCaSkip`). (Sửa lại việc siết bắt buộc chuyển ở v17.54.)
- **GAS `ChamcongSync.gs`**: menu mới **"Tổng hợp GIỜ CÔNG (chọn KHOẢNG NGÀY)"** (`menuTongHopGioCongKhoang`) — nhập ngày bắt đầu/kết thúc, mặc định tháng hiện tại; `syncTongHopGioCong(p_tu,p_den)` lặp từng tháng qua RPC `fn_thong_ke_gio_cong_thang` rồi lọc đúng khoảng (KHÔNG sửa RPC). Giải quyết mất dữ liệu khi qua tháng mới (dữ liệu gốc vẫn ở Supabase, query lại là có). **Đề xuất chưa làm:** ghi kết quả khoảng ra tab riêng theo tháng để lưu vĩnh viễn.
- Trước đó (cùng chuỗi gần đây): `fix_login_chan_inactive.sql` (chặn tài khoản INACTIVE đăng nhập — ĐÃ CHẠY), `fn_admin_sua_cham_cong_truongca.sql` (Sửa lịch thêm cờ TC, param `p_truong_ca` — ĐÃ CHẠY), GAS thêm sheet "TỔNG HỢP CỬA HÀNG" + giờ công dạng số thập phân, GAS prune xóa tài khoản (`fn_prune_danh_sach`).

**LỀ GIAO DIỆN:**
- Mobile: `.header-inner` padding 20px→14px (khớp mọi card 14px). — `css/01-base.css`.
- PC (≥1024px): gom 5 trang phone-style (chấm công, lịch ca, giờ công, mẫu nón, chương trình) cùng khổ 600px; bỏ cap 560px của `.ct-wrap`. — `css/04-responsive.css`, `css/06-modules.css`.

**Bản version:** hiện **v17.59**. Quy tắc bump: 5 chỗ đồng thời (index.html `?v=`, sw.js `nonson-vX`, `02-system.js sys.cache_version`, login sub, tab Tài khoản) — dùng `perl -i -pe 's/17\.NN/17.MM/g' index.html sw.js js/core/02-system.js` + SQL `app_settings sys.cache_version`.

**Tồn đọng:** (1) Enforcement phân quyền (menu chưa nối `coQuyen()`). (2) Khóa TC ra ca phía server trong `fn_ghi_cham_cong_v2` (frontend đã khóa mềm; server chưa — cần logic "ai là TC hiện tại", tham khảo `fn_truong_ca_trang_thai`). (3) Tab riêng lưu tổng hợp giờ công theo tháng (đề xuất). (4) Máy dò THIEU_LICH/THIEU_ANH dùng existence, chưa xét nộp trễ so với deadline (chấp nhận cho v1).

---

## ⏩ NỐI TIẾP (v17.60 · 01/07/2026 — cùng ngày, sau v17.59)

**GAS `ChamcongSync.gs` — sửa TIMEOUT đồng bộ 5 bảng** (bảng DATA CHẤM CÔNG ~27k dòng, tăng ~1.500 dòng/ngày):
- Nguyên nhân chính: `Utilities.formatDate` gọi ~108k lần (rất chậm) + chạy chung 5 bảng > 6 phút.
- Sửa: (1) helper `_ccVN(iso)` format nhanh UTC+7 bằng JS thuần (thay toàn bộ `Utilities.formatDate` trong `syncChamCongFromSupabase` — doiMap + rows); (2) `CFG.CC_SO_NGAY_SHEET=45` → bảng CC chỉ lấy 45 ngày gần nhất (`&thoi_gian=gte.<cutoff>`); (3) menu mới **"Refresh CHỈ Chấm công (bảng lớn)"** (`menuRefreshChiCC`) chạy riêng, không cộng dồn 4 bảng kia.
- Lịch sử đầy đủ vẫn ở Supabase; xem tháng cũ qua menu "Tổng hợp GIỜ CÔNG (chọn KHOẢNG NGÀY)". Chỉnh `CC_SO_NGAY_SHEET` nếu cần nhiều/ít hơn. **GAS-only, không bump version.**

**Cửa hàng "Văn Phòng" KHÔNG cần trưởng ca** (bảng `cua_hang` KHÔNG có cột phân loại — nhận theo `ten_ch`):
- Nhân viên ở Văn Phòng bấm chuyển TC nhầm → sinh các dòng chuyển ca rác. Dòng tự sinh này **`nguon` ≠ `AUTO_CHUYEN_TC`** (ghi chú "Tự động chốt giờ Trưởng ca khi chuyển / nhận vai trò Trưởng ca / vào ca lại (nhân viên thường)"), **không có GPS**.
- SQL dọn: `xoa_chuyen_tc_vanphong_0107_v2.sql` — lọc theo `ten_ch_snapshot ILIKE '%Văn Phòng%'` + `ghi_chu ILIKE '%Trưởng ca%' OR '%vào ca lại%'` (KHÔNG theo nguon), xóa + `fn_tong_hop_ngay` tính lại giờ công. (Bản v1 lọc nguon='AUTO_CHUYEN_TC' → trượt.)
- **HƯỚNG XỬ LÝ (Aroma chốt):** KHÔNG hardcode chặn TC phía frontend. Thay bằng **tính năng admin (làm sau)**: thêm cờ "không cần trưởng ca" cho cửa hàng — đề xuất cột `cua_hang.khong_can_tc` (bool) hoặc list `ma_ch` trong `app_settings` — + toggle trong tab Admin; dialog/logic TC đọc cờ đó để bỏ qua ở các CH đánh dấu. Dữ liệu rác trước mắt đã dọn bằng SQL.

**v17.60 — sửa thẻ "Hệ thống tự động" đếm ra 0** (`js/pages/02-nhansu.js`, Nhân sự → Lịch sử chấm công):
- Cũ: auto = **chỉ** `nguon==='AUTO_CLOSE'` (5 chỗ: HTML onclick, đếm, tag, lọc, card active) → sót ca chuyển TC / tự đóng có nguon khác → ra 0.
- Sửa: helper `_ccIsAuto(r)` = `ghi_chu` bắt đầu "Tự động" **hoặc** `nguon` ∈ (AUTO_CLOSE, AUTO_CHUYEN_TC). Filter thẻ đổi sang sentinel `'AUTO'` (nhánh `list.filter(_ccIsAuto)`); onclick HTML → `lscFilterByNguon('AUTO')`; card active theo `'AUTO'`.
- Files đổi: `index.html` (onclick + version), `js/pages/02-nhansu.js` (helper + 4 chỗ), `sw.js` + `js/core/02-system.js` (version).

**Bản version:** **v17.60**. SQL app_settings: `INSERT INTO app_settings (key,value,updated_at) VALUES ('sys.cache_version','"v17.60"'::jsonb,now()) ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value, updated_at=now();`

---

## ⏩ NỐI TIẾP (v17.61 · 01/07/2026 — audit điểm trừ)

**Bối cảnh:** Aroma báo điểm trừ sai (NS00959 bị trừ "thiếu ca" oan; CTV0207 thiếu ca không bị trừ). Audit ra 2 gốc.

**GỐC 1 — Ghép giờ công vs chuyển TC (`fix_giocong_chuyen_tc_v3.sql`, backend, Aroma chạy):**
- Chuyển TC tự đẻ 2 dòng bookkeeping: auto-RA (đóng TC) + auto-VÀO "vào ca lại" (`nguon='AUTO_CHUYEN_TC'`), cách ~1s. Đây KHÔNG phải mốc làm việc thật; NV KHÔNG sai.
- Bản v2 lọc cặp này bằng "hàng xóm liền kề" (LEAD/LAG) → **trượt khi ra-ca-THẬT chen giữa** (NS00959: auto-RA 11:11:59 · ra-thật 11:12:00.794 · auto-VÀO 11:12:00.862) → đẻ 2 phiên rác THIEU_VAO + THIEU_RA → trừ điểm oan.
- **v3:** nhận cặp theo **cửa sổ ±5s (EXISTS)**, bất kể dòng thật chen giữa. Giữ auto-RA đơn lẻ (ca "chuyển TC rồi nghỉ" cũ). Cuối file tự `fn_tong_hop_ngay` lại cho MỌI NV từng chuyển TC (theo từng tháng). KHÔNG xoá dữ liệu.

**GỐC 2 — Máy dò (`diem_may_do_v2.sql` = fn_diem_su_kien_thang v2, backend). Quy tắc Aroma chốt:**
- **Quên ra ca:** thêm phiên `THIEU_RA` (vào chưa ra) bên cạnh `AUTO_CLOSE` (cùng loại QUEN_RA, source_key `...#thu_tu#RA`). **CHỈ tính `ngay < CURRENT_DATE`** — ca đang mở hôm nay (đang làm việc, chưa tới giờ ra) cũng là THIEU_RA nhưng KHÔNG phải quên → loại ra.
- **Bổ sung ca (loại MỚI `BO_SUNG`):** mỗi dòng `nguon='BO_SUNG_NV'` = 1 điểm ("quên mới bổ sung"), source_key = cham_cong.id.
- **Thiếu bàn giao:** đổi từ "chỉ TC" → **MỌI nhân viên (trừ cơ động) có chấm công tại CH đó ngày đó** khi CH có TC on-duty mà không có `ban_giao`. source_key `ma_ch#ngay` (mỗi NV 1 dòng).
- **CTV VẪN tính đủ** (kể cả THIEU_LICH/THIEU_ANH). **Nhiều lỗi/ngày = đếm từng lỗi** (source_key khác nhau, không trùng). QUEN_VAO/THIEU_LICH/THIEU_ANH giữ nguyên.
- KHÔNG có tầng "duyệt thì tha" — admin dùng nút "Xóa điểm trừ" (diem_mien) cho ngoại lệ.

**Frontend v17.61:** thêm nhãn/màu loại `BO_SUNG` ('Bổ sung ca', teal #0D9488) vào 2 map: `_diemLoai` (js/admin/09-diem-hethong.js) + `_lo` (js/core/02-system.js ~953). Files đổi: 09-diem-hethong.js, 02-system.js, index.html+sw.js (version).

**THỨ TỰ CHẠY:** (1) `fix_giocong_chuyen_tc_v3.sql` → (2) `diem_may_do_v2.sql` → (3) giải nén `chamcong_v17.61_files.zip` → (4) SQL app_settings v17.61 → vào hub "Điểm hệ thống" Tải lại.

**TỒN ĐỌNG:** chặn TC ở Văn Phòng (tính năng admin, chưa làm — xem mục v17.60). Cờ "không cần TC" cho CH cũng sẽ giúp THIEU_BANGIAO không trừ oan NV ở CH không cần bàn giao.

**SQL app_settings v17.61:** `INSERT INTO app_settings (key,value,updated_at) VALUES ('sys.cache_version','"v17.61"'::jsonb,now()) ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value, updated_at=now();`

---

## ⏩ NỐI TIẾP (máy dò điểm v3 — SỬA TRỪ ĐÚP · 01/07/2026)

**`diem_may_do_v3.sql` THAY `diem_may_do_v2.sql`** (v2 bị trừ đúp: bổ sung ca tạo dòng chấm chưa đối ứng → phiên "thiếu ra" → đếm 2 lần "Bổ sung ca" + "Quên ra ca" cho cùng 1 sự việc).

**Mô hình v3 — đếm quên chấm THEO PHIÊN giờ công:**
- Mỗi PHIÊN (gio_cong_ngay_ch) có **dấu hiệu chắc chắn** = 1 điểm: dòng chấm `BO_SUNG_NV` **hoặc** `AUTO_CLOSE` (khớp `cham_cong.thoi_gian = g.gio_vao/gio_ra`).
- 1 phiên dù vừa bổ sung vừa tự đóng → **1 điểm** (ưu tiên nhãn BO_SUNG, else QUEN_RA). source_key = `ma_nv#ngay#thu_tu` → không trùng.
- **BỎ 2 máy dò thô THIEU_VAO / THIEU_RA** (cũ). Lý do: phiên đang mở (đang làm) + chấm sai loại (bấm nhầm Vào/Ra) đều KHÔNG có 2 dấu hiệu trên → không tính → hết trừ oan người đang làm + hết nhầm quên với thao tác sai.
- Nguyên tắc chốt: **hành động "bổ sung ca" là căn cứ phân biệt quên-thật với bấm-nhầm** — không đoán trong ngày.
- THIEU_BANGIAO / THIEU_LICH / THIEU_ANH giữ nguyên. Dùng lại nhãn frontend BO_SUNG + QUEN_RA → **KHÔNG bump version** (v17.61 vẫn là bản frontend hiện hành).

**Chạy:** `fix_giocong_chuyen_tc_v3.sql` (nếu chưa) → `diem_may_do_v3.sql` → vào hub Điểm hệ thống Tải lại. (KHÔNG cần chạy diem_may_do_v2 nữa.)

---

## ⏩ NỐI TIẾP (v17.63 · 02/07/2026 — UI: Timeline + 2 overlay + phân tích lỗi)

**3 việc UI (làm chung 1 patch):**

1. **Tab Timeline (bàn giao QL, `js/admin/05-bangiao-ql.js`):** bỏ 2 dropdown "Mọi khu vực"/"Mọi cửa hàng", thay bằng 1 ô typeahead "Cửa hàng / khu vực" y chang tab Sự vụ (hàm `bgqlTlSearchInput/Label/PickKV/PickCH/Clear`, dd `#bgql-tl-search-dd`). Bố cục lọc **2×2**: [khoảng ngày · tình trạng] / [sắp xếp · ô tìm].

2. **Giám sát Trưởng ca (`js/pages/08-truongca.js`, tcOpenGiamSat…tcGsRender viết lại):** banner **xanh gradient + hình tròn nền**; ô typeahead khu vực/cửa hàng (`tcGsSearchInput/PickKhu/PickCh/Clear`); **4 thẻ số liệu bấm-để-lọc** (Tất cả / Có TC / Chưa có TC / Lỗi 2+ TC) qua `tcGsQuick(q)`. State: `_tcGsKhu/_tcGsCh/_tcGsQuick`. Dữ liệu vẫn từ `fn_truong_ca_toan_chuoi`.

3. **Điểm hệ thống (`js/admin/09-diem-hethong.js` viết lại):** banner **cam gradient + hình tròn nền**; ô typeahead **khu vực/cửa hàng/tên NV** (`diemSearchInput/PickKhu/PickCh/PickNv/Clear`); **sort** (điểm ↑/điểm ↓/lỗi nhiều→ít/tên); chip khu vực giữ; **thẻ "Kiểm soát điểm trừ"** = tổng quan (NV bị trừ · tổng lỗi · điểm TB) + **thống kê lỗi theo loại dạng bar, bấm loại để lọc danh sách** (`diemHubLoai`). State: `_diemHub{khu,ch,nv,loai,sort,…}`.

**Backend cho Điểm (`diem_tat_ca_v2.sql`, Aroma chạy):** mở rộng `fn_diem_tat_ca` — mỗi NV thêm `ma_ch/ten_ch` (cửa hàng mặc định, cho typeahead cửa hàng) + `cac_loai` (mảng loại đang mắc, cho lọc theo loại) + trả `thong_ke_loai` (đếm lỗi chưa-miễn theo loại, cho phân tích). Gọi máy dò 1 lần (MATERIALIZED). Frontend chỉ cần 1 RPC.

**Bản version: v17.63.** SQL app_settings: `INSERT INTO app_settings (key,value,updated_at) VALUES ('sys.cache_version','"v17.63"'::jsonb,now()) ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value, updated_at=now();`

**THỨ TỰ CHẠY:** (1) `diem_tat_ca_v2.sql` → (2) giải nén `chamcong_v17.63_files.zip` → (3) SQL app_settings v17.63 → mở lại các màn.

**TỒN ĐỌNG:** chặn TC ở Văn Phòng (tính năng admin cờ "không cần TC" — chưa làm). "Cửa hàng" trong Điểm hiện lấy theo cửa hàng mặc định của NV (nhan_vien.ma_ch_mac_dinh), không phải nơi phát sinh lỗi.

---

## ⏩ NỐI TIẾP (v17.64 · 02/07/2026 — tinh chỉnh Điểm hệ thống)

Theo 5 yêu cầu tinh chỉnh của Aroma (`js/admin/09-diem-hethong.js` viết lại):
1. Banner **bo góc 16px + có độ hở** (inset: wrap `padding:12px 14px 2px`, overlay nền #F1F5F9).
2. Gradient **đậm TRÁI → nhạt PHẢI**: `linear-gradient(100deg,#C2410C,#EA580C,#FB923C)` (đảo lại so với v17.63).
3. **Bộ lọc 1 hàng**: ô tìm khu vực/cửa hàng/NV (flex) + select **loại lỗi** (`diemHubSetLoai`, options từ thong_ke_loai) + select **sort** (điểm ↑/↓, lỗi, tên). Đồng bộ với bar phân tích (`diemHubLoai` toggle).
4. **Bỏ chip khu vực** (lọc khu vực giờ qua ô tìm). Lề 14px + bo góc thống nhất.
5. **Avatar = ẢNH nhân viên** (`avatar` từ RPC), fallback chữ cái nếu lỗi ảnh; **rê chuột phóng to** (`diemAvatarZoom/Unzoom`, popup 170px fixed).

**Backend (`diem_tat_ca_v3.sql`, Aroma chạy):** `fn_diem_tat_ca` thêm field `avatar` = `nhan_vien.avatar_url` (cho avatar list). Các field khác giữ như v2.

**Bản version: v17.64.** SQL app_settings: `INSERT INTO app_settings (key,value,updated_at) VALUES ('sys.cache_version','"v17.64"'::jsonb,now()) ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value, updated_at=now();`

Chạy: (1) `diem_tat_ca_v3.sql` → (2) giải nén `chamcong_v17.64_files.zip` → (3) SQL app_settings v17.64 → mở lại Điểm hệ thống.
(Ghi chú: có thể áp cùng cách bo-góc/gradient/avatar cho overlay Giám sát TC nếu anh muốn đồng bộ — chưa làm, chờ anh.)

---

## ⏩ NỐI TIẾP (v17.65 · 02/07/2026)
- **Điểm hệ thống:** BỎ khối "Kiểm soát điểm trừ" (analytics) khỏi body — `_diemHubPaint` giờ chỉ render list. Filter loại lỗi + sort ở hàng trên vẫn giữ. (`_diemHubAnalyticsHtml` còn trong file nhưng không gọi.)
- **Giám sát Trưởng ca:** header đổi sang chuẩn như Điểm — banner **bo góc 16px + độ hở** (wrap padding 12px 14px 2px, nền overlay #F1F5F9), gradient **đậm trái → nhạt phải** `linear-gradient(100deg,#0F6E56,#149C74,#34D399)`; controls/body lề 14px.
- **v17.65.** app_settings: `INSERT INTO app_settings (key,value,updated_at) VALUES ('sys.cache_version','"v17.65"'::jsonb,now()) ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value, updated_at=now();`

---

## ⏩ NỐI TIẾP (v17.66 · 02/07/2026 — ẩn dòng auto chuyển TC khỏi hiển thị)

**Vấn đề:** chuyển TC tự sinh dòng "Tự động chốt giờ Trưởng ca khi chuyển" + "Tự động vào ca lại (nhân viên thường)" — các dòng này hiển thị ở app mọi tài khoản (nhân viên + admin) gây nhiễu. Yêu cầu: chỉ giữ trên Google Sheet, ẨN khỏi app. **Không ẩn auto-close (quên ra).**

**Cách làm (frontend-only, không đụng backend/giờ công — giờ công đã đúng từ v3):**
- Helper `_ccHideAutoTc(ghiChu)` (js/core/02-system.js): true nếu `ghi_chu` bắt đầu "Tự động" VÀ chứa "Trưởng ca" hoặc "vào ca lại". (RPC `fn_get_lich_su_hom_nay` KHÔNG trả `nguon` nên lọc theo ghi chú.)
- **Nhật ký chấm công NV** (`taiLichSu`) + **tóm tắt ca** (`hienTomTatCa`): bỏ qua dòng khớp `_ccHideAutoTc`.
- **Lịch sử chấm công admin** (js/pages/02-nhansu.js): `all = all.filter(r => r.nguon !== 'AUTO_CHUYEN_TC')` ngay sau khi fetch (có field nguon ở đây) → ẩn khỏi cả list + stats. Thẻ "Hệ thống tự động" giờ chỉ còn đếm AUTO_CLOSE.
- Giờ công NV/QL dùng session server (`fn_get_gio_cong_thang`, đã sạch nhờ v3) → không đổi.

**v17.66.** app_settings: `INSERT INTO app_settings (key,value,updated_at) VALUES ('sys.cache_version','"v17.66"'::jsonb,now()) ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value, updated_at=now();`

---

## ⏩ NỐI TIẾP (máy dò điểm v4 · 02/07/2026)
**`diem_may_do_v4.sql` THAY `diem_may_do_v3.sql`** — chỉ 1 thay đổi ở máy dò THIEU_BANGIAO: **loại cửa hàng Văn Phòng + Cơ Động** khỏi việc xét thiếu bàn giao:
```
AND COALESCE(cc.ten_ch_snapshot,'') NOT ILIKE '%văn phòng%'
AND COALESCE(cc.ten_ch_snapshot,'') NOT ILIKE '%cơ động%'
```
→ nhân viên chấm công tại CH "Văn Phòng"/"Cơ Động …" không bị trừ điểm thiếu bàn giao. Các máy dò khác giữ nguyên. Backend-only, KHÔNG đổi frontend/version.
Chạy: `diem_may_do_v4.sql` → hub Điểm hệ thống Tải lại.
(Ghi chú: khi làm cờ "không cần TC/bàn giao" cho cửa hàng sau này, nên thay cách lọc theo-tên này bằng cờ trong bảng cua_hang cho chuẩn.)

---

## ⏩ NỐI TIẾP (máy dò điểm v5 · 02/07/2026)
**`diem_may_do_v5.sql` THAY v4** — THIEU_BANGIAO loại thêm **Hội Chợ** + **Đội SALE**. Tổng cộng không xét bàn giao cho: Văn Phòng, Cơ Động, Hội Chợ, Đội SALE.
```
AND COALESCE(cc.ten_ch_snapshot,'') NOT ILIKE '%hội chợ%'
AND COALESCE(cc.ten_ch_snapshot,'') NOT ILIKE '%đội sale%'
AND COALESCE(cc.ten_ch_snapshot,'') NOT ILIKE '%doi sale%'
AND COALESCE(cc.ghi_chu,'')         NOT ILIKE '%đội sale%'   -- NV đội SALE hỗ trợ tại CH thường
```
(Đội SALE bắt cả tên CH "Đội SALE XX" lẫn ghi_chu "[Đội SALE XX] hỗ trợ…" — đúng cách app nhận diện.) Backend-only, KHÔNG đổi frontend/version. Chạy `diem_may_do_v5.sql` → hub Điểm hệ thống Tải lại.

---

## ⏩ NỐI TIẾP (máy dò điểm v6 · 02/07/2026)
**`diem_may_do_v6.sql` THAY v5** — 4 nơi đặc biệt (Văn Phòng, Cơ Động, Hội Chợ, Đội SALE) giờ KHÔNG bị xét cả **Thiếu lịch** + **Thiếu ảnh** (ngoài Thiếu bàn giao đã bỏ ở v5). Vì đây là quy tắc bán lẻ, không hợp văn phòng/đội sự kiện.
- Thiếu lịch + Thiếu ảnh: thêm `LEFT JOIN cua_hang ch0 ON ch0.ma_ch = nv.ma_ch_mac_dinh` + loại `ch0.ten_ch NOT ILIKE` (văn phòng/cơ động/hội chợ/đội sale/doi sale) — tức lọc theo **cửa hàng mặc định của NV**.
- GIỮ: Quên ra ca / Bổ sung ca (attendance) vẫn tính cho các nơi này (họ vẫn chấm công vào/ra).
Backend-only, KHÔNG đổi frontend/version. Chạy `diem_may_do_v6.sql` → hub Tải lại.

---

## ⏩ NỐI TIẾP (máy dò điểm v7 · 02/07/2026) — dùng v7, BỎ v6 (v6 miễn lịch/ảnh cho cả 4 nơi = quá)
**`diem_may_do_v7.sql` THAY v5/v6.** Hai thay đổi:
1. **Thiếu bàn giao — CHỈ trừ TRƯỞNG CA** (`cc.truong_ca = true`), thành viên khác KHÔNG bị trừ (trước v7 trừ tất cả thành viên). Vẫn loại 4 nơi (VP/Cơ Động/Hội Chợ/Đội SALE) khỏi xét bàn giao.
2. **Thiếu lịch + Thiếu ảnh — CHỈ Văn Phòng được miễn** (join `cua_hang ch0` theo `nv.ma_ch_mac_dinh`, `ch0.ten_ch NOT ILIKE '%văn phòng%'`). Cơ Động đã miễn sẵn qua CD%; Hội Chợ/Đội SALE VẪN xét lịch/ảnh (khác v6).
- Quên ra ca / Bổ sung ca: giữ nguyên cho mọi nơi.
Backend-only, KHÔNG đổi frontend/version. Chạy `diem_may_do_v7.sql` → hub Tải lại.

---

## ⏩ NỐI TIẾP (v17.67 · 03/07/2026 — modal Bổ sung ca: chọn ngày trong tháng, bỏ quota)
**Frontend (index.html + js/pages/03-donnghi-bosung.js + js/core/02-system.js):**
- Modal "Xin bổ sung ca": bỏ 2 nút Hôm nay/Hôm qua + ô quota → thay bằng **`<input type="date" id="bsc-ngay">`** với `min = đầu tháng`, `max = hôm nay` (chọn bất kỳ ngày trong tháng).
- `bscChonNgay` → thay bằng `bscSetupNgay()` (set default hôm nay + min/max). `moModalBoSungCa` bỏ load quota. `guiBoSungCa` thêm validate ngày trong tháng + bỏ quota khỏi toast.
- Bỏ badge "Còn X/3" ở menu (index.html span + fetch trong 02-system.js ~1112). (Quota giải trình/sửa CB ở 02-system ~3628 là feature KHÁC, giữ nguyên.)
- Lý do bỏ quota: đã có hệ điểm trừ (loại BO_SUNG) kiểm soát.

**⚠️ BACKEND CÒN TỒN — CHỜ SOURCE:** RPC `fn_nv_bo_sung_ca` (không có trong tài liệu) hiện có thể vẫn chặn hôm-nay/hôm-qua + quota 3/tháng. Cần Aroma gửi source để sửa: (a) bỏ giới hạn ngày (cho phép mọi ngày trong tháng, ≤ hôm nay), (b) bỏ quota. Trước khi sửa backend, nếu RPC chặn thì chọn ngày cũ/quá 3 lần sẽ báo lỗi.

**v17.67.** app_settings: `INSERT INTO app_settings (key,value,updated_at) VALUES ('sys.cache_version','"v17.67"'::jsonb,now()) ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value, updated_at=now();`

---

## ⏩ NỐI TIẾP (fn_nv_bo_sung_ca v2 · 03/07/2026) — hoàn tất backend bổ sung ca
Đã có source (2 overload). `fn_nv_bo_sung_ca_v2.sql` sửa **CẢ 2 bản** (6 & 7 tham số):
- `v_min_date = date_trunc('month', now VN)::date` (đầu tháng) thay cho `v_today - lui_days` → cho bổ sung **bất kỳ ngày trong tháng** (đến hôm nay). Khớp frontend v17.67 (input date min=đầu tháng, max=hôm nay).
- **BỎ chặn giờ 22h** (khối `v_chan_gio`) và **BỎ chặn quota** (khối `>= v_quota_max`). Đã có hệ điểm trừ BO_SUNG kiểm soát.
- Vẫn ghi `nv_quota_sua.so_lan_bo_sung_ca +1` (tra cứu) nhưng không chặn. Giữ nguyên: ghi cham_cong (nguon BO_SUNG_NV/CO_DONG), canh_bao, auto-duyệt cùng CH, thông báo QLNS/ADMIN, audit_log.
Backend-only, KHÔNG đổi frontend/version. Chạy `fn_nv_bo_sung_ca_v2.sql`.

**Cũng đã xong (data):** `fix_admin_trangthai.sql` — chuẩn hoá `quan_ly.trang_thai` về 'ACTIVE' → tài khoản ADMIN 1670 (Trần Thị Thu Hương) hết mất quyền duyệt/sửa. (Gốc: `_check_role_admin_qlns` chỉ nhận 'ACTIVE'; tài khoản tạo với 'ĐANG LÀM VIỆC' bị chặn. Nếu muốn bền hơn có thể sửa hàm đó nhận nhiều biến thể trạng thái — chưa cần vì đã chuẩn hoá data.)

---

## ⏩ NỐI TIẾP (v17.68 · 05/07/2026 — ĐẠI TU giao diện + phân quyền + RÀ LỖI CHỨC NĂNG 6 module)

> Phiên này Claude làm RẤT LỚN, TOÀN BỘ trên **nhánh git `fix-test`** (KHÔNG commit thẳng main). **15 commit, đều nằm trong release v17.68.** Aroma ĐÃ chạy 2 SQL (mục dưới) + ĐÃ test một vòng OK, **CHƯA merge `fix-test`→`main`**.
>
> **Quy tắc phiên (Aroma chốt):** sửa trên nhánh `fix-test`; KHÔNG tự chạy DDL (repo chỉ có **anon key** `sb_publishable_...` ở js/core/01-config.js:9 → không chạy được `CREATE FUNCTION`/SQL tùy ý; Aroma chạy tay — nếu sau cấp service_role key/connection string thì Claude tự chạy được); hỏi/verify trước, dần nới thành chủ động.

### 2 SQL Aroma ĐÃ CHẠY (production)
1. `INSERT INTO app_settings (key,value,updated_at) VALUES ('sys.cache_version','"v17.68"'::jsonb,now()) ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value, updated_at=now();`
2. `CREATE OR REPLACE FUNCTION fn_get_quyen_user(p_ma text)` — **đọc thêm `quyen_ca_nhan`** (override chuc_danh_quyen nếu có + mảng không rỗng) + `da_cau_hinh = (chức danh OR cá nhân)`. Lý do: hàm cũ chỉ đọc `chuc_danh_quyen` → set quyền cho **CÁ NHÂN** không load = 1 phần gốc lỗi (a). Nay quyền chức danh + cá nhân đều vào SESSION.

### Bump version
v17.67 → **v17.68**, 5 chỗ: index.html `?v=` (37), login sub, tab Tài khoản, sw.js CACHE_VERSION, 02-system `sys.cache_version`.

### ĐÃ LÀM (15 commit fix-test)
**A. GIAO DIỆN.** Bỏ hết tím/indigo (Thiếu lịch #7C3AED→cyan #0284C7; BXH bán chạy is-me→xanh chủ đạo, rank-10→xanh dương đậm; icon Lịch sử duyệt→xanh). Chuẩn hóa 4 ô search (Điểm HT/Giám sát TC/Bàn giao QL/Sự vụ) về kiểu `.suggest-list` màn Chấm công (bo 14px, shadow mềm, hover xanh, dòng chính xanh #0F6E56 / dòng phụ xám); Sự vụ đổi `<datalist>`→typeahead tự chế (`bgSvSearchInput`/`bgSvPickStore` ở 06-bangiao.js). Banner overlay Điểm HT (cam)/Giám sát TC (xanh)/Chương trình KM/Sự vụ KV → recipe `.cc-hero`, thêm token `--cc-hero-gradient-cam`/`--cc-hero-shadow-cam` (00-tokens.css). **Kích thước header đồng bộ theo CHUẨN LỊCH `.cc-hero-page` (padding 14/18, bubble 150/80, title 20/700, label 10):** kéo `.cc-hero` (Chấm công), 2 overlay, ct-banner, Sự vụ KV về đúng — dh-hero (Đơn hàng, back nav) + nvai (AI chat) GIỮ vì UX riêng. Overlay nền #F1F5F9→#f4f3ef; bỏ font Plus Jakarta Sans thừa. Dọn tên class: `--purple*`→`--teal-dark*` (tránh trùng `--teal` #14B8A6 ở 12-bangiao), `.bh-ql-stat.purple`→`.teal`, `.mna-tq-card.a-violet`→`.a-teal`; thẻ "Quản lý" rename `violet`→`teal` (giữ màu teal, Aroma dặn KHÔNG xanh dương); bỏ emoji chip mức độ + ★ badge phân quyền. **GIỮ CÓ CHỦ ĐÍCH** (Aroma giao Claude quyết): theme navy/teal/gold Bàn giao (12-bangiao.css ghi "per design rules") + dark+gold Đơn hàng Điều phối — cohesive; heading navy #0F2E45 (68 chỗ) giữ.

**B. PHÂN QUYỀN.** Thêm danh mục `PQ_GROUPS` (07-phanquyen.js) cho tính năng mới: `nhansu.giamsat`, `diem.xem`, `diem.quanly`, `lichca.hoatdong`; gán mã đúng cho `HUB_GROUPS` (bỏ mượn `nhansu.xem`); `PQ_DEFAULT` QLNS/QLBH cộng thêm. **Probe xác nhận cả 8 RPC nghi thiếu ĐỀU CÓ THẬT** (fn_nhom_luu, fn_list_nv_theo_chuc_danh, fn_save_quyen_ca_nhan, 4× fn_su_vu_co_dong_*, dh_fn_dieu_phoi — tài liệu cũ liệt kê thiếu). Enforcement: hub visibility đã cộng-thêm qua `_hubItemVisible`/`_quyenCauHinh`. **Backend action-RPC (fn_toggle_mien_diem, fn_duyet_canh_bao...) VẪN check ROLE ADMIN/QLNS** → non-QLNS có quyền vẫn bị backend chặn HÀNH ĐỘNG. Quyết định (Aroma OK): KHÔNG refactor loạt RPC (rủi ro bảo mật production); cần trao quyền quản lý → gán vai trò, hoặc yêu cầu cụ thể thì sửa từng RPC.

**C. ĐẤU NỐI UI-RPC.** 27 chỗ `throw new Error((data&&data.error)||error.message)` → `(error||{}).message` (hết crash TypeError che lỗi khi error=null). Biên bản bàn giao `_demSv` đếm nhầm sự vụ tạo-lỗi thành "mới" → thêm `svFail` + cảnh báo.

**D. RÀ LỖI CHỨC NĂNG (6 agent quét, Claude verify code thật):**
- **BÀN GIAO:** `bgSwitchSub('today')` subtab không tồn tại → **trang trắng sau MỖI lần gửi biên bản** (đổi `'timeline'`); màn "Xác nhận trước khi gửi" phân loại sai mã (`'D'/'K'/'KC'` thay vì thực tế `'BT'/'KO'/'VD'`) → "Bình thường"/"Không có" **luôn = 0** (sửa mã + nhãn "Đạt"→"Bình thường"); guard `window._bgSubmitting` chống gửi biên bản đúp.
- **SỰ VỤ:** rò rỉ timer countdown → thêm `bgqlStopSvTimer`/`bgSuVuStopTimer` ở `goToPage` + `bgqlSwitchSub`; **9 handler guard `window._svActing`** chống double-click (bgqlTiepNhan/BatDau/HoanTat/Huy, bgSuVuXacNhanXong/Dong/CoDongXong, svcdNhanViec/Xong); biên ngày 7d/30d → mốc đầu-ngày; số lượng hàng clamp ≥0; ô từ>đến custom hoán đổi; đồng hồ QL đồng bộ NV.
- **ĐIỂM:** `diemHubMien` chỉ vẽ hộp chi tiết, thẻ điểm đứng im sau xóa điểm trừ → thêm cập nhật `tk` + `_diemHubPaint()`; nút ✕ thiếu khi lọc khu vực; `taiDiemPhongDo` null → "—" thay "10 Tuyệt vời".
- **CHẤM CÔNG (cốt lõi):** `_doSubmitFinal` thêm **guard re-entry** (chống double-submit khi dialog TC/GPS chưa khóa nút) + **re-check `_ccDataExpired`** — gốc: interval `_ccInvalidateStale` (1s) null-hóa `state.lat/lng` khi dialog "Bạn có phải Trưởng ca?" mở > giới hạn tươi (~60s) → bản ghi chấm công **lưu tọa độ NULL**, server không kiểm được vị trí; `ngayCham` UTC→VN local.
- **LỊCH CA:** `moLichCa` Chủ Nhật mở tuần kế (trước đây CN mở tuần đã kết thúc → mọi ngày bị khóa, NV bí); `applyMultiDays` báo trung thực (cảnh báo "còn N ngày ở tuần khác" thay vì âm thầm bỏ).
- **ĐƠN NGHỈ:** modal bổ sung ca reset CH đã chọn (hết gửi nhầm CH lần mở trước); dashboard adapter đổi tên field (`canhBaoMoi`→`canhBao`, `topKV`→`theoKhuVuc`, `topCH`→`theoCuaHang`, `duLieuNgay`→`trend7`) → danh sách cảnh báo + biểu đồ hiện đúng (trước luôn rỗng).
- **GIỜ CÔNG:** `adm2RevertCanhBao` + `adm2TuChoiCanhBao` gọi `_rebuildCong` (trước không → giờ công tính sẵn giữ số sai khi đổi trạng thái CB).

### NOTED — CHƯA SỬA (phiên sau làm, verify kỹ từng cái — Claude cố ý không sửa vì cần quyết định/rủi ro)
- **Chấm công #5:** `idemKey` (02-system:2018) sinh mới mỗi lần bấm; sau khi `_ccChamThatBai` (3 retry rớt) user bấm lại → key mới → nếu server ĐÃ ghi (response rớt) thì tạo **bản ghi thứ 2**. Fix: lưu idemKey vào state, reuse khi retry, clear khi SUCCESS + khi đổi loại/CH. RỦI RO: clear sai → chặn nhầm chấm lại hợp lệ.
- **Giờ công #1:** giải trình NHIỀU cảnh báo (nhánh CÓ sửa CH/ca) chỉ ghi cho 1 CB (`_gtCbId`), biến `cbIdsStr` truyền vào nhưng **không dùng** → CB thứ 2 treo "chờ duyệt". (02-system ~2294/2332/3748)
- **Giờ công #3:** ~16 chỗ `new Date().toISOString().substring(0,10)` lấy "hôm nay" theo **UTC** → sai ngày **00:00–07:00 sáng VN**. Có helper `_ymd(new Date())` (02-system:4036, local) để thay. Chỗ đáng sửa: 02-nhansu:1149-1150 (taiLichSuDuyet ẩn CB sáng nay), 02-system:4382/4403/4432 (`p_ngay` duyệt sai), :2222 (taiLichSu chấm công). CẦN trace từng phép so sánh (vế kia có thể cũng UTC) → rủi ro tạo lệch mới.
- **Giờ công #7:** từ chối cảnh báo xong `nsData[nvIdx].xacNhan` không cập nhật (02-system:4346-4350 chỉ set trong nhánh 'Duyệt') → NV vẫn hiện "cần duyệt". Cần biết giá trị `xacNhan` đúng cho từ-chối.
- **Giờ công #2:** thẻ/lọc "AUTO" (02-nhansu:606/612/619) — `all` đã filter bỏ `AUTO_CHUYEN_TC` TRƯỚC khi `_ccIsAuto` chạy → nhánh `AUTO_CHUYEN_TC` trong `_ccIsAuto` chết (có thể chủ đích v17.66).
- **Đơn nghỉ #7:** `duyetDoiLichById` (03-donnghi ~1064, `.update lich_ca`) không guard trạng thái → duyệt đè đơn đã hủy/2 QLNS. Fix: `.eq('trang_thai', <pending>)` hoặc guard theo-ID.
- **Đơn nghỉ #8:** `duyetTatCa` (03-donnghi:1464) lấy toàn bộ `_ycData.donNghi` không lọc trạng thái → có thể duyệt lại đơn đã xử lý (tùy RPC null trả gì). Cần biết field trạng thái của item.
- **Duyệt double-click:** `duyetDonNghiById`/`duyetDoiLichById`/`duyetTatCa` chưa guard (riêng `duyetCB` ĐÃ disable nút). Fix: khóa **theo-ID** (Set in-flight), KHÔNG global (chặn nhầm duyệt đơn khác).
- **KPI dashboard #5:** `khongHoatDong = tongNV − chấmcông − đơnnghỉ` có thể trừ đúp (NV vừa chấm vừa nghỉ). Cần biết server đếm thế nào.
- **Thấp:** state global rò rỉ khi đổi tài khoản không reload (bg*Cache, `_bscChList`, DOM sale-target); nhận diện Đội SALE theo tên (ILIKE/startsWith) dễ trượt; `state.lat/lng` gửi RPC dạng string.
- **CHƯA RÀ module:** bán hàng (js/admin/01-banhang 148KB), đơn hàng (js/donhang/*), mẫu nón (04-muanon, pages/05-muanon), face-recognition.

### VIỆC AROMA CẦN LÀM
1. Merge `fix-test` → `main` (đã test OK) → GitHub Pages deploy.
2. Muốn làm tiếp NOTED: phiên sau đọc mục này; nếu Claude làm việc trên máy khác thì clone lại repo, tạo/checkout `fix-test`, làm tiếp.

### 15 commit fix-test (mới→cũ)
`8fc8cac` áp-nhiều-ngày báo trung thực · `0f8124b` giờ công rebuild khi từ chối/đặt lại · `66b0068` lỗi module lõi (chấm công/lịch ca/đơn nghỉ) · `5982c8b` double-click sự vụ · `2207872` lỗi bàn giao/sự vụ/điểm · `ada947b` lỗi nhẹ (biên ngày/số lượng/đồng hồ) · `14e9838` bổ sung phân quyền tính năng mới · `924e028` đấu nối UI-RPC · `f06562d` overlay nền ngà ấm + font · `c2c53ab` đồng bộ kích thước header · `4973e60` dọn tên purple→teal · `95aa34d` bump v17.68 · `2a34528` banner + emoji/badge · `1d9b11f` chuẩn hóa ô search · `fc920f6` bỏ tím/indigo.

**Bản version: v17.68.**

---

## ⏩ NỐI TIẾP (v17.68 → v17.85 · 10-11/07/2026) — ĐÃ DEPLOY PRODUCTION

> **Khác mọi phiên trước: v17.68 ĐÃ merge `fix-test`→`main` + push → GitHub Pages LIVE.** Từ đó mọi việc đều deploy thẳng lên production, `main` == `fix-test` (fast-forward, luôn đồng bộ). **Bản đang chạy: v17.85.**

### LUẬT MỚI (Aroma chốt phiên này — GHI ĐÈ luật cũ)
- **Mức tự chủ:** việc RÕ RÀNG (sửa nhỏ, thẩm mỹ, lỗi xác định) → **làm thẳng + deploy luôn**, không hỏi tới lui. Chỉ dừng hỏi khi: đa tầng/rủi ro cao (đụng DB nhiều bản ghi, luồng lõi, phân quyền), yêu cầu mơ hồ, hoặc cần quyết định nghiệp vụ.
- **Deploy = BẮT BUỘC bump version +0.01** (vd v17.84→v17.85) để Aroma nhìn version là biết có bản mới. Đủ 5 chỗ + SQL `app_settings`.
- **Merge main:** Aroma pre-authorize, NHƯNG auto-classifier của harness vẫn chặn mỗi phiên → khi bị chặn, xin Aroma 1 câu *"cho đụng main"* rồi làm tiếp.
- **SQL:** vẫn KHÔNG tự chạy DDL/DML (repo chỉ có anon key `sb_publishable_...` ở js/core/01-config.js:9) → viết SQL, Aroma chạy tay. **Supabase SQL Editor chạy cả script trong 1 TRANSACTION** → lỗi 1 lệnh là **rollback hết** (kể cả CREATE TABLE trước đó) → phải gửi lại nguyên khối đã sửa.

### ĐÃ LÀM (v17.69 → v17.85)

**1. Camera / nhận diện khuôn mặt (v17.69, 78, 80, 84, 85) — nhiều đợt, GỐC THẬT tìm ra ở v17.84**
- v17.69: thêm pill "Quét khuôn mặt" cạnh "Lấy vị trí" (min-width 112px cho cân).
- Fix trước đó (v17.68): mở **camera TRƯỚC** rồi tải model (hết cảm giác treo lần đầu) + timeout 22s + preconnect jsdelivr + fix 2 nút "Thử lại" gọi hàm không tồn tại (`nsFaceEnroll`/`nsFaceVerify`) + `_faceStopStreams()` chống rò camera.
- v17.78: nhịp quét 160→**110ms** + `nsFacePreload()` (nạp model nền 2.5s sau login cho NV bật face → mở camera là quét ngay).
- v17.80: **vladmandic 1.7.15** thống nhất script+model, **inputSize 320→224**, `faceLandmark68Net`→**`faceLandmark68TinyNet`** + `.withFaceLandmarks(true)`. ĐỔI pipeline → **BẮT BUỘC reset enroll** (`DELETE FROM nv_face_embedding` — 1632 vector/544 NV).
- **v17.84 — GỐC THẬT của "zoom ra vào / nhảy camera":** `_openCam` xin `width/height ideal:720` → **iOS Safari RAMP res** (thấp→cao lúc mở) + **TỤT res khi CPU tải** (đang nhận diện) → `object-fit:cover` khung tròn **re-crop mỗi lần đổi res** → zoom/nhảy. **FIX: xin NATIVE `640x480` cố định** (iOS giao ngay, không ramp/tụt), **BỎ `aspectRatio:1`** (ép vuông làm iOS xử lý số thêm).
- v17.85: **BỎ hẳn `applyConstraints` sau khi mở** — gọi giữa stream làm camera cấu hình lại → giật (nguồn "thỉnh thoảng bị"); và `focusMode:'continuous'` lỡ thêm ở v17.84 chính là chế độ tự-lấy-nét = "thở". Chỉ dựa vào 640x480 cố định.
- **KẾT LUẬN QUAN TRỌNG:** zoom **CHỈ là preview** — `object-fit:cover` đổi cách CẮT để hiện trong vòng tròn, KHÔNG đổi pixel gốc. Hàm chụp + nhận diện đều chạy trên **nguyên khung video** → **ảnh chấm công + nhận diện + bản ghi VẪN ĐÚNG**. Không phải lỗi hệ thống/dữ liệu.
- CSS `11-face.css` đã soi sạch: không animation/transform nào trên video (chỉ `scale(-1,1)` lật gương). Ring/pulse chạy trên phần tử khác.
- **Nước cờ tiếp nếu còn zoom:** hạ **480×360**, hoặc chuyển ảnh vào ca sang **chụp native** (mất quét tự động).

**2. Fix bền lỗi phân quyền admin 1670 (Trần Thị Thu Hương) — backend only**
- GỐC (probe xác nhận): guard `_check_role_admin_qlns` chỉ nhận `trang_thai='ACTIVE'` — quá cứng. 1670 có `role=ADMIN` nhưng `trang_thai='ĐANG LÀM VIỆC'` (4 tài khoản quan_ly bị vậy) → bị chặn. **TÁI PHÁT vì `fn_sync_quan_ly_batch` ghi `trang_thai = excluded`** = đúng chữ Google Sheet → fix data 1 lần bị sync ghi đè lại.
- ĐÃ FIX: guard đổi `trang_thai='ACTIVE'` → `coalesce(trang_thai,'') <> 'INACTIVE'` (cả 2 SELECT quan_ly+nhan_vien) — chỉ chặn INACTIVE, khớp luật login, sync-proof, 1 hàm fix cả hệ. + `UPDATE quan_ly SET trang_thai='ACTIVE' WHERE trang_thai='ĐANG LÀM VIỆC'` + chèn vào sync `IF upper(v_trang_thai)='ĐANG LÀM VIỆC' THEN v_trang_thai:='ACTIVE'`.

**3. Đơn hàng online — hồi sinh thanh toán (v17.70)**
- Aroma tưởng "mất phần thanh toán" — code còn nguyên, bị **3 bug + 1 dây đứt**: (a) `dh_fn_check_tt_sepay` chỉ có chữ ký `(p_ma,...)` nhưng màn chờ gọi `{p_sdt}` → lỗi âm thầm mỗi 4s; (b) check `data === true` trong khi hàm trả **object** giao dịch → không bao giờ khớp; (c) **`dhShowSepayWait` KHÔNG nơi nào gọi** (đứt khỏi luồng tạo đơn — đây là "mất"); (d) STK test hardcode lệch app_settings.
- ĐÃ FIX: p_ma + neo nội dung CK theo **MÃ ĐƠN** + `if(data)` + tiền vào gọi `dh_fn_danh_dau_tt` + nối lại màn chờ + getter `dhAccVietQR()/dhAccSepay()` đọc app_settings (key MỚI `donhang.sepay_ngan_hang/sepay_so_tk/sepay_ten_tk`, có ô ở tab Cài đặt).
- **Hạ tầng DB ĐÃ CÓ SẴN:** `dh_giao_dich_tt` (sổ cái webhook), `dh_thanh_toan` (phiếu thu, `sandbox=true` hardcode), `dh_van_chuyen` (chờ Ahamove), `dh_fn_xac_nhan_tt` 2 overload (1-arg tay + 4-arg webhook).
- **TỒN:** `p_is_demo:true` hardcode (01-dieuphoi:258) + `sandbox=true` — cần quyết khi go-live; matching `abs(so_tien-p_so_tien)<1000` + LIKE hơi lỏng; Ahamove chờ key + 3 quyết định kinh doanh. Kiến trúc 3 tầng: https://claude.ai/code/artifact/b91b7f4d-4e1d-4669-9d55-01f0d6ba4d91

**4. Điểm hệ thống (v17.71) + máy dò v8**
- Nút **"Lịch sử điểm trừ"** (hình đồng hồ) mỗi account trong hub → modal gom **12 tháng** (Promise.all `fn_diem_chi_tiet` từng tháng).
- Công cụ **"Xóa hàng loạt"** chỉ NS00490: filter tháng+CH+khu vực+loại lỗi+ngày → **Xem trước** (dry-run) → nhập **"dãy số bí mật"** (mật khẩu NS00490, verify bằng crypt) → RPC `fn_diem_mien_hang_loat`. Xóa = ghi `diem_mien` (khôi phục được, có audit) vì điểm là số **dẫn xuất**, không xóa cứng được.
- **Máy dò v8 — "1 điểm / 1 hạng mục / 1 ngày"** (Aroma chốt): v7 có thể trừ 2+ điểm cùng (NV,loại,ngày). v8: source_key đổi `ma_nv#loai#ngay` + `DISTINCT ON (ma_nv, loai, ngay)`. Kèm migrate `diem_mien.source_key` sang format mới (giữ miễn cũ).
- **Xác nhận:** bổ sung ca ĐÃ tính đúng tháng (source_key dùng `gio_cong_ngay_ch.ngay` = ngày làm việc thật). Bàn giao: chỉ cần **1 biên bản/CH/ngày** là **mọi TC** thoát trừ — logic v7 đã đúng.

**5. Bỏ cap giới hạn (v17.72, 73)**
- **GỐC:** PostgREST tự cap **1000 dòng** với hàm `RETURNS TABLE` (độc lập `p_limit`). Fix = đổi sang **`RETURNS jsonb`** + `jsonb_agg`.
- Đã đổi: `fn_su_vu_list` (verify ra 1261 ✓), `fn_ban_giao_timeline_ql`, `fn_bg_tien_chi_list`. `fn_get_thong_bao` (overload jsonb) bỏ `LIMIT 100`→1M. Frontend `p_limit` 100k→**1M** (9 chỗ).
- **KHÔNG động** `fn_diem_su_kien_thang` (backend-only, đổi type = break máy dò). Skip `fn_ban_giao_list` (không frontend gọi), `fn_thong_ke_lich_ca_nv` (max ~540).
- **Ảnh:** biên bản 6→**50**, mục tài sản 4→**20**, mẫu nón 20→**200**. **Số ảnh biên bản + ảnh mỗi mục VD phải CHẴN** (in 2 mặt) — cảnh báo realtime + chặn khi gửi (v17.74).

**6. Chuyển đổi mã CTV→NV (`fn_chuyen_doi_ma_nv` v2)**
- v1 chỉ update **14 bảng**, SÓT ~11 bảng + 4 cột đặc biệt. v2 = **27 UPDATE**: 21 bảng có `ma_nv` + `ban_giao` (3 cột: `last_edit_by_ma_nv`, `nguoi_ban_giao_ma_nv`, `nguoi_nhan_ma_nv`) + `ai_report.nguoi_tao_ma`.
- **`diem_mien` ĐẶC BIỆT:** phải đổi CẢ `source_key` = `ma_moi#loai#ngay` (khớp máy dò v8), không thì NV bị **trừ điểm lại**.
- Case CTV0163 → NS01676 (Aroma xác nhận cùng người); NS00451/NS01531 chỉ trùng tên.

**7. Sự vụ đóng không được — intermittent (v17.75)**
- **GỐC (workflow đa-agent, 5 hướng phản bác đều thất bại):** `bgSuVuDong` là handler **DUY NHẤT trong 9 handler sự vụ thiếu `finally { window._svActing = false }`**. Cờ **global** kẹt `true` sau lần đóng đầu → mọi lần sau `if(_svActing)return` **nuốt im lặng ngay sau prompt OK**. Intermittent vì reload/banner reset cờ. Giờ **9 set-true / 9 finally-reset** cân bằng.
- **CÒN TỒN (pass 2 xác nhận, chờ Aroma quyết):** `laNhanSuCHNay` ([06-bangiao.js:1249](js/pages/06-bangiao.js:1249), thêm ở v16.89) hiện nút Đóng cho **NV thường trực ca**, nhưng `bgSuVuDong` gửi `p_ma_nv=SESSION.ma` (mã cá nhân) — gate `fn_su_vu_dong` chỉ nhận **BQL hoặc `p_ma_nv=su_vu.ma_ch`** → **NV cá nhân LUÔN bị từ chối** (có cảnh báo, không im lặng). Đây là lý do "**một số** nhân viên đóng không được". 2 hướng: (A) gỡ `laNhanSuCHNay` khỏi ĐK hiện nút (khớp thiết kế v16.74, frontend-only); (B) nới gate RPC cho NV trực đúng CH.

**8. Biên bản bàn giao "báo thành công nhưng mất" (v17.77) — forensic**
- 3 CH báo mất biên bản 10/7. **Forensic DB xác nhận: KHÔNG mất.** Chỉ **1 mồ côi** CH01028 09/7 (1 ảnh lẻ = 1 lần gửi rớt thật).
- **GỐC: bug ngày UTC** — `bgSubmit:696` `new Date().toISOString().slice(0,10)` → up **trước 07:00 sáng VN** bị dán **lùi 1 ngày**. VD CH05006 gửi 10/7 lúc **06:54** → `ngay_ban_giao=09/7` → tìm 10/7 không thấy dù row còn nguyên. Toàn lịch sử **9 biên bản** bị lệch (đều gửi 00:13-06:54).
- ĐÃ FIX: ngày **LOCAL VN** + **kiểm `banGiaoId`** (RPC trả null không kèm error → app báo "✓" + reset form → MẤT THẬT; giờ throw giữ dữ liệu) + `bgTimelineCache=null` sau gửi.
- **CỨU DATA:** `UPDATE ban_giao SET ngay_ban_giao=(created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date WHERE (created_at AT VN)::date = ngay_ban_giao + 1` (9 dòng; ảnh không ảnh hưởng vì link theo URL; không có unique (ma_ch,ngày)). **LỢI ÍCH KÉP:** gỡ luôn điểm trừ oan THIEU_BANGIAO (máy dò khớp `ngay_ban_giao` với `cham_cong.ngay`=VN).
- **FORENSIC KEY (dùng lại được):** ảnh up **TRƯỚC** RPC (697-706, lỗi=throw) → thấy "✓" = ảnh CHẮC CHẮN đã lên storage, path dùng **cùng biến `ngay`** → **folder ảnh CÓ mà KHÔNG có row khớp = mất thật; row ở ngày khác = ẩn (cứu được)**.

**9. CTV ⇄ NV đổi vị trí → buộc đăng nhập lại (v17.79)**
- `_kiemTraDoiViTri()` (02-system.js) gọi lúc khởi động (delay 1.5s), so `SESSION.vaiTro` với role DB qua RPC `fn_vai_tro_hien_tai(p_ma)`. **CHỈ kick đúng cặp NV↔CTV** (conservative — không đụng QL/CUA_HANG, tránh kick oan). Lỗi/không rõ → KHÔNG kick.

**10. Mục kiểm tra bàn giao — admin tự thêm/xóa (v17.81, 82, 83)**
- Aroma cần thêm nội dung check (vd **dột nước mùa mưa**), admin chủ động thêm/xóa trên app.
- **Cấu trúc BÀN GIAO giờ ĐỘNG:** nhóm tài sản đọc từ bảng MỚI `bg_nhom_taisan` (3 nhóm gốc seed khu_vuc 1/2/4 + nhóm admin tạo). `bgBuildGroups` có **fallback 3 nhóm gốc hardcode** nếu RPC lỗi → bàn giao không bao giờ vỡ. Nhóm rỗng không hiện cho cửa hàng.
- Mục lưu ở `danh_muc_tai_san_chuan` + cột MỚI **`la_tuy_chinh`** (tách 45 mục lõi — admin chỉ xóa được mục mình thêm). Mục tự hiện trong biên bản **như mục tài sản** (Đạt/Có vấn đề + ảnh → tạo sự vụ) — **store-side KHÔNG đổi code**.
- **Editor trực quan** `js/admin/10-mucbangiao.js` (`mucBGOpen`): overlay full màn, render nhóm+mục **giống biên bản thật**, thêm mục inline mỗi nhóm, tạo/xóa nhóm, mục/nhóm gốc gắn nhãn "gốc/NHÓM GỐC" + khóa. Nút ở hub **"Bàn giao hệ thống"** (roles QLNS; ban đầu để nhầm nhóm "Chấm công & Nhân sự" → đã chuyển ở v17.82).
- `danh_muc_tai_san_chuan` cols: `stt`(int PK), `khu_vuc`(int), `ten`, `don_vi`, `hien_thi`(bool), `thu_tu_hien_thi`(int), `la_tuy_chinh`(bool MỚI).

### ⚠️ SQL AROMA CẦN XÁC NHẬN ĐÃ CHẠY (nếu chưa → tính năng chưa hoạt động)
1. `fn_vai_tro_hien_tai(p_ma)` — cho v17.79 (CTV↔NV logout).
2. `DELETE FROM public.nv_face_embedding;` — reset đăng ký khuôn mặt (pipeline đổi ở v17.80; **1632 vector / 544 NV** phải quét lại). Chưa chạy → người cũ quét trượt → rơi về ảnh tay.
3. Việc 3: bảng `bg_nhom_taisan` (+seed 3 nhóm) + cột `la_tuy_chinh` + RPC `fn_bg_nhom_list` / `fn_bg_cauhinh` / `fn_bg_nhom_them` / `fn_bg_nhom_xoa` / `fn_bg_muc_them` / `fn_bg_muc_xoa` + `ENABLE ROW LEVEL SECURITY` trên bảng mới.
4. `UPDATE ban_giao ... ngay_ban_giao` (9 dòng lệch UTC) — cứu 3 biên bản 10/7 + gỡ điểm trừ oan.
5. Máy dò điểm **v8** (nếu chưa) + migrate `diem_mien.source_key`.
6. `app_settings` `sys.cache_version` = **"v17.85"**.

### VIỆC TIẾP THEO
1. **Test camera v17.85** trên iPhone — còn zoom "thỉnh thoảng" không. Còn nhiều → hạ 480×360 hoặc chuyển chụp native.
2. **Quyết `laNhanSuCHNay`** (mục 7): NV trực ca có được đóng sự vụ không → gỡ nút (A) hay nới gate RPC (B).
3. NOTED chưa sửa (mục v17.68): Chấm công #5 idemKey trùng; Giờ công #1/#3/#7; Đơn nghỉ #7/#8 + double-click guard; KPI trừ đúp.
4. Chưa rà module: bán hàng (01-banhang 148KB), mẫu nón, đơn hàng (vừa fix thanh toán v17.70).

**Bản version: v17.85** · `main` == `fix-test` == `53912a6`.

---

## ⏩ NỐI TIẾP (v17.86 · 17/07/2026 — camera iOS: khóa exact + preview CANVAS + dòng debug)

**Bối cảnh:** sau v17.84/85 Aroma + nhân viên VẪN bị zoom ra/vào lúc quét, kèm hình chụp khung tròn bị **vẽ hụt** (nửa khung lộ nền đen — đường cắt thẳng đứng/nằm ngang). Không phải mọi cửa hàng đều bị.

**CHẨN ĐOÁN LẠI — 2 phát hiện quan trọng:**
1. **Ghi chú v3-cam (v17.84) SAI về hình học:** với `object-fit:cover`, góc nhìn chỉ phụ thuộc **TỶ LỆ khung**, KHÔNG phụ thuộc độ phân giải → hạ 720p→VGA tự nó không thể chữa zoom. Vùng tối trong hình = nền `#050d0b` của `.ns-face-cam` lộ ra = thẻ `<video>` không phủ kín khung = **iOS Safari vẽ lại lớp video KHÔNG TRỌN khi kích thước video đổi giữa chừng** (`ideal` là ràng buộc MỀM, iOS được phép đổi res đang stream).
2. **Nghi vấn tầng 2 (chưa khẳng định — chờ số liệu):** iPhone 17 series có camera trước **Center Stage** — HỆ ĐIỀU HÀNH tự nhận diện mặt rồi tự zoom ra/vào để đóng khung (mất dấu mặt → zoom ra tìm). Khớp giả thuyết Aroma ("không nhìn ra mặt nên zoom") + khớp "không phải máy nào cũng bị" (máy Aroma 17 Pro Max có, iPhone đời cũ không). **Web KHÔNG tắt được bằng code** — chỉ tắt trên máy: đang quét → Control Center → ô Video Effects → tắt Center Stage.

**ĐÃ LÀM (release v17.86, 2 commit `8aa95af` + `8197b07`):**
1. **getUserMedia khóa `exact`** thay `ideal`: chuỗi thử `exact 640x480` → `exact 480x640` → lui về chuỗi cũ (`ideal`/`facingMode`/`video:true`) — không máy nào mất camera. Biến `_camMode` ghi mode trúng.
2. **Preview bằng CANVAS tự vẽ** (`_startPreview`, face-recognition.js): canvas 480×480 chốt cứng trong `.ns-face-cam`; mỗi khung center-crop VUÔNG + lật gương ngay trong `drawImage` (rAF ~30fps, guard `_nsRaf` chống 2 vòng khi Thử lại). `<video>` thu 2px + opacity 0 (KHÔNG display:none — iOS có thể ngừng decode), vẫn là nguồn cho face-api + `_captureFaceFrame`. **Bỏ hết transform CSS** trên video/khung. → dù iOS đổi res, hình học preview đứng yên tuyệt đối, không bao giờ lộ nền. Đã test giả lập (captureStream): hình học đúng, sống sót khi nguồn đổi 640×480→480×640, chiều lật gương đúng.
3. **Dòng số liệu debug** (`.ns-face-debug`, CHỈ NS00490 thấy): `xin <mode> · track WxH@fps · video WxH · ĐỔI n`. **Số ĐỔI là trọng tài:** ĐỔI>0 khi zoom = iOS vẫn đổi res (quay lại tầng 1); ĐỔI=0 mà vẫn zoom = tầng OS (Center Stage) → thử tắt qua Control Center để chốt. Gỡ dòng này khi xong.
- Bump v17.85→v17.86 đủ 5 chỗ. Desktop `_moCameraDialog` không đổi.

**Xác minh SQL tồn (probe anon key 17/07):** mục 1–5 của danh sách v17.85 ĐÃ chạy hết (fn_vai_tro_hien_tai OK; face reset xong — 461/468 NV active đã đăng ký lại, chỉ 3 người nghỉ còn sót vector; bg_nhom_taisan + RPC OK; 7856 biên bản 0 dòng lệch ngày; máy dò v8 source_key đúng format). Chỉ còn app_settings (v17.84 → cần v17.86). LƯU Ý: `_kiemTraVersion()` (02-system:247) đã DISABLED từ v12 — `sys.cache_version` trong app_settings KHÔNG ép reload gì, chỉ để tra cứu.

**SQL:** `INSERT INTO app_settings (key,value,updated_at) VALUES ('sys.cache_version','"v17.86"'::jsonb,now()) ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value, updated_at=now();`

**VIỆC TIẾP:** (1) Aroma quét trên 17 Pro Max, đọc số ĐỔI lúc zoom → phân xử tầng 1 vs tầng OS; nếu tầng OS: tắt Center Stage qua Control Center xác nhận, rồi chọn: hướng dẫn tắt cho máy bị / chụp native cho máy đó / chấp nhận (zoom chỉ preview, ảnh+nhận diện+bản ghi đúng — đã xác minh v17.85). (2) Các NOTED cũ giữ nguyên.

**Bản version: v17.86.**

---

## ⏩ NỐI TIẾP (v17.87 → v17.96 · 03/08/2026) — ĐẠI TU EDITOR BÀN GIAO + AUTO-DEPLOY + GAS

> **QUAN TRỌNG NHẤT — AUTO-DEPLOY ĐÃ BẬT:** repo `baohan2909/chamcong` giờ deploy qua **GitHub Actions** (file `.github/workflows/deploy-pages.yml`). Aroma đã đổi Settings → Pages → Source = "GitHub Actions". **Từ nay push lên main là TỰ ĐỘNG build + deploy** (workflow "Deploy to GitHub Pages"), KHÔNG cần vào Settings toggle tay nữa. Trước đó Pages kẹt ở v17.86 (pipeline branch-based ngừng) → đây là lý do phải chuyển sang Actions. Kiểm live: `curl -s https://baohan2909.github.io/chamcong/sw.js | grep CACHE_VERSION`.

> **Bản đang chạy: v17.96.** `main == fix-test == origin/main`.

### CÁC BẢN ĐÃ DEPLOY (v17.87 → v17.96)
- **v17.87** — (1) Đăng nhập: KHÔI PHỤC auto-logout **00:00 thứ Hai** mỗi tuần (bị thay bằng "hết hạn 7 ngày rolling"; `_getMondayMidnight` 02-system:188 còn sẵn). Giữ lưới an toàn expireDays. (2) Sự vụ QL: thẻ hiện 3 mốc — Gửi (created_at) · Cơ động xử lý (thoi_gian_xu_ly_xong) · CH xác nhận HT (thoi_gian_dong). `bgqlSuVuMocNgay` + CSS `.bgql-sv-moc`.
- **v17.88** — Filter "Thiếu ca" (Nhân sự→Lịch sử duyệt) = **QUÊN RA CA**. Gốc: option value="THIẾU CA" trỏ loại canh_bao không tồn tại. Thực chất = `gio_cong_ngay_ch.ly_do_khong_hop_le='THIEU_RA'` (KHÔNG phải AUTO_CLOSE — nguồn đó đếm 0). Frontend `_lsdRenderThieuRaCa` gọi RPC mới `fn_get_thieu_ra_ca`. **CẦN SQL** (xem dưới).
- **v17.89** — Editor mục bàn giao (`10-mucbangiao.js`): **kéo-thả tay cầm ⠿** (pointer-events, chạy iPhone) di chuyển mục giữa nhóm / đổi thứ tự. **CẦN SQL**: nới constraint `khu_vuc>=1` + RPC `fn_bg_muc_sapxep`.
- **v17.90** — Editor: **Sửa/Xóa mọi mục kể cả GỐC**. `fn_bg_muc_xoa` thay: mục đã dùng trong biên bản (402k dòng `ban_giao_chi_tiet_tai_san`) → ẨN (hien_thi=false) thay xóa cứng (hết lỗi FK); chưa dùng → DELETE. `fn_bg_cauhinh` order theo `thu_tu_hien_thi` (kéo đổi thứ tự mới lưu được). RPC mới `fn_bg_muc_sua`. **CẦN SQL**.
- **v17.91** — Editor: fix header đè status bar iPhone (`env(safe-area-inset)`); dialog Sửa (thay `prompt()` native) = `_mucBGPrompt` styled; Xóa mục/nhóm dùng `appConfirm` styled.
- **v17.92** — Editor: **đổi tên nhóm** (`fn_bg_nhom_sua`) + **đổi thứ tự nhóm** ▲▼ (`fn_bg_nhom_sapxep`) → số đầu nhóm trong biên bản tự chạy theo (biên bản render nhóm theo thu_tu). **CẦN SQL**. Audit 100%: editor (`fn_bg_cauhinh`) == biên bản (`fn_get_danh_muc_tai_san`), cả 2 lọc hien_thi=true + order thu_tu_hien_thi.
- **v17.93/94** — Editor: nút **"SL"** bật/tắt "cần số lượng" cho mục (`fn_bg_muc_soluong`). Biên bản: mục bật SL hiện **ô nhập số** (v94: bỏ 3 nút trạng thái, ô số về bên phải cùng dòng). Lưu vào `ban_giao_chi_tiet_tai_san.so_luong`. **CẦN SQL** (2 cột + 3 RPC + sửa `fn_ban_giao_create`). TỒN: hiện số lượng ở màn xem lại biên bản (Timeline) — cần sửa RPC detail, CHƯA làm.
- **v17.95** — Đơn nghỉ phép/đổi ca: **bỏ `capture="environment"`** ở 3 ô upload ảnh đơn (lcnghi-anh 01-lichca.js:350, dn-anh-file, dx-anh index.html) → iOS cho chọn Thư viện ảnh, không ép camera. Camera chấm công (camera-file-input capture=user) GIỮ.
- **v17.96** — **Cửa hàng xem giờ công NV chấm công tại CH mình.** `navGioCong`: CUA_HANG → giocong-ql. `taiGioCongQL`: lọc gcDataQL theo `maCH===SESSION.cuaHangMa` (maCH = nơi chấm thật, từ `fn_get_tong_hop_thang_all` trả theo NV×ngày×CH). Frontend-only (RPC vốn anon gọi được). TỒN (Aroma cân nhắc): màn này ẩn NV đang lỗi chấm; chi tiết 1 NV hiện cả ca nơi khác.

### ⚠️ SQL AROMA CẦN XÁC NHẬN ĐÃ CHẠY (nếu chưa → tính năng chưa hoạt động)
> Đã probe (03/08): các RPC editor nhóm/mục + fn_tong_hop_ngay_theo_ca + fn_get_thieu_ra_ca ĐỀU CÓ trong DB (Aroma đã chạy dần). Kiểm nhanh 1 lượt:
> `SELECT proname FROM pg_proc WHERE proname IN ('fn_get_thieu_ra_ca','fn_bg_muc_sapxep','fn_bg_muc_xoa','fn_bg_cauhinh','fn_bg_muc_sua','fn_bg_nhom_sua','fn_bg_nhom_sapxep','fn_bg_muc_soluong','fn_bg_soluong_stts','fn_tong_hop_ngay_theo_ca','fn_ban_giao_create');`
1. **Ô số lượng (v93/94)** — cột `danh_muc_tai_san_chuan.can_so_luong bool` + `ban_giao_chi_tiet_tai_san.so_luong numeric` + `fn_bg_cauhinh` (thêm can_so_luong) + `fn_bg_muc_soluong` + `fn_bg_soluong_stts` + **`fn_ban_giao_create` sửa để lưu so_luong**. (Nếu chưa chạy → nút SL/ô số không hoạt động.)
2. **Index chống timeout xóa mục:** `CREATE INDEX IF NOT EXISTS idx_bgct_stt_chuan ON public.ban_giao_chi_tiet_tai_san(stt_chuan);` (bảng 402k, thiếu index FK → xóa mục timeout). ĐÃ hướng dẫn `SET statement_timeout='120s';` trước khi tạo.
3. `app_settings` sys.cache_version = **"v17.96"** (chỉ tra cứu, không ép reload).

### GAS ChamCongSync — bản v9.50 (Aroma dán tay, KHÔNG ở repo)
- Thêm hàm RIÊNG **`syncTongHopNgayChiTiet()`** → sheet **"TỔNG HỢP NGÀY CHI TIẾT"** (mỗi NV×ngày×CỬA HÀNG = 1 dòng; NV 2 CH = 2 dòng). Tách khỏi `syncTongHopGioCong` vì gộp chung → **timeout "hết thời gian chờ truy cập tài liệu"** (mở tài liệu 5 lần). Hàm riêng mở 1 lần, dùng RPC `fn_tong_hop_ngay_theo_ca`. Có menu + trigger 3h15.
- **Mọi ô nhập ngày trong menu GAS đổi sang dd-mm-yyyy** (`_gcInputToIso`/`_gcIsoToInput`; nội bộ + RPC vẫn yyyy-MM-dd). Menu "Tổng hợp NGÀY CHI TIẾT" hỏi khoảng ngày.
- File cuối gửi Aroma qua chat (scratchpad `ChamCongSync_final.gs`). Nếu cần lại: dựng từ mô tả trên + bản Aroma gửi 18/07.
- **#1 (18/07):** cột E DATA CHẤM CÔNG hiện "Cơ động - <CH>" theo `r.nguon==='CO_DONG'`. **#3/#4:** trạng thái — mỗi NV/ngày chỉ log mới nhất "Đang làm việc", ngày cũ → "Kết thúc".

### QUY CHẾ ĐIỂM CHÍNH THỨC 03/08/2026 (Aroma thông báo)
- Từ 03/08 áp dụng chính thức: bổ sung ca 2 lần/tháng (lần 3 biên bản, lần 4 kỷ luật); điểm tuân thủ 6đ→biên bản, ≤5đ→kỷ luật. Reset lỗi giai đoạn chạy thử.
- **KHÔNG cần sửa code** — điểm tính theo THÁNG (tháng 7 tự tách khỏi tháng 8), có sẵn công cụ "Xóa hàng loạt" (`fn_diem_mien_hang_loat` — CÓ trong DB). Reset = miễn lỗi **ngày 01-02/08** (2 ngày chạy thử còn trong tháng 8; probe 03/08: 66 NV bị trừ, toàn lỗi 1-2/8 — 41 thiếu lịch/20 bổ sung/9 thiếu bàn giao). Dùng nút Xóa hàng loạt (NS00490): tháng 8, ngày 01/08 → miễn; ngày 02/08 → miễn.

**Bản version: v17.96** · auto-deploy qua GitHub Actions.

---

## ⏩ NỐI TIẾP (v18.232 · 12/12/2026 — HÌNH ẢNH CỬA HÀNG)

> Lưu ý: nhật ký v18.00 → v18.231 (08–12/2026) CHƯA ghi vào file này — xem `git log` (mỗi commit đã mô tả rõ).

### Tính năng mới: Hình ảnh cửa hàng (nhóm menu riêng `hinhanh` trong HUB_GROUPS — để thêm tính năng cửa hàng về sau)
- **Gửi ảnh cửa hàng** (`page-hinhanh`, `js/pages/15-hinhanh.js`, quyền nền `hinhanh.gui` gd:true, vai trò NV/CTV/CUA_HANG):
  GPS (lấy điểm chính xác nhất ≤9s) → `fn_cha_xac_dinh` (máy chủ tự xác định CH: tài khoản CH phải trong bán kính CHÍNH CH đó; tài khoản cá nhân = CH gần nhất trong bán kính, không cho tự chọn; 2 CH cùng trong bán kính → bắt dùng tài khoản CH) →
  chụp bằng `<input capture="environment">` (ảnh GỐC đủ phân giải, không nén lại) → chặn ảnh cũ (lastModified + EXIF DateTimeOriginal > 10 phút), ảnh dọc, cạnh dài < 1600px →
  GPS lần 2 lúc chụp phải ra CÙNG CH → tải 3 tệp `ma_ch/yyyy-mm/<id>-goc.<ext>`, `-in.jpg` (cạnh dài 3200, q0.9), `-nho.jpg` (720) có thử lại + kiểm đã lên →
  `fn_cha_gui` xác minh LẠI toàn bộ (vị trí, CH khai = CH máy chủ tính, chụp trong 20 phút, ảnh ngang, đường dẫn đúng CH, 3 tệp ĐÃ có trong kho). Gửi lại trùng đường dẫn → trả bản cũ (không tạo trùng).
  Bán kính + ngưỡng GPS dùng chung cài đặt chấm công `cc.gps_radius_m` / `cc.gps_weak_threshold_m`. `_nsBusy` + Wake Lock khi mở camera/gửi.
- **Hình ảnh cửa hàng** (`page-hinhanh-ql`, `js/admin/13-hinhanh-ql.js`, quyền `hinhanh.quanly` — ADMIN tự có, vai trò khác cấp trong Phân quyền; QLBH tự lọc theo khu vực phụ trách):
  4 thẻ lọc (Cửa hàng / Đã có ảnh / Chưa có ảnh / Quá 30 ngày) · tìm · khu vực · sắp xếp · chọn tất cả · **In N ảnh** 1 lần.
  Chi tiết: ảnh lớn + lưu vết (chụp lúc, người gửi, loại tài khoản, cách CH bao nhiêu m, GPS ±, kích thước gốc, thiết bị) + lịch sử 30 ảnh + Tải ảnh gốc / In ảnh này / Ẩn ảnh.
- **In** (`CHA.inAnh`): iframe ẩn (như bàn giao v13.37), `@page A4 dọc margin 0`, mỗi trang 2 ô 210×147mm cách 2mm, ảnh `object-fit:cover` tràn mép, tên CH góc dưới trái (cách mép 8mm để không bị máy in cắt). Đợi toàn bộ ảnh tải xong (có thanh tiến độ + Hủy) rồi mở hộp thoại in. In từ PC.
- **CSS**: `css/31-hinhanh-v18.css` (.cha-* / .chq-*), modal mượn khung `.bsk-*`.

### SQL (file riêng, KHÔNG nằm trong repo): `v18.232_HINH_ANH_CUA_HANG.sql`
- Bảng `ch_anh` (RLS khóa cứng, revoke anon/authenticated — chỉ đi qua hàm security definer). Cột `loai` (mặc định TONG_QUAN) + `meta jsonb` để mở rộng.
- Kho `ch-hinh-anh` (công khai, 25 MB/ảnh). Quyền kho: thêm + đọc; GHI ĐÈ chỉ trong 15 phút đầu; KHÔNG có quyền xóa.
- Hàm: `_cha_ch_hoat_dong`, `_cha_tai_khoan` (nội bộ), `fn_cha_xac_dinh`, `fn_cha_gui`, `fn_cha_ds`, `fn_cha_lich_su`, `fn_cha_an` (ẩn, không xóa tệp).
- Đã kiểm trên Postgres cục bộ: chạy 2 lần không lỗi, 33 tình huống đúng (CH A gửi cho CH B → chặn SAI_CH; ảnh cũ/dọc/nhỏ → chặn; anon đọc bảng → bị từ chối).

**Bản version: v18.232** (đủ 5 chỗ; chỗ 5 `app_settings.sys.cache_version` nằm trong file SQL — trước đó DB đang lệch ở v18.119).

## ⏩ NỐI TIẾP (v18.233 · 12/12/2026 — đính kèm ảnh có sẵn + miễn vị trí + header iOS mới)

- **Đính kèm ảnh có sẵn** (Aroma: "tất cả cửa hàng được đính kèm ảnh, không cần chỉ chụp trực tiếp"): bỏ `capture` ở `#cha-file` → iOS/Android cho chọn chụp mới HOẶC ảnh trong máy. Bỏ luật "ảnh phải vừa chụp" (client + `fn_cha_gui`).
  Giữ: người gửi phải đứng tại CH lúc gửi (GPS 2 lần), ảnh ngang, cạnh dài ≥ 1600px. MỚI: ảnh có GPS trong EXIF mà cách CH > bán kính + 100 m → chặn `ANH_NOI_KHAC` (client đọc EXIF GPS + máy chủ kiểm lại). Ảnh không có GPS → nhận.
  `chup_luc` = ngày chụp trong EXIF (không có → lastModified). `meta.vua_chup` = chụp trong 10 phút gần nhất → màn quản lý hiện "Nguồn ảnh: Chụp trực tiếp / Ảnh có sẵn trong máy".
- **Miễn vị trí (thử nghiệm)**: `app_settings.cha.mien_vi_tri` = `["CH04035"]` (ĐNI Biên Hòa 8) — tài khoản CH trong danh sách gửi từ xa được (bỏ kiểm bán kính, GPS yếu, GPS ảnh); ảnh ghi `meta.mien_vi_tri=true`, màn quản lý hiện "(mở gửi từ xa)". Bỏ miễn: `update app_settings set value='[]' where key='cha.mien_vi_tri';`
- `fn_cha_xac_dinh` trả thêm `ch_lat`, `ch_lng`, `mien`. `fn_cha_lich_su` trả thêm `vua_chup`, `mien_vi_tri`.
- **Header nhòe trên iOS bản mới**: `.cc-header-modern` (08-redesign) nền rgba(.85) + backdrop-filter → iOS Liquid Glass phủ lớp nhòe hệ thống lên tên/giờ/chuông. Sửa ở `css/24-overlays-v18.css`: `body.ns18-shell #main-header.cc-header-modern{background:#FFFFFF; backdrop-filter:none}` (nền đặc).
- SQL `v18.233_HINH_ANH_CUA_HANG.sql` ĐÃ CHẠY trên Supabase (12/12). Kiểm cục bộ + 23/23 bước giao diện đạt.

**Bản version: v18.233** (đủ 5 chỗ, DB đã cập nhật).

## ⏩ NỐI TIẾP (v18.234 · 12/12/2026 — thanh dưới: Gửi ảnh thay Hướng dẫn)
- `js/core/12-shell-v18.js` (bottom-nav điện thoại): nếu "Hướng dẫn & xử lý sự cố" (page `huongdan`) lọt vào 4 ô chính và người dùng thấy "Gửi ảnh cửa hàng" (page `hinhanh`) → THAY đúng ô đó bằng "Gửi ảnh". Hướng dẫn vẫn ở menu Thêm + sidebar.
  Kiểm: CUA_HANG = Trang chủ · Gửi ảnh · Nhân sự · Giờ công CH · Thêm; NV/ADMIN = Trang chủ · Chấm công · Giờ công · Gửi ảnh · Thêm; QLNS (không có quyền gửi ảnh) giữ Hướng dẫn.

**Bản version: v18.234** (đủ 5 chỗ).

## ⏩ NỐI TIẾP (12/12/2026 16:10 — dọn dữ liệu thử CH04035)
- Đã XÓA 2 ảnh thử của CH04035 (ĐNI Biên Hòa 8): 2 dòng `ch_anh` + 6 tệp trong kho `ch-hinh-anh` (xóa qua cổng kho bằng `net.http_delete` + quyền xóa tạm `cha_xoa_tam`, đã gỡ quyền ngay sau đó).
- `cha.mien_vi_tri` = `[]` → MỌI cửa hàng theo luật chung 100 m (đã kiểm CH04035 gửi từ xa bị chặn NGOAI_VUNG). Cơ chế miễn vẫn còn trong `fn_cha_xac_dinh`, cần thì thêm mã CH vào mảng.

## ⏩ NỐI TIẾP (v18.235 · 12/12/2026 16:50 — tài khoản CỬA HÀNG gửi ảnh không giới hạn khoảng cách)
- Aroma: "Cửa hàng mới gửi thôi. Chứ nhân viên mà gửi là phải có giới hạn" → CHỈ tài khoản cửa hàng (vai_tro CUA_HANG) bỏ giới hạn 100 m; tài khoản nhân viên/quản lý GIỮ luật bán kính `cc.gps_radius_m` (100 m) + chặn 2 CH sát nhau. Chấm công KHÔNG đổi.
- Máy chủ (ĐÃ CHẠY trên Supabase, migration `v18_235_cha_ch_khong_gioi_han`; bản lưu: `/mnt/project-files/chamcong-v18.235/v18.235_CH_KHONG_GIOI_HAN.sql`, không nằm trong repo):
  - Công tắc mới `app_settings.cha.ch_khong_gioi_han` = `true` (nhóm hinhanh). Tắt lại: `update app_settings set value='false' where key='cha.ch_khong_gioi_han';` (khi đó quay về danh sách `cha.mien_vi_tri`).
  - `fn_cha_xac_dinh`: CUA_HANG → `mien=true` (bỏ kiểm bán kính, GPS yếu, GPS trong ảnh). Vẫn cần GPS (ghi vị trí) + CH phải có tọa độ. Trả thêm `xa` = đang ngoài bán kính.
  - `fn_cha_gui`: `meta.mien_vi_tri` chỉ ghi khi `xa=true` (thật sự gửi từ xa), không ghi cho mọi ảnh.
  - Đã kiểm: CH01029 ở cách 4.356 m → ok, xa=true; NV cách CH gần nhất 374 m → NGOAI_VUNG như cũ.
- Client: `15-hinhanh.js` thẻ vị trí hiện "· gửi từ xa" khi `xa`; `13-hinhanh-ql.js` nhãn "(gửi từ xa)".

**Bản version: v18.235** (đủ 5 chỗ).

## ⏩ NỐI TIẾP (v18.236 · 13/12/2026 — ĐẠI TRÙNG TU GIAO DIỆN: đồng bộ điện thoại + máy tính)
Aroma: "tìm lỗi giao diện, đặc biệt tính đồng bộ, độ dài rộng… toàn quyền xử lý". Rà 40 màn × (điện thoại 390px, máy tính 1440px) + 16 màn tài khoản NV bằng Playwright, đo từng băng tiêu đề / tab / chip / thẻ số / ô nhập.
- **File mới `css/32-dong-bo-v18.css`** (nạp CUỐI CÙNG, sau 31-hinhanh). Mọi luật có hậu tố `:not(#_)` = +1 cấp ID để thắng luật cũ `#page-x.ns18 .y{…!important}`. Chuẩn chốt:
  - A. Nút/ô nhập dùng phông app (trước 180+ nút rơi về Arial/-apple-system). Nút `.btn-ai`: nghỉ glow `0 0 10px rgba(63,182,168,.28)`, rê sáng 1.08 + nhấc 1px + `0 0 16px .45`, nhấn `0 0 8px .25`. Bỏ viền đen khi bấm, vòng focus teal 2px.
  - B. Lề trang: MỌI `.page.ns18.active` (trừ nvai) điện thoại 10px · máy tính `18px 26px 48px` (trước 15/40 màn thiếu lề → băng tiêu đề dính mép: tn, tu, checklist, bs-kiemsoat, tn-admin, tu-admin, hinhanh, hinhanh-ql…). Khung con tự đệm (`#lsc-root`, `#lsf-root`, `.hd-wrap`, `#ls-root`) bỏ đệm ngang. Băng tiêu đề `.cc-hero-page`: bo 14, cách dưới 14, nhãn IN HOA 10.5px, tiêu đề 20px (máy tính 22px), phụ đề 12.5px. Băng "tự chế" (`.hd-hero` xanh lá cũ, `.lsc-hero`, `.ct-banner`) → cùng nền `var(--grad)` + bong bóng nền.
  - Máy tính: màn CỘT ĐỌC (tn, tu, huongdan) = băng tiêu đề + nội dung cùng cột 760 giữa. Bỏ giới hạn 420–820px của tab/lọc/thẻ số ở lichca-ql, giocong-ql, lichca, bandochidung, lichhd-ch → thẳng mép băng tiêu đề.
  - C. THANH TAB (11 loại: chk-subtabs, chkql-subtabs, lcql-mode-tabs, gcql-mode-tabs, adm2-tabs, dh-subnav, dh-ql-tabs, ns-subtabs, lcnv-subtabs, lsc-seg, bh-ql-tabs) → 1 kiểu: rãnh `var(--track)` bo 12 đệm 4, tab cao 36 (máy tính 34) bo 9 chữ 13/700, chọn = NỀN ĐẶC `--teal-deep` không gradient/bóng. Luôn 1 hàng, thiếu chỗ vuốt ngang. Số đếm (`.ns-subtab-badge`, `.chk-subtab-count`, `.bh-ql-tab-count`) nằm gọn trong tab.
  - D. CHIP LỌC (ns-time-tabs, dash-time-tabs, bsk-chips, chkql-chips, lsc-fb-filter, dh-ql-chips, ns-tabs) → viên thuốc cao 32 chữ 12.5/700, nghỉ nền trắng + viền `--line`, chọn nền đặc `--teal-deep`. 1 hàng vuốt ngang (trước rớt dòng, "Khoảng ngày" đứng lẻ).
  - E. Ô nhập cấp trang (danh sách id/class trong file) cao 42 (máy tính 38), bo 10, chữ 14/13.5. Ô tìm từng có emoji 🔍 trong placeholder → kính lúp nét bằng nền SVG, `padding-left:38px`.
  - F. Thẻ số: chữ số Be Vietnam Pro 800 tabular; nhãn KHÔNG cắt "…" (tối đa 2 dòng).
- **Lỗi thật đã sửa**:
  - Lịch ca: mở thẳng màn (goToPage('lichca'), hoặc sau nghỉ đột xuất) → `lcTuan=''` → "Tuần undefined (NaN…)" + máy chủ báo lỗi 22P02. `taiLichCa()` tự lấy tuần mặc định khi rỗng.
  - Bán hàng (máy tính): luật `display:grid!important` ép HIỆN cả 3 khung Live/Lịch sử/Dashboard → chữ chồng nhau. Khung có `style*="none"` nay ẩn thật.
  - Trang chủ: dòng dưới tên ghi cứng "Quản trị hệ thống" cho MỌI người → `#hub-urole` theo vai trò (+ tên CH với NV/CTV/CH).
  - Tổng quan (điện thoại): nhãn thẻ bị cắt "NGHỈ PH…", "KHÔNG …" → 2 dòng. Bàn giao QL (điện thoại): ô lọc bị cắt "Mức độ: T…", "Cửa hà…" → lưới 2 cột (Mức độ + ô tìm chiếm trọn hàng).
  - Giờ công NV: "101g 30p" gãy 2 dòng → đơn vị `<small class="u">` + thêm thẻ **TB / ngày** (`#gc-tb-ngay` = tổng giờ ÷ ngày công). Giờ công QL thêm **TB giờ / ngày công** (`#gcql-tb`, 1 số lẻ), lưới 4 (điện thoại 2×2).
  - Giao diện: bỏ ô màu Chàm #4338CA (tím) → "Xanh Nón Sơn" #1E5F63; sửa nhãn #0F766E ghi nhầm "Tím".
  - Tài khoản: nhãn nhóm menu 5 màu lệch tông → 1 màu `--teal-deep`.
  - Nạp phông JetBrains Mono (đang được gọi ~30 chỗ nhưng chưa từng nạp).
- **Emoji trong giao diện**: bỏ 312 emoji đứng ĐẦU câu chữ (⏳, ⚠, ❌, 🗑, 💬, 🔍, 📝, 📎, 📭…) ở toast/nhãn/placeholder (script quét: chỉ bỏ "emoji + khoảng trắng + chữ", không đụng dòng có logic so khớp). Còn ~160 emoji đứng một mình (nút biểu tượng 👁, 📍…) — thay SVG dần ở đợt sau. Hướng dẫn: nội dung vẫn dùng "⚠" đầu dòng làm DẤU cảnh báo, khi hiển thị bỏ ký tự → `.hd-warn` chữ đỏ + tam giác SVG.
- Kiểm: Playwright 40 màn ADMIN (điện thoại + máy tính) + 16 màn NV, 0 lỗi JS; ảnh trước/sau từng màn.

**Bản version: v18.236** (đủ 5 chỗ, DB đã cập nhật).

## ⏩ NỐI TIẾP (v18.237 · 13/12/2026 — BỘ GIAO DIỆN GIÁNG SINH, 5 KIỂU)
Aroma: "giao diện Noel tuyệt đẹp, đồ họa cực cao, vẫn có tùy chọn về mặc định… nhiều kiểu lạ khác nhau để lựa chọn".
- **6 lựa chọn** (màn Giao diện → thẻ "Chủ đề giao diện", có ô xem trước): `mac_dinh` · `noel` (Rừng thông: thông xanh + nút đỏ) · `noel_dem` (Đêm tuyết: xanh đêm + đèn trắng băng) · `noel_nhung` (Đỏ nhung: đỏ rượu + đèn vàng, nút xanh thông) · `noel_bacau` (Bắc Âu: hoa văn len đỏ trắng, nút xanh thông) · `noel_kim` (Vàng kim: thông đậm, tiêu đề chữ ánh kim chạy, nút vàng chữ tối).
- **Cơ chế** `js/core/13-chu-de.js`: cá nhân chọn → `localStorage.ns_chu_de`; chưa chọn → theo HỆ THỐNG `app_settings.ui.chu_de` (ADMIN đổi bằng hàng chip "Chủ đề cho toàn hệ thống", lưu qua `fn_admin_set_setting`, có nhật ký). Mặc định hệ thống chưa đặt = `mac_dinh`. Lớp `<html class="cd-noel cd-k-{rung|dem|nhung|bacau|kim}">` gắn SỚM bằng script nhỏ trong `<head>` (đọc localStorage + bản lưu `_app_settings`) → không nháy giao diện cũ. `_settingsDone()` gọi `cdApDung()` khi cài đặt về.
- **Đồ họa** (tự vẽ, không lấy repo ngoài — `assets/noel/*.svg`, đèn nhấp nháy bằng SMIL trong SVG): dây đèn (3 bộ màu: nhiều màu / vàng ấm / trắng băng, mỗi bộ 2 cỡ), cây thông có sao + đèn nháy, tuyết đọng mép dưới, hoa tuyết nền, lấp lánh, nhành nhựa ruồi góc thẻ trang chủ, hoa văn len Bắc Âu, nền hoa tuyết nhạt 4 tông.
  - Băng tiêu đề mọi màn + băng chào trang chủ + thẻ Ca hôm nay: dây đèn mép trên, cây thông góc phải, tuyết đọng mép dưới, hoa tuyết + quầng sáng. Thanh trên điện thoại & thanh bên máy tính: dây đèn nhỏ. Thanh dưới: viền kẹo gậy. Nút lớn: màu theo kiểu + vệt sáng lướt 5.5s. Màn đăng nhập: nền theo kiểu + dây đèn + tuyết đọng + tuyết rơi.
  - **Tuyết rơi**: canvas `#cd-tuyet` (z 45, lên 1001 khi màn đăng nhập mở), 3 lớp xa–gần, 55% hạt gần là tinh thể 6 cánh xoay, gió đổi hướng mỗi 6s, ~45 khung/giây, số hạt theo diện tích (28–120), dừng khi ẩn tab, tắt khi máy bật "giảm chuyển động". Công tắc "Tuyết rơi" riêng (`localStorage.ns_tuyet='0'`).
  - Lời chào trang chủ: đến 26/12 "Giáng sinh an lành, …", 27/12–15/01 "Chúc mừng năm mới, …" (chỉ khi đang ở kiểu Noel).
- **CSS `css/33-noel-v18.css` là FILE SINH TỰ ĐỘNG** từ `tools/noel_css.py` (bảng màu 5 kiểu ở đầu file Python). Sửa màu/kiểu → sửa Python rồi chạy `python3 tools/noel_css.py`, KHÔNG sửa tay file CSS. Không dùng url() trong biến CSS (Safari giải đường dẫn khác) → mỗi kiểu viết url tường minh.
- Kiểm: Playwright 5 kiểu × (điện thoại, máy tính) + màn đăng nhập, 0 lỗi JS.

**Bản version: v18.237** (đủ 5 chỗ, DB đã cập nhật).

## ⏩ NỐI TIẾP (v18.238 · 14/12/2026 — CHỦ ĐỀ "NGÀY – ĐÊM" LÀM MẶC ĐỊNH HỆ THỐNG)
Aroma: "cho chạy luôn, ban ngày mặc định Đỏ nhung, tối Đêm tuyết; mình vẫn đổi được, hoặc ADMIN NS00490 đổi toàn hệ thống".
- Thêm lựa chọn thứ 7 `noel_tu_dong` ("Ngày – đêm", ô thứ 2 trong thẻ chọn): giờ máy 06:00–17:59 → Đỏ nhung (`cd-k-nhung`), 18:00–05:59 → Đêm tuyết (`cd-k-dem`). Hằng số `GIO_NGAY=6`, `GIO_TOI=18` đầu `13-chu-de.js` (script sớm trong `<head>` cũng ghi 6/18 — đổi thì đổi CẢ HAI chỗ). App đang mở tự đổi kiểu khi qua mốc (kiểm mỗi phút + khi quay lại tab).
- **DB: `app_settings.ui.chu_de = "noel_tu_dong"`** → mọi người chưa tự chọn chạy Ngày – đêm. Ai muốn khác: tự chọn ở Giao diện (lưu trên máy). ADMIN đổi toàn hệ thống: hàng chip "Chủ đề cho toàn hệ thống" (có "Mặc định" để tắt Noel cho mọi người).
- Ô xem trước "Ngày – đêm": nửa đỏ nhung / nửa xanh đêm (sinh trong `tools/noel_css.py`).

**Bản version: v18.238** (đủ 5 chỗ, DB đã cập nhật).

## ⏩ NỐI TIẾP (v18.239 · 14/12/2026 — LỜI CHÀO CÓ XƯNG HÔ ANH / CHỊ)
Aroma: "Giáng sinh an lành, Hân — phải có Anh hoặc Chị vào chứ, cứ cụt cụt".
- **DB**: cột mới `danh_xung text` ('Anh'|'Chị', CHECK) ở `nhan_vien` và `quan_ly`. Điền sẵn chắc chắn: tên lót "Thị" → Chị, "Văn" → Anh, NS00490 → Anh. Còn lại để trống (~257 NV + 13 QL) → mỗi người được hỏi 1 lần ngay trên băng chào trang chủ ("Lời chào gọi bạn là [Anh] [Chị]"). KHÔNG đoán theo tên riêng (vd "Hân" dễ đoán nhầm). Đồng bộ Sheet không đụng cột này (upsert chỉ ghi cột có trong Sheet).
- **RPC `fn_danh_xung(p_ma, p_dat default null)`** (SECURITY DEFINER, anon được gọi — cùng kiểu tin `p_ma` từ máy khách như các hàm cũ): đọc / ghi xưng hô, tìm `quan_ly` trước rồi `nhan_vien`.
- **Máy khách** (`13-chu-de.js`): `dxLay()` (bộ nhớ đệm `localStorage.ns_dx_<mã>`, '?' = máy chủ chưa có), `dxDat(v)`, `dxVeChon()`. Lời chào: "Chào buổi sáng, Anh Hân" / "Giáng sinh an lành, Chị Ngân". Màn Giao diện có dòng "Xưng hô trong lời chào" [Anh | Chị] để đổi lại.
- Sửa kèm: tài khoản CỬA HÀNG trước lấy chữ cuối tên → "Chào buổi sáng, 2" (ĐNI Biên Hòa 2) → nay chào bằng tên cửa hàng đầy đủ, không xưng hô.

**Bản version: v18.239** (đủ 5 chỗ, DB đã cập nhật).

## ⏩ NỐI TIẾP (v18.240 · 14/12/2026 — SỬA THẺ "CA HÔM NAY" PHÌNH TO KHI BẬT NOEL)
Aroma: "tại sao banner đỏ phần chấm công lại lớn như vậy?"
- Gốc lỗi (từ v18.237): bộ Noel ép MỌI con trực tiếp của `.cc-hero` (và các băng tiêu đề) thành `position:relative` để nổi trên dây đèn. Thẻ "Ca hôm nay" có hình tròn trang trí + nhãn trạng thái đặt TUYỆT ĐỐI → bị kéo vào dòng chảy → thẻ cao ~440px (thường 153px).
- Sửa (trong `tools/noel_css.py`): bỏ luật ép `> *`; khung băng tiêu đề/thẻ đặt `isolation:isolate`, dây đèn (::before) + tuyết đọng (::after) `z-index:-1` → vẽ trên nền khung nhưng DƯỚI mọi nội dung, không đụng bố cục con. Đo lại: mặc định 153px, Đỏ nhung/Đêm tuyết 169px (+16px chừa chỗ dây đèn).
- Tiêu đề băng (Noel) thêm `text-wrap:balance` → "Giáng sinh an lành, / Anh Hân" xuống dòng cân, không còn 1 chữ lẻ.

**Bản version: v18.240** (đủ 5 chỗ, DB đã cập nhật).

## ⏩ NỐI TIẾP (v18.248 · 21/12/2026 — BẢO MẬT ĐỢT 1: MÃ PHIÊN ĐĂNG NHẬP + KHÓA GHI BẢNG)
Nguồn: bản rà soát của nhân viên (Notion) + phản hồi của em (Claude Doc "Phản hồi bản rà soát App Chấm công"). Aroma giao làm hết.
- **Mã phiên đăng nhập**: bảng `phien_dang_nhap` (khóa cứng, không đọc qua API). `fn_dang_nhap` mới bọc hàm gốc `_dang_nhap_goc` (không đổi logic đăng nhập) → cấp mã 48 ký tự, hạn 35 ngày, trả trong `nhanVien.phien`. Máy khách gửi mã qua header `x-phien` trên MỌI lệnh gọi (`ccDatPhien()` trong `01-config.js`). Đăng xuất gọi `fn_dang_xuat` thu hồi mã.
- Phiên cũ (đăng nhập trước v18.248, không có mã): [v18.249] GIỮ NGUYÊN khi chưa bật bắt buộc; mã phiên có dần qua mỗi lần đăng nhập. Khi `bao_mat.bat_buoc_phien = true` → phiên cũ về màn đăng nhập 1 lần, báo "Hệ thống vừa nâng cấp bảo mật…" (khung xanh `login-info`).
- **`_xac_thuc(p_ma)`**: đúng khi gọi nội bộ (cron/SQL) · khóa máy chủ service_role · mã phiên hợp lệ của đúng người · hoặc công tắc `app_settings.bao_mat.bat_buoc_phien = false`. Đã gắn vào `fn_co_quyen`, `_admin_check_role`, `fn_admin_set_setting`, `fn_admin_emergency_delete` (hàm này thôi so mật khẩu chữ thường, so bản mã hóa).
- `fn_bao_mat_tu_kiem(p_ma)` → {co_header, hop_le, bat_buoc} để kiểm từ trình duyệt.
- **Khóa ghi trực tiếp** (thêm/sửa/xóa) bảng từ khóa công khai: canh_bao, cham_cong, cham_cong_face_log, dh_*, don_nghi, face_threshold_config, lich_ca, muanon_ai_job/album/album_anh/anh_cluster/favorite, nv_face_embedding, phien_ban_hang, rate_limit. Ẩn hẳn dữ liệu khuôn mặt (nv_face_embedding, cham_cong_face_log). KHÔNG đụng bảng Apps Script ghi: san_pham, thong_bao, phien_san_pham(_quan_tam), muanon_tuan.
- Các chỗ app trước ghi thẳng bảng → đổi sang hàm: `fn_lich_ca_duyet_dong` (duyệt xin đổi lịch), `fn_lich_ca_duyet_tuan` (duyệt lịch tuần ≤13 ngày), `fn_admin_dat_lai_don_nghi`, `fn_admin_phien_sua`, `fn_admin_phien_xoa`; bật/tắt bản tin sáng qua `fn_admin_set_setting`; cảnh báo bỏ đường ghi dự phòng.
- **Mã bí mật cron bản tin sáng** chuyển từ `app_settings` (ai cũng đọc được) sang bảng khóa `_bi_mat`; cron 'ai-morning-digest' đọc từ đó.
- ⚠️ ĐÃ THỬ ẩn cột mật khẩu (`mat_khau_plain/hash`) khỏi khóa công khai → Apps Script đồng bộ Sheet đọc cột này bằng khóa công khai bị 401 → ĐÃ HOÀN LẠI ngay. Muốn ẩn hẳn: Apps Script phải chuyển sang khóa máy chủ trước (việc của anh, xem báo cáo).
- Bật bắt buộc: sau khi đa số máy đã có mã phiên → `fn_admin_set_setting(... 'bao_mat.bat_buoc_phien', true)` hoặc SQL.

**Bản version: v18.248** (đủ 5 chỗ, DB đã cập nhật).

## ⏩ NỐI TIẾP (v18.249 · 21/12/2026 — RÀ SOÁT NHÂN VIÊN: ĐỢT 2 + 3 + 4)
**Đợt 2 — 4 lỗi đã biết**
- Camera chấm công lật như gương: class `nsface-guong` đặt transform trên KHUNG `.ns-face-cam` (KHÔNG trên `<video>` — bài học v18.208). iPhone đã cài app (standalone): mới bật cho NS00490 để thử; bật cho mọi người bằng `app_settings.face.guong_ios = true`. Ảnh lưu + nhận diện không đổi.
- Tìm không dấu toàn app: `nsBoDau(s)` + `"chuỗi".nsCo(q)` (01-config.js). Thay 117 chỗ `.toLowerCase().includes(` + 3 chỗ indexOf.
- Gợi ý cửa hàng chấm công `#ch-goi-y` (trên ô nhập): tối đa 2 cửa hàng trong bán kính `cc.gps_radius_m` (nới theo độ sai GPS; không có thì 1 cửa hàng gần nhất kèm khoảng cách) + "Lần trước" (`localStorage ns_ch_cuoi_<mã>`, lưu khi gửi chấm công). Đã cho phép định vị → tự tìm, không tự chọn.
- Thẻ Điểm phong độ bấm được → Theo dõi phong độ (cùng điều kiện mục menu `_hubItemVisible`).

**Đợt 3 — thành phần dùng chung** (`js/core/14-thanh-phan.js` + `css/34-thanh-phan.css`, nạp cuối)
- Ô chọn ≥10 lựa chọn tự có ô tìm: ô gốc `pointer-events:none`, bấm vùng ô → bảng chọn (điện thoại trượt dưới, máy tính thả xuống). Chọn xong bắn `input`+`change` → onchange cũ chạy y nguyên. Bỏ qua 1 ô: `data-ns-thuong`.
- Ô ngày hiện dd/mm/yyyy: bọc `.ns-ngay` + lớp chữ phủ; tự KIỂM lại vị trí/cỡ, lệch là gỡ ngay. Gắn khi ô đang hiện (quét lại 40ms/400ms sau mỗi lần bấm). `nsQuetThanhPhan()` để quét tay.
- Bộ xem ảnh chung `nsXemAnh(ds, viTri)` / `nsMoAnh(url)`: vuốt, chụm phóng, chạm đúp, lăn chuột, tải ảnh gốc; link Google Drive tự đổi sang ảnh xem được; ảnh lỗi → nút "Mở ảnh gốc". Đã nối: ảnh đơn nghỉ/bổ sung (6 chỗ), Mua nón, Hướng dẫn, Bàn giao (bgViewImage, bgSuVuLightbox, thư viện in), Hình ảnh cửa hàng (QL), Livestream. GIỮ bộ xem Mẫu nón (admin) vì có nút yêu thích/xóa.
- Báo lỗi 3 mức: nhẹ = showToast · tại chỗ = `nsLoiHtml(chiTiet, thuLaiJs)` (42 chỗ "Lỗi tải…" đã đổi, nút Thử lại mặc định `nsThuLaiTrang()` = vẽ lại màn) · chặn = `nsHopLoi(tieuDe, noiDung, {thuLai})` (đã dùng cho chấm công thất bại).
- Cửa sổ nổi một khuôn: điện thoại trượt dưới (gps-modal, app-confirm, adm2 chuyển từ giữa xuống), máy tính giữa màn 560px bo 16 (pw, đơn nghỉ, giải trình, chi tiết lịch ca, chi tiết NS, 7 cửa sổ Bán hàng — Bán hàng ẩn/hiện bằng độ mờ, không transform).

**Đợt 4 — đồng bộ chi tiết**
- Độ đậm 3 mức: công cụ `tools/` (ngoài repo) đổi 855 chỗ: 300/500→400, 700→800 nếu cỡ ≥18px còn lại →600, 900→800. Google Fonts chỉ tải 400;600;800. `:where(b,strong){font-weight:600}`. noel_css.py đã sửa + sinh lại.
- Icon nét 2px: 186 icon 24×24 đổi stroke-width về 2.
- Bỏ 73 viền nhấn trái 3–4px → viền mảnh 1px + nền nhạt cùng màu (color-mix). Giữ viền trung tính/ẩn (transparent, #E5E7EB, đường nối 2px).
- Emoji → icon nét: tự động lúc hiển thị (14-thanh-phan.js mục 5, bảng `EMO`), không sửa chữ gốc. Bỏ qua ô nhập/ô chọn/`data-ns-giu-emoji`.
- Băng tiêu đề máy tính thu gọn (padding 12/22, tiêu đề 19px). Điện thoại giữ nguyên.
- KHÔNG làm (anh đã chốt trước): bật lại nút AI nổi (24-overlays "BỎ nút AI (FAB)… Aroma chốt"); đổi tên "TN" (có thể anh cố ý viết tắt cho kín).

**Bản version: v18.249** (đủ 5 chỗ; DB cập nhật cùng lần chạy SQL v18.248 phần 2).

## ⏩ NỐI TIẾP (v18.250 · 21/12/2026 — SQL BẢO MẬT PHẦN 2 ĐÃ CHẠY + SỬA LỖI TỪ NHẬT KÝ + 3 LUỒNG HOÀN THIỆN)
- **SQL v18.249 đã chạy 15:35** (Aroma duyệt): 5 hàm thay ghi bảng + `_la_quan_ly`; mã bí mật cron ở `_bi_mat` (cron `ai-morning-digest` đọc từ đó, `app_settings` không còn khóa này); khóa thêm/sửa/xóa trực tiếp 20 bảng từ khóa công khai; ẩn `nv_face_embedding`, `cham_cong_face_log`. Kiểm từ trình duyệt thật: ghi thẳng lich_ca → 401; hàm duyệt với mã giả → từ chối; header `x-phien` tới máy chủ. Apps Script vẫn 200.
- **Còn mở**: cột `mat_khau_plain` vẫn đọc được bằng khóa công khai (Apps Script cần). Muốn khóa: Apps Script đổi sang khóa máy chủ (service_role) cho các lệnh đọc nhan_vien/quan_ly/cua_hang có cột mật khẩu → rồi chạy lại bước A (revoke select bảng + grant select các cột trừ 2 cột mật khẩu).
- **Bật bắt buộc mã phiên**: sau ~7 ngày (phiên đăng nhập cũ hết hạn), kiểm `select count(distinct ma) from phien_dang_nhap where not thu_hoi and het_han>now()` rồi đặt `bao_mat.bat_buoc_phien = true`.
- **Sửa lỗi phát hiện qua nhật ký 21/12**:
  - Bán hàng: phiên mở lúc mất mạng giữ mã tạm `temp_…` → kết phiên gửi mã không phải uuid → 400 lặp vô hạn (~150 lỗi/15'). Nay `_bhIdThat()` đổi mã tạm → mã thật theo `idempotency_key` (lúc kết phiên trực tiếp: mở bù cùng mã chống trùng); hàng đợi bỏ mục hỏng vĩnh viễn sang `localStorage.bh_kt_queue_bo` (giữ lỗi mạng + P0001 chờ YC xóa).
  - `fn_muanon_my_history` lỗi 42803 (ORDER BY ngoài nhóm khi gộp) → NV không xem được lịch sử Mua nón. Đã sửa bằng truy vấn con (chạy trên máy chủ 21/12).
  - Ảnh đại diện mất trên kho (400) bị gọi lại liên tục (1 ảnh 1.105 lần/giờ): `_avHong(img)` nhớ URL hỏng trong ngày (`localStorage.ns_avatar_hong`), lần vẽ sau hiện chữ cái.
- **3 luồng làm song song, đã gộp vào v18.250** (mỗi luồng 1 file CSS riêng, nạp sau 34-thanh-phan):
  - `css/35-nut-v18.css` — nút một chuẩn: chính = dải navy→teal + quầng sáng nhẹ; Hủy = viền, bên trái nút chính; cao 44 (điện thoại) / 40 (máy tính) / 36 (cạnh ô nhập) / 32 (nút nhỏ). 16 kiểu chiều cao → 4. Giữ nguyên vị trí cặp Duyệt/Từ chối (tránh bấm nhầm), tab/chip, nút chấm công, nút đỏ phá hủy.
  - `css/36-the-so-v18.css` + `nsSoNgayKy/nsSoNgayThang/nsTbNgay/nsDatTb` (01-config.js) — thẻ số liệu gọn (máy tính: số trái, nhãn phải) + dòng TB/ngày ở Tổng quan nhân sự, Giờ công cửa hàng, Checklist QL (Sự cố, Thống kê), Lịch sử duyệt, Lịch sử chấm công. KHÔNG chia: số tức thời/tồn đọng, Lịch ca hệ thống (có ngày tương lai), Livestream (chỉ hôm nay), Đơn hàng QL (máy chủ trả toàn thời gian).
  - `css/37-hop-noi-v18.css` + class `ns-hop-phu`/`ns-hop` — ~30 cửa sổ dựng bằng mã về một khuôn (điện thoại trượt dưới bo 20; máy tính giữa màn 560, bảng nhiều cột 860). Ngoại lệ giữ: lớp phủ dạng trang có hero (Điểm HT, Giám sát TC, Sự vụ khu vực, Mục kiểm tra BG, Soạn hướng dẫn, menu con hub), Bảng xếp hạng, Phiếu lương, camera. Ảnh checklist mở bằng nsXemAnh. Còn lỗi cũ: "Chi tiết đơn" (Đơn hàng) nằm trong khung màn nên trên máy tính chỉ phủ vùng nội dung.
- Ô ngày: khung bọc là thẻ riêng `<ns-ngay>`; flex-basis 0 + border-box → khung giữ sàn đệm+viền (trước bị gỡ ở Checklist QL). Quét lại sau mỗi `goToPage`.

**Bản version: v18.250** (đủ 5 chỗ, DB cập nhật). Kiểm: audit ADMIN điện thoại/máy tính + NV = 0 lỗi JS; trang thật chamcong.nonson.vn tải đủ 4 file CSS mới.

## ⏩ NỐI TIẾP (v18.251 · 21/12/2026 — 4 DÒNG BẢN RÀ SOÁT CÒN SÓT)
Đối chiếu lại nguyên văn bản Notion: còn 4 dòng chưa có phản hồi → làm:
- **"Ẩn các mục còn sót lại của admin mà nhân viên không có quyền"**: Trang chủ NV còn 6 thẻ không dùng được (Quản trị, Nhân viên AI, Chương trình KM, Bán hàng hệ thống, Bàn giao hệ thống, Mẫu nón sưu tầm). Luật ẩn thẻ trước chỉ áp cho chế độ quyền Riêng → nay áp MỌI tài khoản: thẻ nhóm ẩn khi 0 mục `_hubItemVisible`, thẻ `data-hcard-quyen` ẩn khi `!coQuyen`. Ngoại lệ: thẻ Livestream (ngoài chế độ Riêng) giữ luật `_lsOn`; Đơn hàng Online giữ luật demo/live. ADMIN vẫn thấy đủ.
- **"1 số text bị cắt ở phần đầu"**: quét 40 màn (ADMIN điện thoại/máy tính + NV) vùng 360px đầu: chỉ còn mô tả thẻ Trang chủ bị "…" → cho 2 dòng (34 mục 10); bong bóng ::before trên tab đang chọn/nút (08-redesign) làm tràn → bỏ bong bóng trên MỌI nút và tab (34 mục 9), giữ ở băng tiêu đề + thẻ báo cáo lớn.
- **"Khi mở popup thì chặn scroll ở nền"**: 14-thanh-phan.js mục 6 — `coLopPhu()` dò phần tử position:fixed phủ kín màn tại 3 điểm giữa màn → `html.ns-khoa-cuon` (overflow hidden html+body); xét lại sau click (60/450ms), touchstart, wheel, Esc, khi có phần tử mới; đang khóa thì 600ms kiểm 1 lần để mở. Kiểm: 0 màn khóa nhầm trên máy tính; điện thoại chỉ màn Nhân viên AI (màn chat cố định toàn màn — vô hại).
- **"Tab TN → Thu Nhập"**: CHƯA đổi, chờ Aroma quyết (có thể cố ý viết tắt cho kín).
- Lối tắt theo đề xuất menu: nút "Bổ sung ca" trong Lịch ca của tôi (`#lt-lichca`), nút "Đăng ký khuôn mặt" trong Chấm công (`#lt-chamcong`). `_veLoiTat()` hiện theo đúng luật mục menu cùng tên; gọi sau dựng Trang chủ + mỗi goToPage. Mục menu cũ giữ nguyên.
- Tài liệu phản hồi theo nguyên văn bản rà soát: Claude Doc "Phản hồi theo từng mục bản rà soát App Chấm công".

**Bản version: v18.251** (đủ 5 chỗ, DB cập nhật). Audit ADMIN điện thoại/máy tính + NV = 0 lỗi JS.

## ⏩ NỐI TIẾP (v18.252 · 26/12/2026 — CHIA SẺ BÁN HÀNG: nhân viên kể bằng giọng nói, AI biên tập, đẩy sang Hàng hóa)

**Mục đích:** cửa hàng đặc biệt của ngày hôm qua (theo phân tích 30 ngày của app Hàng hóa) → người làm ca hôm đó trả lời 3–5 câu bằng giọng nói (ghi âm lưu lại + chuyển chữ) → Trợ lý AI soạn bản báo cáo cho nhân viên xem → gửi → tự đẩy sang app Hàng hóa để làm báo cáo khu vực.

**Nhóm cửa hàng** (giống báo cáo b3 của Hàng hóa, doanh thu bán tại cửa hàng 30 ngày tới ngày số liệu): `cao_db` > 200 triệu · `thap_db` < 60 triệu (`rieng` = thấp chỉ vì doanh thu ghi cho đội sale) · `gio_cong` = 5 cửa hàng nhóm Cao/Thấp có doanh thu mỗi giờ công 7 ngày cao nhất (≥ 8 giờ công, 7 ngày không có đội sale) · `cao` 100–200 · `thap` 60–100 · `them` (chọn tay).

**Luồng:**
1. Quản lý (ADMIN hoặc quyền `chiase.quanly`) mở Trang chủ › Chia sẻ bán hàng › Quản lý chia sẻ → "Lấy cửa hàng đặc biệt" (Edge `chia-se` viec `lay_ds` → Hàng hóa `chiahang.fn_cs_dac_biet`) → bỏ chọn / thêm tay → "Gửi thông báo" (`fn_cs_admin_tao`: tạo `cs_dot`, điền số vào lời mở đầu + câu hỏi, chèn `thong_bao` loại `CHIA_SE` link `chiase:<id>` cho người có chấm công tại cửa hàng ngày đó).
2. Nhân viên mở app → `csKhoiDong()` (2,6 giây sau khởi động) hiện hộp thông báo "Đã hiểu / Chia sẻ ngay" (`fn_cs_xac_nhan 'hieu'`). Chấm công **Vào ca** thành công mà chưa gửi → `csSauChamCong()` nhắc lại 1 lần (`'nhac'`).
3. Trò chuyện: lời trấn an Trợ lý AI + lời khen (`cs_dot.mo_dau`, nhóm tốt) → từng câu: micro = ghi âm (MediaRecorder, iPhone audio/mp4) + chữ (Web Speech vi-VN, đã vá lỗi Safari iOS như sttGiong.js của Hàng hóa); mỗi lượt nói tải ngay lên kho riêng tư `cs-ghi-am` qua Edge `?viec=tai`; nháp chữ `fn_cs_luu`.
4. Câu cuối → Edge `viec:'ai'` (ANTHROPIC_API_KEY, thử claude-sonnet-5-5 → 4-6 → haiku) → thẻ báo cáo → "Gửi ban quản lý" `fn_cs_gui` → `_cs_day` (pg_net) đẩy sang Hàng hóa `chiahang.fn_cs_nhan` → bảng `chiahang.cs_chia_se`. Ghi âm tải muộn sau khi gửi → `_cs_ghi_am_luu` tự đẩy lại.

**Chấm công — CSDL:** bảng `cs_bo_cau` (6 bộ câu hỏi, có `mo_dau` {q, q0, them[]}, khoá {thu_hq} {dt_hq} {don_hq} {tb7} {tb30} {dt_gio7} {so_tb4} {ten_ch}), `cs_dot` (unique ngay+ma_ch, `bat`), `cs_tra_loi` (unique dot+NV, nhap/da_gui, `bao_cao`, `day_luc/day_lan`), `cs_ghi_am`, `cs_xac_nhan`. Đều revoke anon/authenticated, chỉ đi qua RPC security definer. Hạn chia sẻ: ngày số liệu + 2 ngày (`_cs_duoc`). Kiểm người: `_xac_thuc` (RPC) / `_cs_kiem` (Edge, cùng luật bat_buoc_phien). Bí mật kết nối Hàng hóa: `_bi_mat` khoá `cs.hh_url`, `cs.hh_anon`, `cs.hh_khoa` (KHÔNG đưa vào repo). Công tắc `app_settings.chiase.bat`.
RPC: `fn_cs_cua_toi`, `fn_cs_xac_nhan`, `fn_cs_luu`, `fn_cs_gui`, `fn_cs_admin_tao`, `fn_cs_admin_bat`, `fn_cs_admin_ds`, `fn_cs_admin_bo_cau`, `fn_cs_admin_bo_cau_luu`, `fn_cs_admin_day`. Nội bộ: `_cs_hom_nay`, `_cs_duoc`, `_cs_kiem`, `_cs_ghi_am_luu`, `_cs_goi`, `_cs_day`, `_cs_dien`, `_cs_quan_ly`, `_cs_bo_sung`.
**Edge `chia-se`** (verify_jwt=false): `tai` · `ai` (xem_thu cho quản lý) · `lay_ds` · `nghe` (URL ký 30 phút). Mã nguồn lưu ngoài repo (bộ giao).
**Hàng hóa (yocddobdziclxseotekx):** `chiahang.cs_khoa` (khoá dùng chung, revoke), `_cs_khoa_dung`, `fn_cs_dac_biet(p_khoa, p_ngay, p_kv)`, `cs_chia_se` + `fn_cs_nhan`, `_fn_cs_ngay(p_ngay, p_ma_ch[])` để gắn vào báo cáo khu vực (CHƯA gắn — việc tiếp theo).
**Giao diện:** js/pages/16-chiase.js + css/38-chiase.css (nhân viên, `CS.moTroChuyen(dot, {xemThu})`), js/admin/14-chiase-ql.js + css/39-chiase-ql.css (quản lý), nhóm Trang chủ `chiase`, quyền `chiase.gui` (thiết yếu) / `chiase.quanly`.
**Còn lại:** gắn `chiahang.cs_chia_se` vào báo cáo khu vực Hàng hóa; thông báo đẩy ngoài app (Web Push) chưa có — hiện là hộp thông báo khi mở app + thông báo trong app (chuông) mỗi 45 giây.

## ⏩ NỐI TIẾP (v18.253 · 26/12/2026 — Chia sẻ bán hàng: sửa micro iPhone, MỘT NÚT)
- **Lỗi anh gặp:** bấm micro không chạy. Nguyên nhân (đã tái hiện trên máy giả lập iPhone): nhận giọng nói bị máy từ chối ngay (`service-not-allowed` / `not-allowed`, hay gặp khi hộp xin quyền micro đang mở hoặc máy chưa bật Đọc chính tả) → `onNghe(false)` chạy lúc ghi âm CHƯA mở xong → lượt nói bị cắt, không báo gì.
- **Sửa:** cờ `T.moMic` (micro đang mở) — nhận chữ lỗi KHÔNG cắt lượt khi ghi âm đang mở/đang chạy; nhận chữ bị từ chối lúc xin quyền → thử lại 1 lần sau khi micro mở; không ghi âm + không nhận chữ → mở ô gõ (micro bàn phím); có ghi âm mà không ra chữ → lưu ghi âm + mở ô gõ đọc lại ý chính. Bỏ cờ "chỉ nhận chữ" lưu vĩnh viễn (`cs_chi_chu`) — luôn ghi âm.
- **Một nút:** nút tròn = bắt đầu nói / nói xong (biểu tượng dấu tích khi đang nghe); nói xong TỰ sang câu tiếp sau 0,65 giây, câu cuối tự soạn báo cáo. Khi đang nói ẩn hàng nút dưới.
- **Chẩn đoán máy thật:** `nhatKy()` gửi Edge `chia-se` viec `nhat_ky` → log máy chủ dòng `cs-nhat-ky <mã> {buoc, ios, pwa, ua, am, loiAm, sr, srLoi...}` (tối đa 60 dòng/lần mở). Xem bằng nhật ký Edge function.
- Kiểm thử: /home/claude/h/cs_ios_mic.py (6 kiểu lỗi micro iPhone) + cs_nv_test.py (luồng đủ, tự sang câu 2→5) → 0 lỗi JS.

## ⏩ NỐI TIẾP (v18.254 · 26/12/2026 — Chia sẻ bán hàng: NÓI THỬ một nút + lối vào Quản lý)
- **Anh báo "vẫn như cũ":** nhật ký máy chủ cho thấy điện thoại ĐÃ cập nhật (gọi `fn_cs_cua_toi` từ 08:01) nhưng CHƯA từng gọi `fn_cs_admin_ds`/Edge `chia-se` → anh đang ở trang nhân viên (chưa có cửa hàng nào được chọn) và bấm vào 3 ô trang trí "Nghe câu hỏi / Bấm micro và nói / Xem báo cáo" + biểu tượng micro trong ô trống — những thứ đó KHÔNG phải nút.
- **Sửa:** bỏ 3 ô trang trí; ô trống có nút **"Nói thử ngay"** (`CS.noiThu()` → trò chuyện mẫu 2 câu, `xemThu`, không lưu, không gửi, không gọi AI → bản tổng hợp tự động; nút cuối "Xong"); danh sách có đợt thì có nút phụ "Nói thử (không gửi)". Người có quyền `chiase.quanly`/ADMIN thấy thẻ **"Quản lý chia sẻ"** đầu trang → `goToPage('chiase-ql')`. Nhóm Trang chủ `chiase`: mục "Quản lý chia sẻ" xếp TRƯỚC.
- Nói thử vẫn gửi nhật ký chẩn đoán micro (`cs-nhat-ky`) để xem lỗi micro trên máy thật.

## ⏩ NỐI TIẾP (26/12/2026 — Chia sẻ bán hàng: KHOÁ AI RIÊNG, Edge `chia-se` bản 4)
- Anh yêu cầu dùng 1 khoá Fable API riêng cho Chia sẻ để tách kiểm soát chi phí. Công cụ lưu bí mật Edge của Supabase đang tạm khoá → khoá lưu ở bảng `_bi_mat` khoá `cs.fable_key` (+ tuỳ chọn `cs.fable_url`, mặc định `https://api.fableaiapi.com`). Anh tự chạy tệp `Khoa_AI_rieng_Chia_se.sql` trong SQL Editor (khoá không đi qua trò chuyện).
- Edge `chia-se`: `layKhoaAI()` ưu tiên biến môi trường `CS_FABLE_KEY`/`CS_FABLE_URL` → `_bi_mat` → khoá chung `ANTHROPIC_API_KEY`. Đã có khoá riêng thì CHỈ dùng khoá riêng (lỗi → bản tổng hợp tự động), mô hình thử lần lượt claude-sonnet-5-5 → claude-opus-5-5 → claude-opus-5-6 (khoá chính hãng `sk-ant-` thì dùng api.anthropic.com). Đọc được cả trả lời dạng luồng. Mỗi lần gọi ghi log `cs-ai <RIENG|CHUNG> <mô hình> vao <token> ra <token>`; bản báo cáo lưu thêm trường `khoa`.
- Việc mới `kiem_ai` (quản lý): gọi thử 1 câu, trả `{khoa, mo_hinh, mau}` để xác nhận khoá riêng chạy.
- Bộ câu hỏi theo nhóm đã gửi anh dạng tài liệu "Bộ câu hỏi Chia sẻ bán hàng theo nhóm cửa hàng".

## ⏩ NỐI TIẾP (v18.255 · 26/12/2026 — Chia sẻ bán hàng: BỘ CÂU HỎI MỚI + đánh giá nắm số liệu)
- Theo ý anh (11:11): câu gọn, gần gũi, khai thác sâu; anh cân nhắc hỏi doanh thu để đánh giá nhân viên có bám việc → **câu 1 mọi nhóm** "Hôm qua cửa hàng mình bán được khoảng bao nhiêu tiền, mấy đơn?" (lời mở đầu nhóm tốt KHÔNG còn nêu số hôm qua, chỉ trung bình 7/30 ngày). Trả lời xong câu 1 mới hiện bong bóng số thật (`cau[].sau` = "Hệ thống ghi nhận: {thu_hq}, {kq_hq}."; `{kq_hq}` do `fn_cs_admin_tao` tính từ `so_lieu.dt_hq/don_hq` bằng `_cs_tien()`).
- Bộ câu: Cao đặc biệt 6 · Giờ công 6 · Thấp đặc biệt 7 (lý do bán chậm, lượng khách, sale bao lâu, đường/tấp xe/giờ đóng cửa tiệm xung quanh, hư hỏng bên ngoài, hàng hóa) · Cao 5 · Thấp 6 · Chọn thêm 5. Nhóm thấp KHÔNG gợi ý sẵn lý do (anh dặn). Chi tiết trong tài liệu "Bộ câu hỏi Chia sẻ bán hàng theo nhóm cửa hàng".
- AI (Edge `chia-se`, Sonnet 5.5 đứng đầu chuỗi): thêm `danh_gia {nam_so_lieu: Nắm rõ|Nắm gần đúng|Chưa nắm|Không trả lời, nhan_xet}` so số nhân viên nói với `so_lieu_that` (lệch <15% rõ, <35% gần đúng) — CHỈ màn quản lý hiện (hộp xem bản gửi, `.csq-bc-dg`), nhân viên không thấy.
- Lời trấn an thêm: "Mình nói chuyện vui vẻ, thoải mái thôi, anh chị không cần hồi hộp gì cả." Nói thử: câu 1 cũng là câu doanh thu.

## ⏩ NỐI TIẾP (v18.255b · 26/12/2026 — Chia sẻ bán hàng: khoá AI riêng + bộ câu hỏi mới đã chạy)
- Đã chạy CC_cs_04_bo_cau_moi.sql trên Supabase chấm công: 6 bộ câu mới, `_cs_tien`, `fn_cs_admin_tao` điền `{kq_hq}` + `sau`; `sys.cache_version` = v18.255.
- Edge `chia-se` bản 6: AI trả thêm `danh_gia` (nắm số liệu, chỉ quản lý xem) dựa trên `so_lieu_that`.
- Khoá AI riêng: `_bi_mat` `cs.fable_key` (anh tự nhập) + `cs.fable_url` = https://api.fableaiapi.com. Khoá này dù bắt đầu bằng sk-ant- nhưng là khoá cổng Fable, CHỈ được dùng `claude-opus-5-5` (đã thử: sonnet-5-5, sonnet-5-6, opus-5-6, haiku-5-5, fable-5-2 đều bị từ chối 403). Edge thử theo thứ tự opus-5-5 → sonnet-5-5 → opus-5-6; max_tokens 4000 (opus có phần suy nghĩ).
- Thử `kiem_ai` 26/12 11:2x: RIENG · claude-opus-5-5 · đánh giá "Nắm rõ" đúng.

## ⏩ NỐI TIẾP (v18.256 · 26/12/2026 — Chia sẻ: xưng em + link ?mo=chiase + mục thứ 6 thanh dưới)
- **Xưng hô (Aroma 11:33):** ban quản lý nói với nhân viên xưng "em" (cả cửa hàng "các em"), không dùng "anh chị". Đã đổi toàn bộ chữ nhân viên thấy trong js/pages/16-chiase.js (hộp thông báo, nhắc sau vào ca, lời chào "Chào em <tên>", lời trấn an, Nói thử, trạng thái trống, nhắc micro, báo cáo dự phòng, lời cảm ơn). Trợ lý tự xưng "Mình". Trang quản lý (14-chiase-ql.js) giữ nguyên. Câu hỏi/mở đầu lấy từ DB (cs_bo_cau) do SQL bên luồng chính đổi.
- **Link mở thẳng gửi Zalo:** `https://chamcong.nonson.vn/?mo=chiase` (thêm `&dot=<id>` để mở đúng lượt). Đọc ngay lúc tải trang → nhớ sessionStorage `cs_mo_thang` (hết hạn 30 phút) → xoá tham số bằng history.replaceState. Khởi động/đăng nhập xong: csKhoiDong (gọi sau 0,9 giây thay 2,6 giây khi có link) vào trang chiase; có dot → mở lượt đó; không có dot mà chỉ 1 lượt chưa gửi → mở luôn; nhiều lượt → danh sách. Tắt chiase.bat hoặc không có quyền → trang chủ bình thường. Có nhật ký `mo_link` gửi edge.
- **Thanh dưới mục thứ 6 "Chia sẻ"** (js/core/12-shell-v18.js): thêm trước "Thêm" khi mục Hub "Chia sẻ bán hàng" hiện (chiase.bat + quyền chiase.gui) VÀ vai trò NV/CTV/CUA_HANG; còn lại giữ 5 mục (ADMIN 5 mục). Chấm đếm hồng `.bi-dem` = số lượt chưa gửi (ns18SyncChiaSe, 16-chiase.js gọi trong veHuyHieu mỗi lần tải/gửi). Khi 6 mục: `#ns18-bnav.bn6` chữ 9,5px, biểu tượng 20px (≤359px: 9px/19px), vùng bấm cao 48px; 5 mục và PC không đổi (css/13-v18.css).
- Thử: cs_nv_test 0 lỗi; /tmp/cs_thu.py ADMIN/NV OK; cs_link_bnav.py (mới): link đã/chưa đăng nhập, dot=12, 2 lượt, tải lại không mở lại, tắt công tắc; thanh dưới 320/375/430: 6 mục rộng 53/61/70px, cao 48px, không cắt chữ, không xuống dòng, không tràn; audit nv_m 16 trang + admin_m 40 trang 0 lỗi JS.

## ⏩ NỐI TIẾP (v18.257 · 26/12/2026 — bỏ câu hướng dẫn lượt Nói thử)
- Anh yêu cầu bỏ câu "Đây là lượt nói thử, không gửi đi đâu cả…" → `CS.noiThu` để `mo_dau: ''` (không hiện bong bóng mở đầu).
- Cùng lúc sửa sự cố gửi thông báo bị quá thời gian (23 giây > giới hạn 3 giây của anon): thêm chỉ mục `idx_tb_chiase_link on thong_bao (link, ma_nv) where loai='CHIA_SE'` + điều kiện `tb.loai='CHIA_SE'` trong `fn_cs_admin_tao` → 0,35 giây cho 21 cửa hàng/76 người.
- Thông báo đẩy (luồng riêng) sẽ lên bản v18.258.

## ⏩ NỐI TIẾP (v18.258 · 26/12/2026 — CẬP NHẬT NHANH)
Anh phàn nàn app cập nhật chậm. Gốc: (1) GitHub Pages trả `Cache-Control: max-age=600` → service worker lấy index.html cũ trong bộ nhớ đệm trình duyệt tới 10 phút; (2) tải lại bị hoãn tới lúc app chuyển nền; (3) `sys.cache_version` trên máy chủ chưa hề được app so sánh.
- sw.js: precache bằng `cache:'reload'`; `networkFirst` hỏi lại máy chủ bằng `cache:'no-cache'` (điều hướng dựng `new Request(req.url, …)`).
- js/core/03-router.js: `window.nsKiemBanMoi()` so `APP_SETTINGS['sys.cache_version']` (máy chủ) với `APP_SETTINGS_DEFAULTS['sys.cache_version']` (bản đang chạy). Máy chủ mới hơn → hiện "Đang cập nhật bản mới…", xoá cache `nonson-cache-*` (giữ model khuôn mặt), `reg.update()`, rồi `location.replace(pathname + '?cn=<bản>')` để vượt bộ nhớ đệm trình duyệt/CDN; tham số `cn` tự xoá sau khi tải. Hoãn khi đang quét mặt / camera / trò chuyện Chia sẻ (`#cs-tc`) → làm lúc app chuyển nền. Tối đa 2 lần/bản/phiên (chống lặp). Gọi ở `_applySettingsToRuntime` (khởi động) + mỗi lần mở lại app cách ≥ 90 giây (chỉ đọc `fn_get_all_settings`, không vẽ lại giao diện). `controllerchange` trong 12 giây đầu → tải lại ngay.
- QUY TẮC PHÁT HÀNH GIỮ NGUYÊN: chỉ đặt `sys.cache_version` SAU KHI GitHub Pages báo success (đặt trước thì máy sẽ thử tải 2 lần rồi thôi).
- Lưu ý: máy đang chạy bản ≤ v18.257 phải qua cơ chế cũ một lần để lên v18.258; từ v18.258 trở đi cập nhật trong vài giây sau khi mở app.

## ⏩ NỐI TIẾP (v18.259 · 26/12/2026 — Chia sẻ: nhắc kể thêm + giọng ấm)
Anh muốn nhân viên KỂ chứ không trả lời 1–2 chữ; giọng hỏi tình cảm ("em nhỉ", "nè", "nha"); hỏi "bao nhiêu khách mua hàng" thay "mấy đơn".
- js/pages/16-chiase.js: `dungNoi(true)` — câu trả lời dưới `NGUONG_KE = 8` chữ (`demChu` đếm theo khoảng trắng) thì CHƯA tự sang câu: `nhacKeThem(k)` thêm bong bóng `.cs-tl-nhac` (id `cs-nk-<k>`) xoay vòng 3 lời `LOI_NHAC_KE`, đặt `T.choKe = q.i` → `veDay` cho micro nhấp nháy (`.cs-mic.moi`), chữ "Bấm nút tròn để kể thêm nha", nút chính đổi thành nút phụ "Sang câu tiếp" (`.cs-bo-ke`, data-v="tiep"). Nói thêm thì ghép nối vào câu trả lời sẵn có (nhận dạng giọng nói vốn nối tiếp `goc`), ghi âm thêm lưu như thường. Mỗi câu nhắc tối đa 1 lần (`T.daNhac`). MIỄN câu có `sau` (câu 1 doanh thu) và chế độ gõ phím. `T.choKe` xoá khi sang câu (`denCau`) và khi bấm nói (`bamMic`). Ghi `nhatKy('nhac_ke')`.
- Lời trấn an thêm "Cứ kể tự nhiên như đang tâm sự… kể càng nhiều càng tốt nha". Nói thử: câu 1 "…có bao nhiêu khách mua hàng em nhỉ?", câu 2 "Em kể mình nghe hôm qua khách hỏi mẫu nào nhiều nhất nè?".
- css/38-chiase.css: `.cs-nhac-ke`, `.cs-tl-nhac` (nền vàng ấm #CBA45A pha teal), `@keyframes csMoiKe` (phóng 1.07 + quầng teal), máy yếu tắt nhấp nháy.
- Thử (máy chủ thử riêng cổng 8772 trỏ worktree): bộ thử mới /home/claude/kt_d/cs_ke_test.py (câu có `sau` không nhắc; câu cụt nhắc; nói thêm ghép nối + tự sang; "Sang câu tiếp" bỏ qua; lời nhắc xoay vòng), cs_nv_test.py đạt, Nói thử ADMIN/NV đạt, audit nv_m 16 trang 0 lỗi JS. Ảnh: /home/claude/h/shots_cs/23_nhac_ke_375.png.

## ⏩ NỐI TIẾP (v18.260 · 26/12/2026 — Thông báo đẩy)
**Mục tiêu:** mọi dòng thêm vào `thong_bao` (Chia sẻ bán hàng CHIA_SE, đơn từ, lịch ca…) hiện trên màn hình khoá điện thoại, kể cả khi app đang đóng.
- **Máy chủ mới `day-thong-bao`** (verify_jwt false, tách khỏi chia-se): `lib.ts` = Web Push thuần WebCrypto (mã hoá aes128gcm RFC 8291 — đã khớp vector mẫu của RFC; ký VAPID ES256 RFC 8292). `viec:'khoa_cong'` → khoá công khai (lần đầu tự sinh cặp khoá, lưu `_bi_mat` 'push.vapid_rieng' JWK + 'push.vapid_cong'; khoá riêng không bao giờ ra ngoài). `viec:'day', ids` → đọc lại thong_bao bằng service role qua `_push_lay` (chỉ thông báo tạo ≤ 15 phút, mỗi thông báo đẩy đúng 1 lần nhờ bảng `push_nhat_ky`), gửi song song 20, mã 404/410 xoá đăng ký, lỗi khác tăng `loi_lan` (> 20 thì xoá). Nội dung đẩy: title = tieu_de, body = noi_dung ≤ 160 ký tự, link `chiase:<id>` → `?mo=chiase&dot=<id>`, còn lại về trang chủ.
- **SQL `CC_push_01_thong_bao_day.sql`** (giao riêng, không nằm trong repo): bảng `push_dang_ky` (endpoint unique, chỉ mục ma_nv, mỗi người ≤ 5 máy), `push_nhat_ky`; RPC `fn_push_luu(p_ma, p_sub, p_thiet_bi)`, `fn_push_huy(p_ma, p_endpoint)` (xác thực `_xac_thuc`, cấp anon); hàm nội bộ `_push_lay`, `_push_cap_nhat` (chỉ service role); trigger **cấp câu lệnh** `push_thong_bao` AFTER INSERT ON thong_bao REFERENCING NEW TABLE → chỉ tra `push_dang_ky` theo ma_nv (có chỉ mục, không quét thong_bao) → đúng 1 lệnh `net.http_post`; lỗi gì cũng nuốt, không làm hỏng insert; trigger cũ `cc_thong_bao` (Apps Script) giữ nguyên. Cuối tệp bật `app_settings push.bat = true`. `CC_push_02_do_thu.sql` = đo fn_cs_admin_tao sau khi có trigger (tự hoàn tác) — chạy ở lần gọi RIÊNG sau khi tệp 01 đã chạy xong.
- **App:** `js/core/15-thong-bao-day.js` + `css/40-thong-bao-day.css`. Chỉ hoạt động khi `push.bat = true`. Mở app + 4,2 giây: đã bật → gửi lại đăng ký mỗi ngày / khi đổi người dùng trên cùng máy; đã cho phép từ trước → tự đăng ký lặng lẽ; chưa → thẻ "Bật thông báo để không bỏ lỡ tin từ cửa hàng" (nút Bật thông báo / Để sau, 3 ngày không nhắc lại); iPhone chưa Thêm vào MH chính → thẻ hướng dẫn (7 ngày). Thẻ chờ khi đang có hộp Chia sẻ / trò chuyện. Trang Tài khoản: thẻ "Thông báo về điện thoại" có công tắc bật/tắt. Đăng xuất → gỡ máy khỏi người vừa đăng xuất. `_xinQuyenThongBao` cũ (tự hỏi quyền lúc mở app) tắt khi push.bat bật; `_hienThongBaoNative` bỏ qua khi máy đã bật đẩy (khỏi báo trùng). Nút cũ `bgqlEnablePush` (bảng `push_subscriptions` cũ, chưa từng dùng) chuyển sang hệ thống mới.
- **sw.js:** `push` luôn hiện thông báo (Safari bắt buộc); `notificationclick` → app đang mở thì nhắn `mo_url` (app vào thẳng trang Chia sẻ, không tải lại) + đưa cửa sổ lên; app đóng thì mở cửa sổ đúng đường dẫn.
- **Đã thử:** vector RFC 8291 khớp; ký JWT kiểm lại bằng khoá công khai đúng; SQL trên Postgres cục bộ (đăng ký hợp lệ/sai, 1 câu lệnh 450 dòng → 1 lệnh gọi, chống gửi lặp, quá 15 phút không gửi, trigger lỗi vẫn insert được); bộ thử `h/tbd_test.py` 9 tình huống + chụp 320/375/430; audit nv_m 16 trang, admin_m 40 trang: 0 lỗi JS.
- **Còn phải thử trên máy thật:** Android Chrome và iPhone đã cài app (iOS 16.4+): bật → gửi một thông báo → hiện trên màn hình khoá → bấm mở đúng trang.

## ⏩ NỐI TIẾP (v18.261 · 26/12/2026 — Chia sẻ: chủ yếu là nói, gõ phím chỉ khi lỗi)
Anh (12:28, đang chạy thật 21 cửa hàng): "chủ yếu là nói, khi nào nói bị lỗi mới mở gõ phím"; lời nhắc phải là câu MỞ.
- js/pages/16-chiase.js: cờ `T.choGo` (khởi tạo false, `T.loiNhan = {}`). Hàng micro: ô trái là nút "Gõ phím" CHỈ khi `T.choGo`, ngược lại là ô giữ chỗ vô hình `.cs-giu-cho` để micro vẫn chính giữa (lưới 1fr auto 1fr). Nút "Gõ phím" trong dòng nhắc (`datNhac(m, true)`) cũng chỉ hiện khi `T.choGo`.
- `moGoPhim(ly)` bật `T.choGo` (giữ tới hết cuộc trò chuyện, ghi `nhatKy('mo_go')`) khi: trình duyệt không có nhận dạng giọng nói (`!G.co`, ngay lúc mở), nhận dạng báo lỗi (`bao`: not-allowed / service-not-allowed / audio-capture…), cảnh báo không ra chữ (`onCanh`), không mở được micro lẫn nhận chữ (`bamMic`), bị từ chối ghi âm, có ghi âm mà không ra chữ, hoặc KHÔNG NGHE RÕ 2 LẦN LIÊN TIẾP ở cùng câu (`t.loiNhan[i] >= 2` → tự mở ô gõ + lời "Mình vẫn chưa nghe rõ, em gõ giúp…"; nói được thì đếm về 0). Nói thử dùng chung.
- Lời nhắc kể thêm thứ 2 đổi thành câu mở: "Hay quá! Em kể rõ hơn chút nữa nha, chuyện đó diễn ra thế nào?".
- Thử (cổng 8772 trỏ worktree): /home/claude/kt_d/cs_ke_test.py (bình thường không có Gõ phím, micro lệch tâm 0 px; không ra chữ → mở ô gõ, sau đó nút Gõ phím giữ hiện), cs_nv_test.py (đã sửa bước gõ phím: mở bằng lỗi không ra chữ), /home/claude/kt_d/cs_thu2.py, /home/claude/kt_d/cs_ios_mic2.py (6 tình huống iPhone: 5 tình huống lỗi đều mở ô gõ/hiện nút, tình huống bình thường không hiện), audit nv_m 16 trang 0 lỗi JS. Ảnh: shots_cs/24_binh_thuong_375.png, 25_loi_mic_375.png.

## ⏩ NỐI TIẾP (v18.262 · 26/12/2026 — Chia sẻ: mic xuyên suốt 1 chạm/câu, không hiện chữ thô, số phiên bản, quản lý trả lời thử, chỉ tài khoản cá nhân)
Anh (12:44, đang chạy thật 21 cửa hàng): chữ máy nghe sai làm nhân viên khó chịu → KHÔNG hiện chữ thô; mic chạy xuyên suốt; cần số phiên bản để kiểm tra máy đã cập nhật; quản lý muốn trả lời thử bộ câu thật. 12:51: chỉ dùng tài khoản CÁ NHÂN (máy chủ đổi `_cs_duoc`).
- **Dữ liệu câu trả lời** (js/pages/16-chiase.js): `x.am` = chữ nhận dạng (KHÔNG hiện), `x.goChu` = chữ tự gõ (được hiện), `x.chu` = `datChu(x)` ghép hai phần → vẫn gửi `{i, chu, giay}` cho fn_cs_luu/fn_cs_gui/AI như cũ (tương thích cs_tra_loi). Dữ liệu từ máy chủ chỉ có `chu` → `tlCua` coi là `am`. Nháp localStorage lưu thêm am/goChu.
- **Hiển thị**: đang nghe = bong bóng `.cs-nghe-song` (7 vạch động) + "Đang nghe…"; câu đã nói = tin nhắn thoại `chipThoai` (micro + 18 vạch sóng tĩnh theo `songTinh(i)` + thời lượng) + "Đã ghi nhận"; chữ tự gõ hiện ở `.cs-a-go`. Không còn `veChuDangNoi`. Meta chỉ còn trạng thái gửi âm thanh + "Sửa" (ẩn khi đang nghe).
- **Nhận giọng (G)**: mỗi phiên nhớ đích `s.dich` (từ `cb.layDich()` = T.dich) → `datNhap(t, dich)`; `G.chuyen(boCu)` chốt chữ phiên cũ (kể cả chữ tạm) vào đúng câu rồi mở phiên mới; iPhone không cắt phiên đang sống (bám mốc).
- **Ghi âm (GA)**: `GA.luong` = một getUserMedia suốt cuộc trò chuyện; mỗi câu `gaTaoRec` một MediaRecorder; `GA.chuyen()` đồng bộ (dừng bản cũ → trả promise blob, ghi bản mới ngay); `GA.dongLuong()` nhả micro khi dừng hẳn / đóng.
- **Luồng 1 chạm**: chạm đầu `bamMic` bắt đầu; đang nghe chạm = `xongCau()`: chưa ra chữ → `dungNoi(true)` (dự phòng cũ); trả lời cụt (<8 chữ, trừ câu có `sau`) → `nhacKeThem` và VẪN nghe; còn lại `chuyenCau(k, kTiep)` (giờ câu cũ, luuGhi bản cũ, `T.noi = {tuDong:true}` câu kế, `G.chuyen()`, `themSau`, `denCau`). Câu cuối → `dungNoi(false)` + `diTiep()` → báo cáo. Đang nghe có "Bỏ qua câu này" (`xongCau(true)`) và "Nói lại" (`noiLaiDangNghe`: xoá chữ câu này, ghi lại từ đầu, mic vẫn bật).
- **Lùi về chạm**: MediaRecorder câu kế không mở được (`GA.chuyen().coMoi=false`) hoặc nhận giọng báo lỗi trong 4 giây đầu lượt tự nghe (`bao` + `T.noi.tuDong`) → `luiVeCham`/nhánh trong `chuyenCau`: `T.khongTuNghe = true`, câu kế hiện ra chờ chạm, nhắc "Em bấm nút tròn để trả lời câu này nha." (từ đó trở đi luôn chờ chạm). `T.dangChuyen` chặn `onNghe(false)` lúc chuyển.
- **Báo cáo**: AI lỗi → gọi lại 1 lần (cách 1,5 giây); vẫn lỗi → `baoCaoLuat()` (nguon LUAT, đủ chữ, LƯU cho quản lý) nhưng nhân viên thấy `theGhiNhan`: "Đã ghi nhận đầy đủ N câu trả lời của em" + từng câu hỏi + chip thoại / "Đã gõ câu trả lời"; vẫn gửi được. Bản đã gửi nguồn LUAT xem lại cũng ra thẻ này. `goiAI` gửi thêm `xem_thu` (máy chủ cho quản lý gọi AI ở chế độ xem thử).
- **Quản lý trả lời thử**: trang Chia sẻ, dưới thẻ "Quản lý chia sẻ" có nút "Trả lời thử như nhân viên" → `CS.traLoiThuThat()` lấy lượt đang mở mới nhất từ `fn_cs_admin_ds` (hôm qua, không có thì ngày gần nhất trong `ngay_co`) → mở `xemThu` (câu thật + AI thật; luuMay/henLuu/luuGhi/gui đều bỏ qua xemThu).
- **Số phiên bản** (js/core/12-shell-v18.js): `_phienBan()` đọc `APP_SETTINGS_DEFAULTS['sys.cache_version']`; chữ `.bn-ver` 9px mờ dưới thanh menu (trong khoảng an toàn đáy, thanh tăng đệm đáy 11px); cuối ngăn Thêm + thanh bên PC nút `.side-ver` "Phiên bản vX · Bấm để kiểm tra" → `ns18KiemPhienBan` (hỏi fn_get_all_settings → nsKiemBanMoi(true), xoá cờ chống lặp của bản đó).
- **Chỉ tài khoản cá nhân**: thẻ Hub "Chia sẻ bán hàng" roles ['NV','CTV']; mục thứ 6 thanh dưới chỉ NV/CTV; `csKhoiDong` / `csSauChamCong` bỏ qua `laCuaHang()`.
- Thử (cổng 8772 trỏ worktree): /home/claude/kt_d/cs_ke_test.py (luồng 1 chạm, không chữ thô, nhắc vẫn nghe, Bỏ qua lúc nghe, AI lỗi 2 lần → thẻ ghi nhận + gửi có bản luật đủ chữ, phiên bản dưới thanh, CUA_HANG 5 mục + không hộp mời), cs_nv_test.py (đã đổi sang 1 chạm), /home/claude/kt_d/cs_thu3.py (Nói thử + quản lý trả lời thử: không lưu/gửi/tải, AI gọi kèm xem_thu), /home/claude/kt_d/cs_tu_nghe.py (iPhone từ chối ghi câu kế / Android từ chối nghe câu kế → lùi về chạm, không kẹt), /home/claude/kt_d/cs_ios_mic2.py, audit nv_m + admin_m.
- **Bỏ thông báo đẩy** (Aroma 13:08 — chỉ dùng chuông trong app như cũ; máy chủ đã xoá trigger push_thong_bao, đặt `push.bat = false`): js/core/15-thong-bao-day.js `tbdKhoiDong` chờ `_settingsReady` (tối đa 8 giây, tránh đọc push.bat cũ trong bộ nhớ máy) rồi nếu push.bat tắt → không thẻ mời / không hướng dẫn iPhone / không tự đăng ký, và `goLangLe()` lặng lẽ gỡ đăng ký cũ (pushManager.unsubscribe + fn_push_huy, bọc try/catch, không hiện gì); công tắc "Thông báo về điện thoại" ở Tài khoản ẩn (`veTaiKhoan`). Chuông thông báo trong app giữ nguyên. Thử: /home/claude/kt_d/push_tat.py (push.bat=false dù bộ nhớ máy còn true → không thẻ, công tắc ẩn).

## ⏩ NỐI TIẾP (v18.263 · 26/12/2026 — Chia sẻ: bỏ Nói thử, thêm Góp ý tự do, trang kiểu hộp thông báo)
- LỖI GỐC "đúng người mà vào chỉ thấy Nói thử": đăng xuất không tải lại trang nên `CS.ds` còn danh sách (rỗng) của tài khoản trước. Sửa: nhớ `CS.chu`, khác người đang đăng nhập thì bỏ danh sách cũ, hiện khung chờ.
- Bỏ hẳn Nói thử. Người không có lượt → bộ câu chuẩn `cs_bo_cau.nhom='tu_do'` (5 câu), lưu + gửi thật. RPC `fn_cs_tu_do(p_ma)` lấy/tạo `cs_dot` cột mới `tu_do=true`, ngày = hôm qua, cửa hàng = lần chấm công gần nhất 30 ngày → cửa hàng mặc định → 'VP'. Khoá duy nhất đổi thành (ngay, ma_ch, tu_do).
- `_cs_duoc`: lượt cửa hàng cần chấm công ngày đó; lượt tự do: mọi nhân viên ACTIVE. `fn_cs_cua_toi` không trả lượt tự do; `fn_cs_admin_ds` chỉ hiện lượt tự do đã có người trả lời.
- Trang Chia sẻ dùng thẻ `.cs-the-lon` cùng kiểu `.cs-hop-the`.

## ⏩ NỐI TIẾP (v18.264 · 26/12/2026 — Chia sẻ: CHỐT TỪNG CÂU)
- Dữ liệu iPhone thật: giữ micro xuyên suốt thì 6 câu chỉ có 3 tệp ghi âm, tệp ngắn hơn thời gian nói → `T.khongTuNghe=true` mặc định: chốt câu là tắt micro hẳn, câu sau bấm lại mới ghi.
- Dải trạng thái `.cs-tt-mic`: "ĐANG GHI ÂM CÂU n 0:12" (hồng, chớp) / "Đã chốt câu n · micro đang tắt" (xanh). Nút `.cs-nut-chot` "Chốt câu n".
- Khoá nháp trên máy đổi thành `cs_nhap2_`.
- Bảng `cs_da_xoa` (chỉ service role): bản sao dữ liệu chia sẻ đã xoá theo yêu cầu.

## ⏩ NỐI TIẾP (v18.265 · 26/12/2026 — Chia sẻ: xoá trên máy chủ thì nháp trên máy bỏ theo)
- Cờ `cs_len_<dot>_<ma>` = nháp đã lên máy chủ. Mở lại mà máy chủ không còn bản trả lời → xoá luôn nháp trên máy. Khoá nháp đổi `cs_nhap3_`.

## ⏩ NỐI TIẾP (v18.266 · 26/12/2026 — Chia sẻ: ĐỌC BÁO CÁO AI gộp)
- Nút "Đọc báo cáo AI" ở đầu trang Quản lý chia sẻ (`#csq-nut-bc`, `csqDocBc`) và ở trang Chia sẻ với quản lý (`data-docbc` → `window._csqMoBc`). Đọc liền mọi bản đã gửi của ngày; `csqInBc` in A4 qua iframe.
- Máy chủ chia-se bản 15: việc `viet_lai` {ma,id} (quản lý) soạn lại từ lời gốc, giữ bản cũ ở `bao_cao.cu`; lời dặn AI sửa bằng SQL ở `_bi_mat` khoá `cs.dan_them` (bản gốc gọn: `cs.dan_full`).

## ⏩ NỐI TIẾP (v18.267 · 26/12/2026 — Chia sẻ: BÁO CÁO TỔNG HỢP trong app)
- Bảng `cs_tong_hop` (ngay, khu_vuc, tieu_de, tom_tat, noi_dung dạng chữ có dấu ##/bảng/ý), chỉ đọc qua RPC `fn_cs_tong_hop(p_ma,p_ngay)` (cần quyền quản lý; trả bản mới nhất có ngày ≤ ngày chọn). Nội dung do Claude soạn rồi ghi bằng SQL, KHÔNG để trong repo.
- Màn quản lý: nút vàng "Báo cáo tổng hợp" (`csqDocTh`, in A4 `csqInTh`) nằm trên nút "Báo cáo từng nhân viên". Trang Chia sẻ: nút quản lý "Đọc báo cáo tổng hợp" mở thẳng bản này.

## ⏩ NỐI TIẾP (v18.268 · 26/12/2026 — Chia sẻ: AI TỰ VIẾT BÁO CÁO TỔNG HỢP)
- Máy chủ `chia-se-tong` (tách khỏi chia-se): bảng số liệu do mã tính từ `_cs_th_goi` + RPC Hàng hóa `chiahang.fn_cs_tong_so`; AI chỉ viết phân tích. Mỗi cửa hàng trong mỗi ý phải có trích lời nhân viên của chính cửa hàng đó, số phải thuộc cửa hàng được nêu; sai thì loại ý. Lỗi thì giữ bản cũ. Bản cũ lưu `cs_tong_hop_cu`.
- `_cs_th_quet()` chạy 10 phút một lần (pg_cron `cs-tong-hop`): ngày nào có ≥ 3 bản gửi và có bản mới hơn `den_luc` thì gọi AI. Nút "Cập nhật ngay bằng AI" (`csqCapNhatTh`) cho quản lý.
- "Máy chưa nghe rõ" tách khỏi "Không trả lời": câu 1 có ghi âm ≥ 6 giây mà chữ dưới 25 ký tự.

## ⏩ NỐI TIẾP (v18.269 · 27/12/2026 — Chia sẻ: CÁCH CHỌN CỬA HÀNG MỚI + TỰ MỞ MỖI SÁNG)
- Quy tắc Aroma 27/12: 5 doanh thu đột biến (tăng nhiều tiền nhất so với trung bình của chính cửa hàng), 5 hiệu quả giờ công trong ngày, và cửa hàng bán dưới 2 triệu mà đội sale không quá 15 triệu. Mã nhóm giữ `cao_db` / `gio_cong` / `thap_db`. Sửa ở RPC Hàng hóa `fn_cs_dac_biet`.
- `_cs_tu_mo_chay()` (pg_cron `cs-tu-mo-sang`, 7 giờ 40 đến 7 giờ 59) tự mở bài TP.HCM cho ngày hôm qua, gửi chuông, soạn thông báo Zalo vào `cs_tu_mo.thong_bao`. Đã có người mở tay thì bỏ qua.

- v18.270: doanh thu đột biến phải từ 7 triệu trở lên, so với trung bình 30 ngày trước đó.

## ⏩ NỐI TIẾP (v18.271 · 27/12/2026 — Chia sẻ: KỂ XONG TỰ GỬI, AI SOẠN NGẦM)
- Nhân viên chốt câu cuối là gửi ngay (`soanBaoCao` → `gui()`, bản `LUAT`), không chờ AI, không cần bấm gửi. Mạng lỗi thì hiện lại nút "Gửi ban quản lý". Chế độ xem thử của quản lý vẫn gọi AI như cũ.
- `fn_cs_gui` → `_cs_soan_goi(id)` → máy chủ `chia-se-soan` soạn nền rồi ghi `bao_cao`, đẩy lại Hàng hóa. `_cs_soan_quet()` (pg_cron `cs-soan-quet`, 3 phút) gọi lại bản chưa có AI, tối đa 5 lần (`soan_lan`, `soan_luc`).
- Người chấm vị trí đội sale không tính: view `cs_cham_cong` (loại theo `_cs_nhan_sale`), các hàm Chia sẻ đọc view này thay `cham_cong`.

## v18.279 — Chia sẻ bán hàng: thêm khu vực Miền Đông (29/12/2026)
- `_cs_tu_mo_chay(p_kv, p_han)`: mặc định Hồ Chí Minh, hạn 10 giờ; `cs_tu_mo` khóa (ngay, khu_vuc). Lịch `cs-tu-mo-sang-md` chạy Đông Nam Bộ mỗi sáng 7:40, cùng tiêu chí.
- Báo cáo tổng hợp tách theo khu vực (`p_kv` 'TP.HCM' | 'Miền Đông') ở các hàm `_cs_th_*`, `fn_cs_tong_hop`, Edge `chia-se-tong`; `_cs_th_kv` đổi sang tên khu vực của cửa hàng.
- Màn quản lý: đổi Khu vực thì đổi luôn báo cáo tổng hợp.

## ⏩ NỐI TIẾP (v18.281 · 29/12/2026 — BỎ HẲN NOEL, THAY BẰNG BỘ TẾT ĐINH MÙI)
- Bản thiết kế: canvas Design "Giao diện Tết Đinh Mùi cho app Chấm Công".
- Xóa `css/33-noel-v18.css`, `assets/noel/`, `tools/noel_css.py`. Thay: `tools/tet_hinh.py` (sinh `assets/tet/*.svg`) + `tools/tet_css.py` (sinh `css/33-tet-v18.css`). ĐỪNG sửa tay file sinh.
- 5 kiểu: `mai` Mai vàng · `giaothua` Giao thừa · `dao` Đào hồng · `chung` Bánh chưng · `son` Sơn mài; `tet_tu_dong` = 06–18h Mai vàng, còn lại Giao thừa (mặc định hệ thống, `app_settings.ui.chu_de`). Lớp html: `cd-tet cd-k-<kiểu>`.
- Lựa chọn cá nhân dùng khóa MỚI `ns_chu_de_tet` (khóa Noel cũ bỏ) → mọi người đều bắt đầu ở Tết. Máy mới / chưa có cấu hình cũng vào Tết.
- MÀU TOÀN APP ĐI THEO CHỦ ĐỀ: các màu xanh viết cứng trong css/ đã bọc biến `var(--td-dam,#1E5F63)`, `--td-sang`, `--td-nhat`, `--td-rgb`, `--td-rgb2`, `--td-grad`, số KPI `--td-so`. Chủ đề Mặc định không đặt biến → giữ y màu cũ. Viết CSS mới thì dùng các biến này.
- Hoa rơi (canvas `#cd-hoa`, khóa `ns_hoa_roi`) thay tuyết rơi. Trang chủ có chip `#hub-tet` đếm ngày tới 06/02/2027.

## ⏩ NỐI TIẾP (v18.282 · 29/12/2026 — MỌI TÀI KHOẢN ĐỀU ĐƯỢC CHỌN GIAO DIỆN)
- Bảng "Chọn giao diện Tết" (`#cd-moi`, `cdMoiMo/cdMoiDong` trong `13-chu-de.js`) tự hiện 1 lần/tài khoản/máy (khóa `ns_tet_moi_<mã>`), chỉ ở trang home/chamcong/banhang và khi không có hộp khác đang mở hay ô nhập đang gõ.
- Trang chủ thêm thẻ "Giao diện", thanh menu (mục Hệ thống) thêm "Giao diện" cho mọi vai trò, gồm tài khoản cửa hàng.

## ⏩ NỐI TIẾP (v19.0 · 02/01/2027 — ĐẠI TU TOÀN BỘ GIAO DIỆN, MỘT BỘ QUY TẮC NAVY)
- **Quy tắc giao diện:** đọc `QUY_TAC_GIAO_DIEN.md` TRƯỚC khi sửa bất kỳ màn nào. Nguồn duy nhất: `css/50-he-thong.css` (biến `--n-*`, `--chu*`, `--dat/--cho/--loi`… + thành phần `.nsh-*`), phần riêng từng phân hệ ở `css/ns/*.css` (máy tính: `may-tinh.css`; quản lý điện thoại: `ql-dt.css`). Tất cả bọc `@layer ns` + `!important` nên luôn thắng CSS cũ; thiếu `!important` trong lớp sẽ THUA CSS cũ.
- **Mở app:** `js/core/16-khoi-dong.js` + màn chờ `#ns-cho`: có phiên thì không vẽ màn đăng nhập, mở thẳng trang đích, menu không dựng lại khi không đổi, tự nạp bản mới tối đa một lần và chỉ khi khác bản đang chạy.
- **Menu:** một danh mục `NS_MENU` trong `js/core/12-shell-v18.js` (6 nhóm: Chấm công, Nhân sự, Bán hàng, Cửa hàng, Thu nhập, Hệ thống); quyền và hàm mở vẫn lấy từ `HUB_GROUPS` theo `label`. Một chủ đề = một mục; người có cả hai màn đổi bằng công tắc Quản lý / Của tôi trong băng đầu (`nsTabsVai`, lớp `.ns-vai`).
- **Gộp:** Điểm hệ thống + Giám sát trưởng ca thành tab trong trang `theodoi` (`diemHubOpen()`, `tcOpenGiamSat()` giữ tên). Mục kiểm tra là tab của `bangiao-ql`.
- **Gỡ:** Livestream (3 trang, JS, CSS, quyền), checklist cũ, giao diện Tết/Noel và chọn màu (tệp Tết còn trong kho, không nạp), Sự vụ khu vực cũ, nhiều hàm chết. Bảng dữ liệu trên máy chủ GIỮ NGUYÊN. CSS giảm một nửa nhờ `tools/don_css.py`.
- **Dùng chung mới:** `nsIc(tên)` biểu tượng nét; `nsHoiChu({...})`, `dycHoiLyDo`, `appConfirm`, `nsToast` thay hộp của trình duyệt; `nsNgayVN(d)`, `nsHomNayVN()` cho MỌI phép lấy ngày; `js/core/17-quay-lai.js` nút lùi chung (hộp bắt buộc gắn `data-bat-buoc`).
- **Lỗi cũ đã sửa:** ngày sai lúc 0–7 giờ sáng; đổi lịch luôn hiện "Chưa có ca"; chọn nhân viên trên phiên bán không lưu; "Duyệt tất cả" duyệt cả yêu cầu đang bị lọc ẩn; duyệt đổi lịch gửi nhầm hàm; xuất lịch sử duyệt trống 4 cột; giờ chấm không hiện ở danh sách nhân sự; biên bản bàn giao chỉ thêm được 6 ảnh.
- **Chưa làm:** mật khẩu mặc định và số tài khoản nhận tiền còn viết trong mã (kho công khai) → cần chuyển lên máy chủ.
- v19.1: mọi `<script src>` có `defer` (thẻ mới BẮT BUỘC có `defer`); `sw.js` giữ sẵn css/js có `?v=` trong máy, hỏi lại máy chủ ngầm → mỗi lần phát hành PHẢI nâng `?v=` ở index.html, `CACHE_VERSION` (sw.js), `sys.cache_version` (02-system.js) rồi mới đặt `app_settings`.
- v19.2: bỏ vòng tròn trang trí ở băng đầu/đăng nhập/màn chờ; thẻ không còn trồi lên đè băng đầu (Trang chủ, Chấm công).
- v19.3: một khối tên trang cố định cho cả app trên điện thoại (#ns-khoi, js/core/18-bang-trang.js), cao bằng nhau, hết giật/lằn trắng khi đổi trang; bỏ nút Trang chủ ở đầu app; công tắc Quản lý / Của tôi ra ngoài khối xanh (#ns-vai-cho); giờ ca đang làm thành thẻ riêng (.ccx-ca).
- v19.4: iOS 26 phủ lớp mờ sáng lên vùng đồng hồ khi mở app từ biểu tượng → bỏ thẻ black-translucent cho iOS 26+ (iOS cũ vẫn đặt bằng script), thêm mép #ns-mep, html.ios-app nền navy. Máy đã cài phải XOÁ biểu tượng rồi thêm lại mới hết hẳn (iOS đọc thẻ lúc thêm).
- v19.5: (1) điện thoại: đầu app nền SÁNG đứng yên, tên trang là thẻ navy có lề (#ns-khoi) — hợp lớp mờ iOS 26; (2) CẬP NHẬT viết lại một đường duy nhất trong 03-router.js (coBan/nap): so bản đang chạy với bản mới nhất, chỉ mới hơn thật mới hiện; bấm là nạp lại ngay; cùng bản tự nạp tối đa 2 lần/10 phút; (3) nút Vào ca sáng ngay, cổng biên bản hỏi sẵn khi mở màn (bscHoiSan); (4) nsGio/nsGioPhut: số giờ thập phân dấu phẩy; (5) css/51-quan-tri.css: khung quản trị máy tính `.nsq-*` (QUY_TAC mục 7, 8).


## v19.6 (02/01/2027) — Giờ công mới + back-office máy tính
- **Giờ công** (`js/pages/20-giocong.js`, `css/ns/giocong.css`): thẻ khu vực · danh sách cửa hàng + bảng nhân viên · "Bảng ngày" · ngăn phải lịch tháng. Tổng giờ chỉ ghi số có dấu phẩy: `nsGio(h)`, `nsGioPhut(p)` (02-system.js), không "g", không phút.
- **Khuôn quản trị máy tính**: `css/51-quan-tri.css` lớp `.nsq-*` (thanh công cụ 1 hàng, dải số bấm lọc, bảng, ngăn phải, thanh chọn nhiều). Nút duyệt/từ chối nhỏ ở cuối dòng. Quy tắc: `QUY_TAC_GIAO_DIEN.md` mục 7, 8.
- Thanh bên có ô tìm (Ctrl K), nhóm gập, thu gọn; Trang chủ máy tính có "Việc cần xử lý".
- Đơn hàng Online: Tạo đơn / Quản lý chỉ hiện với quyền `donhang.quanly`; người khác vào thẳng Đơn về CH.
- Quản trị: mỗi thẻ theo đúng quyền của thẻ đó (trước đây có quyền vào Quản trị là thấy hết).
- Máy chủ (chỉ thêm, không đổi trường cũ): `fn_diem_tat_ca` thêm `dem_loai`; `fn_get_dashboard` thêm `nvDangLam, nguoiNgay, cbChoDuyet, theoNgay`; `fn_tn_admin_list` thêm `tongThuNhap, tongPhaiTru`; `fn_tu_admin_list` thêm `chuyenKhoan, tienMat`; mới `fn_hh_admin_thread`, `fn_hh_admin_reply`.
- Chưa làm, chờ quyết: màn cửa hàng chưa gọi được `fn_bh_auto_close_phien` (thiếu await); Đơn nghỉ phép mặc định "Mọi ngày" tải toàn bộ đơn.
