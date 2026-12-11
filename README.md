# Cổng tiện ích hành chính công xã Vô Tranh — bản demo giao diện

Bản dựng tĩnh, một trang, mô phỏng cấu trúc cổng tiện ích hành chính công của
phường Phù Liễn (Hải Phòng) và **thay toàn bộ nội dung sang xã Vô Tranh, tỉnh
Thái Nguyên**. Đây là **bản demo giao diện**, không phải hệ thống thật: mọi
thông tin liên hệ đều là dữ liệu mẫu (xem mục 5).

---

## 1. Chạy thử

Không cần build, không cần cài gì, không cần mạng.

```
cách 1 (nhanh nhất): mở thẳng file
  D:\Documents\GitHub\WEB-DEMO\vo-tranh-portal\index.html

cách 2 (có http server, dùng khi cần test hành vi của server thật)
  py -3 -m http.server 8811 --directory vo-tranh-portal
  → http://127.0.0.1:8811/
```

Đã kiểm bằng **cả hai cách**: `file://` (Windows, Chrome) và `http://127.0.0.1`.
Icon là **SVG sprite inline ngay trong `index.html`**, nên `file://` không bị
chặn CORS (nếu để `<use href="sprite.svg#id">` thì Chrome trên `file://` sẽ
không tải được symbol — đây là lý do sprite được nhúng inline).

Không có network call nào: `grep -c "fetch(\|XMLHttpRequest\|@import\|@font-face"`
trên cả 3 file cho kết quả `0`. Không CDN, không webfont remote, không framework.

## 2. Cấu trúc file

```
vo-tranh-portal/
├── index.html                  # toàn bộ nội dung + sprite inline (70 symbol)
├── README.md                   # file này
├── assets/
│   ├── css/
│   │   ├── tokens.css          # design token — NGUỒN DUY NHẤT về màu/bo góc/khoảng cách
│   │   └── styles.css          # component + responsive, chỉ dùng var(--…) từ tokens.css
│   ├── js/
│   │   └── app.js              # tìm kiếm, mở rộng, điều hướng, về đầu trang, trợ lý ảo
│   └── icons/
│       └── sprite.svg          # nguồn của sprite (đã được nhúng inline vào index.html)
├── icons.svg                   # bản icon của màn thiết kế (design/…) — KHÔNG dùng lúc chạy
├── page-settings.json          # metadata của design workbench — KHÔNG dùng lúc chạy
└── design/                     # màn thiết kế gốc của designer — KHÔNG dùng lúc chạy
```

Chỉ **3 file** được nạp lúc chạy: `index.html`, `assets/css/tokens.css`,
`assets/css/styles.css`, `assets/js/app.js`. `design/`, `icons.svg`,
`page-settings.json` là tài liệu tham chiếu; xoá cũng không ảnh hưởng site.

`tokens.css` **bắt buộc** phải được link trước `styles.css`:

```html
<link rel="stylesheet" href="assets/css/tokens.css">
<link rel="stylesheet" href="assets/css/styles.css">
```

Thiếu dòng đầu, toàn bộ `var(--color-*)`, `var(--space-*)`, `var(--radius-*)`
không resolve và trang mất sạch style (chữ đen trên nền trắng, lưới sập).

## 3. Nội dung: 5 nhóm / 64 mục

| # | Nhóm | Mục | Thu gọn mặc định | Nhãn nút |
|---|------|----:|-----------------:|----------|
| 1 | Tiện ích số ưu tiên | 5 | — (không có nút) | — |
| 2 | Liên hệ Hỗ trợ | 5 | — (không có nút) | — |
| 3 | Hệ thống điều phối & Một cửa điện tử | 20 | 10/20 | `Xem tất cả 20 mục` |
| 4 | Nội bộ & Tiện ích hỗ trợ | 23 | 10/23 | `Xem tất cả 23 mục` |
| 5 | Thống kê - Báo cáo | 11 | 10/11 | `Xem tất cả 11 mục` |
| | **Tổng** | **64** | | |

Bản gốc có 65 mục (5/5/20/24/11). Bản này **bỏ đúng 1 card "Phân tích dữ liệu
766 - 2085"** theo quyết định của captain: mã `766 - 2085` là mã nội bộ của đơn
vị cũ, không giải mã được, không có ý nghĩa với xã Vô Tranh. Vì vậy nhóm 4 còn
23 mục và nhãn là "Xem tất cả 23 mục" (không phải 24).

Năm tiêu đề nhóm **giữ nguyên như bản gốc** (bản gốc không có địa danh trong
tiêu đề), nên không phải "xã hoá" và cũng không phải sửa 5 nhãn quicknav.

## 4. Hành vi (giữ đúng ngữ nghĩa bản gốc)

- **Tìm kiếm**: chuẩn hoá tiếng Việt `NFD` → bỏ khối dấu `U+0300–U+036F` →
  `đ→d` → `lowercase`, so khớp `indexOf` trên `textContent` của thẻ. Gõ
  `bo y te` tìm được "Một cửa Bộ Y tế" / "Thống kê hồ sơ Bộ Y tế" (2 kết quả).
- **Ưu tiên lọc** giữ nguyên bản gốc:
  ```js
  if (keyword)            show = matches;
  else if (!expanded && idx >= 10) show = false;
  else                    show = true;
  ```
  Nghĩa là khi đang tìm kiếm, **mục thứ 11 trở đi của nhóm đang thu gọn vẫn
  được tìm thấy** — không phải lỗi.
- **Mở rộng / thu gọn**: chỉ nhóm có >10 mục mới có nút; nhãn đổi thành
  `Thu gọn`; `aria-expanded` cập nhật theo trạng thái thật.
- **Quicknav 5 nhóm**: cuộn tới section (`scrollIntoView`), trạng thái active
  cập nhật theo vị trí cuộn (`IntersectionObserver`), `aria-current="true"`
  trên mục đang xem.
- **Về đầu trang**: hiện sau khi cuộn quá 480px.
- **Trợ lý ảo**: nút tĩnh, mở panel ghi *"Đang xây dựng — trợ lý ảo chưa hoạt
  động"*, đóng bằng nút X hoặc `Esc`. **Không nhúng widget của đơn vị cũ,
  không có input, không gửi dữ liệu đi đâu.**

## 5. Dữ liệu mẫu / placeholder (đọc kỹ trước khi publish)

Tất cả đều được đánh dấu **nhìn thấy được** trên giao diện, không chỉ trong code.

### 5.1 Liên hệ

| Chỗ | Giá trị đang hiển thị | Nhãn hiển thị |
|---|---|---|
| Hotline (header + footer) | `0208 xxx xxx` | badge **dữ liệu mẫu** |
| Email (footer) | `ubnd@votranh.example` | badge **dữ liệu mẫu** |
| Địa chỉ trụ sở (footer) | `⬜ số nhà / xóm — xã Vô Tranh, tỉnh Thái Nguyên` | `⬜` + ghi chú cuối footer |

- `0208 xxx xxx` là **định dạng giữ chỗ**, không phải số thật. Không được dùng
  để liên hệ.
- Email dùng TLD `.example` theo RFC 2606 (TLD dành riêng cho tài liệu, không
  bao giờ tồn tại thật) — cố ý, để không ai gửi thư vào hư không.
- Số nhà/xóm là `⬜` vì **chưa có dữ liệu**. Đây là **dòng duy nhất** thêm vào
  footer so với bản gốc (bản gốc không in địa chỉ).

### 5.2 29 thẻ chưa có trang đích thật

Tất cả có `href="#"`, `aria-disabled="true"` và `title` giải thích; click bị
`preventDefault()` và đọc thông báo qua `aria-live`.

| Nhãn trên thẻ | Số thẻ | `title` |
|---|---:|---|
| `chưa có trang` | 16 | Trang đang xây dựng |
| `liên kết mẫu` | 11 | Liên kết mẫu — chưa có hệ thống thật |
| `cần xác minh` | 2 | Cần xác minh địa chỉ website |

16 thẻ `chưa có trang` (nhóm 1: Tra cứu TTHC, Eform, Sổ tay; nhóm 2: Danh sách
CBCC, Danh bạ Lãnh đạo, Danh bạ Cán bộ 30 xóm; nhóm 4: Hướng dẫn VNeID, Eform
Mẫu đơn, Bản tin Sinh hoạt chi bộ, Danh sách CBCC, TTHC cấp Sở ngành, TTHC Đặc
thù, Hỗ trợ Doanh nghiệp-HKD, Quy trình-Biểu mẫu TTHC, Kỹ năng số; nhóm 5:
Danh mục Quyết định TTHC).

2 thẻ `cần xác minh`: **Một cửa điện tử tỉnh Thái Nguyên** và **Cổng Thông tin
điện tử xã Vô Tranh** — địa chỉ `votranh.thainguyen.gov.vn` chưa được xác minh
là đúng của đơn vị, nên **không dùng làm link chính thức**.

### 5.3 Hai thẻ có nhãn nhưng vẫn bấm được

| Thẻ | Nhãn | Ghi chú |
|---|---|---|
| Bản đồ số Vô Tranh | `vị trí tạm` | trỏ Google Maps tới toạ độ tâm xã `21.6833, 105.7627` (theo Wikipedia), **không phải** vị trí trụ sở |
| Trợ lý ảo Vô Tranh | `bản demo` | mở panel tĩnh, không gọi mạng |

### 5.4 Link ngoài

- **30 link cổng bộ ngành `*.gov.vn` giữ nguyên URL gốc từng byte** — đây là
  link thật đang sống, sửa là chết link.
- Ngoài 30 link `*.gov.vn` ở trên, còn **4 link ngoài khác**:
  `vanban.chinhphu.vn`, `vbpl.vn`, `tools.pdf24.org` và Google Maps.
- **9 URL `*.haiphong.gov.vn` (và `*.phulien.io.vn`) của đơn vị cũ đã bị loại
  bỏ**, thay bằng thẻ placeholder — không được để rò rỉ liên kết sang đơn vị
  cũ. Đã grep: `phulien` / `Phù Liễn` / `phường` / `Hải Phòng` / `0827` /
  `286 689` = **0 lần** trong toàn site.

## 6. Icon

- 70 symbol SVG trong sprite inline, vẽ theo set **Tabler outline** (MIT), nét
  1.75–2px, `currentColor`.
- **Không dùng lại 66 icon raster của đơn vị cũ**: khoảng 20 file trong đó là
  logo có chữ "Phù Liễn", và nhiều file là ảnh ngang (140×48, 279×85, 156×69)
  sẽ bị bóp méo trong khung 42×42.
- **Không dùng emoji làm icon** (bản gốc dùng 🔍 ✕ ↑ ⌄; bản này thay bằng SVG).
- Logo ở header/footer là **ký hiệu mới** (ô vuông bo góc + chữ V), không phải
  logo của đơn vị cũ.

## 7. Responsive & accessibility

Đã đo bằng headless browser thật, không chỉ đọc CSS:

| Bề rộng | Lưới nhóm 1 | Tràn ngang | Chiều cao trang |
|---|---|---|---|
| 1280×800 | 5 cột | không (`scrollWidth == clientWidth == 1280`) | 2890px |
| 820×1180 | 3 cột | không (820) | 4219px |
| 390×844 | 2 cột | không (390) | 5216px |

Breakpoint: `1120px` (5→4 cột), `980px` (4→3), `720px` (3→2 + thu gọn header),
`560px` (2 cột + nhãn quicknav rút gọn). Nhãn thẻ `line-clamp` 2 dòng + `title`.

Footer có `padding-bottom: 140px` để dòng "© 2026 …" không nằm dưới 2 nút nổi
khi cuộn hết trang (đo bằng `getBoundingClientRect`: trước khi thêm, FAB che
mất một đoạn dòng cuối ở 390px; sau khi thêm, `overlaps: none` ở cả 3 kích
thước).

Accessibility:
- Skip link `<a class="skip" href="#main">Bỏ qua tới nội dung chính</a>` — chỉ
  hiện khi focus bằng `Tab`.
- `<label class="sr-only" for="q">` cho ô tìm kiếm (có accessible name).
- `aria-expanded` + `aria-controls` trên nút mở rộng; `aria-current` trên
  quicknav; `aria-live="polite"` cho vùng thông báo và số kết quả;
  `role="dialog"` + `aria-labelledby` cho panel trợ lý ảo.
- `:focus-visible` cho mọi control (4 rule), viền 2px accent + offset.
- Tôn trọng `prefers-reduced-motion` (tắt smooth scroll / transition).
- `check_design` (headless, 3 kích thước): **0 vấn đề**.
- Tương phản đo trên trang thật bằng `getComputedStyle` + công thức WCAG 2.1
  (18 cặp màu chữ/nền, tính cả nền thẻ trắng trên nền trang `#fafaf9`):
  **18/18 ≥ 4.5:1**, thấp nhất là badge trên thẻ **4.81:1**, cao nhất 17.72:1.
  Không có cặp nào phải nới ngưỡng.

## 8. Những chỗ còn nghi ngờ / cần quyết trước khi publish

1. **Toạ độ bản đồ** là tâm xã theo Wikipedia, chưa phải vị trí trụ sở UBND.
2. **`votranh.thainguyen.gov.vn` chưa xác minh** — đang để placeholder, không
   làm link chính thức.
3. **Năm "2026"** trong dòng copyright lấy theo năm hiện tại, cần xác nhận lại.
4. **Các số liệu dân số/diện tích** (38.253 người, 83,53 km², 30 xóm) từ
   Wikipedia **chưa đưa lên trang** — chỉ dùng để đặt tên nhãn; nếu publish cần
   nguồn chính thức.
5. Tên đơn vị "xã Vô Tranh" dùng theo chỉ đạo của captain; cần đối chiếu lại
   với tên đơn vị hành chính chính thức sau sắp xếp.
6. Nhãn thẻ **"CSDLTTHC"** (nhóm 5) giữ **nguyên văn bản gốc** — bản gốc cũng
   viết liền không dấu cách (`raw/items.csv:59`). Nếu muốn sửa thành
   "CSDL TTHC" thì phải sửa cả `title="Cơ sở dữ liệu thủ tục hành chính"` để
   khớp, và ghi nhận đây là chỗ *khác* bản gốc.

## 9. Đã kiểm bằng gì

| Việc | Cách kiểm | Kết quả |
|---|---|---|
| Render 3 kích thước | `check_design` headless (1280×800, 820×1180, 390×844) | 0 vấn đề |
| Màu/bo góc/lưới/tràn ngang | đo `getComputedStyle` + `scrollWidth` trong trình duyệt thật | nền `#fafaf9`, card `14px`, accent `#2563eb`, 5/3/2 cột, `overflowX=no` |
| Mở bằng `file://` | `page_screenshot` trên `file:///…/index.html` | CSS + icon load đủ |
| Hành vi JS | 35 assert chạy trong trang thật (copy của `index.html`) | 35/35 PASS, 0 fail |
| Nội dung | đếm card/link/placeholder bằng script | 64 card (5/5/20/23/11), 29 thẻ placeholder, 0 chuỗi của đơn vị cũ |

35 assert bao gồm: số card mặc định từng nhóm, nhãn 3 nút mở rộng, mở/thu gọn +
`aria-expanded`, tìm không dấu, empty state, chip gợi ý, nút xoá từ khoá, click
thẻ placeholder (`defaultPrevented`), thông báo `aria-live`, panel trợ lý ảo
(mở/đóng/Esc), 0 asset remote, 70 symbol và mọi `<use>` trỏ tới symbol có thật.