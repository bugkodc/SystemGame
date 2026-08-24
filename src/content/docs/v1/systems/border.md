---
title: Border — tường biên
description: Tường biên bò từ sau lên kẹp sàn, đồng bộ mà gần như không tốn băng thông.
slug: v1/systems/border
---

Owner: — · Kiểm chứng lần cuối: 2026-08-19

## Trang này nói về cái gì

Bức tường bò từ phía sau lên. Nó làm hai việc: ép người chơi tiến tới, và làm mốc để xoá bớt bản
đồ phía sau.

Đây là hệ thống nhỏ và dễ nhất trong dự án — nếu bạn mới vào, đọc trang này trước
[obstacle.md](/v1/systems/obstacle/) và [movement-net.md](/v1/systems/movement-net/).

Code: [Gameplay/Border/](../../Source/StudentRush/Public/Gameplay/Border/)

## Mục lục

1. [Ví dụ luồng chạy tường biên](#hiểu-bằng-một-ví-dụ)
2. [Vì sao làm thế này: Pure function & Đồng bộ nhẹ](#vì-sao-làm-thế-này)
3. [Cách nó hoạt động (Vị trí toán học, Kẹp sàn, Xoá map)](#cách-nó-hoạt-động)
4. [Bạn sẽ đụng vào đây khi](#bạn-sẽ-đụng-vào-đây-khi)
5. [Luật không được phá](#luật-không-được-phá)
6. [Khi hỏng thì tra ở đây (Troubleshooting)](#khi-hỏng-thì-tra-ở-đây)
7. [Tra nhanh: tham số](#tra-nhanh-tham-số)

***

## Hiểu bằng một ví dụ

Trận vừa vào phase `Playing`. Đồng hồ server: giây 40.0.

```
Cấu hình đang chạy:
   StartRow            = 0
   StartDelaySeconds   = 0.0
   BaseSpeedRowsPerSec = 1.0
   MaxSpeedRowsPerSec  = 2.5
   MaxLagRows          = 10
```

**Server chốt trạng thái tường:**

```
State.bActive         = true
State.StartRow        = 0
State.StartServerTime = 40.0 + 0.0 = 40.0
AnchorRow             = 0
AnchorTime            = 40.0
```

Rồi gửi `FStudentRushBorderState { bActive, StartServerTime, StartRow }` cho client qua GameState.
**Ba con số. Đó là tất cả những gì được truyền.**

**Tường ở đâu lúc giây 45.0?**

```
DifficultyScale(Row 0) = 0.5 + (1.0-0.5) * 0/150 = 0.5
Speed = clamp(1.0 * 0.5, 0.01, 2.5) = 0.5 hàng mỗi giây

Row(45.0) = AnchorRow + Speed * (45.0 - 40.0)
          = 0 + 0.5 * 5
          = 2.5
```

Tường đang ở giữa hàng 2 và 3.

**Nhưng có một luật thứ hai — sàn kẹp:**

Giả sử người chơi chậm nhất đang ở Row 20:

```
ClampRow = TrailingRow - MaxLagRows = 20 - 10 = 10

Row(45.0) = max(2.5, 10) = 10       <- sàn kẹp thắng!
```

Tường bị **kéo lên** hàng 10, dù theo tốc độ nó mới bò tới hàng 2.5.

> Đây là luật quan trọng nhất của hệ thống trong chế độ nhiều người: **tường không bao giờ tụt lại
> quá 10 hàng sau người cuối cùng.** Nếu cả nhóm chạy nhanh, tường bị kéo theo — người chậm nhất
> luôn bị siết. Không có luật này thì trong trận có người bỏ chạy xa, tường thành vô nghĩa.

```mermaid
sequenceDiagram
    autonumber
    participant Server as Server Authority
    participant Wire as GameState Replicate
    participant Client as Local Client

    Server->>Server: 1. Tính BorderRow = max(Anchor + Speed*dt, Trailing - MaxLag)
    Server->>Wire: 2. Replicate FStudentRushBorderState (StartRow, Speed, StartTime)
    Wire-->>Client: 3. OnRep_BorderState
    Client->>Client: 4. Tự tính BorderRowAtTime(t = Now()) -> Hiển thị tường & Cảnh báo
```

Client nhận ba con số kia và **tính lại đúng công thức trên**. Không có vị trí nào được truyền.

***

## Vì sao làm thế này

Cùng một triết lý với obstacle: **tường là hàm của thời gian, không phải state tick từng frame**.

| Nếu tick từng frame và replicate vị trí | Nếu là hàm của thời gian |
|---|---|
| Tốn băng thông đều đặn | Chỉ gửi khi trạng thái đổi (3 số) |
| Client thấy vị trí trễ, phải nội suy | Client tính ra vị trí chính xác tại thời điểm bất kỳ |
| Không tua ngược được | Tua ngược miễn phí — cần cho lag compensation |

***

## Cách nó hoạt động

### Công thức đầy đủ

[StudentRushBorderSubsystem.cpp](../../Source/StudentRush/Private/Gameplay/Border/StudentRushBorderSubsystem.cpp)

```
GetSpeedAtRow(Row)    = clamp( BaseSpeedRowsPerSec * DifficultyScale(Row),
                               0.01,
                               MaxSpeedRowsPerSec )

GetBorderRowAtTime(t) = max( AnchorRow + Speed * (t - AnchorTime),
                             TrailingRow - MaxLagRows )

GetTrimRow()          = floor( GetBorderRowNow() )
```

`DifficultyScale` lấy từ `UStudentRushDifficultySubsystem::GetScale(Row)` — **cùng đường cong với
obstacle**. Chỉnh độ khó là chỉnh cả tốc độ obstacle lẫn tốc độ tường, không cần đường cong riêng.

### Luồng trên server

```mermaid
flowchart TD
    A["GameMode::StartPlaying"] --> B["Ruler::OnMatchStart"]
    B --> C["BorderSubsystem::StartBorder()"]
    C --> C1["chốt State, đặt Anchor"]
    C --> C2["SpawnVisualizerIfNeeded()"]
    C --> C3["GameState→SetBorderState(State)<br/><i>replicate</i>"]
    C --> C4["hẹn timer 10Hz → CheckCaughtPlayers()"]

    C4 --> D["CheckCaughtPlayers() — mỗi 0.1 giây<br/>với từng người chơi"]
    D --> E{"Row của họ ≤ vị trí tường<br/>và chưa bị bắt trước đó?"}
    E -->|Không| D
    E -->|Có| F["bắn OnBorderCaughtPlayer"]
    F --> G["GameMode::HandleBorderCaughtPlayer"]
    G --> H{"Ruler::ShouldEliminateOnBorderCaught?"}
    H -->|Có| I["EliminatePlayer(..., Border)"]
```

> `AlreadyCaught` là một `TSet` chặn việc bắn sự kiện nhiều lần cho cùng một người.

### Luồng trên client

```
GameState::OnRep_BorderState
   -> BorderSubsystem::HandleBorderStateReplicated(NewState)
   -> từ đó client tính lại vị trí bằng cùng công thức
```

### Cắt bản đồ

`GetTrimRow()` là mốc để `UStudentRushGridSubsystem::TrimBehind()` xoá các hàng phía sau khỏi bộ
nhớ. Đây là lý do bản đồ vô hạn không làm RAM phình ra.

Chi tiết tinh tế: `TrimBehind` **lùi về đầu Band** trước khi cắt. Cắt giữa một Band sẽ làm mất lịch
obstacle của Band đó, và các obstacle đang chạy trên Band biến mất giữa chừng.

### Hình ảnh

`AStudentRushBorderVisualizerBase` spawn từ `VisualizerClass` trong settings. Nó làm mượt chuyển
động bằng `VisualSmoothSpeed` (12.0) và bật cảnh báo khi người chơi cách tường dưới
`WarningDistanceRows` (3 hàng).

> Hiện `WallMesh` và `WallMaterial` đang trỏ vào `StarterContent` (`Shape_Cube`,
> `M_Tech_Hex_Tile_Pulse`) — đây là **asset tạm**, chưa phải asset ship.

***

## Bạn sẽ đụng vào đây khi

| Muốn làm gì | Làm ở đâu |
|---|---|
| Tắt tường để test | `BorderSettings` ▸ `bEnabled = false` |
| Đổi tốc độ đuổi | `BaseSpeedRowsPerSec`, `MaxSpeedRowsPerSec` |
| Đổi độ "siết" người chậm | `MaxLagRows` — nhỏ là siết chặt, lớn là thả lỏng |
| Cho người chơi thời gian khởi động | `StartDelaySeconds` |
| Đổi hình ảnh tường | `VisualizerClass`, `WallMesh`, `WallMaterial`, `WallScale` |
| Đổi khoảng cách cảnh báo | `WarningDistanceRows` |

### API hay dùng

| Hàm | Trả về |
|---|---|
| `GetBorderRowNow()` | Vị trí tường hiện tại (số thực) |
| `GetBorderRowAtTime(t)` | Vị trí tường tại thời điểm bất kỳ |
| `GetTrimRow()` | Hàng nguyên để cắt bản đồ |
| `GetCurrentSpeed()` | Tốc độ hiện tại |
| `IsBorderActive()` | Đang chạy không |
| `GetLeaderRow()` / `GetTrailingRow()` | Người dẫn đầu / cuối cùng đang ở hàng nào |
| `GetPlayerRowExtents(OutLeader, OutTrailing)` | Cả hai trong một lần duyệt |

***

## Luật không được phá

### 1. Tường là hàm của thời gian, không tick rồi replicate vị trí

*Phá thì sao?* Tốn băng thông, mất khả năng tua ngược, client phải nội suy vị trí thay vì tính chính xác.

### 2. Đọc giờ qua `UStudentRushNetSubsystem::Now()`

Đừng gọi `GetServerWorldTimeSeconds()` trực tiếp.

*Phá thì sao?* Trên client, `Now()` đã được làm mượt còn `GetServerWorldTimeSeconds()` **nhảy bậc
mỗi lần đồng bộ**. Kết quả: obstacle trôi mượt còn tường giật từng nấc — hai hệ thống không đồng ý
với nhau về "bây giờ là mấy giờ".

### 3. Sàn kẹp `TrailingRow - MaxLagRows` phải giữ

*Phá thì sao?* Trong chế độ nhiều người, một người bỏ chạy xa là tường thành vô dụng với những
người còn lại.

***

## Khi hỏng thì tra ở đây

| Triệu chứng | Nguyên nhân |
|---|---|
| Tường nhảy giật từng giây trên client | Đang đọc đồng hồ thô thay vì `NetSubsystem::Now()` |
| Tường đứng im | `bEnabled = false`, hoặc `StartBorder()` chưa được gọi (trận chưa vào `Playing`) |
| Tường đuổi kịp ngay lập tức | `MaxLagRows` quá nhỏ, hoặc `StartRow` đặt **trước** vị trí spawn của người chơi |
| Bản đồ bị cắt mất phần đang chơi | `GetTrimRow()` vượt Row của người chơi — kiểm tra sàn kẹp |
| Obstacle biến mất khi tường đi qua | Đúng thiết kế (`TrimBehind` lùi về đầu Band). Nếu biến mất **giữa** vùng đang chơi thì mới là bug. |
| Chơi lại mà tường vẫn ở chỗ cũ | `StopBorder()` / `StartBorder()` chưa chạy đúng cặp |

***

## Tra nhanh: tham số

Project Settings ▸ Student Rush Settings ▸ **BorderSystem**

| Knob | Đang chạy | Ý nghĩa |
|---|---|---|
| `bEnabled` | true | Bật/tắt hẳn |
| `BaseSpeedRowsPerSec` | 1.0 | Hàng mỗi giây, trước khi nhân độ khó |
| `MaxSpeedRowsPerSec` | 2.5 | Trần tốc độ |
| `MaxLagRows` | 10 | Không tụt quá bấy nhiêu hàng sau người cuối |
| `StartRow` | 0 | Hàng xuất phát |
| `StartDelaySeconds` | 0.0 | Trễ sau khi trận bắt đầu |
| `WarningDistanceRows` | 3 | Khoảng cách bật cảnh báo |
| `VisualSmoothSpeed` | 12.0 | Làm mượt hình ảnh |

Đầy đủ: [reference/settings.md](/v1/reference/settings/).
