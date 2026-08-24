---
title: Obstacle — xe và ván trôi
description: Xe và ván trôi như hàm thuần của thời gian, hệ Seat và cách phân xử va chạm.
slug: v1/systems/obstacle
---

Owner: — · Kiểm chứng lần cuối: 2026-08-19

## Trang này nói về cái gì

Xe chạy trên đường và ván trôi trên sông được tạo ra, di chuyển và phân xử va chạm như thế nào.

Điều gây ngạc nhiên nhất cho người mới: **chúng không phải là Actor**. Chúng là công thức toán.

Code: [Public/Gameplay/Obstacle/](../../Source/StudentRush/Public/Gameplay/Obstacle/)

## Trước khi đọc

* [Game này là gì](/v1/game-la-gi/)
* [Từ điển](/v1/glossary/) — mục **Band**, **Slot**, **Car**, **Seat**, **Verdict**
* [Sinh bản đồ](/v1/systems/grid-map/) — vì lịch obstacle được tính từ chunk seed

## Mục lục

1. [Ví dụ: quy trình sinh xe & ván trôi](#hiểu-bằng-một-ví-dụ)
2. [Vì sao làm thế này: Obstacle là hàm thuần theo thời gian](#vì-sao-làm-thế-này)
3. [Cách nó hoạt động (Band, Slot, Phân xử va chạm, Seat)](#cách-nó-hoạt-động)
4. [Bạn sẽ đụng vào đây khi](#bạn-sẽ-đụng-vào-đây-khi)
5. [Luật không được phá](#luật-không-được-phá)
6. [Khi hỏng thì tra ở đây (Troubleshooting)](#khi-hỏng-thì-tra-ở-đây)
7. [Tra nhanh: `FStudentRushScheduledCar`](#tra-nhanh-fstudentrushscheduledcar)

***

## Hiểu bằng một ví dụ

### Một chiếc xe được "sinh ra" như thế nào

Row 20, 21, 22 đều là `Road`. Ba hàng này gộp lại thành **một Band**.

**Bước 1 — Band lấy hạt giống riêng của nó**

```
ChunkSeed của chunk chứa Row 20     = 2_449_517
BandSeed = HashCombine(2449517, 20) = 7_731_882
```

**Bước 2 — Từ `BandSeed` suy ra tính chất của cả Band**

```
Direction     = +1        (chạy sang phải)
StepDuration  = 0.42 giây mỗi ô
```

Con số `0.42` không phải ngẫu nhiên thuần tuý — nó bị chia cho **độ khó**:

```
BaseSecondsPerCell = FRandRange(0.30, 0.60)  -> 0.21   (từ BandSeed)
DifficultyScale(Row 20) = 0.5 + (1.0-0.5)*20/150 = 0.567
StepDuration = max(0.21 / 0.567, MinStepDurationSeconds=0.12) = 0.37
```

⇒ Càng đi xa, cùng một Band càng chạy nhanh hơn. Không cần cấu hình riêng.

**Bước 3 — Chia thời gian thành các khe (Slot)**

```
SlotSeconds = 4.0 giây  (từ MinSpawnIntervalSeconds)

khe 0 -> giây  0.0
khe 1 -> giây  4.0
khe 2 -> giây  8.0
khe 3 -> giây 12.0
...
```

Mỗi khe được xê dịch ngẫu nhiên một chút (`SpawnSlotJitterFraction = 0.7`) để không đều đặn máy móc.

**Bước 4 — Mỗi khe có thể sinh ra một Car**

Khe 3, ở giây 12.4 (đã cộng jitter):

`FRandomStream` riêng cho khe này, dựng từ `BandSeed + 3`, rồi chọn loại obstacle theo `SpawnWeight` — ra **"xe tải"**.

**Kiểm tra có nhét vừa không:**

| Điều kiện | Kết quả |
|---|---|
| Cách xe trước ≥ `MinGapSeconds` (4.0s)? | ✓ |
| Số xe đang sống ≤ `MaxConcurrentPerBand` (3)? | ✓ |
| Ô vào không bị chặn? | ✓ |

**Tạo `Car`:**

| Trường | Giá trị |
|---|---|
| `ObstacleId` | `20 × 100 + 3 = 2003` |
| `SpawnTime` | `12.4` |
| `SpawnLane` | `−2` — ngoài rìa trái, để trôi vào sân |
| `Direction` | `+1` |
| `StepDuration` | `0.37` |
| `Verdict` | `Fatal` |

Xong. **Đó là toàn bộ "chiếc xe"** — một mẩu dữ liệu. Không Actor, không tick, không replicate.

### Chiếc xe đó ở đâu lúc giây 15.0?

```
Elapsed        = 15.0 - 12.4 = 2.6 giây
CompletedSteps = floor(2.6 / 0.37) = 7 bước
Lane           = -2 + (+1)*7 = 5
RawAlpha       = phần dư = (2.6 - 7*0.37) / 0.37 = 0.027

=> Xe đang ở Lane 5, vừa bắt đầu đi sang Lane 6 (2.7%)
```

### Và lúc giây 13.0 — tức là 2 giây trong quá khứ?

```
Elapsed        = 13.0 - 12.4 = 0.6
CompletedSteps = floor(0.6 / 0.37) = 1
Lane           = -2 + 1 = -1
```

**Đây là điểm mấu chốt.** Hỏi về quá khứ cũng dễ như hỏi về hiện tại, vì không có state nào được
lưu — chỉ có phép tính. Đó là thứ cho phép server tua ngược thế giới để bù trễ mạng.

***

## Vì sao làm thế này

### Nếu làm theo cách thông thường (Actor)

```
mỗi chiếc xe = 1 Actor
   -> tick mỗi frame, cập nhật vị trí
   -> replicate transform cho client (tốn băng thông)
```

Ba vấn đề, cùng lúc:

| Vấn đề | Chi tiết |
|---|---|
| **Băng thông** | Hàng chục xe chạy liên tục. Replicate transform từng cái không khả thi trên mobile. |
| **Không tua ngược được** | Server cần biết xe ở đâu **lúc client bấm** (80–200ms trước). Actor chỉ biết hiện tại. Muốn biết quá khứ phải lưu lịch sử — tốn bộ nhớ, và vẫn chỉ chính xác tới mức lấy mẫu. |
| **Trôi lệch** | Hai máy tick với delta time khác nhau. Sai số cộng dồn, sau vài phút hai bên thấy xe ở hai chỗ. |

### Giải pháp

Obstacle là **hàm thuần**: `Car = f(BandSeed, SlotIndex)`, `Cell = g(Car, t)`.

| Được | Chi tiết |
|---|---|
| Băng thông bằng 0 | Chỉ chunk seed đi qua dây, mà seed đã cần cho bản đồ rồi |
| Tua ngược vô điều kiện | Thay `t` là xong. Đây là nền của toàn bộ lag compensation. |
| Tự nhiên đồng bộ | Cùng seed, cùng công thức, cùng kết quả |

**Cái giá phải trả**: obstacle **tuyệt đối không được** giữ biến thay đổi theo frame. Đây là ràng
buộc gắt nhất của cả dự án.

Chi tiết: [ADR-0004](/v1/decisions/0004-obstacle-la-ham-thuan-cua-thoi-gian/).

***

## Cách nó hoạt động

### Sơ đồ

```mermaid
flowchart TD
    S["UStudentRushObstacleSubsystem<br/><i>WorldSubsystem, có Tick</i>"]
    S --> V["FStudentRushObstacleView<br/><b>dùng chung với client</b>"]
    V --> T["Types[] — các loại obstacle của theme đang bật<br/><i>index trong mảng này chính là TypeId</i>"]
    V --> B["Bands — Map&lt;BandStartRow, FStudentRushBandSchedule&gt;"]
    S --> P["StandingPlayers[]<br/><i>chỉ server, làm mới mỗi tick</i>"]
    S -.->|"sự kiện OnObstacleHitPlayer"| G["GameMode"]
    G --> R["Ruler"]
```

`FStudentRushObstacleView` được **cả server lẫn client dùng**. Server dùng để phân xử, client
(`AStudentRushObstacleVisualizer`) dùng để vẽ. Cùng một struct, cùng một code — không có hai bản
song song để lệch nhau.

### Lịch được tính lười (lazy) — và vì sao chuyện đó tế nhị

Lịch không được tính sẵn cho toàn bộ thời gian. Nó được tính **khi có ai hỏi**:

```
query tại thời điểm t
   -> EnsureEvaluated(t)
        SlotIndex  = floor(t / SlotSeconds)
        GroupIndex = SlotIndex / 16              <- gộp 16 khe thành 1 nhóm
        nếu nhóm này chưa tính -> EvaluateGroup(GroupIndex)
```

`EvaluateGroup(G)` sinh sẵn các khe từ `(G-1)*16` đến `(G+1)*16 - 1` — tức **rộng hơn** nhóm G một
khoảng ở cả hai bên. Và `EnsureEvaluatedFor` **từ chối tính lại** nếu mốc hỏi vẫn nằm trong vùng
đã phủ.

Vì sao phải làm phức tạp vậy? Vì:

> Bộ lọc lúc sinh Car (`MinGapSeconds`, `MaxConcurrentPerBand`) **phụ thuộc thứ tự duyệt**.
> Tính từ khe 32 sẽ ra kết quả khác tính từ khe 16 — vì "cách xe trước bao lâu" phụ thuộc vào việc
> xe trước có được sinh ra hay không.
>
> Mà lag compensation hỏi ở **nhiều mốc khác nhau trong cùng một frame**. Nếu mỗi lần hỏi lại tính
> lại với tâm cửa sổ khác, thì **tấm ván người chơi đang đứng có thể biến mất giữa hai lần hỏi**.

Nguồn: [StudentRushBandSchedule.cpp:76](../../Source/StudentRush/Private/Gameplay/Obstacle/StudentRushBandSchedule.cpp:76)

### Cạm bẫy chết người: đọc lịch chưa tính

```mermaid
flowchart TD
    A["Band chưa được EnsureEvaluated"] --> B["Danh sách Car rỗng"]
    B --> C["Query ô (48,5) trả về 'không có gì'"]
    C --> D["Kết hợp với occupancy Blocked_Water"]
    D --> E["Kết luận: chết đuối"]
```

Band rỗng **trông giống hệt** sông trống. Vì vậy mọi đường query đều phải đi qua
`EnsureScheduleFor(Now)` trước. Trong code có comment cảnh báo đúng chỗ này.

### Phân xử — chỉ server

`Tick` thoát ngay trên client
([StudentRushObstacleSubsystem.cpp:144](../../Source/StudentRush/Private/Gameplay/Obstacle/StudentRushObstacleSubsystem.cpp:144)):

```mermaid
flowchart TD
    T["Tick"] --> R["RefreshStandingPlayers()"]
    T --> A["AdvanceSimulation()"]

    R --> R1["Bỏ người đã chết<br/>và <b>xoá Seat</b> của họ"]
    R --> R2["Bỏ người đang bay<br/><i>chỗ ngồi đích do ability giữ,<br/>chưa đến lượt phân xử</i>"]

    A --> A1["Now = NetSubsystem→Now()"]
    A1 --> A2["View.EnsureEvaluated(Now)"]
    A2 --> A3["Với từng người đang đứng:<br/>JudgePlayerAt(người, Now)"]
```

> **Vì sao phải xoá Seat của người đã chết?** Vì trận vẫn chạy tiếp sau khi một người chết. Xác
> chết còn Seat sẽ tiếp tục trôi theo ván và tiếp tục bị phân xử. Chính việc **bị loại** — không
> phải kết thúc trận — mới là thứ dừng chuyện đó lại.

### `JudgePlayerAt` — trái tim của hệ thống

([StudentRushObstacleSubsystem.cpp:273](../../Source/StudentRush/Private/Gameplay/Obstacle/StudentRushObstacleSubsystem.cpp:273))

```
Bước 1: Nếu người chơi có Seat -> Ô LƯỚI LÀ GIÁ TRỊ SUY RA
           Cell = viTriDauVan(t) + Offset
           Ván troi den dau, nguoi choi theo den do.
           Không ai phải đẩy từng bước.

           Nếu Cell ra ngoài rìa lưới -> CHẾT ĐUỐI

Buoc 2: Phan xu o hien tai
           Landing = StudentRushResolveLanding(obstacle o day, occupancy o day)
           Fatal   -> xoa Seat, ban su kien chet
           !Carried-> xoa Seat (dung tren dat lien)
           Carried -> giu Seat

Bước 3: Đang trên ván mà chưa có Seat (spawn thẳng lên ván)
           -> chot Seat lai
```

### Bảng phân xử đầy đủ

```mermaid
flowchart TD
    Start(["StudentRushResolveLanding"]) --> Terrain{"Nền là gì?"}
    Terrain -- Blocked_Static --> ResBlocked["Chặn (Không vào được)"]
    Terrain -- Đất / Đường / Nước --> Obs{"Có Obstacle không?"}
    Obs -- Verdict == Fatal --> ResFatal["Chết (Obstacle)"]
    Obs -- Verdict == Carried --> ResCarried["Được chở (Gán Seat)"]
    Obs -- Verdict == Blocked --> ResBlocked
    Obs -- Không có gì & Nền nước --> ResDrown["Chết (Drown)"]
    Obs -- Không có gì & Nền đất --> ResSafe["An toàn"]
```

`StudentRushResolveLanding(Query, Occupancy)` — **nơi duy nhất** trong dự án quyết định sống chết:

| Nền là | Obstacle phủ lên | Kết quả |
|---|---|---|
| `Blocked_Static` | (bất kể) | **Chặn** — không vào được, không chết |
| bất kỳ | `Verdict = Blocked` | **Chặn** |
| bất kỳ | `Verdict = Carried` | **Được chở** |
| bất kỳ | `Verdict = Fatal` | **Chết** (`Obstacle`) |
| `Blocked_Water` | không có gì | **Chết** (`Drown`) |
| còn lại | không có gì / `Safe` | An toàn |

### Cạm bẫy thứ hai: điểm đáp phải gọi thẳng `JudgePlayerAt`

Khi người chơi hạ cánh, code **không** đợi Tick tiếp theo mà gọi thẳng `JudgePlayerAt`.

Vì sao: `StandingPlayers` chỉ được làm mới trong Tick, và nó **bỏ qua người đang bay**. Lúc bạn
vừa đáp, danh sách vẫn là của tick trước và **không chứa bạn**. Đợi tới tick sau là đủ để hàng đợi
input bắn thêm một cú nhảy nữa từ một ô mà lẽ ra bạn đã chết ở đó.

***

## Bạn sẽ đụng vào đây khi

| Muốn làm gì | Làm ở đâu |
|---|---|
| Thêm loại obstacle | DataTable theme → [add-new-content.md](/v1/guides/add-new-content/) |
| Đổi mật độ / tốc độ obstacle | `ObstacleSettings` → [tuning-gameplay.md](/v1/guides/tuning-gameplay/) |
| Obstacle chạy zigzag / dừng / tăng tốc | Kế thừa `UStudentRushObstacleMotionPattern` (Blueprintable) |
| Obstacle nhiều ô, mỗi ô một luật khác | Dùng `VerdictMask` thay vì `Verdict` |
| Đổi tham số riêng cho đường vs sông | `UStudentRushObstacleSettings::GetBandTuning` |

### API hay dùng

| Hàm | Trả về |
|---|---|
| `QueryObstacleAt(Row, Lane)` | Obstacle phủ ô đó **lúc này**, kèm `Verdict` |
| `QueryObstacleAtTime(t, Row, Lane)` | Như trên, tại thời điểm `t` — dùng cho lag compensation |
| `QueryCarryAt(Row, Lane, Out)` | Có ván nào chở được ở ô đó không |
| `QueryCarryById(ObstacleId, Out)` | Ván có ID này đang ở đâu |
| `JudgePlayerAt(char, t)` | Phân xử một người chơi tại một mốc giờ |
| `PauseSimulation()` / `ResumeSimulation()` | Đóng băng obstacle (dùng lúc kết thúc trận) |

***

## Luật không được phá

### 1. Car không được giữ state thay đổi theo frame

*Phá thì sao?* Mất tua ngược ⇒ mất bù trễ mạng ⇒ người chơi ping cao chết oan liên tục. Và
server/client sẽ trôi lệch dần.

### 2. Mọi query phải đi qua `EnsureScheduleFor(Now)`

*Phá thì sao?* Band rỗng bị hiểu thành sông trống ⇒ người chơi đang đứng vững trên ván bỗng chết đuối.

### 3. `StudentRushResolveLanding` là nơi duy nhất quyết định sống chết

*Phá thì sao?* Hai bộ luật va chạm ở hai phía. Chúng sẽ lệch, và bug sẽ trông như "thỉnh thoảng
chết vô lý".

### 4. `TypeId` lấy từ bảng canonical, không phải index trong theme

*Phá thì sao?* Trong khoảnh khắc chuyển theme, server và client hiểu nhầm loại obstacle. Xem
[theme-decorator.md](/v1/systems/theme-decorator/).

### 5. Điểm đáp gọi thẳng `JudgePlayerAt`, không đợi Tick

*Phá thì sao?* Cái chết bị bỏ sót một tick, đủ để người chơi nhảy tiếp từ ô lẽ ra đã chết.

### 6. Không spawn Actor cho logic

Actor chỉ ở tầng hình ảnh, lấy từ `UStudentRushActorPoolSubsystem`, chỉ ở phía có màn hình.

***

## Khi hỏng thì tra ở đây

| Triệu chứng | Nguyên nhân | Cách kiểm tra |
|---|---|---|
| Chết đuối giữa sông đang có ván | Band chưa được `EnsureEvaluated` tại mốc query | Rà lại mọi đường query xem có qua `EnsureScheduleFor` không |
| Người chơi trôi lơ lửng cạnh ván | Seat trỏ tới `ObstacleId` không còn tồn tại (đã trôi ra khỏi màn hình) | `studentrush.DumpObstacles` |
| Ván biến mất giữa hai lần hỏi | Cơ chế chống tính-lại ở `EnsureEvaluatedFor` bị gỡ | Đọc lại comment ở `EnsureEvaluatedFor` |
| Obstacle khác nhau giữa hai máy | Khác `ObstacleSettings`/`DifficultySettings`, hoặc bảng canonical lệch | So ini hai bên; xem log `ValidateCanonicalGameplayConsistency` |
| Chết ngay khi vừa đáp lên ván an toàn | Điểm đáp không gọi `JudgePlayerAt` mà đợi Tick | — |
| Sau khi chơi lại, đứng giữa nước không chết | Simulation còn bị pause từ trận trước | `AStudentRushRulerGas_Endless::OnMatchStart` phải gọi `ResumeSimulation()` |

### Công cụ

```bash
studentrush.DumpObstacles
```

Đổ toàn bộ lịch band đang hoạt động ra log — xem được từng Car: ID, thời điểm spawn, hướng, tốc độ.

```bash
studentrush.DebugObstacles 1
studentrush.DebugObstacleMark 1
```

***

## Tra nhanh: `FStudentRushScheduledCar`

Toàn bộ những gì cần để tính vị trí ở **bất kỳ** thời điểm nào:

| Trường | Ý nghĩa |
|---|---|
| `ObstacleId` | `BandRow * 100 + SlotIndex % 100` |
| `SpawnTime`, `SpawnRow`, `SpawnLane` | Xuất phát ở đâu, lúc nào |
| `Direction` | `+1` hoặc `-1` |
| `StepDuration` | Giây cho mỗi ô |
| `LifetimeSteps` | Sống mấy bước rồi biến mất |
| `Axis` | `Axis_Lane` (ngang) / `Axis_Row` (dọc) |
| `Footprint` | Chiếm mấy ô, dạng `(Row, Lane)` |
| `Verdict`, `VerdictMask` | Đứng lên thì sao |
| `MotionPatternClass` | Đường cong giữa hai ô |

Hàm tiện ích: `IsLiveAt(t)`, `GetDespawnTime()`.
