---
title: "ADR-0001: Seat = (ObstacleId, Offset), không dùng ô lưới"
description: Vì sao đứng trên ván trôi lại lưu (ObstacleId, Offset) thay vì toạ độ ô lưới.
slug: v1/decisions/0001-seat-la-obstacle-id-va-offset
---

**Status**: Accepted · **Ngày ghi**: 2026-08-18

***

## Giải thích ngắn cho người mới

**Câu hỏi**: Khi người chơi đứng trên khúc gỗ trôi, sao code không lưu thẳng "người chơi ở ô (48,5)"?

**Trả lời bằng hình:**

<svg data-generated-by="scripts/diagrams/seat-het-han.mjs" viewBox="0 0 680 180" role="img" aria-label="Sau hai giây khúc gỗ trôi một ô: Lane tuyệt đối của người chơi đổi từ 5 sang 6, nhưng khoảng cách tới đầu gỗ vẫn là một ô" style="width:100%;max-width:680px;height:auto;color:var(--sl-color-text)"><g transform="translate(0 0)"><text x="0" y="16" fill="currentColor" font-family="system-ui,sans-serif" font-size="14" font-weight="600">Giây 10.0</text><g fill="currentColor" font-family="system-ui,sans-serif" font-size="11" opacity="0.65" text-anchor="middle"><text x="36" y="38" text-anchor="end">Lane</text><text x="73" y="38">3</text><text x="125" y="38">4</text><text x="177" y="38">5</text><text x="229" y="38">6</text><text x="281" y="38">7</text></g><text x="36" y="75" fill="currentColor" font-family="system-ui,sans-serif" font-size="11" opacity="0.65" text-anchor="end">Row 7</text><rect x="48" y="46" width="50" height="50" rx="4" fill="#3b82f6" opacity="0.2" /><rect x="48" y="46" width="50" height="50" rx="4" fill="none" stroke="currentColor" stroke-width="1" opacity="0.18" /><rect x="100" y="46" width="50" height="50" rx="4" fill="#3b82f6" opacity="0.2" /><rect x="100" y="46" width="50" height="50" rx="4" fill="none" stroke="currentColor" stroke-width="1" opacity="0.18" /><rect x="152" y="46" width="50" height="50" rx="4" fill="#3b82f6" opacity="0.2" /><rect x="152" y="46" width="50" height="50" rx="4" fill="none" stroke="currentColor" stroke-width="1" opacity="0.18" /><rect x="204" y="46" width="50" height="50" rx="4" fill="#3b82f6" opacity="0.2" /><rect x="204" y="46" width="50" height="50" rx="4" fill="none" stroke="currentColor" stroke-width="1" opacity="0.18" /><rect x="256" y="46" width="50" height="50" rx="4" fill="#3b82f6" opacity="0.2" /><rect x="256" y="46" width="50" height="50" rx="4" fill="none" stroke="currentColor" stroke-width="1" opacity="0.18" /><rect x="102" y="56" width="150" height="30" rx="4" fill="#a16207" opacity="0.8" /><path d="M125 44 L125 54" stroke="currentColor" stroke-width="2" opacity="0.55" /><circle cx="177" cy="71" r="14" fill="#f59e0b" /><circle cx="177" cy="71" r="14" fill="none" stroke="currentColor" stroke-width="2" /><text x="177" y="76" font-family="system-ui,sans-serif" font-size="13" font-weight="700" fill="#1f2937" text-anchor="middle">P</text><text x="48" y="120" fill="currentColor" font-family="system-ui,sans-serif" font-size="12" opacity="0.85">Đầu gỗ ở Lane 4</text><text x="48" y="137" fill="currentColor" font-family="system-ui,sans-serif" font-size="12" opacity="0.85">Người chơi ở Lane 5</text></g><g transform="translate(372 0)"><text x="0" y="16" fill="currentColor" font-family="system-ui,sans-serif" font-size="14" font-weight="600">Giây 12.0</text><g fill="currentColor" font-family="system-ui,sans-serif" font-size="11" opacity="0.65" text-anchor="middle"><text x="36" y="38" text-anchor="end">Lane</text><text x="73" y="38">3</text><text x="125" y="38">4</text><text x="177" y="38">5</text><text x="229" y="38">6</text><text x="281" y="38">7</text></g><text x="36" y="75" fill="currentColor" font-family="system-ui,sans-serif" font-size="11" opacity="0.65" text-anchor="end">Row 7</text><rect x="48" y="46" width="50" height="50" rx="4" fill="#3b82f6" opacity="0.2" /><rect x="48" y="46" width="50" height="50" rx="4" fill="none" stroke="currentColor" stroke-width="1" opacity="0.18" /><rect x="100" y="46" width="50" height="50" rx="4" fill="#3b82f6" opacity="0.2" /><rect x="100" y="46" width="50" height="50" rx="4" fill="none" stroke="currentColor" stroke-width="1" opacity="0.18" /><rect x="152" y="46" width="50" height="50" rx="4" fill="#3b82f6" opacity="0.2" /><rect x="152" y="46" width="50" height="50" rx="4" fill="none" stroke="currentColor" stroke-width="1" opacity="0.18" /><rect x="204" y="46" width="50" height="50" rx="4" fill="#3b82f6" opacity="0.2" /><rect x="204" y="46" width="50" height="50" rx="4" fill="none" stroke="currentColor" stroke-width="1" opacity="0.18" /><rect x="256" y="46" width="50" height="50" rx="4" fill="#3b82f6" opacity="0.2" /><rect x="256" y="46" width="50" height="50" rx="4" fill="none" stroke="currentColor" stroke-width="1" opacity="0.18" /><rect x="154" y="56" width="150" height="30" rx="4" fill="#a16207" opacity="0.8" /><path d="M177 44 L177 54" stroke="currentColor" stroke-width="2" opacity="0.55" /><circle cx="229" cy="71" r="14" fill="#f59e0b" /><circle cx="229" cy="71" r="14" fill="none" stroke="currentColor" stroke-width="2" /><text x="229" y="76" font-family="system-ui,sans-serif" font-size="13" font-weight="700" fill="#1f2937" text-anchor="middle">P</text><text x="48" y="120" fill="currentColor" font-family="system-ui,sans-serif" font-size="12" opacity="0.85">Đầu gỗ ở Lane 5</text><text x="48" y="137" fill="currentColor" font-family="system-ui,sans-serif" font-size="12" opacity="0.85">Người chơi ở Lane 6</text></g><path d="M318 71 L362 71" stroke="currentColor" stroke-width="2.5" fill="none" marker-end="url(#seat-arrow)" opacity="0.7" /><text x="340" y="59" fill="currentColor" font-family="system-ui,sans-serif" font-size="11" opacity="0.7" text-anchor="middle">2s</text><text x="0" y="172" fill="currentColor" font-family="system-ui,sans-serif" font-size="12" opacity="0.8">Lane tuyệt đối đổi 5 → 6. Nhưng khoảng cách tới đầu gỗ vẫn là 1 ô — đó là thứ đáng lưu.</text><defs><marker id="seat-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="currentColor" /></marker></defs></svg>

Nếu lưu "người chơi ở Lane 5" thì thông tin đó **hết hạn ngay lập tức** — 2 giây sau nó sai.

Nhưng nếu lưu "người chơi ngồi cách đầu gỗ **1 ô**" thì thông tin đó **không bao giờ hết hạn**. Gỗ
trôi đi đâu, người chơi theo tới đó, khoảng cách giữa hai thứ không đổi.

Đó là toàn bộ ý tưởng. `Seat = (khúc gỗ nào, cách đầu gỗ mấy ô)`.

**Vì sao chuyện này quan trọng đến mức phải có một ADR?** Vì server và client không bao giờ có cùng
đồng hồ chính xác. Nếu chúng đồng bộ bằng ô lưới, máy này đọc lúc 10.00s ra Lane 5 còn máy kia đọc
lúc 10.05s ra Lane 6 — và người chơi bị giật hoặc chết oan. Với Seat, cả hai đều đọc ra "cách đầu
gỗ 1 ô", không cần đồng hồ khớp nhau.

***

## Context

Người chơi có thể đứng trên ván trôi (khúc gỗ, bè). Ván di chuyển liên tục, nên "người chơi đang ở
ô nào" là một **hàm của thời gian**.

Server và client không bao giờ có cùng đồng hồ chính xác — sai số ±20–30ms là bình thường ngay cả
khi đã hiệu chỉnh. Nếu đồng bộ vị trí bằng ô lưới tuyệt đối, hai máy đọc ở hai mốc khác nhau sẽ ra
hai ô khác nhau.

Tệ hơn: `CarrierCell(t)` là **hàm bậc thang** — ván nhảy từ ô này sang ô kia, không trượt liên tục.
Lệch 20ms mà rơi đúng chỗ bậc nhảy thì kết quả lệch **nguyên một ô**, không phải lệch một chút.

## Decision

Khi đang cưỡi ván, vị trí được biểu diễn bằng `FStudentRushCarrierSeat`:

| Trường | Ý nghĩa |
|---|---|
| `ObstacleId` | ID tất định của tấm ván |
| `Offset` | Độ lệch ô so với gốc ván |

Cặp này **bất biến theo thời gian**. Ô lưới trở thành **giá trị suy ra** — `ResolveSeatCell()` giải
ra ô hiện tại từ Seat tại thời điểm hỏi.

Khai báo: [StudentRushObstacleTypes.h](../../Source/StudentRush/Public/Gameplay/Obstacle/StudentRushObstacleTypes.h)

## Consequences

**Được:**

* Server và client so khớp trực tiếp được dù hai đồng hồ lệch nhau.
* Server ghi đè client lúc nào cũng an toàn — không có khái niệm "sai vì gói đến trễ".
* Lag 500ms không gây chết oan khi đang trên ván.
* `JudgePlayerAt` không phải đẩy người chơi từng bước theo ván; ván trôi tới đâu, ô suy ra tới đó.
* Server **không** phải ép gửi vị trí mỗi bước ván trôi — mọi máy tự suy ra được.

**Mất:**

* Ván despawn ⇒ Seat trỏ vào ID không còn tồn tại. Phải xử lý: `ResolveSeatCell` trả `false`, và
  luồng phân xử rơi xuống nhánh "ô dưới chân là nước ⇒ chết đuối".
* Mọi chỗ đọc vị trí người chơi phải biết có **hai chế độ**: có Seat và không có Seat. Đây là chi
  phí nhận thức thường trực cho người đọc code.

## Alternatives considered

| Phương án | Vì sao bỏ |
|---|---|
| Đồng bộ bằng ô lưới tuyệt đối | Hàm bậc thang theo thời gian; lệch đồng hồ nhỏ ⇒ lệch nguyên ô |
| Đồng bộ bằng toạ độ world | Tốn băng thông hơn, và vẫn là hàm của thời gian |
| Parent/attach người chơi vào actor ván | Obstacle không tồn tại dưới dạng actor ở tầng logic — xem [ADR-0004](/v1/decisions/0004-obstacle-la-ham-thuan-cua-thoi-gian/) |
