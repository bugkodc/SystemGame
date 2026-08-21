---
title: "Tài liệu StudentRush"
description: "Điểm vào tài liệu StudentRush — lộ trình đọc theo vai trò, bản đồ hệ thống và các quyết định kiến trúc."
---
Bạn đang ở điểm vào của toàn bộ tài liệu dự án. Trang này chỉ làm một việc: **đưa bạn tới đúng
trang bạn cần, theo đúng thứ tự**.

---

## Nếu đây là lần đầu bạn nghe tới dự án này

Đọc đúng bốn trang sau, theo thứ tự. Mất khoảng 45 phút và sau đó bạn hiểu được mọi trang còn lại.

| # | Trang | Trả lời câu hỏi |
|---|---|---|
| 1 | [Game này là gì](/game-la-gi/) | Chơi thế nào? Màn hình trông ra sao? Thắng thua bằng gì? |
| 2 | [Từ điển thuật ngữ](/glossary/) | Row, Lane, Band, Seat, Car... nghĩa là gì (có ví dụ, không chỉ định nghĩa) |
| 3 | [Theo dấu một nước đi](/guides/walkthrough-mot-nuoc-di/) | Từ lúc ngón tay chạm màn hình đến lúc sống hoặc chết, chuyện gì xảy ra? |
| 4 | [Bản đồ hệ thống](/systems/architecture/) | Có những hệ thống nào? File nào còn dùng, file nào đã bỏ? |
| 5 | [Kiến trúc C4](/architecture/) | Sơ đồ tương tác được: bấm vào một khối là mở trang của khối đó |

Nếu bạn là người mới hoặc chưa quen các thuật ngữ trong Unreal Engine, hãy đọc thêm
[Khái niệm Unreal cho người mới (Unreal Primer)](/guides/unreal-primer/) trước bước 3 — trang này giải thích Subsystem, replication,
GAS, DeveloperSettings bằng ngôn ngữ đời sống cực kỳ trực quan.

---

## Nếu bạn là Game Designer

| # | Trang | Nội dung |
|---|---|---|
| 1 | [Game này là gì](/game-la-gi/) | Luật chơi hiện tại |
| 2 | [Từ điển thuật ngữ](/glossary/) | Nói cùng ngôn ngữ với dev |
| 3 | [Chỉnh gameplay](/guides/tuning-gameplay/) | **Trang chính của bạn.** Chỉnh gì ở đâu, ảnh hưởng ra sao, test thế nào |
| 4 | [Thêm nội dung mới](/guides/add-new-content/) | Thêm obstacle / theme / skin |

Bạn **không cần** đọc `systems/` trừ khi muốn hiểu vì sao một knob lại hoạt động như vậy.

---

## Nếu bạn cần sửa một hệ thống cụ thể

Vào thẳng trang của hệ thống đó. Mỗi trang có cấu trúc giống nhau:

```
Trang nay noi ve cai gi     <- 3 cau, doc la biet co dung trang khong
Truoc khi doc               <- can biet gi truoc
Hieu bang mot vi du         <- kich ban cu the, so that
Vi sao lam the nay          <- van de -> giai phap
Cach no hoat dong           <- chi tiet ky thuat
Ban se dung vao day khi     <- muon lam X thi sua o dau
Luat khong duoc pha         <- pha thi hong cai gi
Khi hong thi tra o day      <- trieu chung -> nguyen nhan
```

### Thứ tự đọc khuyến nghị cho các hệ thống (Từ nền tảng đến chi tiết)

Đọc theo thứ tự từ 1 đến 10 dưới đây để xây dựng kiến thức theo từng lớp logic (Không gian $\rightarrow$ Vật cản $\rightarrow$ Di chuyển $\rightarrow$ Netcode $\rightarrow$ Trận đấu $\rightarrow$ Dữ liệu):

| # | Hệ thống | File tài liệu | Trọng tâm cốt lõi |
|:---:|---|---|---|
| **1** | **Bản đồ tổng thể** | [architecture.md](/systems/architecture/) | Toàn cảnh kiến trúc, phân biệt code đang dùng và code cũ |
| **2** | **Bản đồ & Lưới** | [grid-map.md](/systems/grid-map/) | Không gian thế giới: Cell, Row, Lane, sinh map vô hạn từ Seed |
| **3** | **Chướng ngại vật** | [obstacle.md](/systems/obstacle/) | Xe, ván trôi, Seat, hàm thuần theo thời gian, phân xử va chạm |
| **4** | **Điều khiển & Input** | [input.md](/systems/input/) | Vuốt màn hình $\rightarrow$ Hàng đợi đệm $\rightarrow$ Kích hoạt Ability |
| **5** | **Di chuyển & Netcode cơ bản** | [movement-net.md](/systems/movement-net/) | Gambetta 1 nước đi: Client dự đoán $\rightarrow$ Server duyệt $\rightarrow$ Hoà giải |
| **6** | **Mạng chuyên sâu (3 cơ chế)** | [network.md](/systems/network/) | 3 bài toán & 3 vũ khí: Netclock, Jitter Buffer, Rewind |
| **7** | **Vòng đời trận đấu & UI** | [match-flow.md](/systems/match-flow/) | 4 Phase, GameMode, GameState, PlayerState, Ruler, Slate HUD |
| **8** | **Tường biên (Border)** | [border.md](/systems/border/) | Tường bò từ sau lên kẹp sàn, đồng bộ không tốn băng thông |
| **9** | **Theme & Skin** | [theme-decorator.md](/systems/theme-decorator/) | Tách biệt hình ảnh và gameplay, bảng TypeId canonical |
| **10** | **Lưu trữ dữ liệu (Save)** | [save-data.md](/systems/save-data/) | Kiến trúc 2 tầng, Dual slot A/B chống mất điện, Version migration |

---

## Tra cứu nhanh

| Trang | Dùng khi |
|---|---|
| [reference/settings.md](/reference/settings/) | Cần biết một tham số làm gì, giá trị đang chạy là bao nhiêu |
| [reference/data-tables.md](/reference/data-tables/) | Cần biết một DataTable có những cột nào |
| [guides/debugging.md](/guides/debugging/) | Có bug, cần console command / cách đọc log |
| [guides/onboarding.md](/guides/onboarding/) | Dựng máy mới, chạy PIE multiplayer |

---

## Vì sao code lại làm thế này — các quyết định kiến trúc (ADR)

Khi bạn nhìn một đoạn code và nghĩ "sao không làm cách đơn giản hơn?", câu trả lời thường nằm ở đây.
Mỗi ADR có phần **"Giải thích ngắn cho người mới"** ở đầu.

| # | Quyết định | Trả lời câu hỏi |
|---|---|---|
| [0001](/decisions/0001-seat-la-obstacle-id-va-offset/) | Seat = `(ObstacleId, Offset)` | Sao đứng trên ván lại không lưu toạ độ ô? |
| [0002](/decisions/0002-client-chot-destseat/) | Client chốt chỗ đáp, server duyệt | Sao lại tin client? Chẳng phải server mới có quyền? |
| [0003](/decisions/0003-netstate-serialize-nguyen-khoi/) | Gói trạng thái thành một khối | Sao không dùng RPC "nhân vật vừa nhảy"? |
| [0004](/decisions/0004-obstacle-la-ham-thuan-cua-thoi-gian/) | Obstacle là công thức, không phải Actor | Sao xe không phải là Actor như mọi game Unreal khác? |
| [0005](/decisions/0005-replicate-chunk-seed-thay-vi-o-luoi/) | Chỉ truyền seed, không truyền map | Sao client lại tự sinh map thay vì nhận từ server? |
| [0006](/decisions/0006-ba-co-che-mang-la-cong-tac-bat-tat-duoc/) | Ba cơ chế mạng bật/tắt được | Sao netclock/jitter/rewind lại có công tắc? Chúng là tính năng mà? |

**ADR không bao giờ được sửa.** Đổi ý thì viết ADR mới và đánh dấu ADR cũ là `Superseded`. Lý do:
ADR ghi lại *hoàn cảnh lúc quyết định*; sửa nó là xoá mất lý do khiến code hôm nay trông như vậy.

---

## Quy ước viết tài liệu

| Mục | Quy ước |
|---|---|
| Ngôn ngữ | Tiếng Việt cho phần giải thích. **Thuật ngữ và tên code giữ nguyên tiếng Anh** — `Row`, `Lane`, `Seat`, `UStudentRushGridSubsystem`. Không dịch. |
| Trích code | Link `file:line`, **không copy code vào doc**. Copy là bảo đảm doc sẽ lệch khỏi code. |
| Ví dụ | Mỗi khái niệm khó phải có **một ví dụ với số thật**, không chỉ định nghĩa trừu tượng. |
| Owner | Mỗi trang ghi `Owner` + `Kiểm chứng lần cuối`. Trang không có owner là trang không ai bảo đảm còn đúng. |
| Cập nhật | Đổi hành vi hệ thống ⇒ sửa doc **trong cùng changelist (CL / submit)**. Đổi tham số ⇒ sửa [reference/settings](/reference/settings/). |
| Sơ đồ kiến trúc | Đổi kiến trúc ⇒ sửa `likec4/current/model.c4` trong cùng changelist. Model sai thì **build gãy**, không có chuyện sơ đồ lệch âm thầm. |
| Link | Viết đường dẫn tuyệt đối kèm `/` cuối: `[Bản đồ hệ thống](/systems/architecture/)`. Không tự thêm base path. |

---

## Chạy portal này tại máy

Tài liệu bạn đang đọc là một site tĩnh build từ chính repo này.

```bash
npm ci && npm run dev
```

Cách thêm trang, sửa sidebar và deploy nằm ở [README của repo](https://github.com/bugkodc/SystemGame#readme).

---
Owner: — · Kiểm chứng lần cuối: 2026-08-19
