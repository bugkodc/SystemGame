# StudentRush — portal tài liệu

Tài liệu kiến trúc và gameplay của **StudentRush**, dựng bằng Astro + Starlight +
LikeC4 theo [docs-portal-template](https://github.com/Click-Game-Studio/docs-portal-template).

**Nội dung tài liệu nằm ở [`src/content/docs/`](src/content/docs/).** Nếu bạn chỉ muốn
*đọc* tài liệu chứ không đụng vào portal, vào thẳng
[`src/content/docs/index.md`](src/content/docs/index.md) hoặc mở site đã deploy.

Trang này chỉ nói về **cách chạy và bảo trì portal**.

## Chạy tại máy

Cần Node.js 22.22.3 trở lên (`nvm use` để khớp `.nvmrc`).

```bash
npm ci
```

```bash
npm run dev
```

Mở `http://localhost:4321/`.

## Kiểm tra trước khi push

```bash
npm run check
```

```bash
npm run verify:root
```

```bash
npm run verify:subpath
```

`check` xác thực frontmatter và TypeScript. Hai lệnh `verify` build thật rồi chạy
validator: mỗi lệnh compile model LikeC4 với `throwIfInvalid`, sinh static output +
Pagefind, rồi kiểm tra đủ 28 route, link nội bộ, asset và anchor.

Chạy **cả hai** vì lỗi base path vô hình khi dev ở root: `verify:root` dùng `/`,
`verify:subpath` dùng `/SystemGame` — đúng hình dạng khi deploy lên GitHub Pages.

## Cấu trúc

| Đường dẫn | Nội dung |
|---|---|
| `src/content/docs/` | Toàn bộ tài liệu (Markdown + một trang MDX) |
| `src/content/docs/architecture.mdx` | Trang mô hình C4, nhúng 5 sơ đồ |
| `likec4/current/model.c4` | **Model C4 — nguồn sự thật của mọi sơ đồ kiến trúc** |
| `src/components/DiagramView.tsx` | Component React render sơ đồ LikeC4 |
| `astro.config.mjs` | Site config + **sidebar viết tay** |
| `scripts/validate-site.mjs` | Validator: route, link, anchor, Pagefind |
| `.github/workflows/` | `ci.yml` gác PR · `pages.yml` deploy lên Pages |

## Thêm một trang mới

1. Tạo file `.md` dưới `src/content/docs/`, có frontmatter `title` và `description`.
2. Thêm mục vào mảng `sidebar` trong `astro.config.mjs`.
3. Thêm route vào `requiredRoutes` trong `scripts/validate-site.mjs`.
4. Chạy hai lệnh `verify`.

Sidebar **cố tình viết tay**, không sinh tự động từ thư mục — để thứ tự đọc là một
quyết định được review qua diff, chứ không đổi âm thầm mỗi khi ai đó thêm file.

Validator bắt được "sidebar trỏ vào trang không tồn tại", nhưng **không** bắt được
"trang tồn tại mà không ai link tới". Quên bước 2 là trang thành mồ côi.

## Viết link giữa các trang

Dùng đường dẫn tuyệt đối từ gốc, kèm dấu `/` cuối:

```markdown
[Bản đồ hệ thống](/systems/architecture/)
```

Đừng tự thêm `/SystemGame` — `src/rehype-base-links.mjs` tự chèn base path đúng một
lần lúc build. Link tương đối, anchor và URL ngoài giữ nguyên.

## Sơ đồ

Có **hai** loại sơ đồ trong portal này, dùng cho hai việc khác nhau:

| Loại | Viết ở đâu | Dùng cho |
|---|---|---|
| **LikeC4** | `likec4/current/model.c4` | Kiến trúc tổng thể — C4 mức 1/2/3, tương tác được, bấm vào node là mở trang |
| **Mermaid** | ```` ```mermaid ```` ngay trong file `.md` | Luồng và trình tự cụ thể bên trong từng trang hệ thống |

Model LikeC4 compile lúc build với `throwIfInvalid: true`: sai cú pháp hoặc tham chiếu
tới element không tồn tại thì **build gãy**, không render ra sơ đồ trắng.

## Deploy

Lần đầu, bật Pages bằng tay: **Settings → Pages → Source** chọn **GitHub Actions**.
Bước này không tự động hoá được — tạo Pages site qua API cần quyền admin mà
`GITHUB_TOKEN` của workflow không có.

Sau đó push lên `main` là đủ; `pages.yml` deploy tới
`https://bugkodc.github.io/SystemGame/`.

Hai giá trị `SITE_URL` và `BASE_PATH` đã có sẵn mặc định đúng cho repo này. Chỉ khi
đổi chỗ host — đổi tên repo, dùng custom domain — mới cần đè bằng **repository
variable**:

```bash
gh variable set SITE_URL --body "https://docs.example.com"
```

```bash
gh variable set BASE_PATH --body "/"
```

Biến thứ ba, `SOURCE_BASE_URL`, để trống khi source Unreal chưa được publish.

`configure-pages` báo `Get Pages site failed` nghĩa là bước bật Pages ở trên chưa
làm, hoặc Source đang để **Deploy from a branch** thay vì **GitHub Actions**.
