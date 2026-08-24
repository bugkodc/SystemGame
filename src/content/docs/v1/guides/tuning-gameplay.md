---
title: Chỉnh gameplay — hướng dẫn cho Game Designer
description: "Trang chính của Game Designer: chỉnh gì ở đâu, ảnh hưởng ra sao,
  test thế nào."
slug: v1/guides/tuning-gameplay
---

Owner: — · Kiểm chứng lần cuối: 2026-08-19

Trang này viết cho người **không đọc code**. Với mỗi thứ chỉnh được, nó trả lời bốn câu:
**chỉnh ở đâu** · **người chơi cảm thấy gì** · **giá trị nào nguy hiểm** · **test thế nào**.

Trước khi đọc: [Game này là gì](/v1/game-la-gi/) và [Từ điển](/v1/glossary/).

***

## Trước tiên: chỉnh ở đâu

Có **ba** nơi khác nhau, và biết cái nào ở đâu tiết kiệm rất nhiều thời gian:

| Chỉnh gì | Ở đâu | Ảnh hưởng tới ai |
|---|---|---|
| **Số liệu gameplay** (tốc độ, mật độ, độ khó) | Edit ▸ Project Settings ▸ **Student Rush Settings** | Cả team — lưu trong Perforce (P4V) |
| **Nội dung** (obstacle nào, mesh gì, theme nào) | **DataTable**: `DT_ThemeData`, `DT_SkinData` | Cả team |
| **Cảm giác điều khiển** (độ nhớ của hàng đợi input) | Data asset `DA_InputConfig` | Cả team |

> ⚠️ **Chỉnh trong Project Settings = sửa `Config/DefaultGame.ini` = cần checkout và submit lên P4V.**
>
> Và quan trọng hơn: **server với client phải có cùng file này**. Hai máy khác cấu hình sẽ sinh ra
> hai bản đồ khác nhau, và **không có cơ chế nào báo lỗi** — nó chỉ khiến người chơi chết ở chỗ
> trông có vẻ an toàn.
>
> Muốn thử riêng trên máy mình, dùng console command trong PIE thay vì sửa settings.

Các mục trong Project Settings:

| Mục | Chỉnh gì |
|---|---|
| `GridSystem` | Kích thước lưới, nhịp xuất hiện đường và sông |
| `ObstacleSystem` | Mật độ và tốc độ xe, ván trôi |
| `DifficultySystem` | Độ khó tăng theo tiến độ |
| `BorderSystem` | Tường biên |
| `InputSystem` | Ngưỡng vuốt và chạm |
| `DecoratorSystem` | Theme, skin, mốc đổi theme |
| `NetSystem` | Công tắc cơ chế mạng — **không** phải knob gameplay, đừng đụng |
| `SaveSystem` | Slot save khi chạy trong editor |

***

## 1. Hình dạng bản đồ

| Knob | Đang chạy | Người chơi cảm thấy gì |
|---|---|---|
| `LaneCount` | **10** | Bản đồ rộng ⇒ nhiều lựa chọn né hơn, nhưng camera phải lùi xa và nhân vật nhìn nhỏ đi |
| `TileSize` | **100** | Kích thước một ô. **Đổi cái này là đổi toàn bộ tỉ lệ hình ảnh.** |
| `ChunkHeight` | **16** | Kỹ thuật — số hàng mỗi lần sinh map. Đừng đụng nếu không có lý do. |
| `MapSeed` | **-1** | `-1` ⇒ mỗi trận một bản đồ. Số dương ⇒ bản đồ cố định. |
| `RowsAhead` / `RowsBehind` | **20 / 10** | Tầm nhìn xa/gần. Lớn hơn = đẹp hơn nhưng nặng hơn. |
| `ObstacleDensity` | 0.3 | Mật độ cây/đá trên hàng cỏ. `0` = trống trơn, `1` = kín đặc. |

**Nguy hiểm**: `TileSize` liên quan tới mọi thứ hình ảnh — mesh scale, khung camera, tầm nhìn. Đổi
nó rồi phải đi kiểm lại toàn bộ.

***

## 2. Nhịp của game — knob quan trọng nhất

Đây là hai cặp số quyết định **người chơi gặp thử thách bao lâu một lần**.

| Knob | Đang chạy | Nghĩa |
|---|---|---|
| `RoadRowInterval` | **20** | Cứ bấy nhiêu hàng thì có một cụm đường |
| `RoadRowConsecutiveCount` | **3** | Mỗi cụm đường dày mấy hàng |
| `RiverRowInterval` | **30** | Cứ bấy nhiêu hàng thì có một cụm sông |
| `RiverRowConsecutiveCount` | **3** | Mỗi cụm sông dày mấy hàng |
| `SafeBufferRows` | 1 | Số hàng an toàn chèn vào, luôn có đường đi |

**Đọc hình dung:**

```
Cấu hình hiện tại (Road: 20/3, River: 30/3):

Row  0..19   cỏ
Row 20..22   ĐƯỜNG   <- 3 hàng liền nhau
Row 23..29   cỏ
Row 30..32   SÔNG    <- 3 hàng liền nhau
Row 33..39   cỏ
Row 40..42   ĐƯỜNG
...
```

Muốn game **dồn dập hơn**: giảm `Interval`. Muốn thử thách **dài hơn mỗi lần**: tăng
`ConsecutiveCount`.

**Nguy hiểm**: `ConsecutiveCount` lớn hơn số hàng mà obstacle cao nhất phủ được sẽ tạo ra dải mà
không obstacle nào vừa ⇒ dải đó **rỗng không**, người chơi đi qua chẳng gặp gì.

***

## 3. Obstacle chạy nhanh hay chậm

| Knob | Đang chạy | Nghĩa |
|---|---|---|
| `MinSecondsPerCell` | 0.30 | Nhanh nhất: bao nhiêu giây obstacle đi một ô |
| `MaxSecondsPerCell` | 0.60 | Chậm nhất |
| `RiverMinSecondsPerCell` | **0.35** | Riêng ván trôi trên sông |
| `RiverMaxSecondsPerCell` | **0.75** | |
| `RiverMinStepDurationFloor` | 0.70 | Sàn cứng: ván không bao giờ nhanh hơn mức này |

Mỗi dải obstacle bốc **ngẫu nhiên** một giá trị trong khoảng `[Min, Max]`, rồi giá trị đó bị chia
cho **hệ số độ khó**:

```
thờiGianMộtÔ = giáTrịBốcĐược / hệSốĐộKhó
```

⇒ Càng đi xa, obstacle càng nhanh. **Không cần cấu hình riêng cho từng đoạn.**

**Nguy hiểm**: nếu `SecondsPerCell` nhỏ hơn thời lượng nhảy của người chơi (**0.35 giây**) thì
obstacle di chuyển nhanh hơn phản xạ — người chơi không còn né được bằng kỹ năng, chỉ còn may rủi.

***

## 4. Obstacle nhiều hay ít

### Đường

| Knob | Đang chạy | Nghĩa |
|---|---|---|
| `MinSpawnIntervalSeconds` | **4.0** | Khoảng cách ngắn nhất giữa hai lần sinh |
| `MaxSpawnIntervalSeconds` | **10.0** | Khoảng cách dài nhất |
| `MinGapSeconds` | **4.0** | Khoảng hở tối thiểu giữa hai obstacle cùng dải |
| `MaxConcurrentPerBand` | 3 | Nhiều nhất mấy obstacle cùng lúc trên một dải |
| `SpawnSlotJitterFraction` | 0.7 | Xê dịch ngẫu nhiên, chống nhịp đều đặn máy móc |

### Sông — đọc kỹ mục này

| Knob | Đang chạy | Nghĩa |
|---|---|---|
| **`RiverSpawnIntervalSeconds`** | 1.6 | **Knob mật độ chính của sông.** Nhỏ = nhiều ván hơn. |
| `RiverMinGapSecondsEasy` | **0.5** | Khoảng hở tối thiểu, đầu game |
| `RiverMinGapSecondsHard` | **1.5** | Khoảng hở tối thiểu, cuối game |
| `RiverMaxConcurrentPerBand` | 0 | `0` = không giới hạn |
| `RiverMaxSameDirectionRows` | 2 | Mấy hàng sông chảy cùng chiều trước khi đảo hướng |
| `RiverMaxBankWaitSeconds` | 3.0 | Người chơi đứng bờ chờ ván lâu nhất bấy nhiêu giây |

> **Sai lầm hay gặp**: muốn sông dày ván hơn nên đi giảm `MinGap`. **Sai.** `MinGap` chỉ đặt *cận
> dưới* — nó ngăn hai ván dính nhau, chứ không quyết định có bao nhiêu ván.
>
> Thứ quyết định **số lượng** là `RiverSpawnIntervalSeconds`. Giảm nó xuống.

**`RiverMaxSameDirectionRows = 2`** tạo nhịp như: 2 hàng chảy trái, 2 hàng chảy phải, 1 hàng chảy
trái... Đặt `1` thì cứ mỗi hàng đảo chiều một lần (khó hơn nhiều). Đặt số lớn thì cả cụm sông chảy
cùng chiều (dễ hơn, nhưng nhàm).

**Nguy hiểm**: `RiverSpawnIntervalSeconds` quá lớn khiến người chơi đứng bờ chờ mãi — mà tường
biên thì vẫn bò tới.

***

## 5. Độ khó tăng theo tiến độ

Project Settings ▸ **DifficultySystem**

| Knob | Đang chạy | Mặc định code |
|---|---|---|
| `Curve` | `LinearUnclamped` | `LinearUnclamped` |
| `ScaleAtStart` | **0.5** | 1.0 |
| `ScaleAtCap` | **1.0** | 2.0 |
| `RowAtCap` | **150** | 300 |
| `MinStepDurationSeconds` | 0.12 | 0.12 |

Công thức:

```
hệSố(Row) = ScaleAtStart + (ScaleAtCap - ScaleAtStart) * Row / RowAtCap
```

Với cấu hình đang chạy:

| Ở hàng | Hệ số | Nghĩa |
|---|---|---|
| Row 0 | 0.50 | Obstacle chạy **chậm hơn** giá trị gốc 2 lần — dễ, cho người chơi làm quen |
| Row 75 | 0.75 | |
| Row 150 | 1.00 | Đạt tốc độ "gốc" |
| Row 300 | 1.50 | Nhanh hơn gốc 1.5 lần |
| Row 600 | 2.50 | Vẫn tăng — vì `LinearUnclamped` không dừng ở cap |

Hai chế độ đường cong:

| Curve | Hành vi |
|---|---|
| `LinearUnclamped` | Tăng mãi, không dừng ở `RowAtCap` |
| `LinearClamped` | Dừng tăng tại `RowAtCap` |

**Hệ số này cũng dùng cho tốc độ tường biên.** Chỉnh một chỗ, đổi cả hai.

**Nguy hiểm**: `MinStepDurationSeconds` là thứ **duy nhất** chặn `LinearUnclamped` chạy tới vô cực.
Đừng hạ xuống dưới 0.10.

***

## 6. Tường biên

| Knob | Đang chạy | Người chơi cảm thấy gì |
|---|---|---|
| `bEnabled` | true | Tắt để test không bị áp lực |
| `BaseSpeedRowsPerSec` | **1.0** | Hàng mỗi giây, trước khi nhân độ khó |
| `MaxSpeedRowsPerSec` | **2.5** | Trần tốc độ |
| `MaxLagRows` | 10 | Tường không tụt quá bấy nhiêu hàng sau người **cuối cùng** |
| `StartRow` | **0** | Hàng xuất phát của tường |
| `StartDelaySeconds` | **0.0** | Trễ sau khi trận bắt đầu |
| `WarningDistanceRows` | 3 | Cách bao nhiêu hàng thì bật cảnh báo |

Tốc độ thật = `BaseSpeed × HệSốĐộKhó`, kẹp ở `MaxSpeed`.

**`MaxLagRows` là knob tinh tế nhất ở đây.** Nó chỉ có ý nghĩa trong chế độ nhiều người:

| Giá trị | Hiệu ứng |
|---|---|
| Nhỏ (3–5) | Tường như dây xích — cả nhóm phải chạy cùng nhau, người chậm bị siết ngay |
| Vừa (10) | Cho phép chênh lệch nhưng vẫn có áp lực |
| Lớn (30+) | Tường gần như vô nghĩa với những người phía sau |

**Nguy hiểm**: `StartDelaySeconds = 0` và `StartRow = 0` nghĩa là tường bắt đầu **ngay lập tức**
tại vạch xuất phát. Nếu người chơi spawn ở Row 0, họ bị đuổi từ giây đầu tiên.

***

## 7. Cảm giác điều khiển

Project Settings ▸ **InputSystem**

| Knob | Đang chạy | Người chơi cảm thấy gì |
|---|---|---|
| `SwipeMinDistance` | 40 px | Vuốt ngắn hơn bị bỏ qua. Nhỏ ⇒ nhạy nhưng dễ nhận nhầm. |
| `SwipeMinPrimaryAxisPixels` | 24 px | Cứu vuốt chéo ngắn |
| `SwipeAxisDominanceRatio` | 1.12 | Trục chính phải trội hơn trục phụ bấy nhiêu lần. Thấp ⇒ vuốt chéo hay ra hướng sai. |
| `TapMaxDistance` | 25 px | Trong bán kính này thì tính là chạm |
| `bTapAlwaysMovesForward` | **False** | Chạm màn hình có tự đi tới không |

### Độ "nhớ" của hàng đợi — không nằm trong Project Settings

Nó nằm ở data asset `/Game/Blueprints/Gas/DA_Input/DA_InputConfig`, mục `BufferPolicies`:

| Trường | Đặt sai thì sao |
|---|---|
| `TimeToLive` | **Ngắn quá** ⇒ người chơi cảm thấy "máy nuốt thao tác". **Dài quá** ⇒ nhân vật đi thừa một bước ở chỗ họ không muốn. |
| `MaxBufferCount` | Xếp hàng được mấy cú vuốt |
| `bReplaceWhenFull` | Đầy hàng thì cú mới đè cú cũ, hay cú mới bị bỏ |
| `ConsumePriority` | Loại input nào được rút trước |

Đây là knob **quan trọng nhất về game-feel** trong toàn dự án. Chỉnh nó, chơi thử, chỉnh lại.

***

## 8. Thời lượng nhảy

**Không** nằm trong Project Settings. Nó là `JumpDuration` trên component di chuyển, chỉnh trong
Blueprint của nhân vật. Mặc định **0.35 giây**.

Dash và Teleport thì **cố định trong code**:

| Nước đi | Đi mấy ô | Thời lượng |
|---|---|---|
| Nhảy thường | 1 | `JumpDuration` (0.35s) |
| Dash | 2 | 0.12s |
| Teleport | 3 | tức thời |

Muốn đổi Dash/Teleport phải nhờ dev — server và client **bắt buộc** dùng chung bảng này, lệch là
người chơi bị đặt sai chỗ khi đáp lên ván trôi.

***

## 9. Theme

Project Settings ▸ **DecoratorSystem**

| Knob | Đang chạy | Nghĩa |
|---|---|---|
| `DefaultThemeId` | `Theme_City` | Theme khởi đầu |
| `DefaultSkinId` | `Skin_Student` | Skin mặc định |
| `DefaultTransitionMode` | `RadialWave` | `Instant` / `RadialWave` / `BoundedRadialZone` |
| `ThemeZoneCellRadius` | **5** | Bán kính (ô) cho `BoundedRadialZone` |
| `ThemeTransitionDuration` | 1.0s | Thời lượng sóng chuyển cảnh |
| `ThemeMilestoneRowInterval` | **10** | Multiplayer: dẫn đối thủ bấy nhiêu hàng thì được đổi theme |

> ⚠️ `ThemeMilestoneRowInterval = 10` là **giá trị test**. Mặc định code là **100**. Với 10 thì
> theme đổi liên tục — vui để xem hiệu ứng, nhưng không phải giá trị ship.

Thêm theme mới: [add-new-content.md](/v1/guides/add-new-content/).

***

## Cách test một thay đổi cho đúng

### 1. Cố định bản đồ trước

```
GridSystem ▸ MapSeed = 12345    (bất kỳ số dương nào)
```

Với `MapSeed = -1`, mỗi lần chơi là một bản đồ khác — bạn không so sánh được gì cả. Đây là bước bị
bỏ qua nhiều nhất và cũng gây lãng phí thời gian nhiều nhất.

### 2. So sánh ở cùng một đoạn hàng

Độ khó **thay đổi theo Row**. So cảm giác ở Row 20 với Row 200 là vô nghĩa.

### 3. Dùng công cụ nhìn thấy

Gõ trong PIE (phím `~`):

| Lệnh | Cho bạn thấy |
|---|---|
| `studentrush.DebugObstacles 1` | Overlay obstacle — thấy được kích thước và vị trí thật |
| `studentrush.DumpObstacles` | Đổ toàn bộ lịch obstacle ra log |
| `studentrush.DebugInput 1` | Vector vuốt và ngưỡng theo thời gian thực |
| `studentrush.DebugGrid 1` | Lưới, ô nào đi được, ô nào không |

### 4. Test multiplayer

Number of Players = 2, Net Mode = **Play As Listen Server**. Một số knob (đặc biệt `MaxLagRows` và
`ThemeMilestoneRowInterval`) chỉ có ý nghĩa khi có nhiều người.

### 5. Ghi lại trong Changelist khi submit

Đổi số trong Project Settings là đổi `Config/DefaultGame.ini` ⇒ cả team bị ảnh hưởng. Changelist
description khi submit nên ghi rõ: **số cũ → số mới, và vì sao**.

***

## Việc phải nhờ dev

| Việc | Vì sao không tự làm được |
|---|---|
| Đổi thời lượng Dash / Teleport | Cố định trong code; server và client phải khớp tuyệt đối |
| Thêm quỹ đạo obstacle mới (nhảy, dừng, tăng tốc) | Cần class C++ hoặc Blueprint kế thừa `UStudentRushObstacleMotionPattern` |
| Đổi **công thức** độ khó | Đường cong nằm trong code; chỉ tham số là mở |
| Thêm chế độ chơi mới | Cần class kế thừa `AStudentRushRulerGas` |
| Thêm loại input mới | Cần thêm giá trị enum trong C++ |
| Đổi hình dạng lưới (cong, hình quạt) | Cần class kế thừa `UStudentRushGridShapePattern` |

***

## Bảng tra đầy đủ

Mọi tham số, kèm giá trị mặc định của code và giá trị đang chạy:
[reference/settings.md](/v1/reference/settings/).
