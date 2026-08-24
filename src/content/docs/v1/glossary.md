---
title: Từ điển thuật ngữ
description: Từ điển thuật ngữ dự án — Row, Lane, Band, Seat, Car... kèm ví dụ bằng số thật.
slug: v1/glossary
---

Owner: — · Kiểm chứng lần cuối: 2026-08-19

Mỗi từ ở đây có **một ví dụ cụ thể**, không chỉ định nghĩa. Nếu đọc định nghĩa mà không hiểu, đọc
ví dụ — nó luôn nằm ngay bên dưới.

Trước khi đọc trang này, nên xem [Game này là gì](/v1/game-la-gi/) để có hình dung về sân chơi.

***

## Phần 1 — Vị trí trên bản đồ

### Row

Số hàng. Row càng lớn nghĩa là càng tiến xa. Đây cũng chính là **điểm số** của người chơi.

> **Ví dụ**: người chơi ở Row 47 nghĩa là đã đi được 47 hàng. Trong thế giới Unreal, vị trí của
> họ là `X = 47 × 100 = 4700`.

### Lane

Số cột, đếm từ 0. Hiện có 10 Lane nên Lane hợp lệ là `0..9`.

> **Ví dụ**: Lane 0 là mép trái, Lane 9 là mép phải, Lane 4-5 là giữa. Nhảy ra Lane 10 hoặc Lane
> -1 là ra ngoài bản đồ — nước đi đó bị từ chối.

### Cell (ô)

Một ô cụ thể, viết là `(Row, Lane)`. Trong code là `FIntPoint`.

> **Ví dụ**: `(47, 5)` là hàng 47, cột 5.
> **Bẫy**: `FIntPoint` có hai trường tên là `X` và `Y`, nhưng ở đây `X` chứa **Row** và `Y` chứa
> **Lane**. Đừng nhầm với trục X/Y của thế giới Unreal.

### Occupancy

Địa hình của một ô. Chỉ mô tả **nền**, không mô tả xe đang chạy qua.

| Giá trị | Nghĩa |
|---|---|
| `Passable` | Đi được (cỏ, mặt đường trống) |
| `Blocked_Static` | Bị chặn vĩnh viễn (cây, đá) |
| `Blocked_Water` | Nước — không có ván thì chết đuối |
| `Passable_Vehicle` | Đi được, thuộc dải đường |
| `Passable_Floater` | Đi được, có vật nổi |

> **Ví dụ**: một ô sông có ván trôi ngang qua **vẫn** là `Blocked_Water`. Nền không đổi; cái đỡ
> bạn là ván, và ván nằm ở hệ thống khác. Hai thứ được cộng lại lúc phân xử.

### RowType

Loại địa hình của **cả hàng**: `Ground` (cỏ), `Road` (đường), `River` (sông).

> **Ví dụ**: với cấu hình đang chạy, Row 20, 21, 22 là `Road`; Row 30, 31, 32 là `River`; còn lại
> là `Ground`.

***

## Phần 2 — Sinh bản đồ

### Chunk

Một khối 16 hàng liên tiếp. Đây là đơn vị mà game **sinh bản đồ** và đơn vị **gán seed**.

> **Ví dụ**: Row 0–15 là chunk 0, Row 16–31 là chunk 1, Row 32–47 là chunk 2.
> Công thức: `ChunkIndex = floor(Row / 16)`.

### Seed

Một con số quyết định nội dung ngẫu nhiên. **Cùng seed thì luôn ra cùng kết quả.**

> **Ví dụ**: chunk 3 có seed `84512`. Server và client cùng đưa `84512` vào hàm sinh map, cả hai
> ra **đúng cùng** một bố cục cây, đá, sông. Đó là lý do server không cần gửi bản đồ — nó chỉ gửi
> con số `84512`.

### Band (dải)

Một nhóm hàng liên tiếp **cùng RowType**. Đây là đơn vị lập lịch cho obstacle động.

> **Ví dụ**: Row 20, 21, 22 đều là `Road` ⇒ đó là **một Band**, `BandRow = 20`, `BandHeight = 3`.
> Cả ba hàng dùng chung một lịch spawn xe, chung một hướng chạy, chung một tốc độ.

### Reachable / ReachableMask

Đánh dấu ô nào của một hàng còn **đi tới được** từ hàng phía trước. Đây là cơ chế chống việc sinh
ngẫu nhiên bịt kín hết đường.

> **Ví dụ**: hàng 50 sinh ra ngẫu nhiên và vô tình chặn hết 10 ô ⇒ người chơi kẹt cứng. Thuật toán
> phát hiện điều này và **quay lại sửa hàng 49 hoặc hàng 50** để mở ít nhất một lối. Chỗ này gọi là
> *retro-fix* trong code.

***

## Phần 3 — Obstacle

### Car

**Một obstacle động đã được lập lịch.** Đọc kỹ: nó *không* phải là Actor, không phải là hình ảnh
chiếc xe. Nó là một mẩu dữ liệu mô tả "chiếc xe này xuất phát ở đâu, lúc nào, đi hướng nào, bao lâu
một ô".

> **Ví dụ**: một `Car` ghi rằng `SpawnTime = 12.4s`, `SpawnLane = -2`, `Direction = +1`,
> `StepDuration = 0.4s`. Từ ngần ấy thông tin, tại giây thứ 15.0 ta tính được nó đang ở Lane
> `-2 + floor((15.0 − 12.4) / 0.4) = -2 + 6 = 4`.
>
> Không có biến nào được lưu giữa hai lần tính. Hỏi lúc nào cũng ra kết quả đúng, kể cả hỏi về quá khứ.

Tên `Car` là do lịch sử — nó dùng cho **mọi** obstacle động, kể cả khúc gỗ trôi sông.

### Slot

Khe thời gian để spawn. Mỗi Band chia thời gian thành các khe đều nhau; mỗi khe **có thể** sinh ra
một Car.

> **Ví dụ**: `SlotSeconds = 1.6s` ⇒ khe 0 ở giây 0.0, khe 1 ở giây 1.6, khe 2 ở giây 3.2...
> Tại giây 5.0, ta đang ở khe `floor(5.0 / 1.6) = 3`.

### ObstacleId

Mã định danh của một Car, tính được từ `BandRow` và `SlotIndex`:

```
ObstacleId = BandRow * 100 + (SlotIndex % 100)
```

> **Ví dụ**: Band ở Row 12, khe số 3 ⇒ `ObstacleId = 12 * 100 + 3 = 1203`.
> Cả server lẫn client đều tính ra `1203` — nên có thể dùng con số này để nói chuyện qua mạng mà
> không cần đăng ký ID ở đâu cả.

### Verdict

Chuyện gì xảy ra khi nhân vật đứng lên ô có obstacle đó.

| Giá trị | Nghĩa | Ví dụ |
|---|---|---|
| `Safe` | Không sao | Vật trang trí |
| `Blocked` | Không vào được, nhưng không chết | Đá tảng |
| `Fatal` | Chết ngay | Xe đang chạy |
| `Carried` | Được chở đi | Khúc gỗ trôi |

### Carried

Trạng thái đang đứng trên ván và bị nó mang theo.

### Seat (chỗ ngồi)

**Khái niệm quan trọng nhất và khó nhất của dự án.** Cách ghi vị trí người chơi khi họ đang đứng
trên ván trôi. Gồm hai phần: `ObstacleId` (ván nào) và `Offset` (lệch mấy ô so với đầu ván).

> **Ví dụ đầy đủ:**
>
> <svg data-generated-by="scripts/diagrams/seat-het-han.mjs" viewBox="0 0 680 180" role="img" aria-label="Sau hai giây khúc gỗ trôi một ô: Lane tuyệt đối của người chơi đổi từ 5 sang 6, nhưng khoảng cách tới đầu gỗ vẫn là một ô" style="width:100%;max-width:680px;height:auto;color:var(--sl-color-text)"><g transform="translate(0 0)"><text x="0" y="16" fill="currentColor" font-family="system-ui,sans-serif" font-size="14" font-weight="600">Giây 10.0</text><g fill="currentColor" font-family="system-ui,sans-serif" font-size="11" opacity="0.65" text-anchor="middle"><text x="36" y="38" text-anchor="end">Lane</text><text x="73" y="38">3</text><text x="125" y="38">4</text><text x="177" y="38">5</text><text x="229" y="38">6</text><text x="281" y="38">7</text></g><text x="36" y="75" fill="currentColor" font-family="system-ui,sans-serif" font-size="11" opacity="0.65" text-anchor="end">Row 7</text><rect x="48" y="46" width="50" height="50" rx="4" fill="#3b82f6" opacity="0.2" /><rect x="48" y="46" width="50" height="50" rx="4" fill="none" stroke="currentColor" stroke-width="1" opacity="0.18" /><rect x="100" y="46" width="50" height="50" rx="4" fill="#3b82f6" opacity="0.2" /><rect x="100" y="46" width="50" height="50" rx="4" fill="none" stroke="currentColor" stroke-width="1" opacity="0.18" /><rect x="152" y="46" width="50" height="50" rx="4" fill="#3b82f6" opacity="0.2" /><rect x="152" y="46" width="50" height="50" rx="4" fill="none" stroke="currentColor" stroke-width="1" opacity="0.18" /><rect x="204" y="46" width="50" height="50" rx="4" fill="#3b82f6" opacity="0.2" /><rect x="204" y="46" width="50" height="50" rx="4" fill="none" stroke="currentColor" stroke-width="1" opacity="0.18" /><rect x="256" y="46" width="50" height="50" rx="4" fill="#3b82f6" opacity="0.2" /><rect x="256" y="46" width="50" height="50" rx="4" fill="none" stroke="currentColor" stroke-width="1" opacity="0.18" /><rect x="102" y="56" width="150" height="30" rx="4" fill="#a16207" opacity="0.8" /><path d="M125 44 L125 54" stroke="currentColor" stroke-width="2" opacity="0.55" /><circle cx="177" cy="71" r="14" fill="#f59e0b" /><circle cx="177" cy="71" r="14" fill="none" stroke="currentColor" stroke-width="2" /><text x="177" y="76" font-family="system-ui,sans-serif" font-size="13" font-weight="700" fill="#1f2937" text-anchor="middle">P</text><text x="48" y="120" fill="currentColor" font-family="system-ui,sans-serif" font-size="12" opacity="0.85">Đầu gỗ ở Lane 4</text><text x="48" y="137" fill="currentColor" font-family="system-ui,sans-serif" font-size="12" opacity="0.85">Người chơi ở Lane 5</text></g><g transform="translate(372 0)"><text x="0" y="16" fill="currentColor" font-family="system-ui,sans-serif" font-size="14" font-weight="600">Giây 12.0</text><g fill="currentColor" font-family="system-ui,sans-serif" font-size="11" opacity="0.65" text-anchor="middle"><text x="36" y="38" text-anchor="end">Lane</text><text x="73" y="38">3</text><text x="125" y="38">4</text><text x="177" y="38">5</text><text x="229" y="38">6</text><text x="281" y="38">7</text></g><text x="36" y="75" fill="currentColor" font-family="system-ui,sans-serif" font-size="11" opacity="0.65" text-anchor="end">Row 7</text><rect x="48" y="46" width="50" height="50" rx="4" fill="#3b82f6" opacity="0.2" /><rect x="48" y="46" width="50" height="50" rx="4" fill="none" stroke="currentColor" stroke-width="1" opacity="0.18" /><rect x="100" y="46" width="50" height="50" rx="4" fill="#3b82f6" opacity="0.2" /><rect x="100" y="46" width="50" height="50" rx="4" fill="none" stroke="currentColor" stroke-width="1" opacity="0.18" /><rect x="152" y="46" width="50" height="50" rx="4" fill="#3b82f6" opacity="0.2" /><rect x="152" y="46" width="50" height="50" rx="4" fill="none" stroke="currentColor" stroke-width="1" opacity="0.18" /><rect x="204" y="46" width="50" height="50" rx="4" fill="#3b82f6" opacity="0.2" /><rect x="204" y="46" width="50" height="50" rx="4" fill="none" stroke="currentColor" stroke-width="1" opacity="0.18" /><rect x="256" y="46" width="50" height="50" rx="4" fill="#3b82f6" opacity="0.2" /><rect x="256" y="46" width="50" height="50" rx="4" fill="none" stroke="currentColor" stroke-width="1" opacity="0.18" /><rect x="154" y="56" width="150" height="30" rx="4" fill="#a16207" opacity="0.8" /><path d="M177 44 L177 54" stroke="currentColor" stroke-width="2" opacity="0.55" /><circle cx="229" cy="71" r="14" fill="#f59e0b" /><circle cx="229" cy="71" r="14" fill="none" stroke="currentColor" stroke-width="2" /><text x="229" y="76" font-family="system-ui,sans-serif" font-size="13" font-weight="700" fill="#1f2937" text-anchor="middle">P</text><text x="48" y="120" fill="currentColor" font-family="system-ui,sans-serif" font-size="12" opacity="0.85">Đầu gỗ ở Lane 5</text><text x="48" y="137" fill="currentColor" font-family="system-ui,sans-serif" font-size="12" opacity="0.85">Người chơi ở Lane 6</text></g><path d="M318 71 L362 71" stroke="currentColor" stroke-width="2.5" fill="none" marker-end="url(#seat-arrow)" opacity="0.7" /><text x="340" y="59" fill="currentColor" font-family="system-ui,sans-serif" font-size="11" opacity="0.7" text-anchor="middle">2s</text><text x="0" y="172" fill="currentColor" font-family="system-ui,sans-serif" font-size="12" opacity="0.8">Lane tuyệt đối đổi 5 → 6. Nhưng khoảng cách tới đầu gỗ vẫn là 1 ô — đó là thứ đáng lưu.</text><defs><marker id="seat-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="currentColor" /></marker></defs></svg>
>
> Ở giây 10.0: đầu ván ở Lane 4, người chơi ở Lane 5 ⇒ **Offset = 1**.
> Ở giây 12.0: đầu ván ở Lane 5, người chơi ở Lane 6 ⇒ **Offset vẫn = 1**.
>
> **Ô thay đổi. Seat thì không.** Đó là toàn bộ ý nghĩa của khái niệm này.
>
> Nhờ vậy, server và client có thể nói "người chơi ngồi ở `(1203, offset 1)`" và cả hai đều hiểu
> đúng như nhau — kể cả khi đồng hồ của chúng lệch nhau 30 mili giây. Nếu thay vào đó chúng nói
> "người chơi ở Lane 5", máy này đọc lúc 10.0s ra Lane 5 còn máy kia đọc lúc 10.05s có thể ra Lane 6.

Chi tiết: [ADR-0001](/v1/decisions/0001-seat-la-obstacle-id-va-offset/).

***

## Phần 4 — Mạng

### Hop

Một cú nhảy **đã được server chốt**. Server gửi kèm 4 Hop gần nhất trong mỗi lần cập nhật.

> **Vì sao gửi tới 4 cái?** Nếu mạng rớt mất một gói tin, client vẫn thấy được các cú nhảy trong
> gói tiếp theo và vá lại được chuỗi chuyển động, thay vì thấy nhân vật dịch chuyển tức thời.

### MoveSeq

Số thứ tự do client cấp cho mỗi nước đi, tăng dần: 1, 2, 3...

> **Ví dụ**: client gửi nước 5, 6, 7. Server trả về `LastProcessedMoveSeq = 6`, nghĩa là "tao xử
> lý xong tới nước 6 rồi". Client hiểu: nước 5 và 6 đã xong, chỉ còn nước 7 đang chờ.

### Watermark

Chính là `LastProcessedMoveSeq` ở trên. Tên gọi này nhấn mạnh ý nghĩa: **mọi thứ ở dưới mực nước
này đã xong**, không cần giữ lại nữa.

### CarrierTime

Mốc thời gian (theo đồng hồ server) mà client **khai** là lúc nó bấm.

> **Ví dụ**: client bấm lúc server-time 30.20s. Gói tin tới server lúc 30.28s (trễ 80ms). Server
> **tua ngược thế giới về 30.20s** để phân xử — vì lúc đó ván trôi đang ở chỗ khác so với 30.28s.
> Không tua ngược thì người chơi hay chết oan khi mạng chậm.

### MotionRole

Vai trò của máy hiện tại đối với một nhân vật cụ thể. Một máy có thể mang vai trò khác nhau với
các nhân vật khác nhau.

| Vai trò | Nghĩa | Ví dụ |
|---|---|---|
| `Authority` | Máy này có quyền quyết định | Server, với mọi nhân vật |
| `PredictingOwner` | Máy này điều khiển nhân vật này | Máy bạn, với nhân vật của bạn |
| `SimulatedProxy` | Máy này chỉ đang xem | Máy bạn, với nhân vật người khác |

> **Ví dụ**: bạn chơi với bạn A. Trên máy bạn, nhân vật của bạn là `PredictingOwner` (dự đoán,
> nhảy ngay), còn nhân vật của A là `SimulatedProxy` (nội suy, hơi trễ để mượt).

### MoveKind

Loại nước đi: `Move` (1 ô), `Dash` (2 ô), `Teleport` (3 ô).

### NetState

Gói dữ liệu **duy nhất** mô tả trạng thái chuyển động của một nhân vật qua mạng. Trong code là
`FStudentRushNetState`.

> **Vì sao "duy nhất" lại quan trọng?** Nếu tách thành nhiều biến riêng lẻ, mạng có thể giao tới
> nơi biến `Row` mới mà biến `Lane` còn cũ — nhân vật hiện ra ở một ô chưa từng tồn tại. Gói chung
> một khối thì hoặc nhận đủ, hoặc không nhận gì. Chi tiết:
> [ADR-0003](/v1/decisions/0003-netstate-serialize-nguyen-khoi/).

***

## Phần 5 — Trận đấu và nội dung

### Ruler

Actor giữ **luật** của trận đấu: khi nào được bắt đầu, ai bị loại, khi nào kết thúc.

> **Vì sao tách riêng khỏi GameMode?** Để thêm chế độ chơi mới mà không phải sửa GameMode.
> GameMode lo hạ tầng (spawn, đếm ngược, quản người chơi), Ruler lo luật. Hiện có một bản:
> `AStudentRushRulerGas_Endless` (Sinh Tồn).

### Border

Bức tường bò từ sau lên. Xem [border.md](/v1/systems/border/).

### Theme

Bộ hình ảnh môi trường: mesh nền cỏ/đường/sông + mesh các obstacle.

> **Luật sắt**: đổi theme **chỉ** đổi hình ảnh. Cùng một `ObstacleTypeId` thì ở mọi theme phải có
> cùng kích thước, cùng tốc độ, cùng luật va chạm.

### Archetype

Bản mô tả một loại obstacle trong theme: vừa phần gameplay (kích thước, verdict, trọng số spawn)
vừa phần hình ảnh (mesh, material).

### TypeId

Số thứ tự của một loại obstacle trong **bảng canonical** — bảng chuẩn dùng chung cho mọi theme.

> **Vì sao không dùng số thứ tự trong theme?** Vì đổi theme sẽ đổi số thứ tự, và server/client
> đang ở hai theme khác nhau trong khoảnh khắc chuyển cảnh sẽ hiểu nhầm loại obstacle.

***

## Phần 6 — Những từ ĐỪNG dùng

Mỗi từ đồng nghĩa tự phát là một lần hiểu nhầm giữa dev và GD. Dùng đúng cột bên phải.

| Đừng nói | Nói là | Vì sao |
|---|---|---|
| "dòng", "line", "hàng ngang" | **Row** | Trùng với "line" trong log, dễ nhầm |
| "cột", "column" | **Lane** | |
| "strip" | **Row** | `AStudentRushStrip` là code cũ đã bỏ, dùng lại từ này gây tưởng nhầm class đó còn đang sử dụng |
| "vị trí trên ván" | **Seat** | "Vị trí" gợi ý toạ độ, mà Seat cố tình *không phải* toạ độ |
| "xe" (khi nói về dữ liệu lịch) | **Car** | Nhưng nói về hình ảnh thì là "obstacle actor" |
| "khối", "block" | **Chunk** hoặc **Band** | Hai thứ hoàn toàn khác nhau, phải phân biệt |

**Chunk và Band khác nhau chỗ nào?**

| | Chunk | Band |
|---|---|---|
| Là gì | 16 hàng liên tiếp | Các hàng liên tiếp **cùng loại địa hình** |
| Dùng cho | Sinh bản đồ, gán seed | Lập lịch obstacle |
| Kích thước | Luôn 16 | Thay đổi (1, 2, 3 hàng...) |
| Ví dụ | Row 16–31 | Row 20–22 (ba hàng đường) |

Một Band có thể nằm gọn trong một Chunk, hoặc vắt qua hai Chunk. Chúng độc lập với nhau.
