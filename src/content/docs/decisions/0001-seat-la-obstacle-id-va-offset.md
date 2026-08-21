---
title: "ADR-0001: Seat = (ObstacleId, Offset), không dùng ô lưới"
description: "Vì sao đứng trên ván trôi lại lưu (ObstacleId, Offset) thay vì toạ độ ô lưới."
---
**Status**: Accepted · **Ngày ghi**: 2026-08-18

---

## Giải thích ngắn cho người mới

**Câu hỏi**: Khi người chơi đứng trên khúc gỗ trôi, sao code không lưu thẳng "người chơi ở ô (48,5)"?

**Trả lời bằng hình:**

```
Giay 10.0                          Giay 12.0
  Lane  3   4   5   6                Lane  3   4   5   6   7
      +---+---+---+---+                  +---+---+---+---+---+
Row 7 |   |###|###|###|            Row 7 |   |   |###|###|###|
      +---+---+-P-+---+                  +---+---+---+-P-+---+

  dau go o Lane 4                    dau go o Lane 5
  nguoi choi o Lane 5                nguoi choi o Lane 6
```

Nếu lưu "người chơi ở Lane 5" thì thông tin đó **hết hạn ngay lập tức** — 2 giây sau nó sai.

Nhưng nếu lưu "người chơi ngồi cách đầu gỗ **1 ô**" thì thông tin đó **không bao giờ hết hạn**. Gỗ
trôi đi đâu, người chơi theo tới đó, khoảng cách giữa hai thứ không đổi.

Đó là toàn bộ ý tưởng. `Seat = (khúc gỗ nào, cách đầu gỗ mấy ô)`.

**Vì sao chuyện này quan trọng đến mức phải có một ADR?** Vì server và client không bao giờ có cùng
đồng hồ chính xác. Nếu chúng đồng bộ bằng ô lưới, máy này đọc lúc 10.00s ra Lane 5 còn máy kia đọc
lúc 10.05s ra Lane 6 — và người chơi bị giật hoặc chết oan. Với Seat, cả hai đều đọc ra "cách đầu
gỗ 1 ô", không cần đồng hồ khớp nhau.

---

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

```
ObstacleId : ID tat dinh cua tam van
Offset     : do lech o so voi goc van
```

Cặp này **bất biến theo thời gian**. Ô lưới trở thành **giá trị suy ra** — `ResolveSeatCell()` giải
ra ô hiện tại từ Seat tại thời điểm hỏi.

Khai báo: [StudentRushObstacleTypes.h](../../Source/StudentRush/Public/Gameplay/Obstacle/StudentRushObstacleTypes.h)

## Consequences

**Được:**

- Server và client so khớp trực tiếp được dù hai đồng hồ lệch nhau.
- Server ghi đè client lúc nào cũng an toàn — không có khái niệm "sai vì gói đến trễ".
- Lag 500ms không gây chết oan khi đang trên ván.
- `JudgePlayerAt` không phải đẩy người chơi từng bước theo ván; ván trôi tới đâu, ô suy ra tới đó.
- Server **không** phải ép gửi vị trí mỗi bước ván trôi — mọi máy tự suy ra được.

**Mất:**

- Ván despawn ⇒ Seat trỏ vào ID không còn tồn tại. Phải xử lý: `ResolveSeatCell` trả `false`, và
  luồng phân xử rơi xuống nhánh "ô dưới chân là nước ⇒ chết đuối".
- Mọi chỗ đọc vị trí người chơi phải biết có **hai chế độ**: có Seat và không có Seat. Đây là chi
  phí nhận thức thường trực cho người đọc code.

## Alternatives considered

| Phương án | Vì sao bỏ |
|---|---|
| Đồng bộ bằng ô lưới tuyệt đối | Hàm bậc thang theo thời gian; lệch đồng hồ nhỏ ⇒ lệch nguyên ô |
| Đồng bộ bằng toạ độ world | Tốn băng thông hơn, và vẫn là hàm của thời gian |
| Parent/attach người chơi vào actor ván | Obstacle không tồn tại dưới dạng actor ở tầng logic — xem [ADR-0004](/decisions/0004-obstacle-la-ham-thuan-cua-thoi-gian/) |
