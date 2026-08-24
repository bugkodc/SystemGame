---
title: Tra cứu — Settings
description: "Tra cứu tham số: mỗi setting làm gì và giá trị đang chạy là bao nhiêu."
slug: v1/reference/settings
---

Owner: — · Kiểm chứng lần cuối: 2026-08-19

Đây là **trang tra cứu**, không phải trang để đọc từ đầu tới cuối. Muốn hiểu một knob *làm gì cho
game*, xem [Chỉnh gameplay](/v1/guides/tuning-gameplay/) trước.

***

## Cách đọc trang này

Mọi thứ ở đây nằm tại **Edit ▸ Project Settings ▸ Student Rush Settings**, và được ghi vào
`Config/DefaultGame.ini`.

| Cột | Nghĩa |
|---|---|
| **Mặc định code** | Giá trị ghi trong file `.h`. Dùng khi ini không nói gì. |
| **Đang chạy** | Giá trị thật trong `Config/DefaultGame.ini`. Ô trống = đang dùng mặc định code. |

> ⚠️ **Hai điều phải nhớ:**
>
> 1. Sửa Project Settings = sửa `DefaultGame.ini` = **submit lên P4V** = ảnh hưởng cả team.
> 2. **Server và client phải có cùng file này.** Khác nhau ⇒ hai bản đồ khác nhau ⇒ người chơi chết
>    ở chỗ trông có vẻ an toàn. **Không có cơ chế nào tự phát hiện.**

***

## GridSystem — kích thước và nhịp bản đồ

`UStudentRushGridSettings` · [header](../../Source/StudentRush/Public/Gameplay/Grid/StudentRushGridSettings.h) ·
hệ thống: [grid-map.md](/v1/systems/grid-map/)

| Key | Mặc định code | Đang chạy | Ghi chú |
|---|---|---|---|
| `MapSeed` | 12345 | **-1** | `<= 0` ⇒ ngẫu nhiên mỗi trận. Số dương ⇒ bản đồ cố định (dùng để debug). |
| `ShapePatternClass` | — | `FlatShapePattern_C` | Hình dạng lưới |
| `ObstacleDensity` | 0.3 | 0.3 | Mật độ cây/đá trên hàng cỏ, `[0,1]` |
| `LaneCount` | 8 | **10** | Số cột, `[1,128]` |
| `TileSize` | 150.0 | **100.0** | Kích thước một ô, `>= 10` |
| `ChunkHeight` | 15 | **16** | Số hàng mỗi chunk, `>= 1` |
| `RowsAhead` | 35 | **20** | Cửa sổ streaming phía trước |
| `RowsBehind` | 5 | **10** | Cửa sổ streaming phía sau |
| `RoadRowInterval` | 5 | **20** | Cứ bấy nhiêu hàng có một cụm đường |
| `RoadRowConsecutiveCount` | 1 | **3** | Mỗi cụm đường dày mấy hàng |
| `RiverRowInterval` | 11 | **30** | Cứ bấy nhiêu hàng có một cụm sông |
| `RiverRowConsecutiveCount` | 1 | **3** | Mỗi cụm sông dày mấy hàng |
| `SafeBufferRows` | 1 | | Số hàng an toàn chèn vào |

***

## ObstacleSystem — xe và ván trôi

`UStudentRushObstacleSettings` · [header](../../Source/StudentRush/Public/Gameplay/Obstacle/StudentRushObstacleSettings.h) ·
hệ thống: [obstacle.md](/v1/systems/obstacle/)

### Obstacle Mark

| Key | Mặc định code | Đang chạy |
|---|---|---|
| `bEnableObstacleMark` | true | |
| `MarkMaterial` | — | `MI_ToonShaderMask` |
| `MarkTraceRadius` | 30.0 | 30.0 |
| `MarkTraceLength` | 1000.0 | **500.0** |
| `MarkCameraOffset` | `(0,0,0)` | **`(0,0,-350)`** |

### Luật spawn chung

| Key | Mặc định code | Đang chạy | Ghi chú |
|---|---|---|---|
| `MinSpawnIntervalSeconds` | 2.0 | **4.0** | Khe spawn ngắn nhất |
| `MaxSpawnIntervalSeconds` | 4.5 | **10.0** | Khe spawn dài nhất |
| `MinGapSeconds` | 1.0 | **4.0** | Khoảng hở tối thiểu giữa hai obstacle cùng dải |
| `MaxConcurrentPerBand` | 3 | 3 | Nhiều nhất mấy obstacle cùng lúc trên một dải |
| `VisualLagBias` | 0.0 | **0.5** | Bù trễ hình ảnh, `[0,1]` |
| `ExtraSpawnMargin` | 5 | | Số ô spawn ngoài rìa để obstacle trôi vào đã sẵn sàng |
| `SpawnSlotJitterFraction` | 0.7 | | Xê dịch ngẫu nhiên trong khe |
| `RowAxisLifetimeRows` | 24 | | Obstacle đi theo trục Row sống mấy bước |
| `MinSecondsPerCell` | 0.30 | | Nhanh nhất — giây cho mỗi ô |
| `MaxSecondsPerCell` | 0.60 | | Chậm nhất |

### Luật riêng cho sông

| Key | Mặc định code | Đang chạy | Ghi chú |
|---|---|---|---|
| `RiverMinSecondsPerCell` | 0.70 | **0.35** | |
| `RiverMaxSecondsPerCell` | 1.10 | **0.75** | |
| `RiverMinStepDurationFloor` | 0.70 | | Sàn cứng, ván không nhanh hơn mức này |
| `RiverMinGapSecondsEasy` | 1.6 | **0.5** | Khoảng hở tối thiểu, đầu game |
| `RiverMinGapSecondsHard` | 2.4 | **1.5** | Khoảng hở tối thiểu, cuối game |
| `RiverMaxConcurrentPerBand` | 0 | | `0` = không giới hạn |
| `RiverMaxBankWaitSeconds` | 3.0 | | Người chơi đứng bờ chờ ván lâu nhất bấy nhiêu |
| `RiverSpawnIntervalSeconds` | 1.6 | | **Knob mật độ chính của sông.** Nhỏ = nhiều ván hơn. |
| `RiverMaxSameDirectionRows` | 2 | | Mấy hàng sông chảy cùng chiều trước khi đảo |

### Pool prewarm

| Key | Mặc định code | Đang chạy |
|---|---|---|
| `PrewarmStaticObstacleCount` | 32 | |
| `PrewarmDynamicObstacleCount` | 16 | |

***

## DifficultySystem — độ khó theo tiến độ

`UStudentRushDifficultySettings` · [header](../../Source/StudentRush/Public/Gameplay/Core/StudentRushDifficultySettings.h)

| Key | Mặc định code | Đang chạy | Ghi chú |
|---|---|---|---|
| `Curve` | `LinearUnclamped` | `LinearUnclamped` | Hoặc `LinearClamped` (dừng tăng tại `RowAtCap`) |
| `ScaleAtStart` | 1.0 | **0.5** | Hệ số ở Row 0 |
| `ScaleAtCap` | 2.0 | **1.0** | Hệ số ở `RowAtCap` |
| `RowAtCap` | 300 | **150** | Row đạt `ScaleAtCap` |
| `MinStepDurationSeconds` | 0.12 | | **Sàn an toàn** — obstacle không bao giờ nhanh hơn mức này |

```
LinearUnclamped:  hệSố(Row) = ScaleAtStart + (ScaleAtCap - ScaleAtStart) * Row / RowAtCap
LinearClamped:    hệSố(Row) = Lerp(ScaleAtStart, ScaleAtCap, clamp(Row/RowAtCap, 0, 1))

thờiGianMộtÔ = max(SecondsPerCell / hệSố, MinStepDurationSeconds)
```

Hệ số này dùng cho **cả** tốc độ obstacle **và** tốc độ tường biên.

***

## BorderSystem — tường biên

`UStudentRushBorderSettings` · [header](../../Source/StudentRush/Public/Gameplay/Border/StudentRushBorderSettings.h) ·
hệ thống: [border.md](/v1/systems/border/)

| Key | Mặc định code | Đang chạy | Ghi chú |
|---|---|---|---|
| `bEnabled` | true | true | |
| `BaseSpeedRowsPerSec` | 0.35 | **1.0** | Hàng mỗi giây, trước khi nhân độ khó |
| `MaxSpeedRowsPerSec` | 1.5 | **2.5** | Trần tốc độ |
| `MaxLagRows` | 10 | 10 | Không tụt quá bấy nhiêu hàng sau người cuối |
| `StartDelaySeconds` | 3.0 | **0.0** | Trễ sau khi trận bắt đầu |
| `StartRow` | -3 | **0** | Hàng xuất phát |
| `VisualizerClass` | — | `StudentRushBorderVisualizerBase` | |
| `WallMesh` | — | `Shape_Cube` | ⚠️ asset tạm từ `StarterContent` |
| `WallMaterial` | — | `M_Tech_Hex_Tile_Pulse` | ⚠️ asset tạm từ `StarterContent` |
| `WallScale` | `(1,1,1)` | **`(0.1, 10, 1)`** | |
| `WarningDistanceRows` | 3 | | Khoảng cách bật cảnh báo |
| `VisualSmoothSpeed` | 12.0 | | Làm mượt hình ảnh tường |

***

## InputSystem — ngưỡng vuốt và chạm

`UStudentRushInputSettings` · [header](../../Source/StudentRush/Public/Input/StudentRushInputSettings.h) ·
hệ thống: [input.md](/v1/systems/input/)

| Key | Mặc định code | Đang chạy | Ghi chú |
|---|---|---|---|
| `InputConfig` | — | `DA_InputConfig` | Data asset chứa Enhanced Input + chính sách hàng đợi |
| `SwipeMinDistance` | 40.0 | | Vuốt ngắn hơn bị bỏ qua (px) |
| `SwipeMinPrimaryAxisPixels` | 24.0 | | Cứu vuốt chéo ngắn (px) |
| `SwipeAxisDominanceRatio` | 1.12 | | Trục chính phải trội hơn trục phụ bấy nhiêu lần |
| `TapMaxDistance` | 25.0 | | Trong bán kính này thì tính là tap (px) |
| `bTapAlwaysMovesForward` | true | **False** | Tap có tự đi tới không |

> **Độ "nhớ" của hàng đợi input KHÔNG nằm ở đây.** Nó ở data asset `DA_InputConfig`, mục
> `BufferPolicies` — xem [data-tables.md](/v1/reference/data-tables/) và [input.md](/v1/systems/input/).

***

## DecoratorSystem — theme và skin

`UStudentRushDecoratorSettings` · [header](../../Source/StudentRush/Public/Gameplay/Decorator/StudentRushDecoratorSettings.h) ·
hệ thống: [theme-decorator.md](/v1/systems/theme-decorator/)

| Key | Mặc định code | Đang chạy | Ghi chú |
|---|---|---|---|
| `ThemeDataTable` | — | `DT_ThemeData` | |
| `SkinDataTable` | — | `DT_SkinData` | |
| `DefaultThemeId` | — | `Theme_City` | |
| `DefaultSkinId` | — | `Skin_Student` | |
| `DefaultTransitionMode` | `RadialWave` | `RadialWave` | `Instant` / `RadialWave` / `BoundedRadialZone` |
| `ThemeZoneCellRadius` | 6 | **5** | Bán kính (ô) cho `BoundedRadialZone` |
| `ThemeTransitionDuration` | 1.0 | 1.0 | Thời lượng sóng chuyển cảnh (giây) |
| `ThemeMilestoneRowInterval` | 100 | **10** | ⚠️ **10 là giá trị test**, không phải giá trị ship |
| `bEnableMilestoneThemeSwitchInMultiplayer` | true | | |

***

## NetSystem — cơ chế và thông số mạng

`UStudentRushNetSettings` · [header](../../Source/StudentRush/Public/Net/StudentRushNetSettings.h) ·
hệ thống: [network.md](/v1/systems/network/)

| Key | Mặc định code | Đang chạy | Ghi chú / Tắt thì sao |
|---|---|---|---|
| `bNetClock` | true | **True** | Dùng `GetServerWorldTimeSeconds()` gốc, lệch một chiều latency |
| `bJitterBuffer` | true | **True** | Proxy phát ngay khi nhận, mất gói sẽ thấy khung rơi vọt |
| `bRewind` | true | **True** | Server phân xử tại giờ hiện tại, không tua về mốc client |
| `ClockMeasureSeconds` | 5.0 | **5.0** | Cửa sổ đo đồng hồ lúc vào level (giây), bắn 20Hz (~100 mẫu) |

> Đây là **cấu hình dự án**, không phải debug flag — chúng đổi hành vi game.
> **Kiểm tra các giá trị này trước khi kết luận netcode có bug.**
>
> Chi tiết từng cơ chế: [network.md](/v1/systems/network/) ·
> Vì sao chúng là công tắc: [ADR-0006](/v1/decisions/0006-ba-co-che-mang-la-cong-tac-bat-tat-duoc/)

***

## SaveSystem

`UStudentRushSaveSettings` · [header](../../Source/StudentRush/Public/SaveSystem/StudentRushSaveSettings.h) ·
hệ thống: [save-data.md](/v1/systems/save-data/)

| Key | Mặc định code | Đang chạy | Ghi chú |
|---|---|---|---|
| `bSeparateSaveSlotPerPIEInstance` | false | **False** | `False` ⇒ PIE dùng chung slot với build thật (sửa bằng DevTools là game đọc được ngay). `True` ⇒ mỗi PIE instance một slot riêng, chỉ dùng khi test nhiều client cùng lúc. |

***

## Tham số KHÔNG nằm trong Project Settings

Đừng mất công tìm ở đây:

| Tham số | Nằm ở đâu |
|---|---|
| `JumpDuration` (thời lượng nhảy thường) | Component `UStudentRushGridMovementComponent` trên Blueprint nhân vật. Mặc định 0.35s. |
| Thời lượng Dash / Teleport | Cố định trong [StudentRushNetMoveTypes.cpp:79](../../Source/StudentRush/Private/Net/StudentRushNetMoveTypes.cpp:79) |
| `TimeToLive`, `MaxBufferCount`, `ConsumePriority` của hàng đợi input | Data asset `DA_InputConfig` ▸ `BufferPolicies` |
| `MinPlayersToStart`, `CountdownSeconds` | Blueprint của Ruler |
| Danh sách obstacle, theme, skin | DataTable `DT_ThemeData`, `DT_SkinData` |
| Map, GameMode mặc định | `Config/DefaultEngine.ini` |

***

## Console variables

| CVar | Mặc định | Việc |
|---|---|---|
| `studentrush.NetLog` | 0 | Ghi từng nước đi ở cả hai phía |
| `studentrush.DebugInput` | 0 | Vẽ vector vuốt (`ECVF_Cheat`) |
| `studentrush.DebugGrid` | 0 | Vẽ lưới |
| `studentrush.DebugObstacles` | 0 | Overlay obstacle |
| `studentrush.DebugObstacleMark` | 0 | Debug hệ thống mark |

Console commands: `studentrush.DumpObstacles`, `studentrush.SimulateRetroFix`, `studentrush.Step`.

Xem [debugging.md](/v1/guides/debugging/).

***
