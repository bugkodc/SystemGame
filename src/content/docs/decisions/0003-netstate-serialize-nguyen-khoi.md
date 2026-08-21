---
title: "ADR-0003: Gói trạng thái chuyển động thành một khối, dùng property replication thay vì RPC sự kiện"
description: "Vì sao gói trạng thái chuyển động thành một khối property replication thay vì RPC sự kiện."
---
**Status**: Accepted · **Ngày ghi**: 2026-08-18

---

## Giải thích ngắn cho người mới

Có **hai** quyết định trong ADR này. Cả hai đều xoay quanh câu hỏi: *chuyện gì xảy ra khi mạng mất
một gói tin?*

### Quyết định 1 — gửi "trạng thái", không gửi "sự kiện"

Cách thông thường trong Unreal là bắn một RPC: "nhân vật vừa nhảy từ A tới B".

```
RPC Reliable    -> mat goi thi engine gui lai
                   nhung ca chuoi tin nhan SAU no bi ket cho
                   => nhan vat dung hinh, roi vot len khi goi kia toi

RPC Unreliable  -> mat goi thi MAT LUON cu nhay do
                   => nhan vat dich chuyen tuc thoi tu A sang C
```

Cách dự án dùng: một biến `NetState` mô tả **trạng thái hiện tại** ("nhân vật đang bay từ A tới B,
cất cánh lúc 30.29s"). Engine tự gửi giá trị mới nhất.

```
Property replication -> mat goi thi lan sau nhan gia tri MOI NHAT
                        => it animation hon, nhung VI TRI KHONG BAO GIO SAI
```

Điểm mấu chốt: **không có ngưỡng hỏng**. Mạng càng tệ thì hình ảnh càng kém mượt, nhưng không bao
giờ đột nhiên sai hẳn.

### Quyết định 2 — gói cả struct thành một khối

Unreal mặc định gửi **từng biến riêng lẻ**. Nghĩa là:

```
Server co: Row = 48, Lane = 5
Mang lam mat mot phan
Client nhan duoc: Row = 48 (moi)  nhung  Lane = 3 (con cu)
=> nhan vat hien ra o o (48,3) — mot o CHUA TUNG TON TAI
```

Dự án tự viết hàm `NetSerialize` để ghi cả struct thành một khối. Hoặc nhận đủ, hoặc không nhận gì.

### Và một chi tiết nữa: gửi kèm 4 cú nhảy gần nhất

`RecentHops[]` chứa 4 Hop cuối (`StudentRushMaxRecentHops = 4`). Nếu một gói tin bị mất, gói tiếp theo vẫn mang theo cú nhảy bị mất
đó — client vá lại được chuỗi chuyển động thay vì thấy nhân vật dịch chuyển tức thời.

---

## Context

Một nhân vật cần đồng bộ: ô lưới, chỗ ngồi trên ván, mốc giờ cất cánh, loại nước đi, và watermark
xác nhận input. Hai câu hỏi phải trả lời:

1. **Gửi bằng gì** — RPC sự kiện hay property replication?
2. **Gửi thế nào** — để `FRepLayout` tự xé từng property, hay serialize cả struct thành một khối?

Với câu 1: kênh sự kiện hỏng theo tỉ lệ mất gói. Reliable thì đọng trễ (retransmit làm cả chuỗi sau
bị chặn); unreliable thì mất hẳn cú nhảy.

Với câu 2: `FRepLayout` gửi từng property độc lập. Khi mất gói, client có thể nhận `Row` mới mà
`Lane` còn cũ — nhân vật hiện ra ở một ô chưa từng tồn tại.

## Decision

**Một** kênh world-state duy nhất cho mỗi nhân vật: `FStudentRushNetState` trên
`UStudentRushGridMovementComponent`, `ReplicatedUsing = OnRep_NetState`.

1. **Property replication, không phải RPC sự kiện.** Cú nhảy được mô tả **đầy đủ bằng state**:
   `StartRow/StartLane/StartSeat` + `HopStartTime` + `MoveKind` + đích. Client dựng lại cú nhảy từ
   state chứ không cần nghe sự kiện.

2. **`NetSerialize` tự viết**, ghi cả struct thành một khối nguyên tử:

   ```cpp
   template<> struct TStructOpsTypeTraits<FStudentRushNetState>
       : public TStructOpsTypeTraitsBase2<FStudentRushNetState>
   { enum { WithNetSerializer = true }; };
   ```

   Toạ độ được nén xuống `int16` để tiết kiệm băng thông.

3. **Kèm `RecentHops[]`** — 4 Hop gần nhất, mới nhất ở cuối — để simulated proxy vá được cả chuỗi
   hop bị thiếu khi mất gói.

Nguồn: [StudentRushNetMoveTypes.h](../../Source/StudentRush/Public/Net/StudentRushNetMoveTypes.h) ·
[StudentRushNetMoveTypes.cpp](../../Source/StudentRush/Private/Net/StudentRushNetMoveTypes.cpp)

## Consequences

**Được:**

- Không có ngưỡng hỏng theo tỉ lệ mất gói. Mất càng nhiều thì càng ít animation, nhưng **vị trí
  không bao giờ sai**.
- Không thể xé struct giữa `Row` và `Lane`.
- Proxy vá được tới 4 hop liên tiếp bị mất (ở 30% loss, xác suất mất cả 4 hop chỉ ~0.001%).
- Băng thông tối ưu, tinh gọn hơn.

**Mất:**

- Mỗi lần replicate gửi cả struct, kể cả phần không đổi. Chấp nhận được vì struct nhỏ (toạ độ
  `int16`) và nhịp thưa.
- `RecentHops` chiếm băng thông cố định. `StudentRushMaxRecentHops = 4` là điểm cân bằng đã chọn.
- Mất quá 4 hop liên tiếp thì vẫn dịch chuyển tức thời (`ProxyRingOverrun`). Đây là lần dịch chuyển
  duy nhất còn sót lại trong hệ thống.
- Không gộp được hai cú nhảy vào một lần cập nhật — nhưng điều đó **không xảy ra**:
  `CanServerAcceptMoveAt` cưỡng chế hai cú cách nhau ít nhất `MoveDuration` (0.35s), dài hơn nhịp
  replicate (0.1s), và mỗi commit còn gọi `ForceNetUpdate`.

## Alternatives considered

| Phương án | Vì sao bỏ |
|---|---|
| Multicast RPC "OnJump" | Reliable đọng trễ, unreliable mất hẳn cú nhảy |
| Để `FRepLayout` tự xé property | Mất gói ⇒ `Row` mới với `Lane` cũ ⇒ nhân vật ở ô không tồn tại |
| Nhiều property replicate riêng lẻ | Cùng vấn đề xé struct, thêm phần khó đọc |
| Chỉ gửi hop mới nhất, không gửi `RecentHops` | Mất một gói là mất hẳn một cú nhảy ở proxy |
| Gửi `RecentHops` dài hơn (ví dụ 8) | Băng thông cố định tăng lên mà lợi ích giảm dần |
