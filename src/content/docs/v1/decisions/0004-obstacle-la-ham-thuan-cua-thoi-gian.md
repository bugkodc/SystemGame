---
title: "ADR-0004: Obstacle là hàm thuần của (seed, row, thời gian), không phải
  Actor có state"
description: Vì sao obstacle là công thức theo thời gian chứ không phải Actor có state.
slug: v1/decisions/0004-obstacle-la-ham-thuan-cua-thoi-gian
---

**Status**: Accepted · **Ngày ghi**: 2026-08-18

***

## Giải thích ngắn cho người mới

**Câu hỏi**: Sao xe và ván trôi không phải là Actor như mọi game Unreal khác?

**Cách thông thường:**

```cpp
class AVehicle : public AActor
{
    void Tick(float DeltaTime) { Position += Speed * DeltaTime; }   // moi frame
    UPROPERTY(Replicated) FVector Position;                          // gui qua mang
};
```

**Cách của dự án:**

```
một chiếc xe = một mẩu dữ liệu:
   { xuất phát ở Lane -2, lúc 12.4s, hướng +1, mỗi ô mất 0.37s }

muốn biết nó ở đâu lúc t?
   Lane = -2 + floor((t - 12.4) / 0.37)
```

Không tick. Không replicate. Không lưu vị trí ở đâu cả.

**Vì sao lại làm khổ mình như vậy?** Ba lý do, và lý do thứ ba là quan trọng nhất:

| Lý do | Giải thích |
|---|---|
| **Băng thông** | Hàng chục xe replicate transform liên tục là không khả thi trên mobile |
| **Đồng bộ** | Hai máy tick với delta time khác nhau sẽ trôi lệch dần; công thức thì luôn ra cùng kết quả |
| **Tua ngược được** | Server phải biết xe ở đâu **lúc client bấm** — tức 80–200ms trong quá khứ |

Lý do thứ ba đáng nói thêm. Với Actor, muốn biết quá khứ bạn phải **lưu lịch sử** — tốn bộ nhớ, và
chỉ chính xác tới mức lấy mẫu. Với công thức, bạn chỉ cần thay `t`. Rẻ, chính xác tuyệt đối, và
không giới hạn tua ngược bao xa.

Toàn bộ hệ thống bù trễ mạng của game dựa trên tính chất này.

**Cái giá phải trả** — và bạn sẽ gặp nó liên tục khi làm việc với hệ thống obstacle:

> Obstacle **tuyệt đối không được** giữ biến thay đổi theo frame.
>
> Thêm một `bool bIsBroken` vào `FStudentRushScheduledCar` là mất tất cả những gì ở trên.

***

## Context

Cách làm thông thường trong Unreal: mỗi obstacle là một Actor, tick mỗi frame, replicate vị trí.
Với StudentRush thì hỏng ở ba chỗ cùng lúc:

1. **Băng thông** — hàng chục obstacle chạy liên tục, replicate transform từng cái là không khả thi
   trên mobile.
2. **Lag compensation** — server phải phân xử tại **mốc client bấm**, tức phải biết obstacle ở đâu
   *trong quá khứ*. Actor tick chỉ biết hiện tại.
3. **Determinism** — hai máy tick với delta time khác nhau sẽ trôi lệch dần.

## Decision

Obstacle **không tồn tại ở tầng logic**. Nó là kết quả tính toán:

```
Car          = f(BandSeed, SlotIndex)
Cell(Car, t) = SpawnCell + Direction * floor((t - SpawnTime) / StepDuration)
```

* `FStudentRushScheduledCar` là **dữ liệu thuần** — không phải `UObject`, không có tick.
* `FStudentRushBandSchedule` sinh danh sách Car một cách tất định từ
  `BandSeed = HashCombine(ChunkSeed, BandRow)`.
* `FStudentRushObstacleView` là struct **dùng chung** cho server (phân xử) và client (hiển thị) —
  không có hai bản logic song song để lệch nhau.
* Actor chỉ tồn tại ở tầng visual, lấy từ `UStudentRushActorPoolSubsystem`, phía có màn hình.

Nguồn: [StudentRushBandSchedule.h](../../Source/StudentRush/Public/Gameplay/Obstacle/StudentRushBandSchedule.h) ·
[StudentRushObstacleView.h](../../Source/StudentRush/Public/Gameplay/Obstacle/StudentRushObstacleView.h) ·
[StudentRushObstacleMath.h](../../Source/StudentRush/Public/Gameplay/Obstacle/StudentRushObstacleMath.h)

## Consequences

**Được:**

* **Băng thông bằng không** cho obstacle. Chỉ chunk seed đi qua dây, mà seed đã cần cho bản đồ rồi.
* **Tua ngược được vô điều kiện.** `FStudentRushScopedWorldTime` đổi mốc thời gian là cả thế giới —
  obstacle, ván trôi, border — lùi theo. Đây là nền của toàn bộ lag compensation.
* Server và client tự nhiên đồng bộ, không cần cơ chế sửa lệch.
* Query ở nhiều mốc khác nhau trong cùng một frame vẫn rẻ.

**Mất:**

* **Không obstacle nào được giữ state thay đổi theo frame.** Đây là ràng buộc gắt nhất của dự án.
* Lịch được evaluate **lười**, và đọc lịch chưa evaluate trả về band **rỗng** — mà band rỗng không
  phân biệt được với sông trống ⇒ chết đuối oan. Mọi query phải qua `EnsureScheduleFor(Now)`.
* Evaluate phải **ổn định**: bộ lọc `MaxConcurrent`/gap phụ thuộc **thứ tự duyệt**, nên evaluate
  lại chỉ để đổi tâm cửa sổ là tự huỷ — cùng một slot có thể ra xe khác. Vì vậy `EvaluateGroup(G)`
  sinh sẵn `[(G-1)*16, (G+1)*16)` và `EnsureEvaluatedFor` từ chối evaluate lại khi mốc còn nằm
  trong vùng đã phủ.
* Quỹ đạo phức tạp phải viết dưới dạng **hàm thuần** (`UStudentRushObstacleMotionPattern`), không
  viết dưới dạng máy trạng thái.
* Khó debug hơn: không nhìn thấy Actor trong World Outliner. Bù lại bằng
  `studentrush.DumpObstacles` và `studentrush.DebugObstacles`.

## Alternatives considered

| Phương án | Vì sao bỏ |
|---|---|
| Actor replicate transform | Băng thông, không tua ngược được, không determinism |
| Actor chỉ trên server + replicate ô lưới | Vẫn không tua ngược được, vẫn tốn băng thông |
| Actor + lưu lịch sử vị trí để tua ngược | Tốn bộ nhớ, chỉ chính xác tới mức lấy mẫu, giới hạn tua ngược bao xa |
| Server gửi lịch spawn cho client | Thừa: client tính lại được từ seed đã có |
| Lockstep tất định (`StepLock/`) | **Đã thử** — code còn trong repo. Buộc mọi máy chạy cùng nhịp cố định 30Hz, không chịu được điều kiện mạng mobile. |
