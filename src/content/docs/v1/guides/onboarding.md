---
title: Onboarding — từ máy trắng tới chạy được multiplayer
description: Từ máy trắng tới lúc chạy được PIE multiplayer.
slug: v1/guides/onboarding
---

Owner: — · Kiểm chứng lần cuối: 2026-08-19

Trang này là checklist. Làm theo thứ tự, mất khoảng nửa buổi.

***

## Bước 0 — Cài đặt

| Thứ | Phiên bản dùng trong dự án | Ghi chú |
|---|---|---|
| Unreal Engine | **5.6.1, build từ source** | Đường dẫn trên máy dev: `D:\UE5.6.1_Git\UnrealEngine` |
| Visual Studio | 2022, workload "Game development with C++" | |
| Android SDK | `%LOCALAPPDATA%\Android\Sdk` | `MinSDKVersion = 26`, `TargetSDKVersion = 35` |
| Android NDK | `27.2.12479018` | |
| JDK | 17 | |

> `EngineAssociation` trong `StudentRush.uproject` là một GUID, nghĩa là engine **source build** đã
> đăng ký trên máy — không phải bản tải từ Launcher. Bạn cần dựng engine trước khi mở project.
>
> Thông tin phiên bản ở trên lấy từ đường dẫn trong `LaunchEditor_Android.bat`. Nếu team đã nâng
> cấp, hỏi lại trước khi cài.

***

## Bước 1 — Lấy code và build

1. Mở **P4V**, kết nối tới Perforce Server của dự án.
2. Tạo/chọn **Workspace** trỏ tới `D:/Workspace_StudentRush/StudentRush`.
3. Chuột phải vào Depot folder dự án ▸ **Get Latest Revision** (Sync).
4. Chuột phải `StudentRush.uproject` ▸ **Generate Visual Studio project files**.
5. Mở `StudentRush.sln`.
6. Build cấu hình **Development Editor**, target **StudentRushEditor**.

***

## Bước 2 — Mở editor

Dùng **`LaunchEditor_Android.bat`**, đừng double-click file `.uproject`.

Lý do: Turnkey (hệ thống quản lý SDK của Unreal) chỉ đọc `NDKROOT` từ **biến môi trường**, không
đọc từ Project Settings. File `.bat` set sẵn `ANDROID_HOME`, `NDKROOT`, `JAVA_HOME` rồi mới mở
editor. Mở kiểu thường thì Android toolchain không được nhận.

### Bẫy đã biết: lỗi "SDK Not Setup" trên UE 5.6.1

Engine trên máy dev đã được **vá tay một dòng** để Android SDK được nhận đúng. Nếu bạn dựng engine
mới hoặc sync/get latest lại source engine, lỗi `SDK Not Setup` sẽ quay lại.

**Hỏi team về bản vá này trước khi tự đi sửa** — nó nằm ở phía engine, không phải phía project.

***

## Bước 3 — Chạy thử một mình

Map và GameMode được cấu hình sẵn trong `Config/DefaultEngine.ini`:

```
EditorStartupMap      /Game/Maps/Lv_Gas
GameDefaultMap        /Game/Maps/Lv_Gas
ServerDefaultMap      /Game/Maps/Lv_Gas
GlobalDefaultGameMode /Game/Blueprints/Gas/BP_StudentRushGameModeGas
GameInstanceClass     UStudentRushGameInstance
```

`Lv_Gas` là map duy nhất cần cho gameplay. Các map khác trong `Content/Maps` là thử nghiệm.

Bấm **Play**. Bạn sẽ thấy màn hình Start — bấm vào đó, đếm ngược 3 giây, rồi chơi được.

***

## Bước 4 — Chạy multiplayer (quan trọng)

1. Toolbar ▸ mũi tên cạnh nút **Play** ▸ **Number of Players** = **2**
2. **Net Mode** = *Play As Listen Server*
3. Play

Trong game: **cả hai** cửa sổ phải bấm Start thì đếm ngược mới chạy. Đây là luật của
`TryStartCountdown` — xem [match-flow.md](/v1/systems/match-flow/).

> **Luôn test ở chế độ này.** Rất nhiều bug chỉ lộ ra khi có client-server để lệch nhau; standalone
> không phát hiện được.

***

## Bước 5 — Làm quen DevTools

**Window ▸ Developer Tools ▸ StudentRush DevTools**

| Tool | Dùng để |
|---|---|
| **Save System** | Xem, sửa, forge file save ở version cũ, phá file để test migration |
| **Debug Toggles** | Bật/tắt cvar debug và chạy console command bằng GUI |
| **Net Debug** | Xem netclock, jitter buffer, rewind của **mọi instance PIE** cùng lúc |

Thêm tool mới: gọi `FStudentRushDevToolRegistry::Get().Register()` trong
`FStudentRushEditorModule::StartupModule`
([StudentRushEditorModule.cpp](../../Source/StudentRushEditor/Private/StudentRushEditorModule.cpp)).

***

## Bước 6 — Đọc tài liệu theo đúng thứ tự

Đừng đọc code theo thư mục. Đọc theo **một nước đi**.

| # | Việc | Thời gian |
|---|---|---|
| 1 | [Game này là gì](/v1/game-la-gi/) | 10 phút |
| 2 | [Từ điển](/v1/glossary/) | 10 phút |
| 3 | [Theo dấu một nước đi](/v1/guides/walkthrough-mot-nuoc-di/) | 20 phút — **trang quan trọng nhất** |
| 4 | [Bản đồ hệ thống](/v1/systems/architecture/) | 15 phút, đặc biệt là bảng phân biệt "code đang sử dụng và code cũ" |

Nếu bạn chưa quen các khái niệm trong Unreal Engine, hãy đọc [Khái niệm Unreal cho người mới (Unreal Primer)](/v1/guides/unreal-primer/) vào giữa bước 2 và 3.

Sau đó, đọc code theo chuỗi này (mở song song với `walkthrough`):

```
AStudentRushPlayerControllerGas::HandleTouch      input vào từ đâu
ACharacterGas::ConsumeInput                       biến thành payload + ability
UStudentRushGA_GridMove::ActivateAbility          hai nhánh client/server
UStudentRushGridMovementComponent::OnRepAsOwner   hoà giải
UStudentRushObstacleSubsystem::JudgePlayerAt      sống hay chết
```

***

## Bước 7 — Ba điều phải biết trước khi sửa bất cứ gì

### 1. Repo có 4 thế hệ code nằm cạnh nhau

`Legacy/`, `V2/`, `NetSimple/`, `StepLock/`, `Config/` — **tất cả là code cũ (không dùng)**. Chúng biên dịch được,
chúng trông hợp lý, nhưng không có gì gọi tới chúng.

Cạm bẫy hay gặp nhất: có **hai** class tên gần giống nhau — `AStudentRushPlayerController` (code cũ)
và `AStudentRushPlayerControllerGas` (đang sử dụng). Cứ thấy hậu tố `Gas` là bản đang dùng.

Bảng đầy đủ: [architecture.md](/v1/systems/architecture/).

### 2. Cấu hình mạng đang bật

`Config/DefaultGame.ini`:

```ini
[/Script/StudentRush.StudentRushNetSettings]
bNetClock=True
bJitterBuffer=True
bRewind=True
```

Ba cờ này là **công tắc A/B của dự án**, không phải debug flag — chúng đổi hành vi game. Nếu ai đó
tắt một cái để thử nghiệm, hành vi netcode sẽ khác hẳn. **Kiểm tra chúng trước khi báo bug netcode.**

Mỗi cơ chế làm gì, tắt đi thì hỏng ở đâu: [network.md](/v1/systems/network/).
Vì sao chúng lại là công tắc: [ADR-0006](/v1/decisions/0006-ba-co-che-mang-la-cong-tac-bat-tat-duoc/).

### 3. Bản đồ mỗi trận một khác

```ini
[/Script/StudentRush.StudentRushGridSettings]
MapSeed=-1
```

`MapSeed <= 0` ⇒ seed ngẫu nhiên mỗi trận. Muốn tái hiện một bug, **đặt `MapSeed` thành một số
dương** rồi mới thử lại.

***

## Bước 8 — Build

Dự án có ba target:

| Target | Dùng khi |
|---|---|
| `StudentRush` | Game (client + server trong một) |
| `StudentRushClient` | Build client riêng |
| `StudentRushServer` | Dedicated server |

Packaging Android: thư mục `Build/Android_ASTC`, ChunkDownloader deployment `StudentRushLive`
(mục `[ChunkDownloaderPrototype]` trong `DefaultGame.ini`).

***

## Checklist trước khi Submit (Changelist)

* \[ ] Đổi hành vi hệ thống ⇒ sửa `docs/systems/<hệ thống>.md` **trong cùng changelist (CL)**
* \[ ] Thêm/đổi tham số ⇒ sửa `docs/reference/settings.md`
* \[ ] Chốt một lựa chọn kiến trúc ⇒ thêm ADR mới trong `docs/decisions/` (**không sửa ADR cũ**)
* \[ ] Test **listen server 2 người**, không chỉ standalone
* \[ ] Có động vào movement/netcode ⇒ bật `studentrush.NetLog 1` và đối chiếu log **cả hai phía**
* \[ ] Có động vào sinh map ⇒ đặt `MapSeed` số dương và xác nhận server/client ra cùng bản đồ
* \[ ] Sửa `DefaultGame.ini` ⇒ checkout file và ghi rõ trong Changelist description: giá trị cũ → mới, và **vì sao**

***

## Khi bí

| Vấn đề | Xem |
|---|---|
| Không biết một từ nghĩa là gì | [GLOSSARY.md](/v1/glossary/) |
| Không biết một tham số làm gì | [reference/settings.md](/v1/reference/settings/) |
| Có bug, không biết bắt đầu từ đâu | [debugging.md](/v1/guides/debugging/) |
| Không hiểu vì sao code lại làm thế | [ADR](/v1/#vì-sao-code-lại-làm-thế-này--các-quyết-định-kiến-trúc-adr) |
