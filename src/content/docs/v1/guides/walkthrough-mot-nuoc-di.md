---
title: Theo dấu một nước đi — từ ngón tay tới sống hoặc chết
description: Theo dấu một nước đi từ lúc ngón tay chạm màn hình đến lúc sống hoặc chết.
slug: v1/guides/walkthrough-mot-nuoc-di
---

Owner: — · Kiểm chứng lần cuối: 2026-08-19

Đây là trang quan trọng nhất cho người mới. Chúng ta lấy **một** cú vuốt và đi theo nó qua toàn bộ
hệ thống, với **số liệu cụ thể**. Đọc xong bạn hiểu được cách tất cả các mảnh ghép vào nhau.

**Trước khi đọc**: [Game này là gì](/v1/game-la-gi/) và [Từ điển](/v1/glossary/).
Nếu chưa quen Unreal: [Unreal primer](/v1/guides/unreal-primer/).

***

## Bối cảnh

Bạn đang chơi cùng một người bạn. Ping của bạn là **160ms** (một chiều 80ms).

<svg data-generated-by="scripts/diagrams/walkthrough-tinh-huong.mjs" viewBox="0 0 646 176" role="img" aria-label="Tình huống xuất phát: người chơi ở Row 47 Lane 5 trên cỏ, khúc gỗ phủ Lane 4 đến 6 ở Row 48 trên sông" style="width:100%;max-width:646px;height:auto;color:var(--sl-color-text)"><g fill="currentColor" font-family="system-ui,sans-serif" font-size="11" opacity="0.65" text-anchor="middle"><text x="52" y="24" text-anchor="end">Lane</text><text x="93" y="24">3</text><text x="149" y="24">4</text><text x="205" y="24">5</text><text x="261" y="24">6</text><text x="317" y="24">7</text></g><text x="52" y="65" fill="currentColor" font-family="system-ui,sans-serif" font-size="11" opacity="0.65" text-anchor="end">Row 48</text><rect x="66" y="34" width="54" height="54" rx="4" fill="#3b82f6" opacity="0.22" /><rect x="66" y="34" width="54" height="54" rx="4" fill="none" stroke="currentColor" stroke-width="1" opacity="0.18" /><rect x="122" y="34" width="54" height="54" rx="4" fill="#3b82f6" opacity="0.22" /><rect x="122" y="34" width="54" height="54" rx="4" fill="none" stroke="currentColor" stroke-width="1" opacity="0.18" /><rect x="178" y="34" width="54" height="54" rx="4" fill="#3b82f6" opacity="0.22" /><rect x="178" y="34" width="54" height="54" rx="4" fill="none" stroke="currentColor" stroke-width="1" opacity="0.18" /><rect x="234" y="34" width="54" height="54" rx="4" fill="#3b82f6" opacity="0.22" /><rect x="234" y="34" width="54" height="54" rx="4" fill="none" stroke="currentColor" stroke-width="1" opacity="0.18" /><rect x="290" y="34" width="54" height="54" rx="4" fill="#3b82f6" opacity="0.22" /><rect x="290" y="34" width="54" height="54" rx="4" fill="none" stroke="currentColor" stroke-width="1" opacity="0.18" /><rect x="124" y="45" width="162" height="32" rx="4" fill="#a16207" opacity="0.8" /><text x="360" y="65" fill="currentColor" font-family="system-ui,sans-serif" font-size="12" opacity="0.85">SÔNG — khúc gỗ có ObstacleId 4803</text><text x="52" y="121" fill="currentColor" font-family="system-ui,sans-serif" font-size="11" opacity="0.65" text-anchor="end">Row 47</text><rect x="66" y="90" width="54" height="54" rx="4" fill="#22c55e" opacity="0.18" /><rect x="66" y="90" width="54" height="54" rx="4" fill="none" stroke="currentColor" stroke-width="1" opacity="0.18" /><rect x="122" y="90" width="54" height="54" rx="4" fill="#22c55e" opacity="0.18" /><rect x="122" y="90" width="54" height="54" rx="4" fill="none" stroke="currentColor" stroke-width="1" opacity="0.18" /><rect x="178" y="90" width="54" height="54" rx="4" fill="#22c55e" opacity="0.18" /><rect x="178" y="90" width="54" height="54" rx="4" fill="none" stroke="currentColor" stroke-width="1" opacity="0.18" /><rect x="234" y="90" width="54" height="54" rx="4" fill="#22c55e" opacity="0.18" /><rect x="234" y="90" width="54" height="54" rx="4" fill="none" stroke="currentColor" stroke-width="1" opacity="0.18" /><rect x="290" y="90" width="54" height="54" rx="4" fill="#22c55e" opacity="0.18" /><rect x="290" y="90" width="54" height="54" rx="4" fill="none" stroke="currentColor" stroke-width="1" opacity="0.18" /><circle cx="205" cy="117" r="15" fill="#f59e0b" /><circle cx="205" cy="117" r="15" fill="none" stroke="currentColor" stroke-width="2" /><text x="205" y="122" font-family="system-ui,sans-serif" font-size="14" font-weight="700" fill="#1f2937" text-anchor="middle">P</text><text x="360" y="121" fill="currentColor" font-family="system-ui,sans-serif" font-size="12" opacity="0.85">CỎ — bạn đang ở đây</text><path d="M205 98 L205 82" stroke="currentColor" stroke-width="3" fill="none" marker-end="url(#wt-arrow)" /><text x="66" y="168" fill="currentColor" font-family="system-ui,sans-serif" font-size="12" opacity="0.75">Bạn vuốt lên: (47, 5) → (48, 5), nhảy lên khúc gỗ</text><defs><marker id="wt-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="currentColor" /></marker></defs></svg>

Bạn đang ở ô `(47, 5)`. Bạn **vuốt lên** để nhảy tới `(48, 5)` — nhảy lên khúc gỗ.

Đồng hồ server lúc bạn bấm: **30.20 giây**.

> Trong game thật, "khúc gỗ" là một `Car` được lập lịch chứ không phải Actor. Nó có `Verdict = Carried`.
> Xem [obstacle.md](/v1/systems/obstacle/).

***

## Giai đoạn 1 — Ngón tay tới hàng đợi (trên máy bạn, 0ms)

### 1.1 Nhận cử chỉ

`AStudentRushPlayerControllerGas::HandleTouch` đã ghi lại vị trí lúc bạn **chạm**. Khi bạn **nhấc
tay**, nó tính:

```
delta = vịTríNhấcTay - vịTríChạmVào = (3, -95) pixel
```

Rồi đưa cho `FStudentRushSwipeResolver::ResolveSwipeDirection` cùng ba ngưỡng:

| Kiểm tra | Giá trị | Kết quả |
|---|---|---|
| Độ dài `95` có vượt `SwipeMinDistance = 40` không? | 95 > 40 | ✓ |
| Trục dọc có trội hơn trục ngang `SwipeAxisDominanceRatio = 1.12` lần không? | 95 / 3 = 31.7 | ✓ |

⇒ Kết luận: **`Forward`**.

> Nếu bạn chỉ chạm nhẹ (dưới 25px, dưới 0.25s), nó được coi là **tap**. Với cấu hình đang chạy
> (`bTapAlwaysMovesForward = False`), tap **không** làm gì cả.

### 1.2 Vào hàng đợi

Cử chỉ được đóng gói thành `FStudentRushInputIntent` và đẩy vào
`UStudentRushInputBufferSubsystem`. Nó nhận một **timer hết hạn** theo `TimeToLive` cấu hình trong
`DA_InputConfig`.

**Vì sao phải có hàng đợi?** Vì bạn hay vuốt nhanh hơn tốc độ nhân vật nhảy (0.35s/cú). Nếu vứt
bỏ cú vuốt đến sớm thì cảm giác "mất input". Nếu giữ mãi thì nhân vật đi thừa bước. Hàng đợi có
hạn sử dụng giải quyết cả hai.

### 1.3 Rút khỏi hàng đợi

`TryConsume()` hỏi Pawn: "nhận được không?" — `ACharacterGas::CanConsumeInput`:

| Kiểm tra | Trạng thái |
|---|---|
| Trận đang ở phase `Playing`? | ✓ |
| Bạn còn sống? | ✓ |
| Bạn **không** đang bay? | ✓ |
| Ability kích hoạt được? | ✓ |

Tất cả ✓ ⇒ `ConsumeInput` được gọi.

***

## Giai đoạn 2 — Máy bạn tự tính trước (0ms)

Đây là chỗ then chốt. Máy bạn **không hỏi server** — nó tự giải bài toán, rồi mới báo cho server biết.

`ACharacterGas::ConsumeInput` ([CharacterGas.cpp:299](../../Source/StudentRush/Private/CharacterGas/CharacterGas.cpp:299)):

```
MoveSeq     = 7                       <- số thứ tự, tăng dần
CarrierTime = 30.20                   <- giờ server, theo đồng hồ đã hiệu chỉnh của client
Direction   = Forward
```

Rồi nó **giải luôn nước đi**:

**Bước a — ô đích ở đâu?**
`ResolveMoveTargetFrom(Move, (47,5), Forward)`:

* Hỏi lưới: từ `(47,5)` đi tới thì sang Lane nào? Với `FlatShapePattern` ⇒ vẫn Lane 5.
* Ô đích = `(48, 5)`. Lane 5 nằm trong `0..9` ✓

**Bước b — đứng vào đó có sao không?**
`StudentRushResolveLanding(obstacle, occupancy)`:

| Nguồn tin | Giá trị ở ô `(48,5)` |
|---|---|
| Occupancy | `Blocked_Water` — nền là nước |
| Obstacle phủ lên | `Car 4803`, `Verdict = Carried` |
| **Kết quả** | `bCarried = true` — không chặn, không chết |

> Chú ý cách hai thông tin được cộng lại: **nền** nói "đây là nước, chết đuối", **obstacle** nói
> "có khúc gỗ, chở được". Kết quả cuối là "được chở". Đây là toàn bộ nội dung của
> `StudentRushResolveLanding` — nơi **duy nhất** trong dự án quyết định sống chết.

**Bước c — sẽ ngồi ở đâu trên khúc gỗ?**
`ResolveSeatForCellFrom((48,5), (47,5), <chưa có seat>)`:

```
Khúc gỗ 4803 lúc 30.20:  đầu gỗ ở Lane 4
Bạn sẽ đáp xuống:        Lane 5
                          |
                          v
Seat = (ObstacleId 4803, Offset = 5 - 4 = 1)
```

**Nhớ con số `Offset = 1` này** — nó sẽ theo bạn suốt phần còn lại.

**Bước d — gửi và nhảy**

```
Server_SubmitMovePayload(payload)     <- RPC Reliable, gửi NGAY
ASC->TryActivateAbility(...)          <- kích hoạt ability
```

Payload chứa: `MoveSeq=7`, `CarrierTime=30.20`, `Direction=Forward`, `OriginCell=(47,5)`,
`TargetCell=(48,5)`, `DestSeat=(4803, 1)`.

> **Thứ tự có ý nghĩa**: payload gửi **trước** activation. Cả hai đều `Reliable` trên cùng một kết
> nối nên Unreal bảo đảm thứ tự — payload luôn tới server trước. Nhờ vậy server chỉ cần lấy cái cũ
> nhất trong hàng, không cần ghép cặp bằng ID.

### Nhân vật nhảy ngay bây giờ

Ability chạy nhánh client → `StartJumpMove(...)`. Trên màn hình bạn, nhân vật **đã đang bay**.
Tổng thời gian từ lúc nhấc tay: gần bằng 0.

Trong lúc bay:

* `CarrierSeat` bị **xoá** (bạn không ngồi trên gì cả khi đang bay)
* `PendingJumpSeat = (4803, 1)` — chỗ sẽ ngồi khi đáp
* Nước đi được đẩy vào hàng chờ xác nhận: `PendingMoves = [ {seq 7, Forward, 30.20} ]`

***

## Giai đoạn 3 — Server phân xử (80ms)

Gói tin tới server. Đồng hồ server giờ là **30.29**.

### 3.1 Nhận payload

`Server_SubmitMovePayload_Implementation`:

```
CarrierTime của client       = 30.20
kẹp vào khoảng [Now-2, Now]  = [28.29, 30.29]   -> 30.20 hợp lệ, giữ nguyên
ServerArrivalTime            = 30.29            <- SERVER tự ghi, không tin client
```

> Server **không tin** giá trị thời gian client gửi một cách vô điều kiện: nó kẹp vào cửa sổ 2
> giây, và tự ghi mốc lúc gói tin tới nơi. Hàng đợi tối đa 8 payload, quá thì bỏ cái cũ nhất.

### 3.2 Kiểm tra hợp lệ

`UStudentRushGA_GridMove::ActivateAbility`, nhánh `HasAuthority`:

```
CanServerAcceptMoveAt(30.20)?
   Bạn có đang bay không (theo server)?  Không  ->  CHẤP NHẬN
```

> Nếu bạn spam vuốt, kiểm tra này bắt hai cú nhảy phải cách nhau ít nhất `MoveDuration = 0.35s`
> **theo đồng hồ client**. Không qua ⇒ `ServerRejectMove` (xem [Giai đoạn 6](#giai-đoạn-6--nếu-server-từ-chối)).

### 3.3 Tua ngược thế giới

Đây là phần thú vị nhất. Server đang ở giây 30.29, nhưng bạn bấm lúc 30.20. Trong 90ms đó **khúc
gỗ đã trôi**. Nếu server phân xử ở 30.29 thì bạn có thể chết oan.

| Bước | Phép tính | Kết quả |
|---|---|---|
| `GetRewindBudget()` | `clamp(ping/2 + 0.15, 0.25, 0.60)`<br />= `clamp(0.160/2 + 0.15, 0.25, 0.60)`<br />= `clamp(0.23, 0.25, 0.60)` | **`0.25`** — sàn 0.25s, vì kênh Reliable phải chờ gửi lại |
| `QueueWait` | `30.29 − 30.29` | `0.00` — payload không phải nằm chờ |
| `Budget` | `0.25 + 0.00` | `0.25` |
| `RewindTime` | `max(30.20, 30.29 − 0.25)`<br />= `max(30.20, 30.04)` | **`30.20`** — tua về **đúng** mốc bạn bấm |

> **Vì sao có trần 0.60s?** Vì đây cũng chính là **cửa sổ gian lận**. Client khai mốc càng xa quá
> khứ thì càng có lợi. Trần chặn điều đó lại. Khi bị chặn, log ghi `siet=1`.

Rồi:

```cpp
FStudentRushScopedWorldTime WorldRewind(NetSub, 30.20);
// ==> trong phạm vi này, TOÀN BỘ thế giới trở về giây 30.20:
//     obstacle, ván trôi, border, tất cả
OriginCell = MoveComp->GetMoveOriginCell(false);   // (47,5)
```

### 3.4 So với thứ client khai

Server tính độc lập, rồi **đối chiếu**:

| Thứ | Server tự tính | Client khai | Xử lý |
|---|---|---|---|
| Ô xuất phát | `(47,5)` | `(47,5)` | Khớp ⇒ dùng |
| Ô đích | `(48,5)` | `(48,5)` | Khớp ⇒ dùng |
| Seat | `(4803, 1)` | `(4803, 1)` | Cùng `ObstacleId` ⇒ **dùng của client** |

> **Sao lại dùng của client?** Vì `Offset` được tính bằng `ô − vị trí đầu ván`, mà vị trí đầu ván
> là **hàm bậc thang** của thời gian. Server và client lệch đồng hồ 20ms mà rơi đúng chỗ bậc thang
> nhảy thì `Offset` lệch **nguyên một ô** — và bạn bị kéo sang ô khác ngay sau khi đáp.
>
> Chốt một lần ở client rồi cho server duyệt thì hết bất định. Server vẫn chặn: chỉ duyệt khi lệch
> **không quá 1 ô**. Chi tiết: [ADR-0002](/v1/decisions/0002-client-chot-destseat/).

### 3.5 Chốt

`ServerCommitMove(...)` ghi vào `NetState`:

| Trường | Giá trị | Ý nghĩa |
|---|---|---|
| `StartRow` / `StartLane` | `47, 5` | Điểm xuất phát |
| `StartSeat` | *(không có)* | — |
| `HopStartTime` | `30.29` | Giờ **server** lúc chốt |
| `MoveKind` | `Move` | — |
| `Row` / `Lane` | `48, 5` | Điểm đến |
| `Seat` | `(4803, 1)` | Chỗ sẽ ngồi khi đáp |
| `LastProcessedMoveSeq` | `7` | **Watermark** |
| `bJumping` | `true` | — |
| `HopIndex` | `…+1` | — |
| `RecentHops` | `+= { hop mới }` | Giữ 4 cái gần nhất |

rồi gọi `ForceNetUpdate()` để đẩy đi ngay, không đợi nhịp replicate.

Server cũng **tự chạy cú nhảy trên bản mô phỏng của nó** (`ExecuteMoveLogic` được gọi ở cả hai nhánh).

***

## Giai đoạn 4 — Máy bạn nhận kết quả (160ms)

`NetState` tới nơi ⇒ `OnRep_NetState` ⇒ vì bạn là chủ nhân vật ⇒ `OnRepAsOwner`
([StudentRushGridMovementComponent.cpp:129](../../Source/StudentRush/Private/CharacterGas/StudentRushGridMovementComponent.cpp:129)):

* `Watermark = 7` ⇒ xoá mọi `PendingMove` có `MoveSeq ≤ 7` ⇒ `PendingMoves = []` (rỗng)
* `Cell = (48,5)` và `Seat = (4803, 1)`, cả hai lấy từ `NetState`
* Không còn nước nào trong hàng ⇒ **không phải replay gì cả**
* `ApplyReconciledState((48,5), (4803,1))`

Vì bạn **vẫn đang bay** (mới 160ms trong tổng 350ms), hàm này chỉ cập nhật `PendingJumpSeat`,
**không** dịch chuyển hình ảnh. Người chơi không thấy giật gì cả.

### Nếu bạn đã vuốt thêm một cú nữa trong lúc chờ?

Giả sử ở 100ms bạn vuốt sang phải (`MoveSeq = 8`). Lúc gói tin của nước 7 về, hàng chờ còn
`[{seq 8, Right, 30.30}]`. Client sẽ **phát lại** nước 8 lên trên kết quả server đã chốt:

Bắt đầu từ `Cell = (48,5)`, `Seat = (4803,1)` — sự thật từ server. Rồi phát lại nước 8:

| Bước | Việc |
|---|---|
| 1 | Đặt đồng hồ về `30.30` — mốc client bấm nước 8 |
| 2 | Vì có `Seat` nên tính lại ô thật: khúc gỗ đã trôi, giờ ở `(48,6)` |
| 3 | Đi sang phải ⇒ `(48,7)` |
| 4 | `Seat` mới ⇒ tính lại |

⇒ `Cell` cuối = **`(48,7)`**

Đây chính là **reconciliation**: giữ nguyên sự thật từ server, rồi áp lại những nước server chưa
kịp xử lý. Nếu kết quả khác dự đoán cũ, hình ảnh sẽ **trượt mượt** về chỗ đúng nhờ `RenderOffset`,
không nhảy giật.

***

## Giai đoạn 5 — Hạ cánh (350ms)

### Trên máy bạn

```
OnLocalJumpFinished()
   CarrierSeat     = PendingJumpSeat = (4803, 1)   <- giờ bạn ĐANG NGỒI trên khúc gỗ
   PendingJumpSeat = (xoá)
```

Từ giây phút này, vị trí hình ảnh của bạn được tính bằng: *"đầu khúc gỗ 4803 đang ở đâu, cộng 1 ô"*.
Khúc gỗ trôi, bạn trôi theo, mỗi frame tính lại. Không ai phải đẩy bạn từng bước.

### Trên server

```
OnLocalJumpFinished() -> vì có quyền -> ServerResolveLanding()

   bJumping = false
   LandingTime = ServerLastAcceptedClientTime + Duration
               = 30.20 + 0.35
               = 30.55                    <- mốc CLIENT đáp, không phải giờ server
```

> Chỗ này rất dễ sai: server phân xử điểm đáp tại **30.55**, tức là mốc *client* đáp, chứ không
> phải giờ hiện tại của server. Nếu dùng giờ server thì bạn bị phân xử ở một thời điểm mà khúc gỗ
> đã trôi thêm — và có thể chết oan.

Rồi gọi `JudgePlayerAt(bạn, 30.55)`
([StudentRushObstacleSubsystem.cpp:273](../../Source/StudentRush/Private/Gameplay/Obstacle/StudentRushObstacleSubsystem.cpp:273)):

```
Bước 1: Bạn có Seat -> tính ô thật ra
        Luc 30.55, khuc go 4803 co dau o Lane 5
        O cua ban = Lane 5 + Offset 1 = Lane 6
        -> Bạn đang ở (48, 6)     (không phải (48,5) nữa! Gỗ đã trôi.)

        Lane 6 còn nằm trong 0..9?  ✓
        (Neu go cho ban ra ngoai rìa -> CHET DUOI)

        Cap nhat o luoi phia server: ServerSetCellDerived(48, 6)

Buoc 2: Phan xu o (48,6) luc 30.55
        occupancy = Blocked_Water
        obstacle  = Car 4803, Verdict = Carried
        -> StudentRushResolveLanding -> bCarried
        -> Giu nguyen Seat. Ban song.
```

### Từ đây trở đi

Mỗi tick của server, `JudgePlayerAt` chạy lại. Khúc gỗ trôi ⇒ ô của bạn được tính lại ⇒ khi gỗ đưa
bạn tới bờ bên kia (hoặc ra khỏi rìa lưới), kết quả sẽ khác.

> **Chú ý về hiệu năng**: server **không** ép gửi vị trí mỗi bước gỗ trôi. Cả client sở hữu lẫn
> người xem đều tự tính ô từ Seat. Ô lưới phía server chỉ để border, sinh hàng và tính điểm dùng.

***

## Giai đoạn 6 — Nếu server từ chối

Giả sử ô đích bị chặn theo cách nhìn của server (khúc gỗ đã trôi qua, không ai đỡ bạn):

```
Server:
   ResolveMoveTargetFrom(...) trả về false
   -> ServerRejectMove(7)         : NetState.LastProcessedMoveSeq = 7, ForceNetUpdate
   -> RejectPredictionKey(...)    : báo client gỡ cost/cooldown đã trừ trước
   -> EndAbility(bWasCancelled = true)
```

Client nhận `NetState` với watermark = 7 nhưng ô **vẫn là ô cũ** `(47,5)`. `OnRepAsOwner` xoá nước
7 khỏi hàng chờ, hoà giải ra `(47,5)` ⇒ nhân vật **trượt mượt trở về** ô cũ.

> **Hai cơ chế gỡ khác nhau, đừng nhầm**:
>
> * **Watermark** (`LastProcessedMoveSeq`) gỡ **chuyển động**
> * **Prediction key** của GAS gỡ **cost/cooldown**
>
> Chúng hoàn toàn tách rời.

***

## Người bạn của bạn nhìn thấy gì

Trên **máy của người bạn**, nhân vật của bạn là `SimulatedProxy`. Đường đi hoàn toàn khác:

```mermaid
flowchart TD
    A["NetState tới nơi"] --> B["OnRepAsProxy"]
    B --> C["ProxyEnqueueFromNetState()<br/>lấy các Hop mới từ RecentHops[] xếp vào hàng"]
    C --> D["Phát lại từng Hop, dùng <b>đồng hồ cục bộ</b>"]
```

Ba điểm khác biệt đáng chú ý:

**1. Có độ trễ cố ý (jitter buffer).** Hop được giữ lại một khoảng trước khi phát. Mục đích: gấp
độ mất gói, để mạng phập phù không làm nhân vật giật. Khoảng trễ này **tự điều chỉnh**: xấu đi thì
nới ngay, tốt lên thì thu từ từ.

**2. Không đọc `HopStartTime` để tính tiến độ cú nhảy.** Nghe có vẻ ngược đời, nhưng có lý do: khi
phải vá một hop đã bị mất, hop đó *đã quá hạn* theo giờ server ⇒ tiến độ bị kẹp về 1 ⇒ cú nhảy bị
bỏ qua hoàn toàn, nhân vật dịch chuyển tức thời. Dùng đồng hồ cục bộ thì mọi cú nhảy đều chạy đủ
cung, chỉ trễ hơn.

**3. Hai đầu mút được tính lại mỗi frame.** Điểm xuất phát và điểm đến của cú nhảy đều được giải
lại ở giờ hiện tại. Đầu nào nằm trên ván thì trôi theo ván. Đây là lý do bạn không thấy nhân vật
người khác lơ lửng cạnh khúc gỗ đang chạy.

***

## Toàn cảnh

```mermaid
sequenceDiagram
    participant B as Máy bạn
    participant S as Server

    Note over B: 0ms — vuốt vào hàng đợi<br/>giải nước đi, tạo Seat (4803, 1)<br/>NHÂN VẬT NHẢY NGAY
    B->>S: gửi payload
    Note over S: 80ms — payload tới nơi<br/>tua thế giới về 30.20<br/>phân xử, duyệt Seat client khai<br/>ghi NetState, ForceNetUpdate
    S-->>B: gửi NetState về
    Note over B: 160ms — NetState tới nơi<br/>watermark 7 xoá nước 7<br/>phát lại các nước còn chờ<br/>(đang bay nên chưa đổi hình ảnh)
    Note over B: 350ms — hạ cánh<br/>CarrierSeat = (4803, 1)<br/>BẮT ĐẦU TRÔI THEO GỖ
    Note over S: 350ms — hạ cánh<br/>ServerResolveLanding()<br/>JudgePlayerAt(t = 30.55)<br/>tính ô thật: (48, 6)<br/>kết luận: Carried → sống
```

***

## Bạn vừa đi qua những hệ thống nào

| Hệ thống | Vai trò trong ví dụ này | Đọc thêm |
|---|---|---|
| Input | Vuốt → hướng → hàng đợi | [input.md](/v1/systems/input/) |
| Grid | Ô đích ở đâu, nền là gì | [grid-map.md](/v1/systems/grid-map/) |
| Obstacle | Khúc gỗ ở đâu lúc 30.20 và lúc 30.55 | [obstacle.md](/v1/systems/obstacle/) |
| Movement | Dự đoán, hoà giải, nội suy | [movement-net.md](/v1/systems/movement-net/) |
| Mạng | Netclock, jitter buffer, rewind — ba cơ chế bạn vừa thấy chạy | [network.md](/v1/systems/network/) |
| Match | Vì sao input chỉ được nhận ở phase `Playing` | [match-flow.md](/v1/systems/match-flow/) |

***

## Tự kiểm tra hiểu bài

Trả lời được năm câu này thì bạn đã nắm phần cốt lõi:

1. Vì sao client tự giải nước đi thay vì hỏi server?
2. Vì sao `Offset = 1` không đổi dù khúc gỗ trôi đi?
3. Vì sao server phân xử điểm đáp ở giây **30.55** chứ không phải giờ hiện tại của nó?
4. Nếu ping của bạn là 1.5 giây, `RewindTime` sẽ bằng bao nhiêu, và điều đó gây hậu quả gì?
5. Vì sao proxy dùng đồng hồ cục bộ thay vì `HopStartTime`?

<details>
  <summary>Gợi ý đáp án</summary>

  1. Để nhân vật nhảy ngay, không đợi mạng. Server vẫn là bên chốt cuối cùng.
  2. Vì Seat ghi vị trí **so với khúc gỗ**, không phải so với bản đồ. Gỗ trôi thì cả gỗ lẫn người
     cùng trôi, khoảng cách giữa hai thứ không đổi.
  3. Vì đó là mốc mà **client** đáp. Phân xử ở giờ server thì thế giới đã trôi thêm 90ms, người chơi
     dễ chết oan.
  4. `Budget` bị kẹp ở trần **0.60s**, nên `RewindTime = ServerNow − 0.60`, lớn hơn mốc bạn khai ⇒
     log ghi `siet=1`. Server phân xử ở một thời điểm sau lúc bạn bấm ⇒ bạn có thể chết oan. Đây là
     cái giá phải trả để chặn gian lận.
  5. Vì hop bị mất rồi vá lại đã quá hạn theo giờ server; dùng giờ server thì tiến độ kẹp về 1 và cú
     nhảy bị bỏ, nhân vật dịch chuyển tức thời.
</details>
