---
title: "Input — từ ngón tay tới cú nhảy"
description: "Từ cú vuốt màn hình qua hàng đợi đệm tới lúc kích hoạt Gameplay Ability."
---
Owner: — · Kiểm chứng lần cuối: 2026-08-19

## Trang này nói về cái gì

Cú vuốt màn hình biến thành cú nhảy như thế nào, và vì sao giữa hai thứ đó lại có một **hàng đợi**.

Code: [Input/](../../Source/StudentRush/Public/Input/)

## Trước khi đọc

[Game này là gì](/game-la-gi/). Không cần kiến thức gì thêm — đây là hệ thống dễ tiếp cận
nhất trong dự án.

## Mục lục

1. [Ví dụ: Vấn đề hàng đợi Input giải quyết](#hiểu-bằng-một-ví-dụ)
2. [Cách nó hoạt động (Phân giải vuốt, TTL Buffer, Tiêu thụ)](#cách-nó-hoạt-động)
3. [Tương tác giữa Touch và Ability](#bộ-lọc-canconsumeinput)
4. [Bạn sẽ đụng vào đây khi](#bạn-sẽ-đụng-vào-đây-khi)
5. [Luật không được phá](#luật-không-được-phá)
6. [Khi hỏng thì tra ở đây (Troubleshooting)](#khi-hỏng-thì-tra-ở-đây)
7. [Tra nhanh](#tra-nhanh)

---

## Hiểu bằng một ví dụ

### Vấn đề mà hệ thống này giải quyết

Bạn vuốt lên. Nhân vật nhảy, mất 0.35 giây. Bạn vuốt lên lần nữa **khi mới bay được 0.2 giây**.

Có ba cách xử lý cú vuốt thứ hai:

| Cách | Kết quả |
|---|---|
| Bỏ qua | Người chơi cảm thấy "máy nuốt thao tác". Rất khó chịu. |
| Nhận ngay, nhảy chồng | Nhân vật chạy loạn, phá vỡ luật lưới ô |
| **Giữ lại, chạy khi hạ cánh** | ✔ Chuỗi nhảy liên tục mượt mà |

Cách thứ ba cần một hàng đợi. Nhưng hàng đợi phải có **hạn sử dụng** — nếu không, cú vuốt từ 3
giây trước vẫn kích hoạt và nhân vật đi thừa bước.

Đó chính xác là những gì `UStudentRushInputBufferSubsystem` làm.

### Một cú vuốt đi qua những đâu

```mermaid
graph LR
    Touch["Cử chỉ Touch"] --> Resolver["SwipeResolver<br/>(Tính góc & hướng)"]
    Resolver --> Buffer["InputBufferSubsystem<br/>(Hàng đợi TTL)"]
    Buffer --> Pawn["Pawn (ACharacterGas)"]
    Pawn --> GA["GA_GridMove<br/>(GameplayAbility)"]
```

```
1. Ngon tay cham man hinh
      PlayerControllerGas ghi lai: viTriBatDau, thoiDiemBatDau

2. Ngon tay nhac len
      delta = viTriKetThuc - viTriBatDau = (3, -95) pixel

3. FStudentRushSwipeResolver::ResolveSwipeDirection(delta, ...)
      do dai 95 > SwipeMinDistance 40                    ✓
      truc doc / truc ngang = 95/3 = 31.7 > 1.12         ✓
      => Forward

4. PushInputIntentRaw(Movement, huong, o hien tai, ...)
      tao FStudentRushInputIntent
      dat timer het han theo TimeToLive
      ban su kien OnInputBuffered

5. TryConsume()
      hoi Pawn: CanConsumeInput(intent)?
         phase Playing?      ✓
         con song?           ✓
         khong dang bay?     ✓   <- neu dang bay thi DUNG lai day, intent NAM CHO
         ability san sang?   ✓
      -> ConsumeInput(intent)
      -> ban su kien OnInputFlushed

6. Pawn tao payload + kich hoat ability
      (xem walkthrough-mot-nuoc-di.md)
```

### Nếu bạn vuốt trong lúc đang bay

Bước 5 dừng lại ở `CanConsumeInput` trả `false` (vì `IsJumping()`). Intent **ở lại trong hàng**.

Rồi khi cú nhảy kết thúc:

```cpp
// UStudentRushGA_GridMove::EndAbility  (StudentRushGA_GridMove.cpp:338)
BufferSubsystem->TryConsume();
```

Ability vừa kết thúc **chủ động rút** input tiếp theo. Đây là thứ tạo cảm giác chuỗi nhảy liền mạch.

Nếu intent hết hạn trước khi hạ cánh ⇒ `ExpireInput` xoá nó và bắn `OnInputExpired`.

---

## Cách nó hoạt động

### Sơ đồ

```
AStudentRushPlayerControllerGas          <- IStudentRushInputProvider
   |  Enhanced Input: IA_MoveKey, IA_Touch
   |  theo doi cham: TouchStartScreenPosition, TouchStartTime
   v
FStudentRushSwipeResolver                <- toan thuan, khong dinh engine
   v
UStudentRushInputBufferSubsystem         <- ULocalPlayerSubsystem, co Tick
   |  BufferArray : Map<InputType, danh sach Intent>
   |  moi Intent co timer TTL rieng
   |  ConsumeOrder : thu tu rut, theo ConsumePriority
   v
ResolveConsumer(PC) -> Pawn              <- IStudentRushInputConsumer
   |  CanConsumeInput -> tu choi thi GIU LAI trong hang
   |  ConsumeInput    -> tao payload + TryActivateAbility
   v
UStudentRushGA_GridMove
```

> **Chú ý loại subsystem**: `ULocalPlayerSubsystem` nghĩa là **mỗi người chơi cục bộ có một buffer
> riêng**. Chơi chia màn hình 2 người trên một máy thì có 2 buffer độc lập.

### Ba ngưỡng nhận diện vuốt — mỗi ngưỡng chống một thứ

`FStudentRushSwipeResolver::ResolveSwipeDirection`:

| Tham số | Mặc định | Chống điều gì |
|---|---|---|
| `SwipeMinDistance` | 40 px | Chạm nhẹ bị hiểu nhầm thành vuốt |
| `SwipeMinPrimaryAxisPixels` | 24 px | **Cứu** vuốt chéo ngắn: tổng độ dài chưa đủ 40 nhưng một trục đã rõ ràng |
| `SwipeAxisDominanceRatio` | 1.12 | Vuốt chéo mơ hồ — trục chính phải trội hơn trục phụ 1.12 lần mới được chấp nhận |

```
Vi du 1:  delta = (3, -95)
   do dai 95 >= 40                     -> qua nguong 1
   95 / 3 = 31.7 >= 1.12               -> truc doc troi ro rang
   => Forward

Vi du 2:  delta = (30, -32)
   do dai 43.8 >= 40                   -> qua nguong 1
   32 / 30 = 1.07 < 1.12               -> KHONG du troi
   => bi tu choi (vuot cheo mo ho)

Vi du 3:  delta = (2, -28)
   do dai 28 < 40                      -> khong qua nguong 1
   nhung truc doc 28 >= 24             -> nguong 2 cuu lai
   => Forward
```

### Tap

Nếu quãng đường ngón tay di chuyển dưới `TapMaxDistance` (25px), đó là **tap**.

Với `bTapAlwaysMovesForward` — hiện đang là **`False`** trong `DefaultGame.ini` — tap **không làm
gì cả**. Đặt `True` thì tap = đi tới.

### Chính sách hàng đợi

`UStudentRushInputConfig` là một PrimaryDataAsset (hiện là
`/Game/Blueprints/Gas/DA_Input/DA_InputConfig`), có `BufferPolicies` — map từ loại input sang luật:

| Trường | Ý nghĩa | Chỉnh sai thì sao |
|---|---|---|
| `TimeToLive` | Intent sống bao lâu | Ngắn ⇒ cảm giác "mất input". Dài ⇒ nhân vật đi thừa bước. |
| `MaxBufferCount` | Xếp hàng được mấy cái | |
| `bReplaceWhenFull` | Đầy hàng thì cái mới đè cái cũ, hay cái mới bị bỏ | |
| `ConsumePriority` | Loại nào được rút trước | |

> **Chi tiết đáng chú ý**: `RebuildConsumeOrder()` duyệt **toàn bộ** enum `EStudentRushInputType`,
> kể cả loại chưa khai báo policy (mặc định priority 0). Nhờ vậy khi bạn thêm một loại input mới mà
> quên khai báo policy, nó vẫn được tiêu thụ — thay vì kẹt câm lặng trong buffer.

### Bộ lọc `CanConsumeInput`

`ACharacterGas::CanConsumeInput`
([CharacterGas.cpp:262](../../Source/StudentRush/Private/CharacterGas/CharacterGas.cpp:262)) từ chối khi:

| Điều kiện | Vì sao |
|---|---|
| `MatchPhase != Playing` | Không cho nhảy lúc đang đếm ngược hoặc đã hết trận |
| `!bIsAlive` | Người chết không đi được |
| `IsJumping()` | Đang bay — intent nằm chờ trong hàng |
| Ability không kích hoạt được | Cooldown, cost, tag chặn... |

---

## Bạn sẽ đụng vào đây khi

| Muốn làm gì | Làm ở đâu |
|---|---|
| Đổi cảm giác vuốt (nhạy/lì hơn) | `InputSettings` ▸ ba ngưỡng swipe. **Không** sửa `FStudentRushSwipeResolver`. |
| Đổi độ "nhớ" của hàng đợi | `DA_InputConfig` ▸ `BufferPolicies` ▸ `TimeToLive` |
| Bật/tắt tap đi tới | `InputSettings` ▸ `bTapAlwaysMovesForward` |
| Thêm loại input mới (dùng item...) | Thêm giá trị vào `EStudentRushInputType`, thêm policy trong `BufferPolicies` |
| Đổi phím / cử chỉ | `DA_InputConfig` ▸ `IMC_Gameplay`, `IA_MoveKey`, `IA_Touch` |
| Cho AI hoặc replay điều khiển nhân vật | Gọi `PushInputIntentRaw(...)` — phần còn lại của hệ thống không đổi |

---

## Luật không được phá

### 1. Input đi một chiều: Provider → Buffer → Consumer

Consumer (Pawn) không với ngược lên PlayerController.

*Phá thì sao?* Bạn tạo ra phụ thuộc vòng, và mất khả năng thay nguồn input (AI, replay, test).

### 2. `FStudentRushSwipeResolver` phải là toán thuần

Không phụ thuộc engine, không phụ thuộc gameplay.

*Phá thì sao?* Mất khả năng viết unit test cho phần dễ sai nhất của hệ thống.

### 3. Mọi input phải có hạn sử dụng

*Phá thì sao?* Cú vuốt từ vài giây trước vẫn kích hoạt, nhân vật đi thừa bước ở chỗ người chơi
không hề muốn.

### 4. Không kích hoạt ability thẳng từ PlayerController

Phải đi qua buffer.

*Phá thì sao?* Mất toàn bộ cơ chế đệm, và bạn có hai đường vào ability — một đường có kiểm tra
`CanConsumeInput`, một đường không.

---

## Khi hỏng thì tra ở đây

| Triệu chứng | Nguyên nhân | Cách kiểm tra |
|---|---|---|
| "Mất input" khi vuốt nhanh | `TimeToLive` quá ngắn, hoặc `MaxBufferCount = 1` với `bReplaceWhenFull = false` | `DA_InputConfig` |
| Nhân vật đi thừa một bước | `TimeToLive` quá dài | `DA_InputConfig` |
| Vuốt chéo ra hướng sai | `SwipeAxisDominanceRatio` quá thấp | `studentrush.DebugInput 1` |
| Vuốt ngắn không ăn | `SwipeMinDistance` quá cao | `studentrush.DebugInput 1` |
| Tap không đi tới | `bTapAlwaysMovesForward = False` — **đang là giá trị hiện tại** | `DefaultGame.ini` |
| Không nhận input gì cả | Chưa vào phase `Playing`, hoặc `InputConfig` chưa trỏ tới asset | Kiểm tra `InputSettings` |
| Loại input mới không bao giờ được rút | Đã thêm enum chưa? (`RebuildConsumeOrder` duyệt enum, không duyệt policy) | — |

### Công cụ

```bash
studentrush.DebugInput 1
```

Vẽ vector đang kéo trên màn hình, kèm khoảng cách hiện tại so với `SwipeMinDistance` và hướng đã
giải ra. Đây là cách nhanh nhất để hiểu vì sao một cú vuốt bị từ chối
([StudentRushInputDebug.cpp](../../Source/StudentRush/Private/Input/StudentRushInputDebug.cpp)).

---

## Tra nhanh

| Thứ | Ở đâu |
|---|---|
| Ngưỡng vuốt / tap | `UStudentRushInputSettings` (Project Settings ▸ InputSystem) |
| Chính sách hàng đợi | `UStudentRushInputConfig` ▸ `BufferPolicies` (data asset) |
| Enhanced Input actions | `UStudentRushInputConfig` ▸ `IMC_Gameplay`, `IA_MoveKey`, `IA_Touch` |
| Sự kiện cho Blueprint | `OnInputBuffered`, `OnInputFlushed`, `OnInputExpired` |
| Interface nhận input | `IStudentRushInputConsumer` (Pawn cài đặt) |
| Interface cấp input | `IStudentRushInputProvider` (PlayerController cài đặt) |
