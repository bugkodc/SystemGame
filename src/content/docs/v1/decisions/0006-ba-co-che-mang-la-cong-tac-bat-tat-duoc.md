---
title: "ADR-0006: Ba cơ chế mạng là công tắc bật/tắt được, không hard-code"
description: Vì sao netclock, jitter buffer và rewind đều là công tắc bật/tắt được.
slug: v1/decisions/0006-ba-co-che-mang-la-cong-tac-bat-tat-duoc
---

**Status**: Accepted · **Ngày ghi**: 2026-08-19

***

## Giải thích ngắn cho người mới

**Câu hỏi**: Sao netclock, jitter buffer và rewind lại có công tắc bật/tắt? Chúng là tính năng của
game, đâu phải debug option?

**Trả lời**: Vì ba cơ chế này **không thể đánh giá bằng cách nhìn code**. Chúng chỉ lộ ra giá trị
khi mạng xấu, và mỗi cái sửa một triệu chứng **khác nhau**:

| Triệu chứng | Nghi phạm |
|---|---|
| Nhân vật người khác giật cục | Jitter buffer? Hay mất gói? Hay thứ khác? |
| Bạn chết oan trên ván trôi | Rewind không đủ xa? Hay netclock lệch? Hay lịch obstacle chưa tính? |

Không có công tắc, cách duy nhất để biết là comment code lại rồi build lại — mất 10 phút mỗi lần
thử, và không so sánh được trong **cùng một trận** với **cùng điều kiện mạng**.

Có công tắc thì: bật lên, chơi, tắt đi, chơi lại, so sánh trực tiếp.

**Vì sao đặt trong Project Settings chứ không phải cvar?** Vì cvar mặc định tắt sau khi restart, và
cvar không đi vào build đóng gói. Ba cờ này **đổi hành vi game**, nên chúng phải là cấu hình dự án
lưu trong Perforce (P4V) — người khác sync về phải biết build này chạy với cấu hình nào.

***

## Context

Ba cơ chế mạng — Netclock, Jitter Buffer, Rewind — được thêm vào dự án ở các thời điểm khác nhau để
sửa các triệu chứng khác nhau. Mỗi cái có chi phí (băng thông, độ trễ hiển thị, cửa sổ gian lận) và
lợi ích chỉ thấy được **trong điều kiện mạng thật**.

Ba vấn đề khi không có cách bật/tắt:

1. **Không so sánh được A/B.** Muốn biết jitter buffer có đáng giá không thì phải chơi hai lần với
   hai bản build khác nhau — mà điều kiện mạng giữa hai lần đã khác.
2. **Không cô lập được nguyên nhân.** Một triệu chứng ("nhân vật giật") có thể do bất kỳ cơ chế nào
   trong ba, hoặc do thứ khác hoàn toàn.
3. **Không có đường lui.** Nếu một cơ chế gây hồi quy trên thiết bị cụ thể, phải revert code và
   build lại.

## Decision

Ba cờ trong `UStudentRushNetSettings` (`Config = Game`, `DefaultConfig`), hiện dưới
Project Settings ▸ Student Rush Settings ▸ **NetSystem**:

```cpp
UPROPERTY(Config, EditAnywhere, Category = "Net") bool bNetClock     = true;
UPROPERTY(Config, EditAnywhere, Category = "Net") bool bJitterBuffer = true;
UPROPERTY(Config, EditAnywhere, Category = "Net") bool bRewind       = true;
```

Code đọc qua ba hàm tự do trong
[StudentRushNetToggles.h](../../Source/StudentRush/Public/Net/StudentRushNetToggles.h) —
không đọc thẳng settings ở nơi sử dụng:

```cpp
StudentRushNetClockEnabled()
StudentRushJitterBufferEnabled()
StudentRushRewindEnabled()
```

**Nguyên tắc bắt buộc**: tắt một cờ phải cho ra **đúng hành vi trước khi có cơ chế đó**, không phải
một trạng thái nửa vời:

| Cờ tắt | Hành vi rơi về |
|---|---|
| `bNetClock` | `MeasuredNow()` trả `GetServerWorldTimeSeconds()` — đồng hồ vanilla của Unreal |
| `bJitterBuffer` | `GetProxyDelay()` = 0, và điều tốc quay về công thức cũ `min(2.0, 1 + 0.35 × QueueNum)` |
| `bRewind` | `RewindTime = ServerNow` — phân xử tại giờ hiện tại của server |

Ngoài ra có một cvar **riêng biệt** cho việc quan sát, không phải cho việc bật/tắt cơ chế:

```
studentrush.NetLog 1      // ghi từng nước đi ở cả hai phía
```

## Consequences

**Được:**

* So sánh A/B trực tiếp trong cùng một trận, cùng điều kiện mạng.
* Cô lập nguyên nhân khi debug: tắt lần lượt từng cái để thu hẹp phạm vi.
* Có đường lui nếu một cơ chế gây hồi quy trên thiết bị cụ thể — sửa ini, không cần build lại.
* Ba cờ nằm trong P4V ⇒ ai sync về cũng chạy cùng cấu hình.

**Mất:**

* **Mỗi cơ chế phải giữ được đường code cũ.** Không được xoá nhánh fallback đi cho gọn. Đây là chi
  phí bảo trì thường trực.

* Số tổ hợp cần test tăng lên. Trên thực tế chỉ test cấu hình "bật hết" (cấu hình ship) và từng cái
  tắt riêng lẻ, không test đủ 2³ = 8 tổ hợp.

* **Rủi ro người dùng nhầm lẫn**: ba cờ trông giống debug flag nhưng thật ra đổi hành vi game. Nếu
  ai đó tắt để thử nghiệm rồi quên bật lại và submit lên P4V, cả team chạy sai cấu hình mà không ai biết.

  Giảm thiểu bằng cách cảnh báo lặp lại ở [network.md](/v1/systems/network/),
  [movement-net.md](/v1/systems/movement-net/), [onboarding.md](/v1/guides/onboarding/),
  [debugging.md](/v1/guides/debugging/) và [reference/settings.md](/v1/reference/settings/) —
  mọi trang liên quan đều nhắc "kiểm tra ba cờ này trước khi kết luận netcode có bug".

* **Phụ thuộc ngầm không được cưỡng chế**: Rewind dựa vào Netclock để `CarrierTime` chính xác. Tổ
  hợp `bNetClock=false` + `bRewind=true` là hợp lệ về mặt cấu hình nhưng vô nghĩa về mặt kỹ thuật —
  server tua ngược về một mốc đã lệch sẵn một chiều latency. Hiện **không có** kiểm tra nào chặn tổ
  hợp này.

## Alternatives considered

| Phương án | Vì sao bỏ |
|---|---|
| Hard-code, không có công tắc | Không so sánh được, không cô lập được nguyên nhân, không có đường lui |
| Dùng cvar (`studentrush.EnableRewind`) | Mất giá trị sau restart; không vào build đóng gói; không lưu trong P4V nên không ai biết cấu hình thật |
| `#if` compile-time | Phải build lại mỗi lần thử — chính là thứ đang muốn tránh |
| Một cờ duy nhất "bật netcode nâng cao" | Không cô lập được: ba cơ chế sửa ba triệu chứng khác nhau |
| Cưỡng chế `bRewind` phải tắt khi `bNetClock` tắt | **Chưa làm.** Là cải tiến hợp lý — xem mục "Mất" ở trên. |
