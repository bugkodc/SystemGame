---
title: Thêm nội dung mới — obstacle, theme, skin, quỹ đạo
description: Thêm obstacle, theme, skin và quỹ đạo chuyển động mới.
slug: v1/guides/add-new-content
---

Owner: — · Kiểm chứng lần cuối: 2026-08-19

Trang này là hướng dẫn từng bước. Phần lớn làm được **không cần viết code**.

Trước khi đọc: [Game này là gì](/v1/game-la-gi/) và [Từ điển](/v1/glossary/).

***

# A. Thêm một obstacle mới

Obstacle được khai báo **trong theme**, ở DataTable `DT_ThemeData`
(`/Game/Blueprints/Gas/DataTables/DT_ThemeData`).

## Bước 1 — Nó tĩnh hay động?

| | **Static** (tĩnh) | **Dynamic** (động) |
|---|---|---|
| Ví dụ | Cây, đá, tường | Xe, tàu, khúc gỗ trôi |
| Ai đặt nó | Bộ sinh bản đồ rải vào lúc tạo hàng | Bộ lập lịch tính theo thời gian |
| Di chuyển | Không | Có |
| Loại mesh | `StaticMeshVariants[]` | `SkeletalMeshVariants[]` |

## Bước 2 — Điền phần gameplay

> ⚠️ **Luật sắt**: cùng một `ObstacleTypeId` thì các trường dưới đây phải **giống hệt nhau ở MỌI
> theme**. Đổi theme chỉ được đổi hình ảnh.
>
> Vi phạm thì client và server có thể hiểu nhầm loại obstacle trong khoảnh khắc chuyển theme — bạn
> thấy khúc gỗ, người khác thấy xe hơi. Chi tiết: [theme-decorator.md](/v1/systems/theme-decorator/).

| Trường | Điền gì |
|---|---|
| `ObstacleTypeId` | Khoá định danh. Đặt tên ổn định, **đừng đổi về sau**. |
| `AllowedBand` | `Ground` / `Road` / `River` — obstacle chỉ xuất hiện trên dải loại này |
| `Nature` | `Static` / `Dynamic` |
| `Footprint` | Chiếm mấy ô, dạng `(Row, Lane)`. Khúc gỗ dài 3 ô ngang = `(1, 3)`. |
| `MovementAxis` | `Axis_Lane` (chạy ngang) hoặc `Axis_Row` (chạy dọc). Chỉ cho Dynamic. |
| `MotionPatternClass` | Để trống = đi đều. Chỉ cho Dynamic. |
| `Verdict` | Đứng lên thì sao — xem bảng dưới |
| `VerdictMask` | Khi các ô trong `Footprint` có luật khác nhau |
| `SpawnWeight` | Trọng số chọn ngẫu nhiên. `2.0` xuất hiện gấp đôi `1.0`. |

### Bảng `Verdict`

| Giá trị | Người chơi đứng lên thì | Dùng cho |
|---|---|---|
| `Safe` | Không sao cả | Vật trang trí đi qua được |
| `Blocked` | **Không vào được**, nhưng không chết | Đá tảng, thân xe đang đỗ |
| `Fatal` | **Chết ngay** | Xe đang chạy, tàu |
| `Carried` | **Được chở đi** | Khúc gỗ, lá sen, bè |

### Khi nào cần `VerdictMask`

Dùng khi một obstacle nhiều ô có luật khác nhau theo từng ô. Ví dụ đoàn tàu 3 ô:

Với `Footprint = (1, 3)` thì `VerdictMask = [ Fatal, Carried, Carried ]`:

| Ô | Phần nào | `Verdict` | Nghĩa |
|---|---|---|---|
| 1 | Đầu tàu | `Fatal` | Đâm chết |
| 2 | Toa 1 | `Carried` | Đứng được |
| 3 | Toa 2 | `Carried` | Đứng được |

Không có `VerdictMask` thì cả 3 ô dùng chung `Verdict`.

## Bước 3 — Điền phần hình ảnh

Thêm một hoặc nhiều **variant**. Nhiều variant ⇒ hệ thống chọn ngẫu nhiên, tránh nhìn lặp.

| Trường | Ý nghĩa |
|---|---|
| `Mesh` | Static mesh hoặc skeletal mesh |
| `AnimClass` | Chỉ cho skeletal — anim blueprint |
| `MaterialOverride` | Thay material mặc định của mesh |
| `Scale` | Tỉ lệ |
| `RotationOffset` | Xoay thêm |
| `PivotOffset` | Dịch mesh để nó nằm giữa ô — dùng khi pivot của mesh không ở gốc |

## Bước 4 — Kiểm tra

1. Đặt `MapSeed` thành số dương (Project Settings ▸ GridSystem) để tái hiện được
2. Vào map, chơi tới dải tương ứng
3. Gõ `studentrush.DumpObstacles` — obstacle mới có trong danh sách không?
4. Gõ `studentrush.DebugObstacles 1` — kích thước hiển thị có khớp `Footprint` không?
5. Xem log lúc khởi động: `ValidateCanonicalGameplayConsistency` sẽ cảnh báo nếu gameplay lệch
   giữa các theme

## Bẫy thường gặp

| Triệu chứng | Nguyên nhân |
|---|---|
| Obstacle không bao giờ xuất hiện | `AllowedBand` sai loại, hoặc `Footprint` cao hơn số hàng của dải (`RoadRowConsecutiveCount`) |
| Xuất hiện nhưng không thấy hình | Thiếu mesh trong variant, hoặc material không có usage flag đúng |
| Người chơi chết khi lẽ ra được cưỡi | `Verdict = Fatal` thay vì `Carried` |
| Chỉ ô đầu đúng, các ô còn lại sai | Cần `VerdictMask` chứ không phải `Verdict` |
| Mesh nằm lệch khỏi ô | Chỉnh `PivotOffset` |
| Crash trên Android khi obstacle xuất hiện | Material thiếu usage flag — xem [theme-decorator.md](/v1/systems/theme-decorator/) |

***

# B. Thêm một theme mới

## Bước 1 — Thêm dòng vào `DT_ThemeData`

| Trường | Điền gì |
|---|---|
| `ThemeId` | Khoá, ví dụ `Theme_Forest` |
| `DisplayName` | Tên hiển thị |
| `FallbackThemeId` | Theme thay thế khi thiếu asset — nên trỏ về `Theme_City` |
| `GrassTile` | Mesh + material của nền cỏ |
| `RoadTile` | Mesh + material của nền đường |
| `RiverTile` | Mesh + material của nền sông |

## Bước 2 — Copy danh sách obstacle từ theme đã có

**Đây là bước dễ sai nhất.** Copy toàn bộ `StaticObstacles[]` và `DynamicObstacles[]` từ một theme
đang chạy, giữ **nguyên vẹn** mọi trường gameplay, chỉ thay `Mesh` / `MaterialOverride` /
`AnimClass`.

Kiểm tra lại từng dòng:

Phải **giống hệt** giữa mọi theme:

* \[ ] `ObstacleTypeId`
* \[ ] `AllowedBand`
* \[ ] `Footprint`
* \[ ] `MovementAxis`
* \[ ] `MotionPatternClass`
* \[ ] `Verdict`
* \[ ] `VerdictMask`
* \[ ] `SpawnWeight`

**Chỉ được đổi:**

* \[ ] `Mesh`, `Material`

## Bước 3 — Bật thử

* Muốn thành theme mặc định: Project Settings ▸ DecoratorSystem ▸ `DefaultThemeId`
* Muốn test chuyển cảnh giữa trận: chơi 2 người, dẫn đối thủ `ThemeMilestoneRowInterval` hàng

## Bước 4 — Xác nhận gameplay không đổi

Đây là bước **bắt buộc**, không phải tuỳ chọn:

1. Đặt `MapSeed` số dương
2. Chơi tới một dải sông/đường ở theme cũ, ghi lại obstacle chạy thế nào
3. Đổi sang theme mới, chơi lại đúng đoạn đó
4. Obstacle phải chạy **y hệt**: cùng tốc độ, cùng kích thước, cùng luật va chạm

Chạy `DumpCanonicalTable` (qua DevTools) nếu nghi ngờ.

***

# C. Thêm một skin mới

## Bước 1 — Thêm dòng vào `DT_SkinData`

(`/Game/Blueprints/Gas/DataTables/DT_SkinData`)

| Trường | Điền gì |
|---|---|
| `SkinId` | Khoá, ví dụ `Skin_Ninja` |
| `DisplayName` | Tên hiển thị trong menu |
| `SkeletalMesh` | Mesh nhân vật |
| `AnimInstanceClass` | Anim blueprint |
| `DefaultThemeKey` | Theme tự bật khi chọn skin này. Để trống nếu không muốn. |

## Bước 2 — Xong

Skin tự hiện ra trong menu qua `GetAllAvailableSkins()`. Không cần đăng ký thêm ở đâu.

## Bước 3 — Kiểm tra

1. Chọn skin trong menu
2. Vào trận **2 người**
3. Xác nhận **người chơi kia cũng thấy đúng skin** — nó được truyền qua mạng bằng
   `ACharacterGas::SkinId`
4. Thoát game, mở lại — skin phải được nhớ (lưu trong save local)

***

# D. Thêm một quỹ đạo obstacle mới *(cần dev, nhưng làm được bằng Blueprint)*

Mặc định obstacle đi đều: mỗi `StepDuration` giây thì sang một ô. Muốn nó nhảy cóc, dừng lại, tăng
tốc, zigzag — cần một **Motion Pattern**.

Kế thừa `UStudentRushObstacleMotionPattern` — class này `Blueprintable`, làm bằng Blueprint được.

Hai hàm override:

| Hàm | Việc | Ví dụ |
|---|---|---|
| `EvaluateAlpha(RawAlpha)` | Đường cong chuyển động **giữa** hai ô. Trả về chính `RawAlpha` = đi đều. | Trả `RawAlpha²` ⇒ tăng tốc dần. Trả `0` khi `RawAlpha < 0.5` ⇒ dừng nửa nhịp rồi vọt sang. |
| `AdvanceStep(Row, Lane, Axis, Direction)` | Bước tiếp theo đi tới ô nào. Mặc định: một ô theo `Axis`. | Override để làm zigzag, nhảy 2 ô một lần... |

## Luật bắt buộc

> **Cả hai hàm phải THUẦN**: cùng input ⇒ cùng output. **Không** đọc thời gian hệ thống, **không**
> giữ biến trạng thái, **không** phụ thuộc frame.
>
> Vi phạm thì server và client tính ra hai quỹ đạo khác nhau, và mất luôn khả năng tua ngược để bù
> trễ mạng. Đây là ràng buộc gắt nhất của dự án —
> [ADR-0004](/v1/decisions/0004-obstacle-la-ham-thuan-cua-thoi-gian/).

Bản có sẵn để tham khảo: `UStudentRushObstacleMotionPattern_Straight`.

Gán vào: trường `MotionPatternClass` của archetype trong `DT_ThemeData`.

***

# E. Thêm hình dạng lưới mới *(cần dev)*

Kế thừa `UStudentRushGridShapePattern`. Nó quyết định:

| Hàm | Việc |
|---|---|
| `GetWorldPos(Row, Lane, TileSize, LaneCount)` | Đổi ô lưới sang toạ độ Unreal |
| `GetForwardNeighbors(Row, Lane, LaneCount)` | Đi tới thì sang được Lane nào |
| `GetBackwardNeighbors(Row, Lane, LaneCount)` | Đi lui thì sang được Lane nào |

Gán vào: Project Settings ▸ GridSystem ▸ `ShapePatternClass`.

Bản đang dùng: `FlatShapePattern` — lưới phẳng, đi tới thì giữ nguyên Lane.

Dùng để làm: lưới cong, lưới hình quạt, lưới thu hẹp dần về phía trước.

***

# F. Thêm một chế độ chơi mới *(cần dev)*

Kế thừa `AStudentRushRulerGas` — Actor `Abstract, Blueprintable`.

Override những hook cần thiết (danh sách đầy đủ: [match-flow.md](/v1/systems/match-flow/)):

| Hook | Trả lời câu hỏi |
|---|---|
| `CanStartMatch()` | Được bắt đầu chưa? |
| `ShouldEliminateOnObstacleHit(...)` | Va obstacle thì có loại không? |
| `ShouldEliminateOnBorderCaught(...)` | Tường bắt thì có loại không? |
| `ShouldEndMatch()` | Hết trận chưa? |
| `ResolveResults()` | Xếp hạng cuối trận |
| `OnMatchStart()` / `OnMatchEnd()` | Bật và tắt các hệ thống |

Rồi gán vào một trong hai chỗ:

* `MapRulesDataTable` — để một map cụ thể dùng luật này
* `DefaultRulerClass` trên GameMode Blueprint — luật mặc định

Ví dụ tham khảo: `AStudentRushRulerGas_Endless`.

> **Nhớ**: `OnMatchStart()` phải gọi `ObstacleSubsystem::ResumeSimulation()`. Cờ pause là của
> world subsystem nên nó **sống sót qua lần chơi lại** — thiếu dòng này thì trận sau chạy với
> obstacle vẫn đóng băng: không có ván nào chở, không ai chết đuối, người chơi đứng giữa nước vô sự.
