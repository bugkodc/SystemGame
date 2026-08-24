---
title: Thiết kế Multiplayer & ba cơ chế mạng
description: "Ba bài toán mạng và ba vũ khí tương ứng: Netclock, Jitter Buffer và Rewind."
slug: v1/systems/network
---

Owner: — · Kiểm chứng lần cuối: 2026-08-19

## Trang này nói về cái gì

Mô hình multiplayer tổng thể của StudentRush, và **ba cơ chế** giải quyết ba bài toán khác nhau của
mạng: **Netclock** (đồng hồ), **Jitter Buffer** (đệm), **Rewind** (tua ngược).

Ba cơ chế này bật/tắt được độc lập trong Project Settings — trang này giải thích mỗi cái làm gì,
tắt đi thì hỏng ở đâu, và chúng phối hợp với nhau thế nào.

Code: [Net/](../../Source/StudentRush/Public/Net/) ·
[StudentRushNetSubsystem.cpp](../../Source/StudentRush/Private/Net/StudentRushNetSubsystem.cpp) ·
[StudentRushGridMovementComponent.cpp](../../Source/StudentRush/Private/CharacterGas/StudentRushGridMovementComponent.cpp)

## Trước khi đọc

* [Game này là gì](/v1/game-la-gi/)
* [Theo dấu một nước đi](/v1/guides/walkthrough-mot-nuoc-di/) — ví dụ cụ thể có số thật
* Nếu chưa quen Unreal replication: [Unreal primer](/v1/guides/unreal-primer/)

Trang này là **phần "vì sao"** của netcode. Phần "chuyển động cụ thể chạy ra sao" nằm ở
[movement-net.md](/v1/systems/movement-net/).

## Mục lục

1. [Phần 1 — Mô hình multiplayer & Dữ liệu qua mạng](#phần-1--mô-hình-multiplayer)
2. [Phần 2 — Ba bài toán, ba cơ chế](#phần-2--ba-bài-toán-ba-cơ-chế)
3. [Phần 3 — Netclock (Đồng hồ thích ứng)](#phần-3--netclock)
4. [Phần 4 — Jitter Buffer (Đệm phát lại cho Proxy)](#phần-4--jitter-buffer)
5. [Phần 5 — Rewind (Tua ngược phân xử / Lag Compensation)](#phần-5--rewind)
6. [Phần 6 — Ba cơ chế phối hợp thế nào](#phần-6--ba-cơ-chế-phối-hợp-thế-nào)
7. [Phần 7 — Bật/tắt, DevTools Net Debug & Đo đạc](#phần-7--bậttắt-và-đo)
8. [Luật không được phá (7 luật sắt)](#luật-không-được-phá)
9. [Các lỗi kiến trúc quan trọng đã xử lý](#các-lỗi-kiến-trúc-quan-trọng-đã-xử-lý)
10. [Tra nhanh: các hằng số](#tra-nhanh-các-hằng-số)

***

# Phần 1 — Mô hình multiplayer

## Kiểu kiến trúc

StudentRush dùng **server-authoritative + client-side prediction**, mô hình Gabriel Gambetta.

| Ai | Quyền |
|---|---|
| **Server** | Nguồn sự thật duy nhất. Quyết định ai sống ai chết, ai đứng ở đâu. |
| **Client sở hữu nhân vật** | Được **dự đoán trước** để nhân vật nhảy ngay, nhưng phải sửa lại nếu server nói khác |
| **Client nhìn nhân vật khác** | Chỉ **phát lại** những gì server gửi, có độ trễ cố ý cho mượt |

Chế độ chạy được hỗ trợ:

| Chế độ | Ghi chú |
|---|---|
| Standalone | Một máy, không mạng. Toàn bộ ba cơ chế **không hoạt động** (không có gì để đồng bộ). |
| Listen Server | Một máy vừa làm server vừa chơi. Máy host là `Authority` với mọi nhân vật. |
| Dedicated Server | Server riêng. Có sẵn target `StudentRushServer`. |

## Cái gì thật sự đi qua dây mạng

Danh sách này **ngắn có chủ ý**. Toàn bộ thiết kế xoay quanh việc giữ nó ngắn.

```mermaid
graph LR
    SRV["SERVER"] -->|"chunk seed<br/>(vài int)"| CLI["CLIENT"]
    SRV -->|"NetState<br/>(1 khối/nước đi)"| CLI
    SRV -->|"BorderState, MatchPhase,<br/>ActiveThemeId"| CLI
    SRV -->|"PlayerState: điểm, sống/chết"| CLI
    CLI -->|"MovePayload (Reliable)"| SRV
    CLI -->|"RequestWorldTime (Unreliable)"| SRV
    SRV -->|"ReportWorldTime (Unreliable)"| CLI
```

| Dữ liệu | Nằm ở đâu | Tần suất |
|---|---|---|
| `FStudentRushChunkSeedEntry[]` | `UStudentRushGridStreamComponent` | Khi cửa sổ streaming trượt |
| `FStudentRushNetState` | `UStudentRushGridMovementComponent` | Mỗi nước đi (kèm `ForceNetUpdate`) |
| `FStudentRushBorderState`, `MatchPhase`, `ActiveThemeId`, `ThemeOriginCell` | `AStudentRushGameStateGas` | Khi đổi |
| `MaxRowReached`, `bIsAlive`, `DeathReason`, `FinishPlacement`, `bIsReady` | `AStudentRushPlayerStateGas` | Khi đổi |
| `SkinId` | `ACharacterGas` | Khi đổi skin |
| `Server_SubmitMovePayload`, `Server_DiscardMovePayload` | RPC Reliable | Mỗi nước đi |
| `Server_RequestWorldTime` / `Client_ReportWorldTime` | RPC Unreliable | 20Hz trong 5 giây đầu vào level (~100 mẫu); sau khi chốt = 0 |

**Không** có: nội dung ô lưới, vị trí obstacle, quỹ đạo ván trôi, vị trí tường biên.

Lý do: [ADR-0004](/v1/decisions/0004-obstacle-la-ham-thuan-cua-thoi-gian/),
[ADR-0005](/v1/decisions/0005-replicate-chunk-seed-thay-vi-o-luoi/).

***

# Phần 2 — Ba bài toán, ba cơ chế

Mọi game multiplayer real-time đều phải giải ba bài toán này. Chúng **độc lập với nhau** — giải
được cái này không giúp gì cho cái kia.

```mermaid
graph TD
    P1["Bài toán 1<br/>Hai máy không cùng đồng hồ"] --> S1["NETCLOCK<br/>ước lượng và bám giờ server"]
    P2["Bài toán 2<br/>Gói tin tới không đều, có gói mất"] --> S2["JITTER BUFFER<br/>đệm rồi phát đều"]
    P3["Bài toán 3<br/>Gói tin mất thời gian để tới"] --> S3["REWIND<br/>tua thế giới về mốc client bấm"]
    S1 --> R["Nhân vật mượt,<br/>không chết oan"]
    S2 --> R
    S3 --> R
```

## Bài toán 1 — Hai máy không bao giờ cùng đồng hồ

Server nói "lúc 30.20 giây". Client cũng có một biến thời gian, nhưng nó **bắt đầu từ lúc khác** và
**trôi khác**. Không có gì bảo đảm hai con số khớp nhau.

Với StudentRush thì đây không phải chuyện nhỏ: **toàn bộ thế giới là hàm của thời gian**. Ván trôi
ở đâu, xe chạy tới đâu, tường biên tới hàng nào — tất cả tính từ `t`. Sai `t` là sai mọi thứ.

⇒ **Netclock**

## Bài toán 2 — Gói tin tới không đều

Server gửi đều đặn. Mạng thì không giao đều: gói này tới sau 60ms, gói kia 140ms, gói nữa mất hẳn.

Nếu client phát ngay khi nhận, nhân vật người khác sẽ **giật cục** — đứng im rồi vọt lên.

⇒ **Jitter Buffer**

## Bài toán 3 — Gói tin mất thời gian để tới

Bạn bấm lúc 30.20. Server nhận lúc 30.29. Trong 90ms đó, khúc gỗ đã trôi.

Nếu server phân xử ở 30.29, nó thấy khúc gỗ **không còn ở ô bạn nhắm** ⇒ bạn chết oan dù trên màn
hình bạn rõ ràng đã nhảy trúng.

⇒ **Rewind**

***

# Phần 3 — Netclock

> **Việc**: `UStudentRushNetSubsystem` là **cửa duy nhất** để đọc giờ server (`Now()`), chính xác tới mức micro-giây và **không nhảy giật**. Toàn bộ các hệ thống (Obstacle, Ván trôi, Border, Chuyển động, Rewind) đều dùng chung một nguồn thời gian duy nhất này.

## Vì sao không dùng đồng hồ có sẵn của Unreal

Unreal có sẵn `GetServerWorldTimeSeconds()`. Nó có hai vấn đề:

| Vấn đề | Hậu quả |
|---|---|
| **Lệch một chiều latency** | Giá trị server gửi đã cũ mất 80ms lúc client đọc được. Client luôn nghĩ mình đang ở quá khứ. |
| **Nhảy bậc mỗi lần đồng bộ** | Client đọc thấy giờ đứng im rồi vọt lên. Ván trôi tính từ giờ này sẽ giật theo. |

Với game mà mọi thứ là hàm của thời gian, cả hai đều không chấp nhận được.

## Bản chất của Offset và Thuật toán đo

Offset giữa hai máy thực chất là **một hằng số vật lý** — nó không thay đổi theo mạng, mạng chỉ là kênh quan sát có nhiễu.

Sai số của phép đo NTP là:

> **Error = (d\_out − d\_in) / 2**
>
> `d_out` là thời gian gói đi, `d_in` là thời gian gói về.

Nó bị chặn bởi nửa độ bất đối xứng của đường truyền. Khi RTT càng tiến gần về sàn vật lý lý tưởng, thời gian xếp hàng ở router bằng 0 → độ bất đối xứng gần như triệt tiêu hoàn toàn.

### Quy trình đo: Bắn 20Hz trong 5 giây (~100 mẫu)

```mermaid
sequenceDiagram
    participant C as CLIENT
    participant S as SERVER
    Note over C: Vào Level -> Khởi tạo -> StartMeasuring()
    loop Mỗi 0.05 giây (20Hz) trong 5.0s (ClockMeasureSeconds)
        Note over C: t_gui = PreciseWorldTime() [Độ phân giải micro-giây]
        C->>S: Server_RequestWorldTime(t_gui)   [Unreliable]
        Note over S: t_srv = PreciseWorldTime()
        S->>C: Client_ReportWorldTime(t_gui, t_srv)  [Unreliable]
        Note over C: t_nhan = PreciseWorldTime()<br/>RTT = t_nhan - t_gui<br/>Offset = t_srv + RTT/2 - t_nhan<br/>Lưu vào mảng Samples[]
    end
    Note over C: Hết 5s -> FinishMeasuring() -> CHỐT OFFSET -> DỪNG HẲN
```

### Hai cải tiến kỹ thuật quan trọng

1. **Mốc thời gian dưới frame (`PreciseWorldTime`)**:
   `GetTimeSeconds()` của Unreal là mốc đầu frame. Hệ thống cộng thêm phần đã trôi trong frame: `(FPlatformTime::Seconds() - FApp::GetCurrentTime())` để đạt độ chính xác micro-giây. Không có bước này, mỗi mốc thời gian sẽ dính **±16ms** nhiễu lượng tử frame — lớn hơn cả độ trễ mạng LAN!
2. **Lấy MIN Offset trong 3 mẫu RTT thấp nhất (`KeepLowest = 3`)**:
   Vì `Now() = Local + ClockOffset`, offset nhỏ hơn nghĩa là Client chạy **sau** Server một chút. Chạy sau thì cơ chế Rewind xử lý bù đắp dễ dàng; nếu chạy trước thì Server sẽ kẹp mốc thời gian về `ServerNow` và phân xử sai thời điểm. Việc chọn min offset tạo ra một độ lệch an toàn có chủ ý.

## Giám sát trôi đồng hồ (`WatchForDrift`)

Sau khi chốt, Netclock **dừng hẳn việc gửi RPC đo đạc (0 băng thông, 0 CPU)**.

Tuy nhiên, hệ thống chạy một watchdog thụ động so sánh `Now()` với `GetServerWorldTimeSeconds()` (vốn đã replicate sẵn). Nếu phát hiện chênh lệch vượt quá **1.5s** kéo dài **≥ 3s** (xảy ra sau level travel hoặc khi máy bị lag hitch cực nặng làm `TimeSeconds` bị reset), hệ thống sẽ **tự động kích hoạt đo lại từ đầu**.

## `FStudentRushScopedWorldTime` — Tua ngược cấp thế giới

Cơ chế Rewind giờ đây đổi `TimeOverride` trên `UStudentRushNetSubsystem` ở cấp WorldSubsystem: khi Server tua ngược thế giới về mốc `CarrierTime` của client, **toàn bộ obstacle, ván trôi, tường biên và debug overlay cùng lùi về quá khứ đồng bộ** (trước đây chỉ đổi giờ cho một component đơn lẻ).

## Cách bám giờ (Slew Clock)

Sau khi có `ClockOffset`, `SmoothedNow` **chạy bằng đồng hồ cục bộ** và được **kéo dần (slew)** về phía giá trị đo để không bao giờ làm giật ván trôi:

```
mỗi frame:
   SmoothedNow += DeltaTime               <- tự chạy bằng đồng hồ cục bộ
   Error = MeasuredNow() - SmoothedNow    <- lệch bao nhiêu so với phép đo

   ResyncThreshold = 0.25s
   nếu |Error| > ResyncThreshold:
         SmoothedNow = MeasuredNow()      <- SNAP: lệch quá xa, kéo không kịp
         thoát

   FastThreshold = 0.05s
   MaxSlew = (|Error| > FastThreshold) ? 0.35 : 0.08     <- giây mỗi giây
   SmoothedNow += clamp(Error, -MaxSlew, MaxSlew) * DeltaTime
```

## Đo mất gói (Loss Rate)

```cpp
LossRate = (SamplesSent > 0) ? clamp(1.0 - (float)Samples.Num() / SamplesSent, 0.0, 1.0) : 0.0;
```

## Đầu ra API

| API | Trả về |
|---|---|
| `Now()` | Giờ server chuẩn. Server trả `GetTimeSeconds()`; Client trả `SmoothedNow`. |
| `GetBestRTT()` | RTT nhỏ nhất đo được trong cửa sổ 5s |
| `GetRTTp95()` | RTT ở phân vị 90% |
| `GetRTTSpread()` | Biên độ dao động RTT |
| `GetLossRate()` | Tỉ lệ mất gói đo được |
| `IsConverged()` | Đã chốt offset chưa (`bLocked`) |

## Khi tắt Netclock

`MeasuredNow()` rơi về `GetServerWorldTimeSeconds()` — đồng hồ vanilla của Unreal.

| Hậu quả | Chi tiết |
|---|---|
| Lệch một chiều latency | Client luôn nghĩ mình đang ở quá khứ ~80ms (với ping 160ms) |
| Giờ nhảy bậc | Ván trôi và tường biên giật theo mỗi lần đồng bộ |
| Rewind mất chính xác | `CarrierTime` client khai bị lệch đúng bằng one-way latency |

> **Lưu ý**: Trong 5 giây đầu lúc **đang đo** (`bLocked = false`), hệ thống tạm dùng đồng hồ vanilla của Unreal nên **hoàn toàn không có cửa sổ chết** (zero dead window).

***

# Phần 4 — Jitter Buffer

> **Việc**: làm cho nhân vật **người khác** chuyển động mượt, dù gói tin tới không đều và thỉnh
> thoảng bị mất.

Chỉ áp dụng cho `SimulatedProxy`. Nhân vật của chính bạn không đi qua đây (nó dùng prediction).

## Vấn đề: gói tin tới không đều

| | hop1 | hop2 | hop3 | hop4 |
|---|---|---|---|---|
| **Server gửi đều** — mỗi 0.35s | 0.00s | 0.35s | 0.70s | 1.05s |
| **Client nhận không đều** — khoảng cách thật | 60ms | 80ms | **250ms!** | cùng lúc với hop3 |

Phát ngay khi nhận ⇒ nhân vật: nhảy, nhảy, **đứng im**, rồi vọt 2 bước.

## Giải pháp: đệm rồi phát đều

```mermaid
graph LR
    Net["Gói tin tới<br/>(không đều)"] --> Q["ProxyQueue<br/>+ thời điểm đến"]
    Q -->|"giữ lại ProxyDelay"| Play["Phát lại<br/>bằng đồng hồ cục bộ"]
    Play --> Rate["Điều tốc<br/>0.85x – 2.0x"]
    Rate --> Screen["Màn hình"]
```

Hop tới nơi thì **không phát ngay** — nó nằm trong hàng cho tới khi:

```cpp
GetLocalTimeSeconds() >= ProxyQueueArrivalTime[0] + GetProxyDelay()
```

Khoảng chờ đó chính là cái đệm. Gói tới trễ hơn bình thường vẫn kịp lọt vào trước khi tới lượt phát.

## Đo jitter — điểm tinh tế nhất

Không đo bằng "khoảng cách giữa hai lần nhận". Đo bằng **hiệu giữa khoảng nhận và khoảng gửi**:

```cpp
ArrivalGap = thời điểm nhận hop này - thời điểm nhận hop trước   (đồng hồ cục bộ)
SendGap    = HopStartTime hop nay   - HopStartTime hop truoc     (dong ho server)

Jitter = max(0, ArrivalGap - SendGap)
```

> **Vì sao phải trừ đi `SendGap`?**
>
> Vì người chơi không nhảy liên tục. Họ đứng im 3 giây rồi mới nhảy tiếp — lúc đó `ArrivalGap` là
> 3 giây, nhưng đó **không phải jitter**, đó là do server không có gì để gửi.
>
> Trừ đi `SendGap` (cũng 3 giây) thì kết quả về 0. Chỉ phần **dôi ra** so với nhịp gửi mới là jitter thật.

## Bộ lọc "nới nhanh, thu chậm"

`ProxyMaxGap` là một `FStudentRushAdaptiveValue`:

```cpp
if (Sample > Current)  Current = Sample;                     // xau di -> nhay len NGAY
else                   Current += (Sample - Current) * Alpha; // tot len -> bo tu tu

Alpha = 1 - pow(0.5, ElapsedSeconds / HalfLifeSeconds)
```

| Hướng | Hành vi | Vì sao |
|---|---|---|
| Mạng **xấu đi** | Nhảy lên ngay | Phản ứng chậm là nhân vật giật ngay lập tức |
| Mạng **tốt lên** | Giảm theo hàm mũ | Giảm vội rồi mạng lại xấu ⇒ dao động qua lại, còn tệ hơn |

> **Chi tiết quan trọng**: nó thu theo **thời gian thực** (`ElapsedSeconds`), không theo số lần gọi.
>
> Nguồn đo chỉ báo vài lần mỗi giây — mỗi bước nhảy một lần. Nếu tính theo số lần gọi, một sự cố
> đơn lẻ sẽ giữ giá trị cao **hàng chục giây** vì không có mẫu mới nào tới để kéo nó xuống.

## Độ trễ đệm

```cpp
GetProxyDelay() = clamp(ProxyMaxGap.Get() * 1.5, 0, 0.80)
```

| Điều kiện mạng | Delay thực tế |
|---|---|
| LAN, jitter ~0 | ~0ms — không thêm trễ vô ích |
| WiFi bình thường | vài chục ms |
| Mạng tệ | tiến tới trần 800ms |

Hệ số `1.5` là biên an toàn: đệm bằng đúng jitter đo được thì một nửa số gói vẫn trễ.

## Điều tốc phát lại

Đệm cố định thì hàng đợi sẽ **trôi dần** — hoặc cạn, hoặc phình. Nên tốc độ phát được điều chỉnh:

```cpp
Target   = max(0.05, GetProxyDelay())          // luong dem mong muon
Buffered = thời lượng còn lại của hop đang chạy + tổng thời lượng các hop trong hàng
Err      = (Buffered - Target) / Target

MaxRate  = (Buffered > Target * 2 + JumpDuration) ? 2.0 : 1.15
Rate     = clamp(1 + 0.5 * Err, 0.85, MaxRate)
```

| Tình huống | Rate | Hiệu ứng |
|---|---|---|
| Hàng đợi cạn | 0.85 | Chạy chậm lại, chờ gói tới |
| Đúng mức | 1.00 | Bình thường |
| Hơi dồn | tới 1.15 | Rút nhanh hơn một chút — **biên hẹp để mắt không thấy đổi nhịp** |
| **Dồn nặng** (`> 2×Target + JumpDuration`) | tới 2.00 | Dải khẩn cấp |

> **Vì sao có hai trần khác nhau?**
>
> Trần thường là `1.15` vì chạy nhanh hơn 15% thì mắt không nhận ra. Nhưng khi hàng đợi phình
> **nhanh hơn khả năng rút**, giữ trần 1.15 sẽ dẫn tới tràn cửa sổ 4 hop ⇒ **dịch chuyển tức thời**.
> Thả trần lên 2.0 (nhìn thấy được là nhanh) vẫn còn hơn nhiều so với teleport.

## Khi mất quá nhiều gói

`NetState.RecentHops[]` chứa 4 hop gần nhất (`StudentRushMaxRecentHops = 4`). Mất một hai gói thì gói sau vá được. Nhưng nếu mất
**quá cả cửa sổ đó**:

```cpp
if (OldestAvailable > ProxyAppliedHopIndex + 1)
{
    ++ProxyRingOverrun;      // dem lai
    ProxyQueue.Reset();      // xoa hang
    // nhảy thẳng tới vị trí hiện tại
}
```

Đây là **lần dịch chuyển tức thời duy nhất còn sót lại** trong hệ thống. `ProxyRingOverrun` hiện
trong DevTools ▸ Net Debug — con số này lớn hơn 0 nghĩa là mạng đang mất gói nghiêm trọng.

## Làm mượt hình ảnh cuối cùng

Sau khi tính vị trí, còn một tầng nữa: `RenderOffset` được kéo về 0 bằng `VInterpTo` với
`RenderSmoothTime` (0.2s), **giới hạn tốc độ** ở `TileSize / JumpDuration` — tức nhân vật không bao
giờ trượt nhanh hơn tốc độ nhảy thật của nó.

## Khi tắt Jitter Buffer

```cpp
GetProxyDelay()       -> 0                                       // phat ngay khi nhan
GetProxyPlaybackRate()-> min(2.0, 1 + 0.35 * QueueNum)          // dieu toc kieu cu
```

Điều tốc kiểu cũ: **càng sâu hàng càng chạy nhanh, không có điểm đặt**. Nó không nhắm tới một mức
đệm nào cả nên hàng đợi không ổn định — chỉ phản ứng thụ động.

| Hậu quả | Chi tiết |
|---|---|
| Mất gói thấy ngay | Nhân vật đứng im rồi vọt lên |
| Không có điểm đặt | Tốc độ phát dao động theo độ sâu hàng |
| LAN thì không sao | Không có jitter thì không có gì để đệm |

***

# Phần 5 — Rewind

> **Việc**: cho server phân xử tại **đúng thời điểm client bấm**, không phải thời điểm gói tin tới.

Còn gọi là **lag compensation**.

## Vấn đề: server phân xử muộn hơn lúc bạn bấm

| Thời điểm | Chuyện gì xảy ra |
|---|---|
| **30.20s** | Bạn bấm. Trên màn hình bạn: khúc gỗ phủ Lane 4, 5, 6 — bạn nhắm Lane 5. |
| **30.29s** | Gói tin tới server. Lúc này khúc gỗ đã trôi, phủ Lane 5, 6, 7. |

Server phân xử ở 30.29 ⇒ *"Lane 5? chỗ đó là **nước**"* ⇒ bạn chết đuối.
Nhưng trên màn hình bạn thì rõ ràng đã nhảy trúng gỗ.

## Giải pháp

Server **tua ngược cả thế giới** về mốc client khai, phân xử, rồi trả lại:

```cpp
{
    FStudentRushScopedWorldTime WorldRewind(NetSub, 30.20f);
    // Trong phạm vi này, MỌI hệ thống đọc giờ đều nhận về 30.20:
    //   obstacle, van troi, border, overlay
    OriginCell = MoveComp->GetMoveOriginCell(false);
    Target     = MoveComp->ResolveMoveTargetFrom(...);
    DestSeat   = MoveComp->ResolveSeatForCellFrom(...);
}
// Ra khỏi phạm vi -> thế giới trở lại giờ hiện tại
```

Cách cài đặt rất gọn: `FStudentRushScopedWorldTime` chỉ đặt một biến `TimeOverride` trên
`UStudentRushNetSubsystem`. Vì **mọi hệ thống đều đọc giờ qua `Now()`**, đổi một chỗ là cả thế giới
lùi theo.

```mermaid
graph TD
    Scope["FStudentRushScopedWorldTime(t)"] --> Over["NetSubsystem.TimeOverride = t"]
    Over --> Now["Now() trả về t"]
    Now --> Obs["ObstacleSubsystem: xe ở đâu lúc t"]
    Now --> Carry["Ván trôi: đầu ván ở đâu lúc t"]
    Now --> Bord["BorderSubsystem: tường ở hàng nào lúc t"]
```

> **Đây là lý do [ADR-0004](/v1/decisions/0004-obstacle-la-ham-thuan-cua-thoi-gian/) tồn tại.**
> Nếu obstacle là Actor có state, tua ngược sẽ phải lưu lịch sử vị trí — tốn bộ nhớ, chỉ chính xác
> tới mức lấy mẫu, và giới hạn tua ngược bao xa. Với hàm thuần thì chỉ cần thay `t`.

## Tua ngược bao xa — budget

Không thể tua ngược vô hạn: đó là **cửa sổ gian lận**. Client khai mốc càng xa quá khứ càng có lợi.

```cpp
GetRewindBudget() = clamp(ExactPing / 2 + 0.15s, 0.25s, 0.60s)
```

| Thành phần | Vì sao |
|---|---|
| `ExactPing / 2` | Độ trễ một chiều — thời gian gói tin thật sự mất để tới |
| `+ 0.15s` | Đệm cho biến động mạng |
| **Sàn 0.25s** | Kênh `Reliable` phải chờ gửi lại khi mất gói. Độ trễ đó tồn tại **ngay cả khi ping = 0**. |
| **Trần 0.60s** | Cửa sổ chống gian lận |

Cộng thêm thời gian payload **nằm chờ trong hàng**:

```cpp
QueueWait  = clamp(ServerNow - Payload.ServerArrivalTime, 0, 1.0)
Budget     = GetRewindBudget() + QueueWait
RewindTime = max(ClientTime, ServerNow - Budget)
```

> **Vì sao phải cộng `QueueWait`?**
>
> Payload có thể phải nằm chờ vì cú nhảy trước chưa xong (`CanServerAcceptMoveAt` bắt hai cú cách
> nhau ít nhất `MoveDuration`). Thời gian chờ đó không phải độ trễ mạng, nhưng nó vẫn đẩy `ServerNow`
> ra xa `ClientTime`. Thiếu nó thì rewind bị siết oan **ngay cả trên LAN**.
>
> Server **tự đo** `ServerArrivalTime`, không tin giá trị client gửi, nên cộng vào là an toàn.

Khi `RewindTime > ClientTime` (bị trần chặn), log ghi **`siet=1`**. Lúc đó server phân xử ở một
thời điểm **sau** lúc bạn bấm — và bạn có thể chết oan. Đó là cái giá phải trả để chặn gian lận.

## Server không tin client, nhưng cũng không tự tính lại tất cả

| Dữ liệu | Cách xử lý |
|---|---|
| `Payload.CarrierTime` | Kẹp vào `[ServerNow - 2s, ServerNow]` |
| `Payload.ServerArrivalTime` | Server **ghi đè**, bỏ qua giá trị client gửi |
| Hàng payload | Tối đa 8 cái, quá thì bỏ cái cũ nhất |
| `OriginCell` | Server giải ở **hai mốc** (mốc client khai và mốc đã siết); lệch ≤ 1 ô thì dùng của client |
| `DestSeat` | Cùng `ObstacleId` ⇒ dùng của client. Server "mù" ⇒ duyệt nếu lệch ≤ 1 ô. |

Chặn biên độ **1 ô** là thứ giữ cho việc tin client không thành lỗ hổng. Chi tiết:
[ADR-0002](/v1/decisions/0002-client-chot-destseat/).

## Rewind cũng dùng ở điểm đáp

Không chỉ lúc bấm. Khi cú nhảy kết thúc, `ServerResolveLanding()` phân xử tại
`ClientTime + Duration` — tức **mốc client đáp**, không phải giờ hiện tại của server:

```cpp
LandingTime = ServerLastAcceptedClientTime + ServerLastAcceptedDuration;   // 30.20 + 0.35
FStudentRushScopedMovementCarrierTime LandScope(this, LandingTime);
ObsSub->JudgePlayerAt(GasChar, LandingTime);
```

Đây là lý do server và client **bắt buộc** dùng chung `StudentRushMoveKindDuration` — lệch thời
lượng bay là lệch luôn mốc phân xử.

## Khi tắt Rewind

```cpp
RewindTime = ServerNow;    // không tua ngược gì cả
```

| Hậu quả | Chi tiết |
|---|---|
| Chết oan khi ping cao | Server phân xử ở thời điểm ván đã trôi |
| Nước đi bị từ chối nhiều hơn | Ô đích theo cách nhìn của server đã bị chặn |
| LAN thì hầu như không thấy | Ping thấp ⇒ chênh lệch nhỏ hơn một bước obstacle |

***

# Phần 6 — Ba cơ chế phối hợp thế nào

Chúng **độc lập** nhưng **có phụ thuộc một chiều**:

```mermaid
graph TD
    NC["NETCLOCK<br/>Now() chính xác"] --> RW["REWIND<br/>tua về CarrierTime"]
    NC --> OBS["Obstacle/Border<br/>tính vị trí theo t"]
    JB["JITTER BUFFER<br/>đệm hop của proxy"] --> VIS["Hình ảnh proxy mượt"]
    RW --> FAIR["Phân xử công bằng"]
    OBS --> FAIR
```

| | Netclock | Jitter Buffer | Rewind |
|---|---|---|---|
| **Ảnh hưởng tới** | Cả server lẫn client, mọi hệ thống đọc giờ | Chỉ hình ảnh nhân vật người khác | Chỉ phân xử phía server |
| **Chạy ở đâu** | Client (server không cần) | Client | Server |
| **Tắt thì hỏng gì** | Rewind kém chính xác, ván trôi giật | Proxy giật cục | Chết oan khi ping cao |
| **Phụ thuộc cái nào** | Không | Không | **Netclock** — `CarrierTime` client khai dựa vào nó |

**Điểm mấu chốt**: Rewind **phụ thuộc** Netclock. Tắt Netclock mà bật Rewind thì server vẫn tua
ngược, nhưng tua về một mốc đã lệch sẵn một chiều latency — tức là **sai gấp đôi**.

Còn Jitter Buffer thì hoàn toàn độc lập: nó chỉ dùng đồng hồ cục bộ để phát lại.

## Đường đi của một nước đi qua cả ba

```mermaid
sequenceDiagram
    participant O as Client sở hữu
    participant S as Server
    participant P as Client khác (proxy)

    Note over O: NETCLOCK cho CarrierTime = 30.20
    O->>O: dự đoán, nhảy ngay
    O->>S: MovePayload(CarrierTime = 30.20)
    Note over S: REWIND thế giới về 30.20<br/>phân xử, chốt NetState
    S-->>O: NetState
    S-->>P: NetState
    Note over O: hoà giải theo watermark
    Note over P: JITTER BUFFER đệm hop<br/>rồi phát bằng đồng hồ cục bộ
```

***

# Phần 7 — Bật/tắt và đo

## Công tắc

Project Settings ▸ Student Rush Settings ▸ **NetSystem** (`UStudentRushNetSettings`):

| Cờ / Tham số | Đang chạy | Ý nghĩa |
|---|---|---|
| `bNetClock` | **True** | Bật ước lượng đồng hồ mạng |
| `bJitterBuffer` | **True** | Bật đệm phát lại cho proxy |
| `bRewind` | **True** | Bật tua ngược phân xử server |
| `ClockMeasureSeconds` | **5.0** | Cửa sổ đo đồng hồ lúc vào level (giây), bắn 20Hz (~100 mẫu) |

> Đây là **cấu hình dự án**, không phải debug flag — chúng đổi hành vi game. Chúng tồn tại để so
> sánh A/B trực tiếp trong cùng một trận: tắt một cái là quay về đúng hành vi trước khi có nó.
>
> **Kiểm tra các giá trị này trước khi kết luận netcode có bug.**

Đọc trong code qua ba hàm trong
[StudentRushNetToggles.h](../../Source/StudentRush/Public/Net/StudentRushNetToggles.h):
`StudentRushNetClockEnabled()`, `StudentRushJitterBufferEnabled()`, `StudentRushRewindEnabled()`.

## DevTools ▸ Net Debug

**Window ▸ Developer Tools ▸ StudentRush DevTools ▸ Net Debug** — hiển thị **mọi instance PIE cùng
lúc**, tự cập nhật.

Trên client:

```
CLIENT   Now=132.481   Offset=+38ms   vs vanilla=+81ms
         [CHỐT từ 100 mẫu, RTT min 11ms]
         RTTp95=164ms  Spread=22ms  Loss=0%
```

| Trường | Đọc thế nào |
|---|---|
| `Now` | Giờ server mà client đang tin |
| `Offset` | Độ lệch giữa đồng hồ cục bộ và giờ server |
| **`vs vanilla`** | **Con số quan trọng nhất.** Chênh lệch so với `GetServerWorldTimeSeconds()`. Phải xấp xỉ **one-way latency**. Nếu nó gần 0 thì netclock chưa hoạt động. |
| **`[CHOT ...]`** / **`[dang do]`** | Trạng thái chốt: `[dang do 1.2s, 24 mau, RTT min 12ms]` → `[CHỐT từ 100 mẫu, RTT min 11ms]`. |
| `RTT min` | RTT nhỏ nhất bắt được — quyết định độ chính xác tối đa của Offset |
| `RTTp95` | RTT phân vị 90% |
| `Spread` | Biên độ dao động RTT — lớn nghĩa là mạng không ổn định |
| `Loss` | Tỉ lệ mất gói đo được |

Mỗi nhân vật một dòng. Owner/Authority:

```
OWNER  BP_PlayerGas_C_0   cell=(47,5) pred=(48,5) HopIdx=23 Pending=1 Budget=250ms
```

Proxy:

```
PROXY  BP_PlayerGas_C_1   cell=(52,3) Delay=45ms Buf=380ms Rate=1.02 Q=1 MaxQ=3 Overrun=0
```

| Trường | Đọc thế nào |
|---|---|
| `Pending` | Còn mấy nước chờ server xác nhận. Thường 0–1. Cao liên tục ⇒ mạng có vấn đề. |
| `Budget` | Ngân sách rewind hiện tại (ms) |
| `Delay` | Độ trễ đệm đang áp dụng. LAN ⇒ gần 0. |
| `Buf` | Lượng đệm hiện có |
| `Rate` | Tốc độ phát (0.85–1.15x, khẩn cấp 2.0x). Lệch xa 1.00 liên tục ⇒ đệm không ổn định. |
| `Q` / `MaxQ` | Độ sâu hàng hiện tại / cao nhất từng thấy |
| **`Overrun`** | **Số lần dịch chuyển tức thời.** Lớn hơn 0 ⇒ mất liên tiếp quá 4 hop. |

## Log từng nước đi

Gated bằng CVar: `studentrush.NetLog 1`. Chỉ gồm 3 loại log chuẩn:

* **`[MOVE]`**: Ghi nhận nước đi (`tre=` độ trễ nhận payload, `siet=` cờ bị siết rewind budget).
* **`[REC]`**: Ghi nhận nhận NetState (Canary kiểm tra desync giữa dự đoán và server).
* **`[FLUSH]`**: Ghi nhận khi hàng đợi pending bị xoá sạch do timeout.

***

# Các lỗi kiến trúc quan trọng đã xử lý

| Bug | Nguyên nhân gốc | Cách sửa chuẩn |
|---|---|---|
| **Proxy trượt từ (0,0), nuốt cú nhảy đầu** | `ProxyEnqueueFromNetState` thoát sớm khi `HopIndex == 0` nên `ProxyFromCell` không bao giờ đọc từ NetState | `OnRepAsProxy`: nhánh `bFirstRep` lấy ô trực tiếp từ NetState, lùi `HopIndex - 1` để hop đầu vẫn qua hàng đợi mượt mà |
| **Proxy quay đầu trước khi nhảy** | `SetLookDirection` chạy ngay ở `OnRep`, trong khi chuyển động bị hoãn bởi `ProxyDelay` | Dời việc đổi hướng vào đúng lúc hop bắt đầu phát trong `ProxyAdvancePlayback`, dùng `ProxyCurrentHop.Direction` |
| **Nhảy lệch chéo trên ground** | `FStudentRushNetState` bị `FRepLayout` xé thành từng property độc lập, client nhận `Row` mới ghép với `Lane` cũ | Viết hàm `NetSerialize` tuỳ chỉnh, đóng gói toàn bộ struct thành một khối nguyên tử |
| **Nước đi trùng lặp / False desync** | `PendingAckTimeout` bị siết quá mức xuống `RTTp95 × 3` (~0.6s), HOL blocking chạm ngưỡng → `FlushPendingMoves` xoá sạch dự đoán | Khôi phục sàn an toàn: `max(1.5s, RTTp95 × 6)` |
| **Chết đuối oan trên ván trôi** | Server tự giải không ra chỗ ngồi (do timestamp bị siết) thì vứt bỏ `DestSeat` client khai | Duyệt và chấp nhận trong phạm vi dung sai 1 tile thay vì vứt bỏ |
| **Giật 1 ô ở Standalone** | `UStudentRushGA_Move` để `InstancedPerActor` → activation bị từ chối đọc nhầm `bStartedMove` của activation khác rồi gọi `FinishJumpNow()`, cắt đứt cú nhảy đang chạy | Đổi sang `InstancedPerExecution` |

***

# Luật không được phá

### 1. Chỉ một cửa để đọc giờ

```cpp
float Now = GetWorld()->GetSubsystem<UStudentRushNetSubsystem>()->Now();
```

*Phá thì sao?* Rewind ngừng hoạt động cho hệ thống của bạn — `FStudentRushScopedWorldTime` chỉ đổi
`TimeOverride` trên subsystem này. Đọc thẳng `GetServerWorldTimeSeconds()` nghĩa là hệ thống của
bạn **không lùi theo** khi server tua ngược.

### 2. Netclock chỉ chạy trên client

`Tick()` thoát ngay nếu `GetNetMode() != NM_Client`. Server **là** nguồn giờ, không đo lại.
Client bắt đầu đo ngay khi khởi tạo level, và tự động đo lại nếu `WatchForDrift` phát hiện lệch **> 1.5s**.

### 3. RPC đo giờ phải là Unreliable

*Phá thì sao?* `Reliable` sẽ gửi lại gói bị mất — nhưng gói đo tới muộn là **mẫu sai**, không phải
mẫu cần cứu. Và nó làm hỏng luôn cách suy ra `LossRate`.

### 4. Đo jitter phải trừ đi `SendGap`

*Phá thì sao?* Người chơi đứng im 3 giây bị tính thành jitter 3 giây ⇒ delay vọt lên trần 800ms ⇒
nhân vật người khác trễ gần một giây.

### 5. `ProxyMaxGap` phải thu theo thời gian thực

*Phá thì sao?* Nguồn đo chỉ báo vài lần mỗi giây. Tính theo số lần gọi thì một lag spike đơn lẻ giữ
delay cao hàng chục giây.

### 6. Không nới trần `GetRewindBudget` để "sửa" chết oan

Trần 0.60s là cửa sổ chống gian lận (`clamp(ping/2 + 0.15s, 0.25s, 0.60s)`).

*Phá thì sao?* Client khai mốc xa quá khứ sẽ được server chấp nhận, và họ né được obstacle mà lẽ ra
đã trúng.

### 7. `ServerArrivalTime` do server ghi, không tin client

*Phá thì sao?* Client khai giá trị lớn ⇒ `QueueWait` phồng lên ⇒ ngân sách rewind nới ra không giới
hạn ⇒ vô hiệu hoá trần chống gian lận.

***

# Tra nhanh: các hằng số

## Netclock — [StudentRushNetSubsystem.cpp:11](../../Source/StudentRush/Private/Net/StudentRushNetSubsystem.cpp:11)

| Hằng số | Giá trị | Ý nghĩa |
|---|---|---|
| `ClockMeasureSeconds` | 5.0s | Cửa sổ đo lúc vào level |
| `SampleIntervalSeconds` | 0.05s | Tần số đo 20Hz (~100 mẫu) |
| `KeepLowest` | 3 | Lấy min offset trong 3 mẫu RTT thấp nhất để đảm bảo an toàn |
| `DriftAlarmSeconds` / `Confirm` | 1.5s / 3.0s | Ngưỡng và thời gian xác nhận lệch giờ để tự đo lại |
| `ResyncThresholdSeconds` | 0.25s | Ngưỡng snap giờ |
| `FastSlewThresholdSeconds` | 0.05s | Ngưỡng chuyển sang bám nhanh |
| `SlowSlewPerSecond` | 0.08 | Tốc độ bám chậm (giây/giây) |
| `FastSlewPerSecond` | 0.35 | Tốc độ bám nhanh (giây/giây) |
| RTT hợp lệ | `[0, 5s]` | Ngoài khoảng này thì bỏ mẫu |

## Jitter Buffer — [StudentRushGridMovementComponent.cpp](../../Source/StudentRush/Private/CharacterGas/StudentRushGridMovementComponent.cpp)

| Hằng số | Giá trị | Ý nghĩa |
|---|---|---|
| Hệ số delay | `jitter × 1.5` | Biên an toàn |
| Trần delay | 0.80s | |
| Rate tối thiểu | 0.85 | |
| Rate tối đa (thường) | 1.15 | Mắt không nhận ra |
| Rate tối đa (khẩn cấp) | 2.00 | Khi `Buffered > Target×2 + JumpDuration` |
| `StudentRushMaxRecentHops` | 4 | Cửa sổ vá gói mất (NetState = 112B) |
| `RenderSmoothTime` | 0.2s | Làm mượt hình ảnh cuối |

## Rewind

| Hằng số | Giá trị | Ý nghĩa |
|---|---|---|
| Công thức budget | `clamp(ping/2 + 0.15s, 0.25s, 0.60s)` | Tách khỏi kiểm tra giãn cách |
| Sàn budget | 0.25s | Độ trễ retransmit của kênh Reliable |
| Trần budget | 0.60s | Cửa sổ chống gian lận |
| Trần `QueueWait` | 1.0s | |
| Kẹp `CarrierTime` | `[Now-2s, Now]` | |
| `MaxQueuedPayloads` | 8 | Hàng payload phía server |
| Biên duyệt giá trị client | 1 ô | Hàng rào 1 tile cho `OriginCell` và `DestSeat` |
