---
title: Sinh bản đồ (Grid)
description: "Không gian thế giới: Cell, Row, Lane và cách sinh bản đồ vô hạn từ
  chunk seed."
slug: v1/systems/grid-map
---

Owner: — · Kiểm chứng lần cuối: 2026-08-19

## Trang này nói về cái gì

Bản đồ vô hạn được tạo ra như thế nào, vì sao server không gửi nó qua mạng, và làm sao bảo đảm
người chơi không bao giờ bị kẹt cứng.

Code: [Public/Gameplay/Grid/](../../Source/StudentRush/Public/Gameplay/Grid/)

## Trước khi đọc

* [Game này là gì](/v1/game-la-gi/) — để biết Row, Lane, ba loại địa hình
* [Từ điển](/v1/glossary/) — mục **Chunk**, **Seed**, **Reachable**

## Mục lục

1. [Ví dụ luồng sinh bản đồ](#hiểu-bằng-một-ví-dụ)
2. [Vì sao làm thế này: hai quyết định quan trọng](#vì-sao-làm-thế-này)
3. [Cách nó hoạt động (Streaming, Reachability & Retro-Fix)](#cách-nó-hoạt-động)
4. [Bạn sẽ đụng vào đây khi](#bạn-sẽ-đụng-vào-đây-khi)
5. [Luật không được phá](#luật-không-được-phá)
6. [Khi hỏng thì tra ở đây (Troubleshooting)](#khi-hỏng-thì-tra-ở-đây)
7. [Tra nhanh: các kiểu dữ liệu](#tra-nhanh-các-kiểu-dữ-liệu)

***

## Hiểu bằng một ví dụ

Bạn vừa vào trận. Server làm những việc sau:

### Bước 1 — chọn hạt giống cho cả bản đồ

```
MapSeed trong cấu hình = -1  (nhỏ hơn 0)
   -> ActiveMapSeed = số ngẫu nhiên, ví dụ 47_281_903
```

> Nếu `MapSeed` là số **dương**, nó được dùng thẳng ⇒ **mọi trận đều ra cùng một bản đồ**. Đây là
> công cụ debug quan trọng nhất của dự án: muốn tái hiện bug, đặt `MapSeed = 12345`.

### Bước 2 — chia bản đồ thành chunk, mỗi chunk một seed

```
Chunk 0 = Row 0..15    seed = HashCombineFast(47281903, 0) = 8_812_004
Chunk 1 = Row 16..31   seed = HashCombineFast(47281903, 1) = 2_449_517
Chunk 2 = Row 32..47   seed = HashCombineFast(47281903, 2) = 9_003_128
...
```

Hai con số này (`ActiveMapSeed` và `ChunkIndex`) là **tất cả** những gì cần để dựng lại nội dung
chunk đó. Không có gì khác.

### Bước 3 — sinh từng hàng

```mermaid
graph LR
    Seed["ChunkSeed"] --> Gen["Sinh nền Row<br/>(Ground / Road / River)"]
    Gen --> Scatter["Rải đá / cây<br/>(ObstacleDensity)"]
    Scatter --> Check{"Bị bít kín đường?<br/>(ReachableMask == 0)"}
    Check -- Có --> Retro["Retro-Fix: Mở lối hàng trước"]
    Check -- Không --> Commit["Commit vào Map"]
    Retro --> Commit
```

Với Row 20 chẳng hạn:

| Bước | Việc | Ví dụ cho Row 20 |
|---|---|---|
| **a** | Row này thuộc loại gì? | `RoadRowInterval = 20`, `RoadRowConsecutiveCount = 3` ⇒ Row 20, 21, 22 là **Road** |
| **b** | Tạo hàng đầy đủ đi được | Nền = ô mặc định của Road |
| **c** | Rải obstacle tĩnh ngẫu nhiên, dùng `ChunkRandom` đã seed | Road không cho rải obstacle tĩnh ⇒ bỏ qua bước này. Nếu là Ground thì rải cây/đá theo `ObstacleDensity = 0.3` |
| **d** | Tính xem còn đi được không (`ReachableMask`) | Nếu bịt hết đường ⇒ **quay lại sửa** hàng trước đó |

### Bước 4 — gửi cho client... nhưng chỉ gửi seed

```mermaid
flowchart LR
    S["Server gửi cho client"] -->|"[ {chunk 0, seed 8812004},<br/>{chunk 1, seed 2449517},<br/>{chunk 2, seed 9003128} ]"| C["Client nhận được"]
    C --> R["Chạy đúng cùng một hàm sinh map<br/>ở Bước 3"]
    R --> M["Bản đồ y hệt server"]
```

Toàn bộ nội dung 48 hàng × 10 ô = 480 ô, được truyền bằng **6 con số**.

***

## Vì sao làm thế này

### Vấn đề

Bản đồ vô hạn. Cửa sổ đang hiển thị khoảng 30 hàng × 10 Lane = 300 ô, và nó **trượt liên tục** khi
người chơi tiến tới. Replicate mảng đó là gửi lại 300 giá trị mỗi khi người chơi đi được vài bước —
không khả thi trên mobile.

### Giải pháp

Chỉ gửi seed. Client chạy cùng hàm, ra cùng kết quả.

**Cái giá phải trả** — và đây là rủi ro lớn nhất của cả hệ thống:

> Server và client **bắt buộc** phải chạy cùng phiên bản code sinh map và cùng cấu hình
> `GridSettings`. Lệch `LaneCount`, `ChunkHeight`, `RoadRowInterval`, `ObstacleDensity`... là hai
> bản đồ khác nhau — và **không có cơ chế nào tự phát hiện**.

Chi tiết: [ADR-0005](/v1/decisions/0005-replicate-chunk-seed-thay-vi-o-luoi/).

***

## Cách nó hoạt động

### Toạ độ

```
Row  ->  trục X của Unreal:  X = Row * TileSize
Lane ->  trục Y của Unreal:  Y = (Lane - (LaneCount-1)/2) * TileSize
Z    ->  luôn 0 ở tầng logic
```

Với `TileSize = 100`, `LaneCount = 10`: ô `(47, 5)` nằm ở world `(4700, 50, 0)`.

Nếu `ShapePatternClass` được đặt (hiện là `FlatShapePattern`), toàn bộ phép đổi toạ độ và quan hệ
hàng xóm được uỷ cho class đó
([StudentRushGridSubsystem.cpp:612](../../Source/StudentRush/Private/Gameplay/Grid/StudentRushGridSubsystem.cpp:612)).
Pattern phẳng nghĩa là: đi tới từ Lane 5 thì vẫn ra Lane 5.

### Mảng trượt — cạm bẫy số 1 khi đọc code

`AuthoritativeRows` **không** được đánh chỉ số bằng Row. Nó là một mảng trượt:

```
StartRowOffset = 30      <- đã cắt bỏ Row 0..29 vì tường biên đi qua rồi

AuthoritativeRows[0]  là Row 30
AuthoritativeRows[1]  là Row 31
AuthoritativeRows[17] là Row 47

=> chỉ số cục bộ = Row - StartRowOffset
```

Viết `AuthoritativeRows[47]` là sai. Phải là `AuthoritativeRows[47 - StartRowOffset]`.

Đọc ô luôn dùng API, đừng chạm mảng trực tiếp:

```cpp
EStudentRushCellOccupancy Occ = GridSub->GetCellOccupancy(47, 5);
```

Row nằm ngoài mảng luôn trả `Blocked_Static` — hỏng an toàn, không phải `Passable`.

### Chống kẹt đường

Đây là phần thuật toán khó nhất. Nếu sinh ngẫu nhiên mà bịt hết 10 Lane thì người chơi kẹt cứng
và trận đấu chết đứng.

Cơ chế: mỗi hàng mang theo một `ReachableMask` — mảng bool cho biết ô nào còn **đi tới được** từ
hàng trước.

| Hàng | Nội dung ô | `ReachableMask` |
|---|---|---|
| **Row 49** | `. . X . . . X . . .` — dấu chấm là đi được | `T T F T T T F T T T` |
| **Row 50** | `X X X X X X X X X X` — **sinh ra bị bịt hết** | `F F F F F F F F F F` |

Thuật toán phát hiện và **quay lại sửa**: mở một ô ở Row 50, hoặc ở Row 49, để còn đường đi.

Việc "quay lại sửa" gọi là **retro-fix**, nằm trong `FStudentRushSeedGrowRetro`. Đây cũng là lý do
hàm sinh hàng nhận vào cả mảng các hàng đã sinh trước đó — nó cần sửa được chúng.

Ngoài ra có hai loại hàng **luôn mở toang**:

| Loại | Khi nào | Vì sao |
|---|---|---|
| Hàng biên chunk | Row đầu tiên của mỗi chunk | Ở biên chunk, `ChunkRandom` bị reset về seed mới. Dòng ngẫu nhiên đứt đoạn ⇒ dễ tạo ngõ cụt. Mở toang là cách chặn đơn giản. |
| `SafeBufferRows` | Theo cấu hình | Cho người chơi chỗ thở |

### Luồng đầy đủ trên server

**Lúc khởi tạo — `InitializeMap()`**

* Chọn `ActiveMapSeed`, xoá sạch state cũ
* Sinh tới `Row = RowsAhead + ChunkHeight` (20 + 16 = 36)
* `RebuildClientVisuals()` — **bắt buộc**, vì map cũ đã không còn tồn tại

**Khi người chơi tiến**

```
RequestAdvance() → OnPlayerAdvanced()
   → EnsureGeneratedUpTo(RowCaoNhấtCủaNgườiChơi + RowsAhead + ChunkHeight)
```

**Mỗi lần cần đồng bộ — `SyncPlayerWindow(PC)`**

* Tính cửa sổ `[Low, High]` quanh **tất cả** người chơi
* Gom danh sách chunk seed cần thiết
* Ghi vào `PC->GridStreamComponent->ActiveChunkSeeds` — **replicate từ đây**

**Khi tường biên đi qua**

`TrimBehind(row)` cắt bớt đầu mảng.

> **Vì sao cửa sổ tính quanh *tất cả* người chơi, không chỉ người sở hữu?** Vì client phải mô
> phỏng ván trôi cho **mọi** nhân vật nó nhìn thấy, không chỉ nhân vật của nó.

### Luồng trên client

```mermaid
flowchart TD
    A["OnRep_ActiveChunkSeeds"] --> B["ApplyChunkSeedsToGrid()"]
    B --> C["ApplyReplicatedChunkSeeds(seeds)"]
    C --> D["EnsureClientGeneration()<br/>lần đầu: StartRowOffset = chunk thấp nhất × ChunkHeight<br/>sinh tới hết chunk cao nhất đã có seed"]
    D --> E["UpdateClientVisualWindow()<br/>dựng và thu hồi hình ảnh ô"]
```

Client chạy **đúng cùng** `EnsureGeneratedUpTo` như server.

***

## Bạn sẽ đụng vào đây khi

| Muốn làm gì | Làm ở đâu |
|---|---|
| Đổi độ rộng bản đồ, kích thước ô | `GridSettings` ▸ `LaneCount`, `TileSize` |
| Đổi nhịp xuất hiện đường/sông | `GridSettings` ▸ `RoadRowInterval`, `RoadRowConsecutiveCount`, `RiverRow*` |
| Đổi tầm nhìn xa/gần | `GridSettings` ▸ `RowsAhead`, `RowsBehind` |
| Cố định bản đồ để debug | `GridSettings` ▸ `MapSeed` = số dương |
| Làm lưới cong / hình quạt | Kế thừa `UStudentRushGridShapePattern`, gán vào `ShapePatternClass` |
| Đổi thuật toán sinh hàng | `FStudentRushSeedGrowRetro` — đọc kỹ mục "Luật không được phá" trước |

### API hay dùng

| Hàm | Dùng khi |
|---|---|
| `GetCellOccupancy(Row, Lane)` | Hỏi địa hình một ô |
| `IsPassable(Row, Lane)` | Rút gọn của trên |
| `GridToWorld(Row, Lane)` | Đổi sang toạ độ Unreal |
| `GetForwardNeighbors(Row, Lane)` | Đi tới thì sang được Lane nào |
| `GetBackwardNeighbors(Row, Lane)` | Đi lui thì sang được Lane nào |
| `TryGetSeedForRow(Row, OutSeed)` | Hệ thống obstacle cần seed để lập lịch |
| `GetLaneCount(Row)` | Số Lane của một hàng |

### Sự kiện để lắng nghe

```cpp
GridSub->OnRowsGenerated.AddRaw(this, &FMyThing::HandleRowsGenerated);  // (From, To)
GridSub->OnRowsTrimmed.AddRaw(this, &FMyThing::HandleRowsTrimmed);     // (NewStartRow)
```

Hệ thống obstacle và visualizer đều bám vào hai sự kiện này.

***

## Luật không được phá

### 1. Chunk seed là nguồn sự thật duy nhất

*Phá thì sao?* Bạn tạo ra nguồn sự thật thứ hai. Hai nguồn sẽ lệch nhau, và bug sẽ xuất hiện dưới
dạng "client thấy hố ở chỗ server thấy đường".

### 2. Hàm sinh map phải thuần và ổn định

Không đọc thời gian hệ thống, không phụ thuộc thứ tự tick, không phụ thuộc số người chơi.

*Phá thì sao?* Hai máy sinh ra hai bản đồ khác nhau. Đây là loại bug tệ nhất trong dự án vì nó
không báo lỗi — nó chỉ khiến người chơi chết ở chỗ trông có vẻ an toàn.

### 3. Mọi hàng sinh ra phải có ít nhất một đường đi tới

*Phá thì sao?* Người chơi kẹt cứng, trận đấu chết đứng cho tới khi tường biên giết họ.

### 4. Đọc ô qua API, không chạm `AuthoritativeRows` trực tiếp

*Phá thì sao?* Quên trừ `StartRowOffset` ⇒ đọc nhầm hàng ⇒ va chạm sai.

### 5. Không sinh map trước `InitializeMap()`

*Phá thì sao?* Bạn sinh ra một bản đồ sẽ bị vứt đi, kèm chi phí dựng toàn bộ hình ảnh cho nó
([StudentRushGridSubsystem.cpp:455](../../Source/StudentRush/Private/Gameplay/Grid/StudentRushGridSubsystem.cpp:455)).

***

## Khi hỏng thì tra ở đây

| Triệu chứng | Nguyên nhân | Cách kiểm tra |
|---|---|---|
| Người chơi kẹt, không hàng nào đi được | Retro-fix hỏng | `studentrush.SimulateRetroFix` mô phỏng lại thuật toán |
| Client thấy hố, thiếu ô | Chunk seed chưa tới, hoặc `EnsureClientGeneration` chưa chạy tới | `studentrush.DebugGrid 1` ở **cả hai** phía |
| Bản đồ lệch giữa server và client | Hai máy khác `GridSettings` | So `Config/DefaultGame.ini` hai bên |
| Không tái hiện được bug | `MapSeed = -1` ⇒ mỗi trận một map | Đặt `MapSeed` thành số dương |
| Obstacle biến mất khi tường biên cắt map | Đúng thiết kế — `TrimBehind` lùi về đầu Band trước khi cắt, vì cắt giữa Band sẽ mất lịch | — |

***

## Tra nhanh: các kiểu dữ liệu

| Kiểu | Nội dung |
|---|---|
| `EStudentRushCellOccupancy` | `Passable`, `Blocked_Static`, `Blocked_Water`, `Passable_Vehicle`, `Passable_Floater` |
| `EStudentRushRowType` | `Ground`, `Road`, `River` |
| `FStudentRushGridRow` | `RowIndex`, `RowType`, `Cells[]`, `ReachableMask[]` |
| `FStudentRushChunkSeedEntry` | `ChunkIndex` + `Seed` — thứ **duy nhất** được replicate |

### `FStudentRushTerrainRules` — bảng khác biệt giữa ba loại địa hình

Thay vì rải `if (RowType == River)` khắp nơi, mọi khác biệt được gom vào một bảng
([StudentRushTerrainRules.h](../../Source/StudentRush/Public/Gameplay/Grid/StudentRushTerrainRules.h)):

| Cờ | Nghĩa |
|---|---|
| `BaseCell` | Ô nền khi sinh hàng mới |
| `bOpenForGeneration` | Coi như thông khi tính đường đi, dù ô không đi được (sông) |
| `bAllowsStaticObstacles` | Được rải cây/đá ở đây không |
| `bSpawnsDynamicObstacles` | Band loại này có lập lịch obstacle động không |
| `bRequiresExactBandHeight` | Obstacle phải phủ trọn chiều cao Band |

**Thêm loại địa hình mới thì sửa bảng này**, đừng thêm nhánh `if` ở chỗ gọi.
