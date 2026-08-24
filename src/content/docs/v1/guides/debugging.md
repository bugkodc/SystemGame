---
title: Debugging
description: Console command, cách đọc log và các công cụ debug trong editor.
slug: v1/guides/debugging
---

Owner: — · Kiểm chứng lần cuối: 2026-08-19

Trang này tổ chức theo **triệu chứng**, không theo hệ thống. Gặp lỗi thì tìm triệu chứng gần nhất.

***

## Trước hết: bốn câu hỏi phải trả lời

Trước khi đào sâu vào bất cứ bug nào, kiểm tra bốn thứ này. Chúng giải thích một tỉ lệ lớn các bug
"kỳ lạ" trong dự án.

### 1. `MapSeed` có phải số dương không?

```ini
[/Script/StudentRush.StudentRushGridSettings]
MapSeed=-1        <- mỗi trận MỘT BẢN ĐỒ KHÁC NHAU
```

Với `-1`, bạn **không thể tái hiện** bất cứ điều gì. Đặt một số dương trước khi bắt đầu điều tra.

### 2. Ba công tắc mạng đang ở trạng thái nào?

```ini
[/Script/StudentRush.StudentRushNetSettings]
bNetClock=True
bJitterBuffer=True
bRewind=True
```

Đây là **cấu hình dự án**, không phải debug flag — chúng đổi hành vi game. Nếu ai đó tắt một cái để
thử nghiệm và quên bật lại, netcode sẽ hành xử hoàn toàn khác.

Mỗi cơ chế sửa một triệu chứng **khác nhau**. Bảng "tắt thì hỏng gì" và cách đo từng cái nằm ở
[network.md](/v1/systems/network/).

### 3. Bạn đang sửa file trong nhánh code đang sử dụng chứ?

Repo có 4 thế hệ code nằm cạnh nhau. `Legacy/`, `V2/`, `NetSimple/`, `StepLock/`, `Config/` — tất
cả là code cũ không còn sử dụng.

Cạm bẫy hay gặp nhất: `AStudentRushPlayerController` (code cũ) và `AStudentRushPlayerControllerGas`
(đang sử dụng). Bảng đầy đủ: [architecture.md](/v1/systems/architecture/).

### 4. Bạn đã test ở listen server 2 người chưa?

Số lượng lớn bug **không xuất hiện** ở standalone. Number of Players = 2, Net Mode = Play As Listen
Server.

***

## Console commands

Gõ trong PIE (phím `~`):

| Lệnh | Việc |
|---|---|
| `studentrush.NetLog 1` | Ghi từng nước đi ở **cả hai phía** để đối chiếu |
| `studentrush.DebugGrid 1` | Vẽ lưới, ô nào đi được, reachability |
| `studentrush.DebugInput 1` | Vector vuốt + ngưỡng theo thời gian thực |
| `studentrush.DebugObstacles 1` | Overlay obstacle |
| `studentrush.DebugObstacleMark 1` | Debug hệ thống mark obstacle |
| `studentrush.DumpObstacles` | Đổ toàn bộ lịch obstacle đang hoạt động ra log |
| `studentrush.SimulateRetroFix` | Mô phỏng lại thuật toán sinh hàng + retro-fix |
| `studentrush.Step` | Bước từng bước qua debugger sinh map |

Hoặc dùng GUI: **Window ▸ Developer Tools ▸ StudentRush DevTools ▸ Debug Toggles**.

## Log categories

| Category | Nội dung |
|---|---|
| `LogStudentRushNet` | Nước đi, hoà giải, từ chối |
| `LogStudentRushMapGen` | Sinh bản đồ |
| `LogStudentRushObstacle` | Obstacle |
| `LogStudentRushBorder` | Tường biên |
| `LogStudentRushRuler` | Luật trận đấu |
| `LogStudentRushDifficulty` | Độ khó |
| `LogStudentRushSave` | Save, migration |

```
Log LogStudentRushNet Verbose
```

## DevTools panel

**Window ▸ Developer Tools ▸ StudentRush DevTools**

| Tool | Việc |
|---|---|
| Save System | Xem, sửa, forge file save ở version cũ, phá file để test migration |
| Debug Toggles | Bật/tắt cvar và chạy console command bằng GUI |
| Net Debug | Netclock, jitter buffer, rewind của **mọi instance PIE** cùng lúc |

***

# Tra theo triệu chứng

## "Chết oan" — chết ở ô nhìn có vẻ an toàn

Đây là loại bug hay gặp nhất và có nhiều nguyên nhân khác nhau. Kiểm tra theo thứ tự:

### Nguyên nhân 1 — rewind đang tắt

```ini
bRewind=False
```

Server phân xử tại **giờ hiện tại của nó**, không phải mốc bạn bấm. Với ping 200ms, ván trôi đã đi
thêm nửa ô. Bật lại và thử.

### Nguyên nhân 2 — rewind bị siết

Bật `studentrush.NetLog 1`, tìm `siet=1`:

```
[MOVE SRV|...] seq=12 ... tre=480ms siet=1 ...
```

`GetRewindBudget()` có **trần cứng 0.60 giây** — đó là cửa sổ chống gian lận. Ping cao hơn thì
server không tua đủ xa. Đây là **hành vi có chủ ý**, không phải bug.

### Nguyên nhân 3 — lịch obstacle chưa được tính

Đây là nguyên nhân tinh vi nhất:

```mermaid
flowchart TD
    A["Band chưa được EnsureEvaluated"] --> B["Danh sách obstacle rỗng"]
    B --> C["Query ô (48,5) trả về 'không có gì'"]
    C --> D["Kết hợp với nền Blocked_Water"]
    D --> E["Kết luận: chết đuối"]
```

Band rỗng **trông giống hệt** sông trống. Rà lại: mọi đường query obstacle có đi qua
`EnsureScheduleFor(Now)` không? Chi tiết: [obstacle.md](/v1/systems/obstacle/).

### Nguyên nhân 4 — điểm đáp không gọi `JudgePlayerAt`

Nếu code mới thêm không gọi thẳng `JudgePlayerAt` lúc hạ cánh mà đợi Tick, cái chết bị bỏ sót một
tick — đủ để hàng đợi input bắn thêm một cú nhảy nữa từ ô lẽ ra đã chết.

***

## "Mất input" — vuốt mà nhân vật không phản ứng

| Kiểm tra | Cách |
|---|---|
| Vuốt có qua ngưỡng không? | `studentrush.DebugInput 1` — nhìn khoảng cách và hướng đã giải ra |
| Đang ở phase `Playing` chưa? | `CanConsumeInput` chặn hết ở phase khác |
| `TimeToLive` có quá ngắn không? | `DA_InputConfig` ▸ `BufferPolicies` |
| Bạn đang tap thay vì vuốt? | `bTapAlwaysMovesForward` đang là **`False`** — tap không làm gì |

***

## Nhân vật giật về sau khi nhảy

Hoà giải ra ô khác dự đoán. Bật `studentrush.NetLog 1` và tìm:

```
[REC CLI|...] ... hoaGiai=(48,7) duDoanCu=(48,5) ... <<< LECH
```

Rồi so `origin=` giữa dòng `[MOVE SRV|...]` và `[MOVE CLI|...]` của cùng `seq`. Nếu origin khác
nhau ⇒ hai bên thấy thế giới khác nhau tại mốc đó.

> **Lần replicate đầu tiên luôn hiện `<<< LECH`** vì dự đoán còn là `(0,0)`. Không phải lỗi.

***

## Client và server thấy bản đồ khác nhau

| Kiểm tra | Cách |
|---|---|
| Chunk seed đã tới chưa? | `studentrush.DebugGrid 1` ở **cả hai** phía |
| Hai máy cùng `GridSettings`? | So `Config/DefaultGame.ini`. Khác `LaneCount`, `ChunkHeight`, `RoadRowInterval`... là hai bản đồ khác nhau |
| Cùng phiên bản code sinh map? | Client cũ + server mới = bản đồ lệch, **không có cơ chế nào báo lỗi** |

***

## Nhân vật người khác giật, trôi, hoặc dịch chuyển tức thời

| Triệu chứng | Nguyên nhân |
|---|---|
| Giật cục | `bJitterBuffer = False`, hoặc mạng mất gói nhiều |
| Trôi lơ lửng cạnh ván | Seat trỏ tới ván đã despawn |
| Dịch chuyển tức thời | Mất quá 4 hop liên tiếp — `RecentHops` không vá nổi (`ProxyRingOverrun`) |

***

## Người chơi kẹt cứng, không hàng nào đi được

Retro-fix (cơ chế chống bịt đường) hỏng. Chạy:

```bash
studentrush.SimulateRetroFix
```

Hoặc `studentrush.Step` để bước từng bước qua thuật toán sinh map.

***

## Trận không bao giờ kết thúc

Tìm trong log:

> `CheckMatchEnd`: không có Ruler — trận đấu không bao giờ kết thúc được.

Mức Error. Kiểm tra `MapRulesDataTable` và `DefaultRulerClass` trên GameMode Blueprint.

***

## Bấm Ready mà không đếm ngược

`TryStartCountdown` đòi **TẤT CẢ** PlayerController phải ready — không phải "đủ
`MinPlayersToStart` là chạy". Còn một PlayerController chưa bấm (kể cả spectator) là trận không
bắt đầu.

***

## Chơi lại xong obstacle đứng im, đứng giữa nước không chết

Cờ `PauseSimulation` là của **world subsystem**, nên nó **sống sót qua lần chơi lại**.
`AStudentRushRulerGas_Endless::OnMatchStart()` phải gọi `ResumeSimulation()`.

Nếu bạn viết Ruler mới mà quên dòng này, trận thứ hai sẽ chạy với obstacle vẫn đóng băng.

***

## Crash trên Android / Vulkan

Gần như luôn là **material thiếu usage flag** đúng với loại component (`Used with Static Mesh`,
`Used with Skeletal Mesh`...).

Trên Vulkan nó **không** fallback mà assert sampler và crash. Và nó crash lúc obstacle đó xuất hiện
lần đầu, không phải lúc load — nên rất khó quy về nguyên nhân.

Kiểm tra: `StudentRushSanitizeMaterials(Comp)` có được gọi **sau mỗi lần** đổi material không?

***

## Mất tiến độ người chơi sau khi cập nhật

| Kiểm tra | Cách |
|---|---|
| Đã bump version chưa? | `StudentRushSaveGameVersions.h` |
| Migration có gọi `SetSaveVersion()` không? | Mỗi `case` phải gọi trước `break` |
| Có xoá `UPROPERTY` cũ không? | Phải đổi thành `_DEPRECATED`, không xoá |

Log: `LogStudentRushSave`. Test lại bằng DevTools ▸ Save System (forge file version cũ).

***

## Save trong PIE không giống save build thật

```ini
[/Script/StudentRush.StudentRushSaveSettings]
bSeparateSaveSlotPerPIEInstance=False
```

Hiện đang là `False` ⇒ PIE và build thật **dùng chung slot**. Nếu ai đó đổi thành `True` (để test
nhiều client cùng lúc), mỗi PIE instance sẽ có slot riêng.

***

# Đọc log NetLog

Bật `studentrush.NetLog 1`. Ba loại dòng:

```
[MOVE SRV|BP_PlayerGas_C_0] seq=12 hasPay=1 payDir=F srvDir=F origin=(5,3)
                            claim=(5,3) target=(6,3) tre=48ms siet=0 seat=1
[MOVE CLI|BP_PlayerGas_C_0] seq=12 dir=F origin=(5,3) target=(6,3) dungDuDoan=1 seat=1
[REC  CLI|BP_PlayerGas_C_0] mark=12 netCell=(6,3) hopIdx=4 hopCell=(6,3)
                            hoaGiai=(6,3) duDoanCu=(6,3) cho=0
[FLUSH CLI|BP_PlayerGas_C_0] timeout=1.50s count=2
```

| Dòng / Trường | Nghĩa |
|---|---|
| `[MOVE]` | Ghi nhận nước đi ở server (`SRV`) và client (`CLI`) |
| `[REC]` | Canary kiểm tra desync giữa dự đoán và server mỗi lần nhận NetState |
| `[FLUSH]` | Hàng đợi pending prediction bị timeout xoá sạch |
| `SRV\|` / `CLI\|` | Máy nào, nhân vật nào. |
| `seq` | Số thứ tự nước đi — dùng để ghép dòng server với dòng client |
| `origin` / `target` | Ô xuất phát và ô đích. **So hai phía ở đây trước tiên.** |
| `claim` | Ô mà client khai |
| `tre=..ms` | Server nhận muộn hơn mốc client bao nhiêu |
| `siet=1` | Rewind bị chặn bởi budget |
| `seat=1` | Đang có chỗ ngồi trên ván |
| `dungDuDoan=1` | Client tái dùng kết quả đã giải ở `ConsumeInput` |
| `mark` | Watermark — mọi nước có số ≤ đây đã xử lý xong |
| `cho=n` | Còn `n` nước đang chờ server xác nhận |
| `<<< LECH` | Hoà giải ra ô khác dự đoán (Desync) |
| `TU CHOI` | Server từ chối nước đi |

## Cách đối chiếu hai phía

1. Tìm cùng một `seq` ở dòng `SRV` và dòng `CLI`
2. So `origin=` — khác nhau nghĩa là hai bên thấy thế giới khác nhau tại mốc đó
3. So `target=` — khác nhau nghĩa là luật giải nước đi khác nhau
4. Nhìn `tre=` và `siet=` — nếu `siet=1` thì server không phân xử ở đúng mốc client

***

# Checklist trước khi báo bug netcode

* \[ ] `MapSeed` là số dương (tái hiện được)
* \[ ] Ghi lại giá trị `bNetClock` / `bJitterBuffer` / `bRewind` lúc gặp bug
* \[ ] Đã test ở **listen server 2 người**
* \[ ] Có log `studentrush.NetLog 1` từ **cả hai phía**
* \[ ] Ghi lại ping thật (`GetRewindBudget` trần 0.60s)
* \[ ] Ghi lại số bước tái hiện: ở Row nào, làm gì, xảy ra sau bao lâu
