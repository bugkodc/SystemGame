---
title: "ADR-0002: Client chốt DestSeat, server chỉ duyệt"
description: "Vì sao client được chốt ô đáp còn server chỉ duyệt lại."
---
**Status**: Accepted · **Ngày ghi**: 2026-08-18

---

## Giải thích ngắn cho người mới

**Câu hỏi**: Mọi tài liệu về netcode đều nói "đừng bao giờ tin client". Sao ở đây server lại dùng
giá trị client gửi lên?

**Trả lời**: Vì trong trường hợp cụ thể này, server tự tính lại sẽ cho kết quả **tệ hơn**, không
phải an toàn hơn.

Xem chuyện gì xảy ra khi server tự tính:

```
Ban bam luc  30.20s -> luc do dau khuc go o Lane 4, ban nham vao Lane 5 -> Offset = 1
Server nhan  30.29s -> luc nay dau khuc go da troi sang Lane 5
                       server tinh: ban dap Lane 5, dau go Lane 5 -> Offset = 0
                       => LECH MOT O
```

Người chơi nhắm vào giữa khúc gỗ, nhưng server đặt họ ở mép. Hoặc tệ hơn: server thấy khúc gỗ đã
trôi hẳn khỏi ô đích và kết luận người chơi rơi xuống nước — **chết oan**.

Server có tua ngược thế giới về 30.20s, nhưng việc tua ngược có **trần cứng 0.6 giây** (đó là cửa
sổ chống gian lận). Ping cao hơn thì server không tua đủ xa.

**Giải pháp**: client tính `Offset` một lần tại đúng thời điểm bấm — lúc đó nó **biết chính xác**
người chơi nhắm vào đâu — rồi gửi lên. Server **kiểm tra** giá trị đó thay vì tự tính lại.

**Vậy không sợ hack à?** Server chỉ duyệt khi giá trị client khai **lệch không quá 1 ô** so với
tính toán của chính nó. Ngoài biên đó, server dùng giá trị của mình. Gian lận tối đa được **một ô**
— rất nhỏ so với lợi ích chống chết oan.

---

## Context

Khi người chơi nhảy lên một tấm ván đang trôi, họ **nhắm vào một chỗ trên ván** — và chỗ đó trôi
theo ván suốt quãng bay. Server phải quyết định người chơi đáp vào ô nào.

Vấn đề: `Offset = Cell - CarrierCell(t)`, mà `CarrierCell` là hàm **bậc thang** của thời gian. Hai
máy lệch đồng hồ một chút, rồi cùng dùng biến bậc thang này, thì offset lệch hẳn một ô — và người
chơi bị kéo sang ô khác ngay sau khi đáp.

Server cũng không phải lúc nào cũng tua ngược đủ xa: `GetRewindBudget()` có trần cứng 0.6s (đó là
cửa sổ gian lận). Ping cao ⇒ server bị "mù", nhìn thấy ván đã trôi khỏi ô đích.

## Decision

Client giải chỗ ngồi đích **một lần** tại thời điểm bấm, gửi kèm trong
`FStudentRushMovePayload::DestSeat`. Server **ưu tiên dùng giá trị client khai** thay vì tự tính lại:

```
Server::ActivateAbility
    DestSeat = ResolveSeatForCellFrom(target, origin, seat)     <- server tu giai
    neu Payload.DestSeat.ObstacleId == DestSeat.ObstacleId:
          DestSeat = Payload.DestSeat                            <- dung cua client
    nguoc lai neu !DestSeat.IsValid():                           <- server mu
          giai o tuong ung voi Payload.DestSeat
          neu lech <= 1 o:  DUYET cua client
```

Nguồn: [StudentRushGA_GridMove.cpp:160](../../Source/StudentRush/Private/Input/StudentRushGA_GridMove.cpp:160)

Cùng nguyên tắc áp cho `OriginCell`: server giải origin ở **hai mốc** (mốc client khai và mốc đã bị
siết), và nếu lệch không quá một ô thì ưu tiên mốc client.

## Consequences

**Được:**

- Không còn biến bậc thang nào để rơi vào. Chốt một lần ở client rồi cho server duyệt là hết bất định.
- Người chơi không chết đuối oan khi server bị siết mốc rewind.
- Netclock vẫn sai ±20–30ms mà không ảnh hưởng — kết quả đã được chốt trước khi đi qua mạng.

**Mất:**

- Đây là **nới lỏng có kiểm soát** của mô hình server-authoritative. Client khai một giá trị mà
  server chấp nhận.
- Bù lại bằng **chặn biên độ**: chỉ duyệt khi lệch không quá một ô theo cả hai trục. Ngoài biên đó,
  server dùng giá trị của chính nó.
- Cần giữ đồng bộ: server và client **bắt buộc** dùng chung `StudentRushMoveKindDuration`, vì mốc
  điểm đáp là `ClientCarrierTime + Duration`. Đây là một ràng buộc ngầm dễ bị phá khi ai đó chỉnh
  thời lượng nước đi.

## Alternatives considered

| Phương án | Vì sao bỏ |
|---|---|
| Server tự tính hoàn toàn | Hàm bậc thang + rewind bị siết ⇒ chết oan thường xuyên khi ping cao |
| Nới trần `GetRewindBudget` | Mở rộng cửa sổ gian lận, và vẫn không xử lý được lệch bậc thang |
| Làm `CarrierCell` liên tục thay vì bậc thang | Đi ngược mô hình lưới ô của game |
| Server hỏi lại client khi không chắc | Thêm một vòng round-trip — đúng thứ đang cố tránh |
