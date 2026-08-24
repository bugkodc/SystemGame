---
title: "ADR-0005: Replicate chunk seed, không replicate nội dung ô lưới"
description: Vì sao chỉ replicate chunk seed và để client tự sinh lại bản đồ.
slug: v1/decisions/0005-replicate-chunk-seed-thay-vi-o-luoi
---

**Status**: Accepted · **Ngày ghi**: 2026-08-18

***

## Giải thích ngắn cho người mới

**Câu hỏi**: Sao client lại tự sinh bản đồ? Server có sẵn bản đồ rồi, gửi luôn cho nhanh?

**Bài toán số học:**

* Cửa sổ đang hiển thị: **30 hàng × 10 ô = 300 ô**, mỗi ô một giá trị occupancy.
* Người chơi tiến 1 hàng ⇒ cửa sổ trượt ⇒ phải gửi lại.
* Nghĩa là gửi **hàng trăm giá trị mỗi vài giây, cho mỗi người chơi**.

Trên mobile, con số đó không chấp nhận được.

**Giải pháp:**

Bản đồ được chia thành các **chunk**, mỗi chunk 16 hàng. Mỗi chunk có một con số gọi là **seed**.

```mermaid
flowchart LR
    S["Server"] -->|"[ {chunk 2, seed 9003128},<br/>{chunk 3, seed 4471902} ]"| C["Client"]
    C --> G["Chạy đúng cùng một hàm<br/>sinh map mà server chạy"]
    G --> M["Bản đồ y hệt"]
```

300 ô được truyền bằng **2 con số**.

Cùng seed thì hàm sinh map luôn ra cùng kết quả — đó là bản chất của "seed" trong sinh số ngẫu
nhiên. Không có phép màu nào ở đây.

**Cái giá phải trả** — và đây là rủi ro lớn nhất của cả hệ thống:

> Server và client **bắt buộc** chạy cùng phiên bản code sinh map và cùng cấu hình `GridSettings`.
>
> Lệch `LaneCount`, `ChunkHeight`, `RoadRowInterval`... là **hai bản đồ khác nhau**, và **không có
> cơ chế nào tự phát hiện**. Nó không báo lỗi — nó chỉ khiến người chơi chết ở chỗ trông có vẻ an toàn.

Đây là lý do trang [Chỉnh gameplay](/v1/guides/tuning-gameplay/) cảnh báo rất gắt về việc sửa
`GridSettings`.

**Lợi ích phụ đáng giá**: đặt `MapSeed` thành một số dương ⇒ **mọi trận đấu ra cùng một bản đồ** ⇒
tái hiện bug chính xác. Đây là công cụ debug mạnh nhất của dự án.

***

## Context

Map vô hạn, mỗi Row có `LaneCount` ô, mỗi ô một `EStudentRushCellOccupancy`. Với cửa sổ streaming
`RowsAhead + RowsBehind` = 30 Row và 10 Lane, đó là 300 ô mỗi người chơi, đổi liên tục khi họ tiến tới.

Replicate mảng đó là tốn băng thông vô ích **nếu** client có thể tự sinh lại.

## Decision

Chỉ replicate **danh sách chunk seed** trong cửa sổ của người chơi:

```cpp
// UStudentRushGridStreamComponent (trên mỗi PlayerControllerGas)
UPROPERTY(ReplicatedUsing = OnRep_ActiveChunkSeeds)
TArray<FStudentRushChunkSeedEntry> ActiveChunkSeeds;   // { ChunkIndex, Seed }
```

Client nhận seed rồi chạy **đúng cùng hàm** `EnsureGeneratedUpTo()` mà server chạy. Không có đường
nào khác để client biết map trông thế nào.

Nguồn: [StudentRushGridStreamComponent.h](../../Source/StudentRush/Public/Gameplay/Grid/StudentRushGridStreamComponent.h) ·
[StudentRushGridSubsystem.cpp:506](../../Source/StudentRush/Private/Gameplay/Grid/StudentRushGridSubsystem.cpp:506)

Seed sinh ra tất định:

```
MapSeed > 0  ->  ChunkSeed = HashCombineFast(ActiveMapSeed, ChunkIndex)
MapSeed <= 0 ->  ChunkSeed = random mỗi chunk (vẫn replicate, vẫn đồng bộ)
```

## Consequences

**Được:**

* Băng thông cho map gần như bằng không: vài chục cặp `(int32, int32)` cho cả cửa sổ.
* Client tự sinh phần map nó cần, khi nó cần.
* Đặt `MapSeed` thành số dương là **tái hiện chính xác** một trận — công cụ debug mạnh nhất của dự án.

**Mất:**

* **Server và client bắt buộc chạy cùng phiên bản code sinh map và cùng `GridSettings`.** Không có
  cơ chế nào phát hiện lệch. Đây là rủi ro chính của quyết định này.
* Sinh map phải **thuần** và **ổn định** — không đọc thời gian, không phụ thuộc thứ tự tick, không
  phụ thuộc số người chơi. `ChunkRandom` được reset về `ChunkSeed` ở mỗi biên chunk để dòng ngẫu
  nhiên không phụ thuộc lịch sử sinh trước đó.
* Biên chunk phải luôn thông (`bForceOpenRow`), vì reset `ChunkRandom` ở đó có thể tạo ngõ cụt.
* Server **không** thể sửa map lúc runtime rồi mong client thấy. `SetCellOccupancyOnServer` hiện
  **không** replicate — muốn sửa map động thì phải thiết kế kênh riêng.

## Alternatives considered

| Phương án | Vì sao bỏ |
|---|---|
| Replicate mảng ô | Băng thông; và mảng đổi liên tục khi người chơi tiến |
| Replicate mảng ô nén (bitmask) | Vẫn tốn hơn nhiều so với vài int; vẫn phải gửi lại khi cửa sổ trượt |
| Server gửi map trọn gói lúc vào trận | Map vô hạn, không gửi trọn gói được |
| Client sinh map từ một seed toàn cục duy nhất | Không kiểm soát được cửa sổ streaming; client sẽ phải sinh từ Row 0 mỗi lần |
| Thêm checksum để phát hiện lệch cấu hình | **Chưa làm** — đây là cải tiến hợp lý cho tương lai, xem mục "Mất" ở trên |
