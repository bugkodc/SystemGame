---
title: Save & dữ liệu người chơi
description: Kiến trúc save hai tầng, dual slot A/B chống mất điện và version migration.
slug: v1/systems/save-data
---

Owner: — · Kiểm chứng lần cuối: 2026-08-19

## Trang này nói về cái gì

Kỷ lục và skin của người chơi được lưu ở đâu, và làm sao để thêm dữ liệu mới mà **không xoá mất tiến
độ của người chơi cũ**.

Code: [SaveSystem/](../../Source/StudentRush/Public/SaveSystem/)

## Mục lục

1. [Ví dụ 1: Vì sao cần Version & Migration](#hiểu-bằng-một-ví-dụ-vì-sao-cần-version)
2. [Ví dụ 2: Vì sao cần Dual Slot A/B (Chống mất điện)](#ví-dụ-thứ-hai-vì-sao-ghi-hai-bản-ab)
3. [Kiến trúc hệ thống Save (2 tầng tách biệt)](#kiến-trúc-hệ-thống-save)
4. [Cách nó hoạt động (PlayerSave, SettingsSave, 5 bước thêm field)](#cách-nó-hoạt-động)
5. [Bạn sẽ đụng vào đây khi](#bạn-sẽ-đụng-vào-đây-khi)
6. [Luật không được phá](#luật-không-được-phá)
7. [Khi hỏng thì tra ở đây (Troubleshooting)](#khi-hỏng-thì-tra-ở-đây)
8. [Tra nhanh: các file](#tra-nhanh-các-file)

***

## Hiểu bằng một ví dụ: vì sao cần version

Bạn phát hành phiên bản 1.0. File save của người chơi chứa:

```
BestRow = 342
EquippedSkinId = "Skin_Ninja"
```

Phiên bản 1.1 bạn muốn thêm `TotalGamesPlayed`. Nếu **không** có hệ thống version:

Game 1.1 mở file save cũ, không tìm thấy `TotalGamesPlayed`. Tuỳ cách xử lý mà nó sẽ:

* crash, hoặc
* đọc ra rác, hoặc
* reset toàn bộ save

⇒ Người chơi **mất 342 điểm kỷ lục**.

Với hệ thống version:

File save ghi `SaveVersion = 1`, game 1.1 mong đợi version 2 ⇒ chạy `UpgradeSaveData()`:

```cpp
case 1:
    TotalGamesPlayed = 0;   // gán giá trị mặc định hợp lý
    SetSaveVersion(2);
    break;
```

`BestRow = 342` được **giữ nguyên**.

Toàn bộ hệ thống save của dự án tồn tại để làm đúng việc này một cách có kỷ luật.

***

## Ví dụ thứ hai: vì sao ghi hai bản A/B

Người chơi bấm thoát game đúng lúc file save đang được ghi. Điện thoại hết pin. Hệ điều hành kill
app.

**Nếu chỉ có một file:** đang ghi đè lên file cũ → mất điện → file **hỏng**, mất hết dữ liệu.

**Nếu có hai file A và B:**

```mermaid
flowchart TD
    S["file A: WriteCounter = 17 — bản cũ<br/>file B: WriteCounter = 18 — bản mới nhất"]
    S --> W["Lần ghi tới: ghi đè lên A, bản <b>cũ hơn</b>"]
    W --> X["Đang ghi A thì mất điện"]
    X --> Y["A hỏng, nhưng <b>B vẫn nguyên vẹn</b>"]
    Y --> Z["Lần mở game sau: đọc cả hai,<br/>lấy bản có WriteCounter lớn hơn → B"]
```

Tên file do `BuildSlotName()` sinh — **nguồn duy nhất**, gộp tên gốc + hậu tố A/B + hậu tố PIE.

***

## Kiến trúc hệ thống Save

```mermaid
graph TD
    UI["Gameplay / UI"] --> T2["UStudentRushPlayerDataSubsystem<br/>(Mặt tiền API, account-scoped)"]
    T2 --> T1["UStudentRushSaveSubsystem<br/>(NƠI DUY NHẤT chạm đĩa, Dual Slot A/B, Migration)"]
    T1 --> Disk[("Local SaveGames: Slot_A / Slot_B")]
```

```
Tầng 2   UStudentRushPlayerDataSubsystem  API cho gameplay và UI (highscore, equipped skin)
             |
             v
Tầng 1   UStudentRushSaveSubsystem        NƠI DUY NHẤT được chạm vào disk (A/B, migration)
```

**Vì sao tách hai tầng?**

Tầng 1 **thuần local I/O**: chịu trách nhiệm đọc/ghi file an toàn (Dual Slot A/B), quản lý version và chạy migration. Tầng 2 là mặt tiền cho gameplay và UI (`GetBestRow()`, `TrySubmitHighscore()`, `SetEquippedSkinId()`).

UI, Decorator, GameMode chỉ biết `PlayerDataSubsystem`, không bao giờ đụng trực tiếp xuống file save hay `SaveSubsystem`.

Cả `SaveSubsystem` và `PlayerDataSubsystem` đều có:

```cpp
virtual bool ShouldCreateSubsystem(UObject*) const override { return !IsRunningDedicatedServer(); }
```

Dedicated server không có người chơi cục bộ nên không đọc/ghi save local.

***

## Cách nó hoạt động

### Các loại save hiện có

| Class | Phạm vi | Version | Dữ liệu |
|---|---|---|---|
| `UStudentRushPlayerSaveGame` | **Tài khoản** | 1 | `BestRow`, `EquippedSkinId` |
| `UStudentRushSettingsSaveGame` | **Thiết bị** | 2 | `bTapAlwaysMovesForward` |

**Phạm vi có ý nghĩa**: dữ liệu "tài khoản" chứa tiến độ chơi game cá nhân. Dữ liệu "thiết bị" (như tuỳ chọn điều khiển) thì lưu riêng trên thiết bị đó.

Version khai báo tập trung ở
[StudentRushSaveGameVersions.h](../../Source/StudentRush/Public/SaveSystem/StudentRushSaveGameVersions.h),
**tách riêng cho từng loại** — không dùng một version chung cho cả dự án.

### Đọc và ghi

```cpp
// Đọc: cache RAM -> disk -> tạo mới. Không bao giờ trả nullptr.
UStudentRushPlayerSaveGame* Save = SaveSub->LoadOrCreate<UStudentRushPlayerSaveGame>();

// Ghi: xuống đĩa NGAY LẬP TỨC
SaveSub->MarkDirty(Save);
```

`LoadOrCreateInternal` làm chuỗi việc sau:

1. Có trong cache RAM? trả về ngay
2. Đọc cả hai slot A/B từ disk, lấy bản `WriteCounter` lớn hơn
3. Chạy `RunMigration()` nếu version cũ
4. Không đọc được gì? tạo mới và `ResetToDefaults()`

### Quy trình thêm một trường vào save

Làm đủ **năm bước**. Bỏ bước nào cũng dẫn tới mất dữ liệu người chơi.

**Bước 1 — Bump version**

```cpp
// StudentRushSaveGameVersions.h
static constexpr int32 Player = 2;   // trước đó là 1
```

**Bước 2 — Khai báo trường mới**

```cpp
UPROPERTY()
int32 TotalGamesPlayed = 0;
```

Nếu **đổi hoặc xoá** trường cũ: **tuyệt đối không xoá hẳn**. Đổi tên thành `<Tên>_DEPRECATED` và
giữ lại `UPROPERTY`:

```cpp
UPROPERTY()
int32 OldFieldName_DEPRECATED = 0;
```

> **Vì sao phải giữ?** Vì engine deserialize dữ liệu từ file cũ vào RAM **trước khi**
> `UpgradeSaveData()` chạy. Xoá `UPROPERTY` đi thì giá trị cũ không có chỗ để đọc vào, và migration
> của bạn không có gì để chuyển đổi.

**Bước 3 — Viết migration**

```cpp
// Domain/StudentRushPlayerSaveMigrations.cpp
void UStudentRushPlayerSaveGame::UpgradeSaveData()
{
    switch (GetSaveVersion())
    {
    case 1:
        TotalGamesPlayed = 0;
        SetSaveVersion(2);       // <- BẮT BUỘC, trước break
        break;
    }
}
```

> **Mỗi `case` PHẢI gọi `SetSaveVersion()` trước `break`.** Thiếu thì vòng migration chạy mãi — có
> guard `MigrationGuardMax = 64` cắt lại, nhưng bạn sẽ thấy log lỗi thay vì save đúng.
>
> Và **migrate tăng dần**: 1→2→3, không nhảy 1→3. Subsystem lo vòng lặp, bạn chỉ viết từng bước một.

**Bước 4 — Cập nhật `ResetToDefaults()`**

```cpp
virtual void ResetToDefaults() override
{
    BestRow = 0;
    EquippedSkinId = NAME_None;
    TotalGamesPlayed = 0;        // <- thêm
}
```

Hàm này chạy khi tạo file save mới.

**Bước 5 — Test bằng DevTools**

**Window ▸ Developer Tools ▸ StudentRush DevTools ▸ Save System** cho phép **forge** một file save
ở version cũ, rồi load lại để xem migration có chạy đúng không.

`Debug_ClearCache()` ép đọc lại từ disk mà không cần restart PIE (compile out ở bản shipping).

### PlayerDataSubsystem — mặt tiền cho gameplay

| API | Ghi chú |
|---|---|
| `GetBestRow()` | |
| `TrySubmitHighscore(NewRow)` | Trả `true` nếu là kỷ lục mới |
| `GetEquippedSkinId()` | `NAME_None` được resolve về `DefaultSkinId` trong `DecoratorSettings` |
| `SetEquippedSkinId(id)` | |
| `OnPlayerDataChanged` | Delegate cho UI |

Settings là **device-scoped** nên **không** đi qua subsystem này.

## Bạn sẽ đụng vào đây khi

| Muốn làm gì | Làm ở đâu |
|---|---|
| Thêm dữ liệu người chơi (tài khoản) | `UStudentRushPlayerSaveGame` + 5 bước ở trên |
| Thêm tuỳ chọn cài đặt (thiết bị) | `UStudentRushSettingsSaveGame` + 5 bước ở trên |
| Đọc/ghi dữ liệu từ gameplay hoặc UI | `UStudentRushPlayerDataSubsystem` — **đừng** chạm `SaveSubsystem` |
| Test migration | DevTools ▸ Save System |
| PIE dùng chung save với build thật | `SaveSettings` ▸ `bSeparateSaveSlotPerPIEInstance = false` |

***

## Luật không được phá

### 1. Không gọi `SaveGameToSlot` / `LoadGameFromSlot` trực tiếp ở bất kỳ đâu

Mọi đường phải qua `UStudentRushSaveSubsystem`.

*Phá thì sao?* Mất A/B (dữ liệu hỏng khi mất điện), mất migration (mất tiến độ khi cập nhật), và
tên slot sinh ra không nhất quán.

### 2. Không xoá field cũ — đổi thành `_DEPRECATED`

*Phá thì sao?* Migration không có dữ liệu cũ để chuyển đổi. Người chơi mất tiến độ.

### 3. Migrate tăng dần, mỗi `case` gọi `SetSaveVersion()`

*Phá thì sao?* Vòng lặp vô hạn (bị guard cắt ở 64 vòng), hoặc bỏ sót bước chuyển đổi.

### 4. Version tách riêng theo từng loại save

*Phá thì sao?* Đổi settings phải bump version của player save, kéo theo migration vô nghĩa.

### 5. UI và gameplay đi qua `PlayerDataSubsystem`, không chạm `SaveSubsystem`

*Phá thì sao?* `PlayerDataSubsystem` quản lý state trong RAM và điều phối lưu đĩa. Bỏ qua nó sẽ làm lệch state UI.

### 6. Chỉ gọi save subsystem từ game thread

***

## Khi hỏng thì tra ở đây

| Triệu chứng | Nguyên nhân | Cách kiểm tra |
|---|---|---|
| Mất tiến độ sau khi cập nhật | Quên bump version, hoặc quên `SetSaveVersion()` trong migration | Log `LogStudentRushSave` |
| Migration chạy mãi | `case` thiếu `SetSaveVersion` | Guard cắt ở 64 vòng, có log |
| PIE không thấy save của build thật | `bSeparateSaveSlotPerPIEInstance = true` | `DefaultGame.ini` — **hiện đang là `False`**, tức dùng chung slot |
| Save không lưu trên dedicated server | Đúng thiết kế: `ShouldCreateSubsystem` trả false | — |
| Skin về mặc định sau restart | `SetEquippedSkinId` chưa được gọi, hoặc chưa `MarkDirty` | — |

***

## Tra nhanh: các file

| File | Nội dung |
|---|---|
| `StudentRushSaveGameBase.h` | Lớp cơ sở + **5 luật khi sửa save data** (ghi ngay trong comment đầu file) |
| `StudentRushSaveGameVersions.h` | Số version của từng loại save |
| `StudentRushSaveSubsystem.h` | Tầng 1 — đọc/ghi disk, A/B, migration |
| `StudentRushPlayerDataSubsystem.h` | Tầng 2 — API cho gameplay |
| `Domain/StudentRushPlayerSaveGame.h` | Dữ liệu tài khoản |
| `Domain/StudentRushSettingsSaveGame.h` | Dữ liệu thiết bị |
| `Domain/*Migrations.cpp` | Code migration |
