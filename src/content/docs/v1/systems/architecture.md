---
title: Bản đồ hệ thống
description: "Bản đồ hệ thống: nhánh code đang dùng và code cũ, ai gọi ai, dữ
  liệu nào thật sự đi qua dây mạng."
slug: v1/systems/architecture
---

Owner: — · Kiểm chứng lần cuối: 2026-08-19

## Trang này nói về cái gì

Dự án có những hệ thống nào, chúng nằm ở đâu trong thư mục, ai nói chuyện với ai, và — quan trọng
nhất cho người mới — **file nào còn dùng, file nào đã bỏ**. Repo này có 4 thế hệ code nằm cạnh
nhau; đọc nhầm nhánh là mất một ngày.

## Trước khi đọc

* [Game này là gì](/v1/game-la-gi/)
* [Từ điển](/v1/glossary/)
* Nếu chưa quen Unreal: [Unreal primer](/v1/guides/unreal-primer/)

## Mục lục

1. [Phân biệt Code đang sử dụng và Code cũ](#đọc-cái-này-trước-tiên-phân-biệt-code-đang-sử-dụng-và-code-cũ)
2. [Ví dụ: một trận đấu khởi động](#hiểu-bằng-một-ví-dụ-một-trận-đấu-khởi-động)
3. [Sơ đồ hệ thống tổng thể](#sơ-đồ-hệ-thống)
4. [Server làm gì, client làm gì](#server-làm-gì-client-làm-gì)
5. [Thứ thật sự đi qua dây mạng](#thứ-thật-sự-đi-qua-dây-mạng)
6. [Luật không được phá](#luật-không-được-phá)
7. [Khi hỏng thì tra ở đây (Troubleshooting)](#khi-hỏng-thì-tra-ở-đây)
8. [Tra nhanh: thư mục nào làm gì](#tra-nhanh-thư-mục-nào-làm-gì)

***

## Đọc cái này trước tiên: Phân biệt Code đang sử dụng và Code cũ

Nếu bạn chỉ đọc một mục trong trang này, đọc mục này.

Dự án đã đi qua nhiều lần nâng cấp kiến trúc, và **code cũ (legacy) vẫn còn lưu lại trong repo**. Chúng biên dịch được,
chúng nhìn hợp lý, nhưng **không còn được gọi hay sử dụng trong luồng game hiện tại**.

### Code đang sử dụng — nhánh GAS

```
Source/StudentRush/
   Core/                    (trừ StudentRushCharacterV2, StudentRushPlayerController)
   CharacterGas/
   StudentRushAbilitySystem/
   Input/
   Net/
   SaveSystem/
   UI/
   Gameplay/Grid/
   Gameplay/Obstacle/
   Gameplay/Border/
   Gameplay/Decorator/
   Gameplay/Core/
   Gameplay/Ruler/
   Gameplay/Match/
   Gameplay/StudentRushGameModeGas.*
   Gameplay/StudentRushGameStateGas.*
   BackendSubsystem/Online/   <-- đang chạy, nhưng CHƯA có trang tài liệu
```

> **Lỗ hổng đã biết**: `BackendSubsystem/Online/` chứa `UStudentRushNakamaSubsystem` và
> `UNakamaServiceSubsystem`. `UStudentRushGameInstance` đăng ký `OnNakamaAuthSuccess` và
> `OnNakamaAuthFailure` ngay lúc khởi động, nên đây là code đang chạy thật — nhưng
> **không trang nào trong bộ tài liệu này mô tả nó**. Nó có mặt trong
> [sơ đồ C4](/v1/architecture/) để sơ đồ khớp với code; phần chữ thì vẫn còn thiếu.

### Code cũ (Legacy) — không sửa, không tham khảo, không copy pattern

| Thư mục / file | Nó từng là gì |
|---|---|
| `Legacy/` (toàn bộ) | Thế hệ 1. `AStrip`, `AVehicle`, `ARoadGenerator`, `AStandardCharacter`... Obstacle là Actor, map là Actor. |
| `V2/` (toàn bộ) | Thế hệ 2, dựng trên `NetSimple` |
| `NetSimple/` | Netcode đơn giản của thế hệ 2. Chỉ `V2/` dùng. |
| `StepLock/` | Netcode **lockstep** tất định 30Hz + số học fixed-point. **Không phải netcode hiện tại.** Chỉ `Legacy/`, `V2/`, `Config/` dùng. |
| `Config/` | `UStudentRushConfigSubsystem`, `UStudentRushGameConfigAsset`, `UStudentRushSettings`, `UStudentRushHazardDataAsset`. Hệ thống config cũ, không ai gọi ngoài chính nó. |
| `Core/StudentRushCharacterV2.*` | Chỉ `Core/StudentRushPlayerController` cũ dùng |
| `Core/StudentRushPlayerController.*` | **Khác** `StudentRushPlayerControllerGas`. Chỉ legacy dùng. |
| `Gameplay/StudentRushObstacle.*`, `StudentRushStrip.*`, `StudentRushRulerSubsystem.*` | Bản không-GAS của các hệ thống cũ |

> **Cạm bẫy hay gặp nhất**: có **hai** class tên gần giống nhau —
> `AStudentRushPlayerController` (code cũ) và `AStudentRushPlayerControllerGas` (đang sử dụng).
> Cứ thấy hậu tố `Gas` là bản đang dùng.

***

## Hiểu bằng một ví dụ: một trận đấu khởi động

Theo dõi thứ tự này là hiểu được hệ thống nào phụ thuộc hệ thống nào.

```mermaid
flowchart TD
    L["1 · Level Lv_Gas mở ra"] --> I["2 · GameModeGas::InitGame<br/>đọc bảng luật theo map, chọn Ruler sẽ dùng"]
    I --> B["3 · GameModeGas::BeginPlay"]

    B --> R["SpawnRuler()<br/>tạo AStudentRushRulerGas_Endless<br/>đăng ký vào RulerSubsystemGas"]
    B --> M["GridSubsystem::InitializeMap()<br/>chọn seed → sinh các hàng đầu tiên"]
    M --> E["bắn tin OnRowsGenerated"]
    E --> O["ObstacleSubsystem<br/>lập lịch obstacle"]
    E --> V["GridVisualizer<br/>dựng hình ảnh ô"]

    B --> P["4 · Mỗi người chơi kết nối<br/>PlayerControllerGas::BeginPlay"]
    P --> P1["• đăng ký vào GridSubsystem — để server biết stream vùng nào<br/>• tạo GridStreamComponent<br/>• gắn Enhanced Input<br/>• tạo AStudentRushHUD"]

    P1 --> S["5 · Tất cả bấm Ready<br/>GameMode → Countdown → Playing"]
    S --> W["BorderSubsystem::StartBorder()"]
```

***

## Vì sao kiến trúc lại thế này

Ba ràng buộc quyết định gần như mọi thứ:

**Ràng buộc 1 — mobile, băng thông hẹp.** Không thể replicate hàng chục obstacle và hàng trăm ô
bản đồ.

**Ràng buộc 2 — multiplayer server-authoritative.** Client không được tự quyết sống chết.

**Ràng buộc 3 — phải bù trễ mạng.** Người chơi ping 200ms vẫn phải thấy nhân vật nhảy ngay, và
không được chết oan.

Ba ràng buộc này dẫn tới **một** ý tưởng trung tâm:

> ### Thế giới là một hàm thuần của `(seed, thời gian)`
>
> Không phải một tập state được cập nhật mỗi frame.

Hệ quả trực tiếp:

| Vì thế giới là hàm... | ...nên |
|---|---|
| ...cho cùng seed thì mọi máy dựng ra cùng thế giới | Không cần replicate nội dung, chỉ cần seed |
| ...hỏi ở thời điểm nào cũng được, kể cả quá khứ | Server tua ngược được để bù trễ mạng |
| ...không có state để trôi lệch | Server và client tự nhiên đồng bộ |

Chi tiết: [ADR-0004](/v1/decisions/0004-obstacle-la-ham-thuan-cua-thoi-gian/) và
[ADR-0005](/v1/decisions/0005-replicate-chunk-seed-thay-vi-o-luoi/).

***

## Cách nó hoạt động

### Sơ đồ hệ thống

Sơ đồ dưới đây là bản phẳng, đọc nhanh. Muốn xem cùng kiến trúc này ở ba mức phóng
C4 — bối cảnh, container, component — và bấm thẳng từ sơ đồ sang trang của từng hệ
thống, vào [Kiến trúc C4](/v1/architecture/).

Có **hai loại mũi tên**, và chúng chạy ngược chiều nhau:

* **Nét liền = phụ thuộc.** A gọi `GetSubsystem<B>()` rồi gọi hàm của B. A cần B mới chạy được.
* **Nét đứt = sự kiện.** A `Broadcast` một delegate, B tự đăng ký nhận. **A không biết B là ai.**

```mermaid
graph TD
    GameMode["GameModeGas<br/>(4 phase)"]
    Ruler["RulerSubsystemGas<br/>(luật chế độ chơi)"]

    Grid["GridSubsystem<br/>(sinh map từ seed)"]
    Obs["ObstacleSubsystem<br/>(lập lịch + phân xử)"]
    Border["BorderSubsystem<br/>(tường biên)"]
    Diff["DifficultySubsystem<br/>(độ khó theo tiến độ)"]
    Deco["DecoratorSubsystem<br/>(theme, TypeId)"]
    Net["NetSubsystem<br/>(đồng hồ chuẩn)"]

    Input["InputBufferSubsystem"]
    PC["PlayerControllerGas"]
    Move["GridMovementComponent<br/>(dự đoán / hoà giải)"]
    Landing["StudentRushResolveLanding()<br/>hàm phân xử sống chết"]

    GameMode --> Ruler
    GameMode --> Grid
    GameMode --> Obs
    GameMode --> Border
    GameMode --> Deco
    GameMode --> Net
    Ruler --> Border
    Ruler --> Obs

    Grid -->|GetTrimRow| Border
    Obs --> Grid
    Obs --> Diff
    Obs --> Deco
    Obs --> Net
    Border --> Diff
    Border --> Net

    PC --> Input
    PC --> Net
    PC --> Grid
    Move --> Grid
    Move --> Obs
    Move --> Net
    Move --> Landing
    Obs --> Landing

    Grid -.->|OnRowsGenerated<br/>OnRowsTrimmed| Obs
    Deco -.->|OnThemeChanged| Obs
    Obs -.->|OnObstacleHitPlayer| GameMode
    Border -.->|OnBorderCaughtPlayer| GameMode
```

Bốn điều dễ hiểu nhầm, đều đã đối chiếu với code:

* **`NetSubsystem` không nối tới `GridSubsystem`.** Sinh bản đồ là hàm thuần của
  `(seed, row)` — không có tham số thời gian nên không cần đồng hồ. Chỉ những hệ thống
  *có* trục thời gian mới đọc `Now()`: Obstacle, Border, GridMovementComponent,
  GA\_GridMove, GameMode, GameState và các visualizer.
* **`GridSubsystem` phụ thuộc `BorderSubsystem`**, không phải ngược lại — nó hỏi
  `GetTrimRow()` để biết cắt bỏ phần bản đồ nào phía sau.
* **Obstacle và Border báo cái chết lên GameMode bằng sự kiện, không bằng lời gọi.**
  Chúng không hề `GetSubsystem<GameMode>`; GameMode mới là bên đăng ký
  `OnObstacleHitPlayer` và `OnBorderCaughtPlayer` lúc `BeginPlay`. Vì thế hai mũi tên
  này đi **ngược** chiều với các mũi tên phụ thuộc bên cạnh — và đó chính là điều làm
  cho hai subsystem đó tái sử dụng được ở chế độ chơi khác.
* **Vẽ thiếu nhánh nét đứt là lỗi hay gặp nhất.** Grep `GetSubsystem<` sẽ không thấy
  chúng. Muốn tìm cho đủ thì phải grep cả `Broadcast` và `AddUObject`/`AddDynamic`.

### Server làm gì, client làm gì

| Việc | Server | Client |
|---|---|---|
| Sinh nội dung bản đồ | Sinh và giữ bản chính | **Sinh lại y hệt** từ chunk seed |
| Lập lịch obstacle | Có | Có — cùng code, cùng seed |
| Quyết định sống/chết | **Chỉ server** | Không |
| Vị trí nhân vật của bạn | Chốt | Dự đoán trước, hoà giải sau |
| Vị trí nhân vật người khác | Chốt | Nội suy có độ trễ |
| Border | Chạy và gửi trạng thái | Tính lại từ trạng thái đó |

### Thứ thật sự đi qua dây mạng

Danh sách này **ngắn có chủ ý**. Nếu bạn định thêm gì vào đây, hãy dừng lại và đọc
[ADR-0005](/v1/decisions/0005-replicate-chunk-seed-thay-vi-o-luoi/) trước.

| Dữ liệu | Nằm ở đâu | Bao nhiêu |
|---|---|---|
| `FStudentRushChunkSeedEntry[]` | `UStudentRushGridStreamComponent` (mỗi PlayerController) | vài chục số nguyên |
| `FStudentRushNetState` | `UStudentRushGridMovementComponent` (mỗi nhân vật) | một khối, khi có nước đi |
| Trạng thái border, phase trận, theme | `AStudentRushGameStateGas` | khi đổi |
| Điểm, còn sống, sẵn sàng | `AStudentRushPlayerStateGas` | khi đổi |
| `SkinId` | `ACharacterGas` | khi đổi skin |
| RPC nước đi + đồng bộ đồng hồ | `GridMovementComponent`, `PlayerControllerGas` | mỗi nước đi |

**Không** có: nội dung ô lưới, vị trí obstacle, quỹ đạo ván trôi.

***

## Bạn sẽ đụng vào đây khi

| Muốn làm gì | Bắt đầu từ đâu |
|---|---|
| Thêm loại obstacle | DataTable theme → [add-new-content.md](/v1/guides/add-new-content/) |
| Thêm quỹ đạo obstacle | Kế thừa `UStudentRushObstacleMotionPattern` |
| Thêm chế độ chơi | Kế thừa `AStudentRushRulerGas` → [match-flow.md](/v1/systems/match-flow/) |
| Thêm nước đi mới | Kế thừa `UStudentRushGA_GridMove` + thêm `EStudentRushMoveKind` |
| Đổi hình dạng lưới | Kế thừa `UStudentRushGridShapePattern` |
| Thêm tool debug | `FStudentRushDevToolRegistry::Get().Register()` trong `FStudentRushEditorModule::StartupModule` |
| Nối backend cho dữ liệu người chơi | Chỉ sửa `UStudentRushPlayerDataSubsystem` → [save-data.md](/v1/systems/save-data/) |

***

## Luật không được phá

### 1. Chỉ một cửa để đọc giờ

```cpp
float Now = GetWorld()->GetSubsystem<UStudentRushNetSubsystem>()->Now();
```

**Đừng** gọi `GetServerWorldTimeSeconds()` hay `GetTimeSeconds()` trực tiếp.

*Phá luật này thì sao?* Hệ thống của bạn chạy một đồng hồ, obstacle chạy đồng hồ khác. Trên client
`Now()` đã được hiệu chỉnh và làm mượt, còn `GetServerWorldTimeSeconds()` thì nhảy bậc mỗi lần
đồng bộ. Kết quả: hai hệ thống bất đồng về "bây giờ là mấy giờ", và bạn được một bug cực khó tìm.

### 2. Chỉ một nơi quyết định sống chết

```cpp
FStudentRushLanding Landing = StudentRushResolveLanding(ObstacleQuery, Occupancy);
```

*Phá luật này thì sao?* Server và client sẽ có hai bộ luật va chạm. Chúng sẽ lệch nhau, và bạn sẽ
thấy "chết oan" mà không tìm được nguyên nhân.

### 3. Không replicate nội dung thế giới

Thêm một `UPROPERTY(Replicated)` chứa mảng ô hay vị trí obstacle là phá kiến trúc.

*Phá luật này thì sao?* Băng thông vỡ trên mobile, và bạn tạo ra **hai nguồn sự thật** cho cùng
một thứ — bản replicate và bản tự sinh — chúng chắc chắn sẽ lệch nhau.

### 4. Obstacle không được giữ state thay đổi theo frame

*Phá luật này thì sao?* Mất khả năng tua ngược ⇒ mất bù trễ mạng ⇒ người chơi ping cao chết oan
liên tục.

### 5. Client không phân xử sống chết

Client dự đoán để hiển thị. Server chốt.

***

## Khi hỏng thì tra ở đây

| Triệu chứng | Nguyên nhân hay gặp | Đọc thêm |
|---|---|---|
| Client và server thấy bản đồ khác nhau | Hai máy có `GridSettings` khác nhau, hoặc chunk seed chưa tới | [grid-map.md](/v1/systems/grid-map/) |
| Người chơi chết oan trên ván | Lịch obstacle chưa được tính tại mốc query | [obstacle.md](/v1/systems/obstacle/) |
| Nhân vật giật về sau khi nhảy | Hoà giải ra ô khác dự đoán | [movement-net.md](/v1/systems/movement-net/) |
| Nhân vật người khác giật/trôi | Vấn đề jitter buffer hoặc mất gói | [network.md](/v1/systems/network/) |
| Trận không bao giờ kết thúc | Không có Ruler | [match-flow.md](/v1/systems/match-flow/) |
| Sửa code xong không thấy đổi gì | Đang sửa nhầm file trong nhánh code cũ | Bảng ở đầu trang này |

***

## Tra nhanh: thư mục nào làm gì

| Thư mục | Trách nhiệm | Trang chi tiết |
|---|---|---|
| `Core/` | GameInstance, PlayerController, PlayerState | [match-flow.md](/v1/systems/match-flow/) |
| `CharacterGas/` | Pawn người chơi + di chuyển/đồng bộ mạng | [movement-net.md](/v1/systems/movement-net/) |
| `Input/` | Vuốt → hàng đợi → ability | [input.md](/v1/systems/input/) |
| `Net/` | Đồng hồ mạng, kiểu dữ liệu replicate, công tắc | [network.md](/v1/systems/network/) |
| `Gameplay/Grid/` | Sinh bản đồ, streaming, hình ảnh ô | [grid-map.md](/v1/systems/grid-map/) |
| `Gameplay/Obstacle/` | Lịch obstacle, toán, pool actor | [obstacle.md](/v1/systems/obstacle/) |
| `Gameplay/Border/` | Tường biên | [border.md](/v1/systems/border/) |
| `Gameplay/Decorator/` | Theme, skin | [theme-decorator.md](/v1/systems/theme-decorator/) |
| `Gameplay/Core/` | Đường cong độ khó | [reference/settings.md](/v1/reference/settings/) |
| `Gameplay/Ruler/` | Luật trận đấu | [match-flow.md](/v1/systems/match-flow/) |
| `SaveSystem/` | Save có version + migration | [save-data.md](/v1/systems/save-data/) |
| `UI/` | Slate HUD + ViewModel | [match-flow.md](/v1/systems/match-flow/) |
| `../StudentRushEditor/` | Panel DevTools trong editor | [debugging.md](/v1/guides/debugging/) |
