# QUY TẮC GIAO DIỆN NÓN SƠN (v19) — bắt buộc cho mọi màn của app Chấm công

Một nguồn duy nhất: `css/50-he-thong.css` (biến + thành phần `.nsh-*`). Phân hệ chỉ viết phần RIÊNG của mình trong `css/ns/<phân hệ>.css`.

## 1. Kỹ thuật
- Mọi luật trong `css/ns/*.css` bọc trong `@layer ns{ … }` và có `!important`. Luật !important trong lớp thắng mọi !important ngoài lớp → KHÔNG dùng `:not(#_)`, không nối ID, không sửa 40 tệp cũ. Trong cùng lớp thì độ cụ thể và thứ tự vẫn tính: tệp phân hệ nạp sau tệp chung.
- Style viết thẳng `style="…!important"` trong JS/HTML vẫn thắng lớp → gặp thì bỏ khỏi JS.
- Ưu tiên GẮN LỚP `.nsh-*` vào HTML/JS cũ (giữ nguyên lớp cũ, id, data-*, onclick vì logic bám vào) thay vì viết CSS mới. Chỉ viết CSS riêng khi khuôn chung không có.
- Thẻ `<script src>` trong index.html LUÔN có `defer` (thiếu là tệp đó chạy trước cả 01-config → hỏng app). Tệp CSS cũ (01…40) chỉ bớt, không thêm.
- Dọn rác sau mỗi đợt sửa: `python3 tools/don_css.py` (xem) → `--ghi` (ghi), chạy lại tới khi không giảm nữa; `node tools/quet_js.js .` (hàm chết) và `--thieu` (nút gọi hàm không tồn tại).
- Màu, bo góc, khoảng cách: chỉ dùng biến (`--n-*`, `--chu*`, `--vien*`, `--dat/--cho/--loi`, `--bo-*`, `--le/--dem/--cach`). Không mã màu lẻ, trừ biểu đồ.

## 2. Màu
- Chủ đạo xanh navy: nút chính, tab/chip/mục đang chọn, băng đầu trang, viền đang chọn (`--n-700`), biểu tượng. KHÔNG vàng kim, hồng, tím, xanh ngọc trang trí.
- Xanh lá = đạt/hoàn tất · cam = chờ/nhắc · đỏ = lỗi/nguy hiểm. Chỉ dùng khi MANG NGHĨA trạng thái, không dùng trang trí.
- Chuyển sắc (`--g-dau`, `--g-nut`) chỉ ở băng đầu, nút chính, mục đang chọn trên khung. Thẻ nội dung nền trắng. Không lồng thẻ trong thẻ: bên trong thẻ dùng vạch ngăn mảnh.

## 3. Khung trang
- [v19.5] Điện thoại: ĐẦU APP nền SÁNG đặc trùng nền trang (ảnh, tên, chuông), đứng yên khi cuộn; dưới nó là THẺ tên trang navy có lề 16, bo 18, cao 78. Không đặt mảng navy tràn lên vùng đồng hồ (iOS 26 phủ lớp mờ trắng).
- Mục nào bên dưới nói "khối navy tràn viền" là kiểu cũ, bỏ qua.
- Lề ngang do `.page` lo: 16px điện thoại, 28px máy tính, rộng tối đa 1440. Lớp bọc con KHÔNG thêm lề ngang → mọi khối thẳng mép trái–phải với nhau và với băng đầu.
- Điện thoại: thanh đầu app và băng tên trang là MỘT khối navy tràn viền, bo đáy 26 — băng đầu PHẢI là con ĐẦU TIÊN của `.page`, hoặc con đầu tiên của khối bọc đầu tiên (trang dựng bằng JS). Cả trạng thái trống / không có quyền cũng phải có băng. Máy tính: thanh bên navy đậm, băng đầu là thẻ bo 16.
- Băng đầu (`.nsh-dau`/`.cc-hero-page`) chỉ chứa con TRỰC TIẾP, không khối bọc: `.nsh-dau-ten` + 1 dòng `.nsh-dau-mo` bên trái · MỘT `.nsh-nut.kinh`/`.nsh-icon` bên phải (nhiều nút → bọc `.nsh-dau-nut`), cao 40, chữ nút nằm trong `<span>` (điện thoại tự ẩn chữ, phải có aria-label) · nhãn nhỏ `.nsh-dau-the`. Không tự đặt vị trí, cỡ, nền cho nút trong băng.
- Vòng cung trang trí chỉ ở mép phải 64px, chữ tự chừa; không thêm hình trang trí khác vào băng.
- Chuyển VAI (Quản lý / Của tôi) = công tắc kính `.ns-vai` trong băng đầu (shell tự gắn theo NS_MENU). Dưới băng chỉ có MỘT dải `.nsh-tabs`, không xếp hai dải chồng nhau.
- Thanh dưới: trang không có mục riêng thì sáng "Thêm" (shell tự lo).
- Thứ tự: băng đầu → tab màn con (`.nsh-tabs`) → bộ lọc (`.nsh-loc`, `.nsh-chips`) → số liệu (`.nsh-so-luoi`) → nội dung.
- Khoảng cách: trong nhóm 12 (PC 16), giữa các mục 20 (PC 24). Đệm thẻ 16 (PC 20).

## 4. Chữ (giữ phông và câu chữ đang có)
Tên trang 20 (PC 24)/800 · tên mục 16/800 · nội dung 14–14,5 · nhãn ô 13/600 · chú thích 12–12,5 · số lớn 25/800. Không nhỏ hơn 12 (trừ nhãn thanh dưới 10,5). Không VIẾT HOA CẢ DÒNG, không giãn chữ. Chữ dài thì XUỐNG DÒNG, không cắt "…", trừ ô nhập và ô bảng có bấm mở.

## 5. Thành phần
- Nút: `.nsh-nut` (chính, mỗi màn/hộp một nút), `.phu`, `.nguy`, `.nguy-phu`, `.nho`, `.full`; cụm nút `.nsh-hang-nut` (phụ bên trái, chính bên phải rộng hơn). Nút chỉ có hình: `.nsh-icon` 44px + aria-label.
- Chuyển màn con = tab đoạn (`.nsh-tabs/.nsh-tab.on`). Lọc = viên thuốc (`.nsh-chips/.nsh-chip.on`). Chọn 1 trong 2–3 giá trị trong biểu mẫu = `.nsh-doan`.
- Ô nhập: `.nsh-truong > label + .nsh-o`; cao 44 (PC 40), chữ 16px trên điện thoại (không bị phóng to), các ô cùng hàng cao bằng nhau, lưới 2 cột đều. Ô tìm: `.nsh-o.tim`. Nhiều hơn 3 ô lọc trên điện thoại → 2 cột, ô tìm trải hết hàng.
- Danh sách: một khung `.nsh-ds`, từng dòng `.nsh-dong` (biểu tượng/chữ cái · tên + dòng phụ · nhãn trạng thái · mũi tên). Dùng lưới `.nsh-luoi` trên PC khi mỗi mục là một thẻ.
- Trạng thái: `.nsh-nhan-tt` + `.dat/.cho/.loi/.mo`; luôn ở góc phải, không chen chữ.
- Bảng: `.nsh-bang-khung > table.nsh-bang`; đầu cột và ô CĂN GIỮA, tên căn trái (`.trai`), tiền căn phải (`.tien`), dòng tổng `.tong`; cuộn ngang trong khung, không làm trang cuộn ngang.
- Hộp nổi: `.nsh-nen > .nsh-hop > .nsh-hop-dau + .nsh-hop-than + .nsh-hop-chan`; điện thoại trượt từ dưới, PC giữa màn; chỉ thân cuộn; nút ở chân luôn thấy; bấm nền và nút X đóng được; khoá cuộn trang sau.
- Trống/đang tải/lỗi: `.nsh-trong` (biểu tượng nét + 1 câu). Ghi chú `.nsh-bao`.
- Biểu tượng: SVG nét 2px, viewBox 24, `stroke=currentColor`, bo tròn đầu nét; KHÔNG emoji, không hình nhiều màu. Một việc dùng đúng một hình ở mọi nơi (menu, trang chủ, tiêu đề). Lấy hình bằng `nsIc('tên')` (js/core/14-thanh-phan.js); ký hiệu chữ ✓ ✕ ⚠ → › còn sót trong dữ liệu được tự đổi lúc hiện.
- Hỏi/báo: `await appConfirm(câu,{title,okLabel,danger})`, `await nsHoiChu({tieuDe,moTa,macDinh,nut,batBuoc,nhieuDong})` (chuỗi, hoặc null khi hủy), `dycHoiLyDo(tiêu đề, nút)`, `nsToast(câu,loại)`. KHÔNG dùng alert/confirm/prompt của trình duyệt.

## 5b. Khối tên trang trên điện thoại [v19.3]
- Cả app dùng MỘT khối `#ns-khoi` (js/core/18-bang-trang.js) cố định dưới đầu app, cao 82px như nhau ở mọi trang, kể cả Trang chủ. Đổi trang chỉ đổi chữ. Trang mới vẫn khai `.nsh-dau` (tên + 1 dòng mô tả + nút biểu tượng) làm con đầu tiên; tệp này tự chép sang.
- Trong khối CHỈ có tên trang, một dòng mô tả và tối đa 2 nút biểu tượng. Công tắc Quản lý / Của tôi, tab, số liệu, giờ ca… nằm NGOÀI khối.
- Tên và mô tả vừa một hàng ở máy rộng 360. Không thêm nút Trang chủ ở đầu app (đã có ở thanh dưới).
- KHÔNG hiệu ứng hiện dần/trượt cho trang hay khối này.
- iOS 26+: không đặt thẻ `apple-mobile-web-app-status-bar-style`; giữ `#ns-mep` (mép cố định 12px, nền đặc) đứng đầu `<body>`; đầu app phải nền ĐẶC, không `backdrop-filter`. Thiếu một trong ba là iOS phủ lớp mờ lên vùng đồng hồ.

## 6. Không được có
Vòng tròn/vòng cung/chấm trang trí trong băng đầu, màn đăng nhập, màn chờ · thẻ hay khối bên dưới trồi lên, đè lên băng đầu.
Thanh/viền đè lên nhau · khối lệch mép · chữ bị cắt · ô cao thấp khác nhau trong một hàng · trang cuộn ngang · thanh cuộn kép · nút dính nhau (<8px) · nội dung chui dưới thanh dưới · vùng trống lớn vô nghĩa · nhấp nháy khi vẽ lại (giữ nội dung cũ tới khi có mới).

## 7. MÁY TÍNH = PHẦN MỀM QUẢN TRỊ [v19.5] (css/51-quan-tri.css)
Chủ app rất quan tâm phần này: phải gọn, đẹp, nhìn một màn được nhiều dòng, như phần mềm quản trị hàng đầu.
- Danh sách từ 5 dòng trở lên trên máy tính = BẢNG: `.nsq-ds` (đặt `--cot` ở style) > `.nsq-dau` (tên cột) + `.nsq-nhom` (nhóm ngày/khu vực) + `.nsq-dong` (mỗi dòng cao ~54). CÙNG một HTML: điện thoại tự thành thẻ/dòng do tệp phân hệ xếp lại. KHÔNG bày thẻ to 2–3 cột cho dữ liệu dạng danh sách.
- Nút trong dòng: `.nsq-nut` cao 32, rộng theo chữ, nằm cột cuối bên phải (`.nsq-viec`): Duyệt = `.chinh`, Từ chối/Xóa = `.do`, việc phụ chỉ hình = `.hinh` + title. TUYỆT ĐỐI không nút kéo giãn hết thẻ/hết màn.
- Một hàng công cụ `.nsq-cu`: ô tìm (≤360) · ô lọc · nhóm thời gian · số kết quả `.nsq-dem` · nút chính sát phải. Không quá 2 hàng trước khi tới dữ liệu. Ô nhập không kéo hết màn.
- Số liệu tóm tắt: `.nsq-so-dai` (một thẻ, các ô ngăn bằng vạch, cao ~70) thay cho hàng thẻ to; ô bấm được để lọc là `<button>`.
- Chọn nhiều dòng: ô đánh dấu cột đầu + thanh `.nsq-loat`. Chi tiết: ngăn bên phải `.nsh-hop.ngan` hoặc hai khung `.nsq-doi`; không nhảy trang, giữ vị trí cuộn.
- Biểu mẫu trên máy tính: rộng tối đa 760, 2 cột, nút ở góc phải dưới, rộng theo chữ.
- Nội dung ít thì để gọn bên trái hoặc 2 cột, không kéo một dòng chữ ra 1400px.
- Màn thử: 1280×800, 1440×900, 1920×1080.

## 8. SỐ GIỜ [v19.5]
Chỉ hiện SỐ thập phân, dấu phẩy, tối đa 1 số lẻ: `nsGio(7.5)` → "7,5"; `nsGioPhut(450)` → "7,5"; nghìn có dấu chấm "1.234,5". KHÔNG chữ "giờ/g/h/phút" cạnh số, KHÔNG dạng "7h30", "7g 30p". Đơn vị chỉ ghi MỘT lần ở tên cột/nhãn ("Tổng giờ", "Số giờ"). Giờ trong ngày (07:32) vẫn giữ dạng giờ:phút.
