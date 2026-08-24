---
title: Theme & Skin
description: Tách hình ảnh khỏi gameplay bằng bảng TypeId canonical, theme và skin.
slug: v1/systems/theme-decorator
---

Owner: — · Kiểm chứng lần cuối: 2026-08-19

## Trang này nói về cái gì

Đổi bộ hình ảnh môi trường (thành phố → rừng → sa mạc) và đổi ngoại hình nhân vật — mà **không**
làm thay đổi gameplay một chút nào.

Câu cuối là toàn bộ độ khó của hệ thống này.

Code: [Gameplay/Decorator/](../../Source/StudentRush/Public/Gameplay/Decorator/)

## Trước khi đọc

[Từ điển](/v1/glossary/) — mục **Theme**, **Archetype**, **TypeId**.

## Mục lục

1. [Ví dụ: Thách thức tách biệt hình ảnh & Gameplay](#hiểu-bằng-một-ví-dụ)
2. [Cách nó hoạt động (Canonical TypeId, DataTable, Event)](#cách-nó-hoạt-động)
3. [Bạn sẽ đụng vào đây khi](#bạn-sẽ-đụng-vào-đây-khi)
4. [Luật không được phá](#luật-không-được-phá)
5. [Khi hỏng thì tra ở đây (Troubleshooting)](#khi-hỏng-thì-tra-ở-đây)
6. [Tra nhanh: tham số](#tra-nhanh-tham-số)

***

## Hiểu bằng một ví dụ

### Vì sao "chỉ đổi hình ảnh" lại khó

Giả sử bạn có hai theme:

```
Theme_City                          Theme_Forest
   xe tai   : 1x3 o, Fatal            xe bo    : 1x3 o, Fatal
   xe hoi   : 1x2 o, Fatal            xe ngua  : 1x2 o, Fatal
   thung go : 1x3 o, Carried          khuc go  : 1x3 o, Carried
```

Gameplay giống hệt nhau, chỉ khác mesh. Nghe đơn giản.

Nhưng obstacle được truyền qua mạng bằng **số thứ tự loại** (`TypeId`), không phải bằng tên. Và nếu
`TypeId` là index trong danh sách của theme:

```
Theme_City:     index 0 = xe tai,  index 1 = xe hoi,  index 2 = thung go
Theme_Forest:   index 0 = xe bo,   index 1 = khuc go, index 2 = xe ngua
                                          ^^^^^^^^^^
                                   thu tu KHAC NHAU!
```

Trong khoảnh khắc chuyển theme, server đã đổi sang Forest còn client còn ở City:

| | `obstacle TypeId = 1` nghĩa là |
|---|---|
| **Server nói** | Khúc gỗ — `Carried` |
| **Client hiểu** | Xe hơi — `Fatal` |

⇒ Client thấy người chơi **chết**, server thấy người chơi đang **trôi trên gỗ**.

### Giải pháp: bảng canonical

Hệ thống dựng một **bảng chuẩn** gộp mọi `ObstacleTypeId` từ mọi theme, theo một thứ tự cố định:

```
Bang canonical (CanonicalDynamicTypeIds):
   TypeId 0 = "Truck"
   TypeId 1 = "Car"
   TypeId 2 = "Log"

Theme_City   anh xa: Truck -> mesh xe tai,   Car -> mesh xe hoi,  Log -> mesh thung go
Theme_Forest anh xa: Truck -> mesh xe bo,    Car -> mesh xe ngua, Log -> mesh khuc go
```

`TypeId` giờ **không phụ thuộc theme**. Đổi theme chỉ đổi mesh treo lên cùng một `TypeId`.

Hàm dựng bảng: `RebuildCanonicalObstacleTable()`.
Hàm kiểm tra: `ValidateCanonicalGameplayConsistency()` — cảnh báo vào log nếu cùng một
`ObstacleTypeId` có gameplay khác nhau giữa các theme.

***

## Cách nó hoạt động

### Sơ đồ

```mermaid
graph TD
    DT_Theme["DT_ThemeData"] --> DecSub["DecoratorSubsystem"]
    DT_Skin["DT_SkinData"] --> DecSub
    DecSub --> Canonical["Canonical Type Registry<br/>(TypeId 0..N đồng nhất)"]
    DecSub -->|OnThemeChanged| ObsSub["ObstacleSubsystem (Đổi mesh xe/ván)"]
    DecSub -->|OnThemeChanged| GridVis["GridVisualizer (Đổi mesh nền)"]
```

```
UStudentRushDecoratorSubsystem  (WorldSubsystem)
   |
   +-- ThemeRowIndex          : ThemeId -> FStudentRushThemeRow*    (tu DT_ThemeData)
   +-- SkinRowIndex           : SkinId  -> FStudentRushSkinRow*     (tu DT_SkinData)
   +-- ActiveObstacleIndex    : archetype cua theme dang bat
   |
   +-- CanonicalDynamicTypeIds[]   <== THU TU CHUAN, quyet dinh TypeId
   +-- CanonicalDynamicGameplay    : TypeId -> gameplay chuan
   |
   +-- OnThemeChanged(FName)  -> ObstacleSubsystem nap lai Types[]
                              -> GridVisualizer doi mesh o
```

### Dữ liệu

`FStudentRushThemeRow` (một dòng trong `DT_ThemeData`):

| Trường | Ý nghĩa |
|---|---|
| `ThemeId` | Khoá, ví dụ `Theme_City` |
| `DisplayName` | Tên hiển thị |
| `FallbackThemeId` | Theme thay thế khi thiếu asset |
| `GrassTile`, `RoadTile`, `RiverTile` | Mesh + material của nền, theo từng loại địa hình |
| `StaticObstacles[]` | Cây, đá... |
| `DynamicObstacles[]` | Xe, ván trôi... |

`FStudentRushObstacleArchetype` — **một struct chứa cả gameplay lẫn hình ảnh**:

**Phần gameplay** — phải giống nhau ở **mọi** theme:

| Trường | Ý nghĩa |
|---|---|
| `ObstacleTypeId` | Khoá, quyết định TypeId |
| `AllowedBand` | `Ground` / `Road` / `River` |
| `Nature` | `Static` / `Dynamic` |
| `Footprint` | Chiếm mấy ô |
| `MovementAxis` | Chạy ngang hay chạy dọc |
| `MotionPatternClass` | Đường cong chuyển động |
| `Verdict`, `VerdictMask` | Đứng lên thì sao |
| `SpawnWeight` | Trọng số chọn ngẫu nhiên |

**Phần hình ảnh** — thay đổi tự do theo theme:

| Trường | Dùng khi |
|---|---|
| `StaticMeshVariants[]` | `Nature == Static` |
| `SkeletalMeshVariants[]` | `Nature == Dynamic` |

Nhiều variant ⇒ hệ thống chọn ngẫu nhiên, tránh nhìn lặp.

### Đổi theme trong trận (nhiều người chơi)

```mermaid
flowchart TD
    A["Người chơi dẫn đối thủ ≥ ThemeMilestoneRowInterval ô"] --> B["GameMode::CheckThemeMilestone()"]
    B --> C["DecoratorSubsystem::CheckThemeMilestone()"]
    C --> D["GameState→SetActiveThemeId(themeMới, ôCủaNgườiKíchHoạt)<br/><i>ActiveThemeId + ThemeOriginCell replicate cùng một bunch</i>"]
    D --> E["OnRep_ActiveThemeId — trên client"]
    E --> F["DecoratorSubsystem::ApplyReplicatedTheme(id, originCell)"]
    F --> G["ApplyThemeInternal → RebuildActiveObstacleIndex"]
    G -.->|"sự kiện OnThemeChanged"| H["ObstacleSubsystem<br/>nạp lại Types[] và dựng lại lịch"]
    G -.->|"sự kiện OnThemeChanged"| I["GridVisualizer<br/>đổi mesh ô"]
```

> **Vì sao tâm sóng là một *ô lưới*, không phải toạ độ world?**
>
> Vì lưới **tất định trên mọi máy** — ô `(47,5)` là cùng một chỗ ở mọi nơi. Còn toạ độ world của
> pawn thì dính nội suy: trên máy chủ nhân vật ở một chỗ, trên máy người khác nó đang ở giữa hai ô.
> Dùng toạ độ world thì sóng chuyển cảnh nổ ra ở chỗ khác nhau trên mỗi máy.

### Ba chế độ chuyển cảnh

| Mode | Hiệu ứng |
|---|---|
| `Instant` | Đổi tức thì toàn bản đồ |
| `RadialWave` | Sóng lan từ tâm ra toàn bản đồ |
| `BoundedRadialZone` | Sóng lan trong bán kính `ThemeZoneCellRadius` ô rồi dừng |

Thời lượng: `ThemeTransitionDuration` (1.0s).

### Skin

```
UI chon skin
   -> DecoratorSubsystem::SelectSkin(id)
   -> PlayerDataSubsystem::SetEquippedSkinId(id)      <- luu xuong save local
   -> ACharacterGas::Server_SetSkinId(id)             <- RPC len server
   -> SkinId replicate -> OnRep_SkinId tren moi may
   -> DecoratorSubsystem::ApplySkinVisualToCharacter(char, id)
```

`FStudentRushSkinRow` có `DefaultThemeKey` — theme tự động bật khi chọn skin đó.

`GetEquippedSkinId()` đọc từ `UStudentRushPlayerDataSubsystem`; trên dedicated server trả `NAME_None`
(server không có người chơi cục bộ).

### Material an toàn — đọc kỹ mục này nếu build Android

```cpp
StudentRushSanitizeMaterials(Comp);   // gọi sau MỖI lần đổi material
```

Material thiếu **usage flag** đúng với loại component (`Used with Static Mesh`,
`Used with Skeletal Mesh`...) **không fallback** trên Vulkan — nó assert sampler và **crash**.

| Hàm | Việc |
|---|---|
| `StudentRushIsMaterialSafe(mat, comp)` | Kiểm tra material có dùng được với component này không |
| `StudentRushSanitizeMaterials(comp)` | Thay mọi slot không hợp lệ bằng material mặc định |

Khai báo tại
[StudentRushObstacleTypes.h](../../Source/StudentRush/Public/Gameplay/Obstacle/StudentRushObstacleTypes.h).

***

## Bạn sẽ đụng vào đây khi

| Muốn làm gì | Làm ở đâu |
|---|---|
| Thêm theme mới | Thêm dòng vào `DT_ThemeData` → [add-new-content.md](/v1/guides/add-new-content/) |
| Thêm skin mới | Thêm dòng vào `DT_SkinData` |
| Đổi theme mặc định | `DecoratorSettings` ▸ `DefaultThemeId` |
| Đổi mốc đổi theme trong multiplayer | `DecoratorSettings` ▸ `ThemeMilestoneRowInterval` |
| Đổi hiệu ứng chuyển cảnh | `DecoratorSettings` ▸ `DefaultTransitionMode`, `ThemeTransitionDuration` |
| Đổi mesh nền cỏ/đường/sông | `DT_ThemeData` ▸ `GrassTile` / `RoadTile` / `RiverTile` |

### API hay dùng

| Hàm | Việc |
|---|---|
| `GetActiveThemeId()` | Theme đang bật |
| `SwitchEnvironmentTheme(id)` | Đổi theme cục bộ (menu, preview) |
| `ApplyReplicatedTheme(id, originCell)` | Áp theme từ server |
| `SelectSkin(id)` / `GetEquippedSkinId()` | Skin |
| `GetAllAvailableSkins(Out)` | Danh sách skin cho UI |
| `FindObstacleArchetype(typeId)` | Tra archetype trong theme đang bật |
| `DumpCanonicalTable(Ar)` | Đổ bảng canonical ra log — dùng khi nghi ngờ `TypeId` lệch |

***

## Luật không được phá

### 1. Theme chỉ đổi hình ảnh

Cùng `ObstacleTypeId` ⇒ mọi trường gameplay (`Footprint`, `MovementAxis`, `Verdict`, `VerdictMask`,
`SpawnWeight`, `AllowedBand`, `MotionPatternClass`) phải **giống hệt nhau** ở mọi theme.

*Phá thì sao?* Đổi theme giữa trận sẽ đổi luật chơi. Người chơi đang tính toán một đường đi bỗng
thấy obstacle chạy khác. Và nếu server/client lệch theme trong khoảnh khắc chuyển, chúng sẽ bất
đồng về sống chết.

### 2. `TypeId` lấy từ bảng canonical, không phải index trong theme

*Phá thì sao?* Chính xác kịch bản đã mô tả ở đầu trang: client thấy khúc gỗ, server thấy xe hơi.

### 3. Tâm sóng chuyển theme là ô lưới, không phải toạ độ world

*Phá thì sao?* Sóng nổ ra ở chỗ khác nhau trên mỗi máy.

### 4. Gọi `StudentRushSanitizeMaterials` sau mỗi lần gán material

*Phá thì sao?* Crash trên Android/Vulkan, và nó không crash ngay — nó crash lúc obstacle đó xuất
hiện lần đầu, nên rất khó quy về nguyên nhân.

***

## Khi hỏng thì tra ở đây

| Triệu chứng | Nguyên nhân | Cách kiểm tra |
|---|---|---|
| Đổi theme xong obstacle chạy khác | Gameplay lệch giữa các theme | Tìm log từ `ValidateCanonicalGameplayConsistency`; chạy `DumpCanonicalTable` |
| Client và server thấy obstacle khác loại | `TypeId` lệch — thứ tự bảng canonical khác nhau | `DumpCanonicalTable` ở cả hai phía |
| Crash Android/Vulkan khi đổi skin hoặc khi obstacle xuất hiện | Material thiếu usage flag | Kiểm tra `StudentRushSanitizeMaterials` có được gọi không |
| Sóng chuyển theme nổ ở chỗ khác nhau trên mỗi máy | Đang dùng world location thay vì `ThemeOriginCell` | — |
| Skin về mặc định sau khi restart | `PlayerDataSubsystem` chưa ghi, hoặc save slot bị PIE tách riêng | `bSeparateSaveSlotPerPIEInstance` |
| Obstacle không có mesh | Thiếu variant trong theme, hoặc asset chưa load | `FallbackThemeId` có được đặt không |

***

## Tra nhanh: tham số

Project Settings ▸ Student Rush Settings ▸ **DecoratorSystem**

| Knob | Đang chạy | Ý nghĩa |
|---|---|---|
| `ThemeDataTable` | `DT_ThemeData` | Nguồn theme |
| `SkinDataTable` | `DT_SkinData` | Nguồn skin |
| `DefaultThemeId` | `Theme_City` | Theme khởi đầu |
| `DefaultSkinId` | `Skin_Student` | Skin mặc định |
| `DefaultTransitionMode` | `RadialWave` | Hiệu ứng chuyển cảnh |
| `ThemeZoneCellRadius` | 5 | Bán kính (ô) cho `BoundedRadialZone` |
| `ThemeTransitionDuration` | 1.0s | Thời lượng sóng |
| `ThemeMilestoneRowInterval` | **10** | Dẫn bấy nhiêu ô thì được đổi theme. Mặc định code là 100 — **10 là giá trị test.** |
| `bEnableMilestoneThemeSwitchInMultiplayer` | true | Bật/tắt cơ chế trên |

Schema DataTable đầy đủ: [reference/data-tables.md](/v1/reference/data-tables/).
