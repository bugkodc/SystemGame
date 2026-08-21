---
title: "Di chuyển & Netcode"
description: "Mô hình Gambetta một nước đi: client dự đoán, server duyệt, hai bên hoà giải."
---
Owner: — · Kiểm chứng lần cuối: 2026-08-19

## Trang này nói về cái gì

Làm sao để người chơi ping 200ms vẫn thấy nhân vật nhảy **ngay lập tức**, mà server vẫn là bên
quyết định cuối cùng, và không ai bị chết oan.

Đây là hệ thống phức tạp nhất dự án. Trang này đi từ ý tưởng đơn giản tới chi tiết.

> **Trang này nói về CHUYỂN ĐỘNG** — nước đi được dự đoán, chốt và hoà giải ra sao.
>
> Ba cơ chế mạng ở tầng dưới (**Netclock**, **Jitter Buffer**, **Rewind**) — cách chúng đo, lọc,
> đệm, tua ngược, và tắt đi thì hỏng gì — nằm ở trang riêng: **[network.md](/systems/network/)**.

Code: [StudentRushGridMovementComponent](../../Source/StudentRush/Public/CharacterGas/StudentRushGridMovementComponent.h) ·
[StudentRushGA_GridMove](../../Source/StudentRush/Public/Input/StudentRushGA_GridMove.h) ·
[Net/](../../Source/StudentRush/Public/Net/)

## Trước khi đọc

**Bắt buộc**: [Theo dấu một nước đi](/guides/walkthrough-mot-nuoc-di/) — trang đó đi qua một
ví dụ cụ thể với số thật. Trang này giải thích *cơ chế*, trang kia cho bạn *trực giác*.

Nếu chưa quen Unreal replication: [Unreal primer](/guides/unreal-primer/).

## Mục lục

1. [Ý tưởng lớn, kể bằng ba bước](#ý-tưởng-lớn-kể-bằng-ba-bước)
2. [Ba vai trò của một cỗ máy (Motion Role)](#ba-vai-trò--hiểu-cái-này-trước)
3. [Kiểu dữ liệu qua mạng (NetState, NetHop, MovePayload)](#fstudentrushnetstate--gói-dữ-liệu-duy-nhất)
4. [Cách một nước đi diễn ra (Chu trình Gambetta)](#toàn-cảnh-một-nước-đi)
5. [Hoà giải (Client Reconciliation & Watermark)](#phía-client-sở-hữu-hoà-giải)
6. [Bạn sẽ đụng vào đây khi](#bạn-sẽ-đụng-vào-đây-khi)
7. [Luật không được phá](#luật-không-được-phá)
8. [Khi hỏng thì tra ở đây (Troubleshooting)](#khi-hỏng-thì-tra-ở-đây)
9. [Đọc log](#đọc-log)

---

## Ý tưởng lớn, kể bằng ba bước

### Bước 1 — Vấn đề

Bạn vuốt màn hình. Có hai lựa chọn tệ:

| Cách làm | Vấn đề |
|---|---|
| Đợi server trả lời rồi mới nhảy | Ping 200ms ⇒ nhân vật nhảy sau 200ms ⇒ game cảm giác như bùn |
| Cho client tự quyết hoàn toàn | Ai cũng hack được |

### Bước 2 — Giải pháp cổ điển (mô hình Gabriel Gambetta)

```
1. Client nhay NGAY, khong doi ai.        <- client-side prediction
2. Client gui thao tac len server.
3. Server phan xu, gui ket qua that ve.
4. Neu ket qua khac du doan, client SUA LAI.  <- server reconciliation
5. Nhan vat NGUOI KHAC thi noi suy, hoi tre mot chut cho muot.  <- entity interpolation
```

### Bước 3 — Chỗ StudentRush khó hơn game thường

Trong game bắn súng, "vị trí" là một điểm trong không gian, không đổi theo thời gian. Ở đây, người
chơi có thể đứng trên **ván trôi** — mục tiêu di chuyển. Nên:

> "Ô số 5" ở máy này lúc 30.20s **không phải** "ô số 5" ở máy kia lúc 30.25s.

Và tệ hơn: vị trí ván là **hàm bậc thang** (ván nhảy từ ô này sang ô kia, không trượt liên tục).
Lệch đồng hồ 20ms mà rơi đúng chỗ bậc nhảy thì kết quả lệch **nguyên một ô**, không phải lệch một chút.

Hai giải pháp riêng của dự án cho chuyện này:

| Giải pháp | Ý tưởng | ADR |
|---|---|---|
| **Seat** | Ghi vị trí **so với ván**, không phải so với bản đồ. Ván trôi thì cả hai cùng trôi, khoảng cách không đổi. | [ADR-0001](/decisions/0001-seat-la-obstacle-id-va-offset/) |
| **Client chốt chỗ đáp** | Client tính `Seat` một lần rồi gửi lên; server duyệt thay vì tự tính lại. | [ADR-0002](/decisions/0002-client-chot-destseat/) |

---

## Ba vai trò — hiểu cái này trước

Cùng một máy có vai trò **khác nhau** với các nhân vật khác nhau. Đây là chỗ người mới hay rối.

```mermaid
graph TD
    Authority["1. Authority (Server)"] -->|Chốt luật & Commit| Rep["Replicate NetState"]
    Rep --> PredictingOwner["2. PredictingOwner (Máy người nhảy)"]
    Rep --> SimulatedProxy["3. SimulatedProxy (Máy người xem)"]
    PredictingOwner -.->|Dự đoán trước & Hoà giải sau| PredictingOwner
    SimulatedProxy -.->|Jitter Buffer & Phát lại trễ| SimulatedProxy
```

```
   Ban va ban A cung choi. Ban A la host (listen server).

   +---------------------------+     +---------------------------+
   |    MAY CUA BAN            |     |    MAY CUA BAN A (host)   |
   +---------------------------+     +---------------------------+
   | nhan vat cua BAN:         |     | nhan vat cua BAN:         |
   |    PredictingOwner        |     |    Authority              |
   |    (du doan, nhay ngay)   |     |    (chot ket qua)         |
   |                           |     |                           |
   | nhan vat cua A:           |     | nhan vat cua A:           |
   |    SimulatedProxy         |     |    Authority              |
   |    (noi suy, hoi tre)     |     |    (chot, va cung la chu) |
   +---------------------------+     +---------------------------+
```

| Vai trò | Ai | Làm gì |
|---|---|---|
| `Authority` | server (kể cả standalone và listen host) | Chốt kết quả tại chỗ. **Không** chạy hàng chờ dự đoán, **không** chạy bộ đệm nội suy. |
| `PredictingOwner` | client sở hữu nhân vật | Nhảy ngay, rồi hoà giải khi kết quả server về |
| `SimulatedProxy` | client nhìn nhân vật người khác | Xếp hàng các cú nhảy nhận được rồi phát lại có độ trễ |

Tính bằng `GetMotionRole()`
([StudentRushGridMovementComponent.cpp:40](../../Source/StudentRush/Private/CharacterGas/StudentRushGridMovementComponent.cpp:40)) —
tính một lần, rẽ nhánh một lần. Trộn ba luồng này với nhau là nguồn bug.

---

## Cách nó hoạt động

### Toàn cảnh một nước đi

```mermaid
sequenceDiagram
    autonumber
    participant Client as Local Client (PredictingOwner)
    participant Server as Server Authority

    Client->>Client: 1. Dự đoán ô đích & Seat -> Nhảy ngay!
    Client->>Server: 2. RPC: Server_SubmitMovePayload(CarrierTime, MoveSeq)
    Server->>Server: 3. Tua ngược thế giới về CarrierTime -> Phân xử & Commit
    Server-->>Client: 4. Replicate NetState (Watermark = MoveSeq)
    Client->>Client: 5. OnRepAsOwner -> Xoá nước đã xong & Hoà giải
```

```
 CLIENT (chu nhan vat)                    SERVER
 -------------------------------------------------------------------
 ConsumeInput
   MoveSeq = 7
   CarrierTime = gio server hien tai
   tu giai: o dich + Seat dich
   Server_SubmitMovePayload  ------------>  xep vao hang IncomingPayloads
   TryActivateAbility (LocalPredicted) -->  ActivateAbility nhanh Authority
   ActivateAbility nhanh client               TakeMovePayload  (lay cai cu nhat)
     PushPendingMove(7, ...)                  CanServerAcceptMoveAt?
     StartJumpMove(...)   NHAY NGAY           tua the gioi ve CarrierTime
                                              giai o dich + Seat
                                              doi chieu voi thu client khai
                                              ServerCommitMove -> ghi NetState
                                    <-------  ForceNetUpdate
 OnRep_NetState
   OnRepAsOwner
     watermark -> xoa nuoc da xong
     phat lai nuoc con cho
     ApplyReconciledState
```

### `FStudentRushNetState` — gói dữ liệu duy nhất

Mọi thứ về chuyển động của một nhân vật đi qua **một** biến replicate:

| Trường | Vai trò |
|---|---|
| `HopIndex` | Tăng đơn điệu mỗi lần server chốt một nước |
| `RecentHops[]` | **4 cú nhảy gần nhất**, mới nhất ở cuối — để proxy vá lỗ khi mất gói |
| `Row`, `Lane` | Ô đích hiện tại |
| `StartRow`, `StartLane`, `StartSeat` | Điểm xuất phát của cú nhảy đang diễn ra |
| `HopStartTime` | Giờ server lúc cất cánh |
| `MoveKind` | Suy ra thời lượng bay |
| `Seat` | Chỗ ngồi hiện tại — hoặc chỗ **sẽ ngồi khi đáp** nếu đang bay |
| `LastProcessedMoveSeq` | **Watermark** — mọi nước có số ≤ đây đã xử lý xong |
| `bJumping`, `Direction` | Trạng thái hiển thị |

**Cú nhảy được mô tả bằng *trạng thái*, không phải bằng *sự kiện*.**

Nghe trừu tượng, nhưng hệ quả rất cụ thể:

```
Neu dung RPC su kien "nhan vat vua nhay":
   Reliable   -> mat goi thi phai gui lai, ca chuoi sau bi ket, nhan vat dung hinh roi vot len
   Unreliable -> mat goi thi MAT LUON cu nhay do, nhan vat dich chuyen tuc thoi

Neu dung property replication (cach dang dung):
   mat goi -> lan sau nhan gia tri MOI NHAT
           -> it animation hon, nhung VI TRI KHONG BAO GIO SAI
```

Và struct được serialize **nguyên khối** (`NetSerialize` tự viết), nên không thể xảy ra chuyện
client nhận `Row` mới mà `Lane` còn cũ. Chi tiết:
[ADR-0003](/decisions/0003-netstate-serialize-nguyen-khoi/).

> **Sao không sợ hai cú nhảy bị gộp làm một lần cập nhật?** Vì `CanServerAcceptMoveAt` cưỡng chế
> hai cú cách nhau ít nhất `MoveDuration` (0.35s), dài hơn nhịp replicate (0.1s), và mỗi lần chốt
> còn gọi `ForceNetUpdate`.

---

### Phía server: tua ngược thế giới

Đây là phần "ma thuật" của hệ thống.

```cpp
FStudentRushScopedWorldTime WorldRewind(NetSub, 30.20);
// Trong pham vi nay, TOAN BO the gioi tro ve giay 30.20:
//   obstacle, van troi, border, tat ca
OriginCell = MoveComp->GetMoveOriginCell(false);
// ra khoi pham vi -> the gioi tro lai gio hien tai
```

Nó làm được vì obstacle là hàm thuần của thời gian — xem [obstacle.md](/systems/obstacle/).

**Tua ngược bao xa?**

```
GetRewindBudget() = clamp(ping/2 + 0.15s, 0.25s, 0.60s)
```

| Con số | Vì sao |
|---|---|
| `ping/2` | Độ trễ một chiều — thời gian gói tin thật sự mất để tới |
| `+ 0.15s` | Đệm cho biến động mạng |
| **sàn 0.25s** | Kênh `Reliable` phải chờ gửi lại khi mất gói. Độ trễ đó tồn tại **ngay cả khi ping = 0**. |
| **trần 0.60s** | Đây đồng thời là **cửa sổ gian lận**. Client khai mốc càng xa quá khứ càng có lợi. |

Cộng thêm `QueueWait` — thời gian payload nằm chờ trong hàng vì cú nhảy trước chưa xong. Server tự
đo mốc này (`ServerArrivalTime`), không tin client, nên cộng vào là an toàn.

Khi bị chặn bởi trần, log ghi `siet=1`. Lúc đó server phân xử ở một thời điểm **sau** lúc bạn bấm —
và bạn có thể chết oan. Đó là cái giá phải trả để chặn gian lận.

**Server không tin client vô điều kiện**, nhưng cũng không tự tính lại tất cả:

| Thứ | Cách xử lý |
|---|---|
| `CarrierTime` | Kẹp vào `[Now - 2s, Now]` |
| `ServerArrivalTime` | Server tự ghi, bỏ qua giá trị client gửi |
| `OriginCell` | Server tự giải ở hai mốc; nếu client khai lệch **≤ 1 ô** thì dùng của client |
| `DestSeat` | Cùng `ObstacleId` ⇒ dùng của client. Server "mù" ⇒ duyệt nếu lệch ≤ 1 ô. |

Chặn biên độ 1 ô là thứ giữ cho việc tin client không thành lỗ hổng.

---

### Phía client sở hữu: hoà giải

Khi `NetState` về, `OnRepAsOwner`
([StudentRushGridMovementComponent.cpp:129](../../Source/StudentRush/Private/CharacterGas/StudentRushGridMovementComponent.cpp:129)):

```
1. Watermark = NetState.LastProcessedMoveSeq
      -> xoa moi nuoc trong hang cho co so <= watermark
         (server da xu ly xong, khong can giu nua)

2. Bat dau tu SU THAT cua server: Cell va Seat trong NetState

3. Phat lai tung nuoc con lai trong hang:
      dat dong ho ve dung moc client bam nuoc do
      neu dang co Seat -> tinh lai o that tu Seat
      giai o dich va Seat moi

4. ApplyReconciledState(cell, seat)
      dang bay  -> chi ghi PendingJumpSeat, KHONG doi hinh anh
      dung yen  -> doi Seat, giu RenderOffset de hinh anh truot muot ve cho moi
```

Ví dụ cụ thể (bạn vuốt hai lần liên tiếp, server mới xử lý xong cú thứ nhất):

```
Hang cho truoc khi nhan:  [ nuoc 7, nuoc 8 ]
NetState ve:              watermark = 7, Cell = (48,5), Seat = (4803, offset 1)

Buoc 1: xoa nuoc 7        -> hang cho con [ nuoc 8 ]
Buoc 2: bat dau tu (48,5), Seat (4803,1)
Buoc 3: phat lai nuoc 8
           dat dong ho ve moc bam nuoc 8
           co Seat -> o that luc do: van da troi, o = (48,6)
           nuoc 8 la "sang phai" -> (48,7)
Buoc 4: ket qua cuoi = (48,7)
```

> **`RenderOffset` là gì?** Nếu hoà giải ra ô khác dự đoán, nhân vật phải sang ô đúng — nhưng
> *nhảy phịch* sang đó thì xấu. `RenderOffset` giữ lại độ lệch hình ảnh rồi cho nó tiêu tán dần,
> nên người chơi thấy nhân vật **trượt mượt** về chỗ đúng.

---

### Phía client nhìn người khác: nội suy

`OnRepAsProxy` đi một đường hoàn toàn khác:

```
NetState toi noi
   -> lay cac Hop moi tu RecentHops[] xep vao ProxyQueue
   -> phat lai tung Hop bang DONG HO CUC BO
```

Ba đặc điểm, mỗi cái có lý do riêng:

**1. Có độ trễ cố ý (jitter buffer).**
Hop được giữ lại một khoảng trước khi phát, để gấp độ mất gói. Khoảng này **tự điều chỉnh** qua
`FStudentRushAdaptiveValue`: **nới nhanh, thu chậm** — mạng xấu đi thì phản ứng ngay, tốt lên thì
bỏ từ từ để không dao động.

> Chi tiết tinh tế: nó thu theo **thời gian thực**, không theo số lần gọi. Vì nguồn đo chỉ báo vài
> lần mỗi giây (mỗi bước nhảy một lần) — tính theo số lần thì một sự cố đơn lẻ sẽ giữ giá trị cao
> hàng chục giây.

**2. Không đọc `HopStartTime` để tính tiến độ cú nhảy.**
Nghe ngược đời, nhưng: khi vá một hop đã bị mất, hop đó **đã quá hạn** theo giờ server ⇒ tiến độ
kẹp về 1 ⇒ cú nhảy bị bỏ qua hoàn toàn, nhân vật dịch chuyển tức thời. Đồng hồ cục bộ cho mọi cú
nhảy chạy đủ cung, chỉ trễ hơn — đúng điều đặc tả cho phép.

**3. Hai đầu mút được giải lại mỗi frame.**
Điểm xuất phát và điểm đến đều tính lại ở giờ hiện tại. Đầu nào nằm trên ván thì trôi theo ván.
Đây là lý do bạn không thấy nhân vật người khác lơ lửng cạnh khúc gỗ đang chạy.

---

## Bảng nước đi

| Kind | Đi mấy ô | Thời lượng | Bán kính dò ô an toàn |
|---|---|---|---|
| `Move` | 1 | `ACharacterGas::JumpDuration` (mặc định 0.35s) | 0 — phải đáp đúng ô kề |
| `Dash` | 2 | 0.12s | 3 |
| `Teleport` | 3 | 0.001s | 4 |

Nguồn: [StudentRushNetMoveTypes.cpp:79](../../Source/StudentRush/Private/Net/StudentRushNetMoveTypes.cpp:79)

`Dash` và `Teleport` dò xoắn ốc tìm ô an toàn gần nhất (`FindSpiralNearestSafeCell`) nếu ô đích
không dùng được. `Move` thì không — không đáp được là không nhảy.

> **Server và client BẮT BUỘC dùng chung bảng này.** Mốc điểm đáp là `CarrierTime + Duration`.
> Lệch thời lượng bay là lệch luôn chỗ ngồi trên ván khi đáp.

---

## Đồng hồ mạng

`UStudentRushNetSubsystem` là **cửa duy nhất** để đọc giờ:

```cpp
float Now = GetWorld()->GetSubsystem<UStudentRushNetSubsystem>()->Now();
```

- Trên server: trả thẳng giờ server.
- Trên client: trả giờ server **đã hiệu chỉnh và làm mượt**.

Cách đo: `Server_RequestWorldTime` / `Client_ReportWorldTime` (Unreliable), bắn 20Hz trong 5 giây đầu vào level (~100 mẫu) dùng mốc `PreciseWorldTime` độ phân giải micro-giây; lấy min offset trong 3 mẫu RTT thấp nhất để chốt (`bLocked`), sau đó dừng hẳn RPC; có watchdog `WatchForDrift` tự đo lại khi lệch giờ.

Số liệu đọc được: `GetBestRTT()`, `GetRTTp95()`, `GetRTTSpread()`, `GetLossRate()`,
`IsConverged()` (đã chốt offset chưa).

> **Vì sao phải một cửa duy nhất?** Vì `Now()` đã được làm mượt còn `GetServerWorldTimeSeconds()`
> thì **nhảy bậc** mỗi lần đồng bộ. Nếu obstacle chạy đồng hồ này còn border chạy đồng hồ kia, hai
> thứ sẽ không đồng ý với nhau về "bây giờ là mấy giờ" — và bạn có một bug rất khó tìm.

---

## Công tắc A/B

Project Settings ▸ Student Rush Settings ▸ **NetSystem** — ba cơ chế bật/tắt được để so sánh trực
tiếp trong cùng một trận:

| Cờ | Đang chạy | Tắt thì sao |
|---|---|---|
| `bNetClock` | **True** | Dùng `GetServerWorldTimeSeconds()` gốc, lệch một chiều latency |
| `bJitterBuffer` | **True** | Proxy phát ngay khi nhận, mất gói sẽ thấy khung rơi vọt |
| `bRewind` | **True** | Server phân xử tại giờ hiện tại của nó, không tua về mốc client |

> Đây là **cấu hình dự án**, không phải debug flag — chúng đổi hành vi game. Trước khi kết luận
> netcode có bug, kiểm tra ba giá trị này trong `Config/DefaultGame.ini`.

---

## Bạn sẽ đụng vào đây khi

| Muốn làm gì | Làm ở đâu |
|---|---|
| Thêm nước đi mới | Kế thừa `UStudentRushGA_GridMove`, override `GetMoveKind()`, thêm giá trị `EStudentRushMoveKind` và cập nhật ba hàm trong `StudentRushNetMoveTypes.cpp` |
| Đổi thời lượng nhảy thường | `JumpDuration` trên `UStudentRushGridMovementComponent` (Blueprint nhân vật) |
| Đổi thời lượng Dash/Teleport | `StudentRushNetMoveTypes.cpp` — **nhớ là server và client dùng chung** |
| Nới/siết chống gian lận | `GetRewindBudget()` — đọc kỹ mục "Luật không được phá" |
| Đổi độ sâu jitter buffer | `ProxyMaxGap` (`FStudentRushAdaptiveValue`) |

---

## Luật không được phá

### 1. `FStudentRushNetState` là kênh duy nhất, serialize nguyên khối

*Phá thì sao?* Mất gói ⇒ client nhận `Row` mới với `Lane` cũ ⇒ nhân vật hiện ra ở ô chưa từng tồn tại.

### 2. Đang cưỡi ván thì đồng bộ bằng Seat, không bằng ô lưới

*Phá thì sao?* Lệch đồng hồ 20ms rơi vào chỗ bậc thang ⇒ lệch nguyên một ô ⇒ người chơi bị kéo
sang ô khác ngay sau khi đáp, hoặc chết oan.

### 3. Server và client dùng chung `StudentRushMoveKindDuration`

*Phá thì sao?* Mốc điểm đáp lệch ⇒ chỗ ngồi trên ván lệch ⇒ hai máy bất đồng về vị trí người chơi.

### 4. Watermark gỡ chuyển động, prediction key gỡ cost/cooldown — hai miền tách rời

*Phá thì sao?* Trộn hai cơ chế lại sẽ tạo ra trạng thái nửa vời: chuyển động bị gỡ mà cooldown còn,
hoặc ngược lại.

### 5. `Authority` không chạy hàng chờ dự đoán, không chạy bộ đệm proxy

Standalone và listen host **đều** là `Authority` — chúng chốt kết quả ngay tại chỗ.

*Phá thì sao?* Ba luồng xử lý trộn vào nhau. Bug sẽ chỉ xuất hiện ở một chế độ mạng cụ thể và cực
khó tái hiện.

### 6. Client không phân xử sống chết

Client dự đoán để hiển thị. Server chốt.

---

## Khi hỏng thì tra ở đây

Bật log trước: `studentrush.NetLog 1`

| Triệu chứng | Nguyên nhân | Dấu hiệu trong log |
|---|---|---|
| Nhân vật giật về sau khi nhảy | Hoà giải ra ô khác dự đoán | Dòng `[REC ...] <<< LECH` |
| Nước đi bị từ chối liên tục | Spam nhanh hơn `MoveDuration`, hoặc ô đích bị chặn | `[MOVE ...] TU CHOI` |
| Chết oan khi mạng chậm | Rewind bị siết hoặc đang tắt | `siet=1` trong dòng `[MOVE SRV...]` |
| Nhân vật người khác trôi lơ lửng | Seat trỏ tới ván đã despawn | — |
| Nhân vật người khác dịch chuyển tức thời | Mất quá 4 hop liên tiếp, `RecentHops` không vá nổi | `ProxyRingOverrun` |
| Cả hai máy bất đồng về vị trí | Lệch bảng thời lượng nước đi, hoặc lệch `GridSettings` | So `origin=` giữa dòng `SRV` và `CLI` |

### Đọc log

```
[MOVE SRV|BP_PlayerGas_C_0] seq=12 hasPay=1 payDir=F srvDir=F origin=(5,3)
                            claim=(5,3) target=(6,3) tre=48ms siet=0 seat=1
[MOVE CLI|BP_PlayerGas_C_0] seq=12 dir=F origin=(5,3) target=(6,3) dungDuDoan=1 seat=1
[REC  CLI|BP_PlayerGas_C_0] mark=12 netCell=(6,3) hopIdx=8 hopCell=(6,3)
                            hoaGiai=(6,3) duDoanCu=(6,3) cho=0
```

| Trường | Nghĩa |
|---|---|
| `SRV\|` / `CLI\|` + tên instance | Máy nào, nhân vật nào. Không có cái này thì không quy được log về đúng chỗ. |
| `tre=..ms` | Server nhận muộn hơn mốc client bao nhiêu |
| `siet=1` | Rewind bị chặn bởi budget — server **không** tua về đúng mốc client khai |
| `dungDuDoan=1` | Client tái dùng kết quả đã giải ở `ConsumeInput` |
| `mark` | Watermark |
| `cho=n` | Còn `n` nước đang chờ server xác nhận |
| `<<< LECH` | Hoà giải ra ô khác dự đoán. **Lần replicate đầu tiên luôn "lệch"** vì dự đoán còn `(0,0)` — không phải lỗi. |
