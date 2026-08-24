---
title: Tra cứu — DataTable & Data Asset
description: Tra cứu DataTable và Data Asset — mỗi bảng có những cột nào.
slug: v1/reference/data-tables
---

Owner: — · Kiểm chứng lần cuối: 2026-08-19

Trang tra cứu schema. Muốn biết **cách dùng**, xem [Thêm nội dung mới](/v1/guides/add-new-content/).

***

## Có những bảng nào

| Asset | Loại | Chứa gì | Trỏ từ |
|---|---|---|---|
| `/Game/Blueprints/Gas/DataTables/DT_ThemeData` | DataTable | Theme: mesh nền + danh sách obstacle | `DecoratorSettings::ThemeDataTable` |
| `/Game/Blueprints/Gas/DataTables/DT_SkinData` | DataTable | Skin nhân vật | `DecoratorSettings::SkinDataTable` |
| (bảng luật theo map) | DataTable | Map nào dùng luật nào | `AStudentRushGameModeGas::MapRulesDataTable` |
| `/Game/Blueprints/Gas/DA_Input/DA_InputConfig` | Data Asset | Enhanced Input + chính sách hàng đợi | `InputSettings::InputConfig` |

> `DT_ObstacleArchetype`, `DT_ObstacleVisualRegistry`, `DT_StaticObstacle`, `DT_DynamicObstacle`
> trước đây được trỏ tới trong `DefaultGame.ini` qua các key không tồn tại, nay đã được **dọn sạch
> khỏi `DefaultGame.ini`**. Xem [settings.md](/v1/reference/settings/#tham-số-không-nằm-trong-project-settings).
> Archetype hiện được nạp tập trung qua `DT_ThemeData`.

***

## `DT_ThemeData` → `FStudentRushThemeRow`

[StudentRushDecoratorTypes.h](../../Source/StudentRush/Public/Gameplay/Decorator/StudentRushDecoratorTypes.h)

| Trường | Kiểu | Ghi chú |
|---|---|---|
| `ThemeId` | `FName` | Khoá, ví dụ `Theme_City` |
| `DisplayName` | `FText` | Tên hiển thị |
| `FallbackThemeId` | `FName` | Theme thay thế khi thiếu asset |
| `GrassTile` | `FStudentRushTileVisualInfo` | Nền cho `RowType::Ground` |
| `RoadTile` | `FStudentRushTileVisualInfo` | Nền cho `RowType::Road` |
| `RiverTile` | `FStudentRushTileVisualInfo` | Nền cho `RowType::River` |
| `StaticObstacles` | `FStudentRushObstacleArchetype[]` | Cây, đá... |
| `DynamicObstacles` | `FStudentRushObstacleArchetype[]` | Xe, ván trôi... |

`FStudentRushTileVisualInfo`: `Mesh` (soft `UStaticMesh`), `MaterialOverride` (soft `UMaterialInterface`).

***

## `FStudentRushObstacleArchetype`

Struct dùng chung cho obstacle tĩnh và động. Chia làm hai nửa với hai luật hoàn toàn khác nhau.

### Nửa gameplay — phải GIỐNG NHAU ở MỌI theme

| Trường | Kiểu | Ghi chú |
|---|---|---|
| `ObstacleTypeId` | `FName` | Khoá. Quyết định `TypeId` qua bảng canonical. |
| `AllowedBand` | `EStudentRushRowType` | `Ground` / `Road` / `River` |
| `Nature` | `EStudentRushObstacleNature` | `Static` / `Dynamic` |
| `Footprint` | `FIntPoint` | Chiếm mấy ô, dạng `(Row, Lane)` |
| `MovementAxis` | `EStudentRushMovementAxis` | `Axis_Lane` / `Axis_Row`. Chỉ khi `Dynamic`. |
| `MotionPatternClass` | `TSubclassOf<UStudentRushObstacleMotionPattern>` | Trống = đi đều. Chỉ khi `Dynamic`. |
| `Verdict` | `EStudentRushLandingVerdict` | `Safe` / `Blocked` / `Fatal` / `Carried` |
| `VerdictMask` | `EStudentRushLandingVerdict[]` | Khi các ô trong footprint có luật khác nhau |
| `SpawnWeight` | `float` | Trọng số chọn ngẫu nhiên |

> ⚠️ Vi phạm luật "giống nhau mọi theme" ⇒ client và server có thể hiểu nhầm loại obstacle trong
> khoảnh khắc chuyển theme. Xem [theme-decorator.md](/v1/systems/theme-decorator/).

### Nửa hình ảnh — thay đổi tự do theo theme

| Trường | Khi nào dùng |
|---|---|
| `StaticMeshVariants[]` | `Nature == Static` |
| `SkeletalMeshVariants[]` | `Nature == Dynamic` |

Nhiều variant ⇒ hệ thống chọn ngẫu nhiên, tránh nhìn lặp.

`FStudentRushStaticMeshVariant`: `Mesh`, `MaterialOverride`, `Scale`, `RotationOffset`, `PivotOffset`

`FStudentRushSkeletalMeshVariant`: `Mesh`, `AnimClass`, `MaterialOverride`, `Scale`,
`RotationOffset`, `PivotOffset`

***

## `DT_SkinData` → `FStudentRushSkinRow`

| Trường | Kiểu | Ghi chú |
|---|---|---|
| `SkinId` | `FName` | Khoá |
| `DisplayName` | `FText` | Tên trong menu |
| `SkeletalMesh` | soft `USkeletalMesh` | |
| `AnimInstanceClass` | `TSubclassOf<UAnimInstance>` | |
| `DefaultThemeKey` | `FName` | Theme tự bật khi chọn skin này. Để trống nếu không muốn. |

***

## Bảng luật theo map → `FStudentRushMapRuleRow`

[StudentRushRulerTypesGas.h](../../Source/StudentRush/Public/Gameplay/Ruler/StudentRushRulerTypesGas.h)

| Trường | Kiểu | Ghi chú |
|---|---|---|
| `MapLevel` | soft `UWorld` | Map nào |
| `RulerClass` | `TSubclassOf<AStudentRushRulerGas>` | Luật áp cho map đó |

Không khớp ⇒ rơi về `AStudentRushGameModeGas::DefaultRulerClass`.

***

## `DA_InputConfig` → `UStudentRushInputConfig`

[StudentRushInputConfig.h](../../Source/StudentRush/Public/Input/StudentRushInputConfig.h)

Đây là **Data Asset**, không phải DataTable.

| Trường | Kiểu | Ghi chú |
|---|---|---|
| `IMC_Gameplay` | soft `UInputMappingContext` | Enhanced Input mapping context |
| `IA_MoveKey` | soft `UInputAction` | Action cho phím (WASD, mũi tên) |
| `IA_Touch` | soft `UInputAction` | Action cho chạm màn hình |
| `BufferPolicies` | `Map<EStudentRushInputType, FStudentRushBufferPolicy>` | Chính sách hàng đợi cho từng loại input |

### `FStudentRushBufferPolicy`

Đây là nơi chỉnh **độ "nhớ" của hàng đợi input** — knob quan trọng nhất về game-feel:

| Trường | Mặc định | Ý nghĩa |
|---|---|---|
| `TimeToLive` | 0.3s | Input sống trong hàng bao lâu. Ngắn ⇒ "mất input". Dài ⇒ đi thừa bước. |
| `MaxBufferCount` | 1 | Xếp hàng được mấy input cùng loại |
| `bReplaceWhenFull` | true | Đầy hàng thì input mới đè cái cũ (`true`) hay bị bỏ (`false`) |
| `ConsumePriority` | 0 | Loại nào được rút trước. Cao hơn thắng. |

`EStudentRushInputType`: `Movement`, `Item`.

> `RebuildConsumeOrder()` duyệt **toàn bộ** enum, kể cả loại chưa khai báo policy (nhận priority 0).
> Nhờ vậy loại input mới thêm vào không bị kẹt câm lặng trong buffer.

***

## Struct có `FTableRowBase` nhưng không có asset

| Struct | Nơi khai báo | Thực tế |
|---|---|---|
| `FStudentRushStaticObstacleRow` | `StudentRushObstacleTypes.h` | Không asset nào dùng |
| `FStudentRushDynamicObstacleRow` | `StudentRushObstacleTypes.h` | **Dựng trong RAM** từ theme qua `BuildDynamicObstacleRows()`, không nạp từ asset |
| `FStudentRushTerrainVisualRow` | `StudentRushGridSettings.h` | Không asset nào dùng |

`FStudentRushDynamicObstacleRow` là dạng đã "phẳng hoá" của archetype mà bộ lập lịch obstacle thật
sự đọc. **Index của nó trong mảng `FStudentRushObstacleView::Types` chính là `TypeId`** — con số đi
qua mạng.
