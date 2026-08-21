# Vòng đời trận đấu

Owner: — · Kiểm chứng lần cuối: 2026-08-19

## Trang này nói về cái gì

Một trận đấu bắt đầu, chạy và kết thúc như thế nào. Ai quyết định luật. Điểm được tính ở đâu.
UI lấy dữ liệu từ đâu.

Code: [StudentRushGameModeGas](../../Source/StudentRush/Public/Gameplay/StudentRushGameModeGas.h) ·
[StudentRushGameStateGas](../../Source/StudentRush/Public/Gameplay/StudentRushGameStateGas.h) ·
[Gameplay/Ruler/](../../Source/StudentRush/Public/Gameplay/Ruler/)

## Trước khi đọc

[Game này là gì](../00-game-la-gi.md) — mục "Một trận diễn ra thế nào".

## Mục lục

1. [Ví dụ: Chuỗi sự kiện một trận đấu](#hiểu-bằng-một-ví-dụ)
2. [Vì sao làm thế này: tách Ruler khỏi GameMode](#vì-sao-làm-thế-này-tách-ruler-khỏi-gamemode)
3. [Cách nó hoạt động (4 Phase, Ready, Countdown, Winner)](#cách-nó-hoạt-động)
4. [Dữ liệu trận đấu replicate những gì](#dữ-liệu-trận-đấu-replicate-những-gì)
5. [UI hiển thị từ đâu (Slate UI & ViewModel)](#ui-hiển-thị-từ-đâu)
6. [Bạn sẽ đụng vào đây khi](#bạn-sẽ-đụng-vào-đây-khi)
7. [Luật không được phá](#luật-không-được-phá)
8. [Khi hỏng thì tra ở đây (Troubleshooting)](#khi-hỏng-thì-tra-ở-đây)
9. [Tra nhanh: các file](#tra-nhanh-các-file)

---

## Hiểu bằng một ví dụ

Bạn và một người bạn vào map. Đây là toàn bộ chuỗi sự kiện:

```
1. Ca hai vao map
      MatchPhase = WaitingToStart
      Man hinh hien SStudentRushStartScreen voi nut Start
      Input DI CHUYEN bi chan (chi nhan o phase Playing)

2. Ban bam Start
      RequestStartMatch() -> Server_RequestStartMatch (RPC)
      -> GameMode::NotifyPlayerReady(ban)
      -> PlayerState.bIsReady = true (replicate, UI cap nhat "1/2 san sang")
      -> GameMode::TryStartCountdown()
             dem: 2 nguoi choi, 1 san sang
             1 != 2  ->  CHUA bat dau

3. Ban cua ban bam Start
      -> TryStartCountdown(): 2 san sang / 2 nguoi  ->  BAT DAU

4. StartCountdown()
      Duration = Ruler->GetCountdownSeconds()   = 3.0
      GameState.CountdownEndServerTime = Now() + 3.0
      MatchPhase = Countdown       (replicate -> UI doi sang man dem nguoc)
      hen timer 3 giay

5. Timer no -> StartPlaying()
      MatchPhase = Playing
      Ruler->OnMatchStart()
            -> ObstacleSubsystem::ResumeSimulation()
            -> BorderSubsystem::StartBorder()
      Input bat dau duoc nhan

6. Ban cua ban dam vao xe
      ObstacleSubsystem ban OnObstacleHitPlayer
      -> GameMode::HandleObstacleHitPlayer
      -> Ruler->ShouldEliminateOnObstacleHit(...)?  co
      -> Ruler->EliminatePlayer(banCuaBan, Obstacle)
             PlayerState.bIsAlive = false
             PlayerState.DeathReason = Obstacle
             PlayerState.FinishPlacement = so nguoi con song luc do
             huy moi ability
             tat input cua ho
             Client_OnGameOver() -> may ho hien man ket qua
      -> GameMode::CheckMatchEnd()

7. CheckMatchEnd()
      Ruler->ShouldEndMatch()?
            Endless, 2 nguoi choi -> het khi con <= 1 nguoi song
            con 1 nguoi (ban) -> DUNG
      Ruler->ResolveResults()   -> ban duoc danh dau la nguoi thang
      MatchPhase = Ended
      Ruler->OnMatchEnd()
            -> ObstacleSubsystem::PauseSimulation()
            -> BorderSubsystem::StopBorder()
      OnGameOver.Broadcast()
```

> **Chi tiết dễ bỏ sót ở bước 6**: trận **không** dừng ngay khi có người chết. Người chết bị *loại*,
> trận chạy tiếp. Chính việc bị loại (đặt `bIsAlive = false`) là thứ khiến hệ thống obstacle ngừng
> phân xử xác chết — nếu không, xác còn Seat sẽ tiếp tục trôi trên ván.

---

## Vì sao tách GameMode và Ruler

### Vấn đề

Game sẽ có nhiều chế độ chơi: Sinh Tồn, đua tới đích, tính giờ... Mỗi chế độ có luật riêng về việc
khi nào bắt đầu, ai bị loại, khi nào kết thúc.

Nhét hết vào GameMode ⇒ GameMode phình ra thành một đống `if (Mode == X)`.

### Giải pháp

| Ai | Lo việc gì |
|---|---|
| **GameMode** | Hạ tầng: spawn, đếm người, chạy timer đếm ngược, hỏi Ruler |
| **Ruler** | Luật: được bắt đầu chưa, có loại người này không, hết trận chưa, xếp hạng thế nào |

Thêm chế độ mới = viết một class Ruler mới. **Không đụng vào GameMode.**

`AStudentRushRulerGas` là Actor `Abstract, Blueprintable` — có thể làm bằng C++ hoặc Blueprint.

---

## Cách nó hoạt động

### Bốn phase

```mermaid
stateDiagram-v2
    [*] --> WaitingToStart
    WaitingToStart --> Countdown : Tất cả người chơi Ready
    Countdown --> Playing : Hết 3 giây đếm ngược
    Playing --> Ended : Còn <= 1 người sống (Endless)
    Ended --> [*]
```

```
WaitingToStart  -->  Countdown  -->  Playing  -->  Ended
```

| Phase | Ý nghĩa | Ai chuyển sang |
|---|---|---|
| `WaitingToStart` | Chờ mọi người bấm Ready | mặc định lúc vào map |
| `Countdown` | Đang đếm ngược, `CountdownEndServerTime` đã chốt | `GameMode::StartCountdown` |
| `Playing` | Input được nhận, obstacle chạy, border bò | `GameMode::StartPlaying` |
| `Ended` | Đã có kết quả | `GameMode::CheckMatchEnd` |

Phase nằm trên GameState và được replicate. **Chỉ server đổi được.**

Input di chuyển **chỉ được nhận ở `Playing`** — chặn tại `ACharacterGas::CanConsumeInput`
([CharacterGas.cpp:262](../../Source/StudentRush/Private/CharacterGas/CharacterGas.cpp:262)).

### Điều kiện bắt đầu — một chỗ dễ hiểu nhầm

```cpp
if (TotalPlayers > 0 && ReadyPlayers == TotalPlayers) StartCountdown();
```

Đếm bằng cách duyệt `PlayerControllerIterator`, tức là **mọi PlayerController trong world**.

> ⚠️ Đây là **TẤT CẢ phải sẵn sàng**, không phải "đủ `MinPlayersToStart` là chạy".
> `MinPlayersToStart` trên Ruler được `CanStartMatch()` dùng, nhưng `TryStartCountdown` **không**
> gọi tới nó. Nếu có một PlayerController chưa bấm Ready (kể cả spectator), trận sẽ không bao giờ
> bắt đầu.

### Luật của Endless

`AStudentRushRulerGas_Endless::ShouldEndMatch()`:

```
TotalPlayers = so nguoi luc tran bat dau

neu TotalPlayers < 2  (choi mot minh):
      het tran khi KHONG CON AI song

nguoc lai (nhieu nguoi):
      het tran khi con <= 1 nguoi song
```

`ResolveResults()` duyệt `PlayerArray`, ai còn sống thì `SetWinner()` và nhận `Client_OnGameOver()`.

### Các hook của Ruler

Kế thừa `AStudentRushRulerGas` và override những cái bạn cần:

| Hook | Gọi khi nào |
|---|---|
| `InitializeRuler()` | Ngay sau khi spawn |
| `OnMatchWaitingToStart()` / `OnMatchCountdownBegin()` / `OnMatchStart()` / `OnMatchEnd()` | Theo phase |
| `CanStartMatch()` | Kiểm tra đủ điều kiện bắt đầu |
| `ShouldEliminateOnObstacleHit(victim, verdict)` | Va obstacle — có loại không? |
| `ShouldEliminateOnBorderCaught(victim)` | Border bắt — có loại không? |
| `EliminatePlayer(victim, cause)` | Cách loại một người chơi |
| `ShouldEndMatch()` | Hết trận chưa? |
| `ResolveResults()` | Xếp hạng cuối trận |

Tham số chỉnh trong Blueprint: `DisplayName`, `MinPlayersToStart`, `CountdownSeconds` (mặc định 3.0).

### Ruler được chọn thế nào

```
GameMode::InitGame
   doc MapRulesDataTable, tim dong co MapLevel khop voi map hien tai
   -> co khop:    dung RulerClass cua dong do
   -> khong khop: dung DefaultRulerClass tren GameMode
GameMode::BeginPlay -> SpawnRuler() -> FinishRulerSetup()
   Ruler->SetAsActiveRuler()   dang ky vao UStudentRushRulerSubsystemGas
   Ruler->InitializeRuler()
```

Lấy Ruler ở nơi khác:

```cpp
AStudentRushRulerGas* Ruler = GetWorld()->GetSubsystem<UStudentRushRulerSubsystemGas>()->GetRuler();
```

---

## Dữ liệu người chơi

`AStudentRushPlayerStateGas` — mỗi người chơi một cái, replicate cho mọi máy:

| Trường | Ý nghĩa |
|---|---|
| `MaxRowReached` | **Điểm số.** Row xa nhất đã tới, tính từ `InitialRow` của chính họ |
| `bIsAlive` | Còn sống không |
| `DeathReason` | `Unknown` / `Obstacle` / `Border` / `Drown` |
| `FinishPlacement` | Hạng cuối trận |
| `bIsReady` | Đã bấm Start chưa |

Delegate cho UI: `OnScoreChanged`, `OnPlayerAliveStateChanged`, `OnReadyStateChanged`.

Cập nhật điểm: `NotifyReachedRow(Row)` được gọi khi người chơi tiến tới hàng mới.

---

## UI

Tầng UI viết bằng **Slate thuần** (C++), không phải UMG Blueprint widget:

```
AStudentRushHUD::BeginPlay
   -> tao UStudentRushScreenHost   (UUserWidget, nhung tu dung cay Slate)
        |
        +-- UStudentRushMatchViewModel     <- doc GameState + PlayerState
        |                                     lang nghe delegate
        |
        +-- theo phase, dung mot trong:
              SStudentRushStartScreen       (WaitingToStart)
              SStudentRushCountdownScreen   (Countdown)
              SStudentRushInGameHUD         (Playing)
              SStudentRushResultScreen      (Ended)
```

**ViewModel là ranh giới.** Widget không đọc thẳng GameState/PlayerState — nó hỏi ViewModel:

| API ViewModel | Trả về |
|---|---|
| `GetPhase()` | Phase hiện tại |
| `GetCountdownRemaining()` | Còn mấy giây |
| `GetScore()`, `GetBestRow()`, `IsNewRecord()` | Điểm |
| `IsLocalPlayerAlive()`, `IsLocalPlayerReady()` | Trạng thái người chơi cục bộ |
| `GetReadyCount(OutReady, OutTotal)` | "1/2 sẵn sàng" |
| `RequestStartMatch()`, `RequestRestartMatch()`, `RequestQuitMatch()` | Thao tác |

*Vì sao có lớp này?* Để đổi UI không phải đụng vào gameplay, và đổi gameplay không phải sửa từng
widget.

---

## Bạn sẽ đụng vào đây khi

| Muốn làm gì | Làm ở đâu |
|---|---|
| Thêm chế độ chơi | Kế thừa `AStudentRushRulerGas`, gán vào `MapRulesDataTable` hoặc `DefaultRulerClass` |
| Đổi thời gian đếm ngược | `CountdownSeconds` trên Blueprint của Ruler |
| Đổi điều kiện bắt đầu | Override `CanStartMatch()`, hoặc sửa `TryStartCountdown` nếu muốn đổi luật "tất cả phải ready" |
| Đổi cách tính điểm | `AStudentRushPlayerStateGas::NotifyReachedRow` |
| Thêm màn hình UI | Thêm widget Slate + nhánh trong `UStudentRushScreenHost::RebuildForPhase` |
| Thêm dữ liệu cho UI | Thêm getter vào `UStudentRushMatchViewModel`, đừng cho widget đọc thẳng GameState |

---

## Luật không được phá

### 1. Phase chỉ đổi trên server

*Phá thì sao?* Client và server bất đồng về trạng thái trận. Input bị nhận ở lúc không nên nhận.

### 2. Luật trận đấu nằm trong Ruler, không nằm trong GameMode

*Phá thì sao?* Thêm chế độ chơi thứ ba sẽ biến GameMode thành mớ `if` không bảo trì nổi.

### 3. Người chết phải bị đặt `bIsAlive = false`

*Phá thì sao?* Hệ thống obstacle dựa vào cờ này để xoá Seat. Không đặt ⇒ xác chết tiếp tục trôi
trên ván và tiếp tục bị phân xử.

### 4. Widget đọc dữ liệu qua ViewModel

*Phá thì sao?* Mỗi lần đổi cấu trúc GameState phải đi sửa từng widget.

---

## Khi hỏng thì tra ở đây

| Triệu chứng | Nguyên nhân | Cách kiểm tra |
|---|---|---|
| Trận không bao giờ kết thúc | Không có Ruler | Tìm log `CheckMatchEnd: khong co Ruler` (mức Error) |
| Bấm Ready mà không đếm ngược | Còn PlayerController chưa ready | `TryStartCountdown` đòi **tất cả** |
| Đếm ngược lệch giữa các máy | Đồng hồ mạng | `CountdownEndServerTime` chốt bằng `NetSubsystem::Now()`; kiểm tra `bNetClock` |
| Xác chết vẫn trôi trên ván | `bIsAlive` chưa đặt false | — |
| Chơi lại xong obstacle đứng im | `PauseSimulation` từ trận trước chưa được gỡ | `OnMatchStart` phải gọi `ResumeSimulation()` |
| Input không ăn | Chưa vào phase `Playing` | Kiểm tra `CanConsumeInput` |

---

## Tra nhanh

| Thứ | Ở đâu |
|---|---|
| Phase hiện tại | `AStudentRushGameStateGas::MatchPhase` |
| Thời điểm hết đếm ngược | `AStudentRushGameStateGas::CountdownEndServerTime` |
| Ruler đang hoạt động | `UStudentRushRulerSubsystemGas::GetRuler()` |
| Điểm của một người | `AStudentRushPlayerStateGas::MaxRowReached` |
| Trạng thái sống chết | `AStudentRushPlayerStateGas::bIsAlive` + `DeathReason` |
| Vị trí spawn | `AStudentRushGameModeGas::GetSpawnLaneForPlayer(index)` |
