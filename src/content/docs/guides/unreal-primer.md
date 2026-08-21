---
title: "Khái niệm Unreal cho người mới (Unreal Primer)"
description: "Subsystem, replication, GAS, DeveloperSettings giải thích bằng ngôn ngữ đời thường."
---
Owner: — · Kiểm chứng lần cuối: 2026-08-20

## Trang này nói về cái gì

Trang này giải thích các khái niệm nền tảng trong Unreal Engine theo cách **trực quan, dễ hiểu nhất** cho người mới bắt đầu hoặc người không chuyên kỹ thuật (Designer, Producer, New Dev...). 

Mục tiêu duy nhất: giúp bạn hiểu được các từ vựng kỹ thuật trong dự án StudentRush mà không bị "ngợp".

## Mục lục

1. [Actor, Pawn và Component — Các vật thể trong thế giới game](#1-actor-pawn-và-component--các-vật-thể-trong-thế-giới-game)
2. [Subsystem — Các bộ phận quản lý tự động](#2-subsystem--các-bộ-phận-quản-lý-tự-động)
3. [Replication & RPC — Cách máy chủ và máy người chơi nói chuyện](#3-replication--rpc--cách-máy-chủ-và-máy-người-chơi-nói-chuyện)
4. [GAS — Hệ thống điều khiển cú nhảy của nhân vật](#4-gas--hệ-thống-điều-khiển-cú-nhảy-của-nhân-vật)
5. [DeveloperSettings — Bảng điều khiển thông số cho cả team](#5-developersettings--bảng-điều-khiển-thông-số-cho-cả-team)
6. [DataTable — Bảng tính dữ liệu trong game](#6-datatable--bảng-tính-dữ-liệu-trong-game)
7. [Delegate — Cơ chế phát thanh báo tin](#7-delegate--cơ-chế-phát-thanh-báo-tin)
8. [Slate — Giao diện UI viết bằng mã nguồn](#8-slate--giao-diện-ui-viết-bằng-mã-nguồn)
9. [Bảng tra chữ cái đầu tên file (Tiền tố A, U, F, S...)](#9-bảng-tra-chữ-cái-đầu-tên-file)
10. [Bố cục thư mục mã nguồn](#10-bố-cục-thư-mục-mã-nguồn)

---

## 1. Actor, Pawn và Component — Các vật thể trong thế giới game

Hãy tưởng tượng thế giới game giống như một **sân khấu kịch**:

| Khái niệm | Ẩn dụ đời sống | Ý nghĩa trong game | Trong StudentRush |
|---|---|---|---|
| **Actor** | **Đạo cụ hoặc diễn viên** trên sân khấu | Bất kỳ vật thể nào có thể đặt được vào trong không gian 3D | Cây cối, đường sá, dòng sông |
| **Pawn** | **Diễn viên chính** nhận kịch bản | Một loại Actor đặc biệt có thể nhận lệnh điều khiển từ người chơi hoặc AI | `ACharacterGas` (nhân vật của bạn) |
| **Component** | **Trang phục / Kỹ năng** gắn thêm | Mảnh ghép tính năng gắn vào Actor để nó làm được việc cụ thể | `UStudentRushGridMovementComponent` (gắn vào Pawn để lo việc nhảy từng ô) |

> 💡 **Điểm đặc biệt của StudentRush**: Nhân vật trong game dùng `APawn` kết hợp Component di chuyển riêng, chứ không dùng hệ thống đi lại có sẵn của Unreal (`ACharacter`). Nhờ vậy nhân vật mới nhảy chuẩn xác từng ô lưới như bàn cờ!

---

## 2. Subsystem — Các bộ phận quản lý tự động

**Subsystem** giống như **"ban quản lý tòa nhà"** do chính Engine tự tạo ra và tự dọn dẹp khi hết giờ:

* Bạn **không cần** kéo thả nó vào màn chơi.
* Bạn **không sợ** bị quên bật hay tạo trùng lặp.
* Cần dùng ở đâu, chỉ cần "gọi điện" xin hỗ trợ là có ngay.

Trong dự án có 3 cấp quản lý chính:

| Cấp quản lý | Vòng đời hoạt động | Nhiệm vụ trong game | Ví dụ thực tế |
|---|---|---|---|
| **World Subsystem** | Sống trong suốt 1 ván chơi (1 level) | Quản lý bản đồ, lịch xuất hiện của xe/ván trôi, bức tường biên | `GridSubsystem`, `ObstacleSubsystem`, `BorderSubsystem` |
| **GameInstance Subsystem** | Sống xuyên suốt từ lúc mở game đến khi tắt | Quản lý lưu trữ điểm số, skin, cài đặt | `SaveSubsystem`, `PlayerDataSubsystem` |
| **LocalPlayer Subsystem** | Gắn liền với từng người chơi ngồi trước màn hình | Quản lý hàng đợi nhận lệnh chạm màn hình | `InputBufferSubsystem` |

Cách lấy ra dùng rất đơn giản:
```cpp
UStudentRushGridSubsystem* Grid = GetWorld()->GetSubsystem<UStudentRushGridSubsystem>();
```

---

## 3. Replication & RPC — Cách máy chủ và máy người chơi nói chuyện

Trong game nhiều người chơi (Multiplayer), máy chủ (**Server**) đóng vai trò là **Trọng tài tối cao**. Mọi quyết định ai sống, ai bị tông trúng xe đều do Server chốt.

Có 2 cách truyền tin:

### 1. Đồng bộ thuộc tính (Property Replication) — "Bảng điểm điện tử"
Server thay đổi giá trị của một biến, Engine sẽ tự động gửi số mới nhất về máy của người chơi (Client).
* **Ưu điểm**: Luôn đảm bảo người chơi thấy số liệu mới nhất, không sợ bị lệch dữ liệu cũ.
* **Áp dụng**: Trạng thái nhảy của nhân vật (`NetState`), điểm số, trạng thái sống/chết.

### 2. Lệnh gọi từ xa (RPC - Remote Procedure Call) — "Gửi tin nhắn trực tiếp"
Một máy ra lệnh để máy kia thực thi một hành động.
* **Client $\rightarrow$ Server**: Người chơi báo *"Tôi muốn nhảy sang ô phía trước!"* (`Server_SubmitMovePayload`).
* **Server $\rightarrow$ Client**: Trọng tài thông báo *"Hết giờ, trận đấu kết thúc!"* (`Client_OnGameOver`).

### 3 chế độ chạy khi chơi thử (Test):
* **Standalone**: Chơi 1 mình offline (không có mạng).
* **Listen Server**: Máy bạn vừa làm máy chủ (chủ phòng) vừa làm người chơi.
* **Dedicated Server**: Máy chủ chuyên dụng đặt trên đám mây, chỉ quản lý dữ liệu mà không có màn hình.

> ⚠️ **Lời khuyên**: Luôn test tính năng ở chế độ **Listen Server (2 người chơi)** trong editor để thấy được cách mạng hoạt động thật sự!

---

## 4. GAS — Hệ thống điều khiển cú nhảy của nhân vật

**GAS (Gameplay Ability System)** là bộ khung chuyên dụng của Unreal để quản lý kỹ năng và hành vi của nhân vật. Trong StudentRush, GAS được dùng để xử lý **các kiểu nhảy**:

* **Move**: Nhảy thường 1 ô.
* **Dash**: Nhảy lướt nhanh 2 ô.
* **Teleport**: Nhảy biến tức thời 3 ô.

### Khái niệm "Nhảy trước — Duyệt sau" (Local Predicted)
Khi bạn vuốt màn hình, nhân vật trên máy bạn sẽ **nhảy ngay tức khắc (0ms trễ)** cho cảm giác mượt mà, đồng thời gửi yêu cầu lên máy chủ. Máy chủ tua ngược thời gian để kiểm tra xem lúc bạn bấm thì ván trôi ở đâu:
* Nếu hợp lệ $\rightarrow$ Server đồng ý.
* Nếu trượt chân xuống nước $\rightarrow$ Server kéo bạn về và báo chết đuối.

---

## 5. DeveloperSettings — Bảng điều khiển thông số cho cả team

Dành cho **Game Designer** và các thành viên muốn thử nghiệm thay đổi tốc độ xe, nhịp sinh bản đồ mà **không cần biết lập trình**:

1. Vào menu **Edit ▸ Project Settings** trên thanh công cụ Unreal.
2. Cuộn xuống nhóm **Student Rush Settings**.
3. Tại đây bạn có thể chỉnh:
   * Kích thước bàn cờ, mật độ xe chạy (`ObstacleSystem`).
   * Tốc độ tường biên thu hẹp (`BorderSystem`).
   * Độ nhạy khi vuốt màn hình (`InputSystem`).

> ⚠️ **Lưu ý quan trọng**: Khi bạn đổi một con số trong bảng này, Unreal sẽ ghi vào file `Config/DefaultGame.ini`. Hãy chắc chắn kiểm tra kỹ trước khi submit lên Perforce (P4V) để tránh làm thay đổi trải nghiệm của cả team!

---

## 6. DataTable — Bảng tính dữ liệu trong game

**DataTable** giống như một **bảng tính Excel thu nhỏ** nằm ngay trong Unreal Editor:
* Mỗi hàng là một bộ thông số hoàn chỉnh.
* Giúp Designer thêm trang phục mới hoặc bối cảnh mới dễ dàng.

Ví dụ trong game:
* `DT_ThemeData`: Bảng chứa danh sách các bối cảnh (Thành phố, Rừng rậm, Sa mạc...).
* `DT_SkinData`: Bảng chứa danh sách skin nhân vật (Ninja, Học sinh...).

---

## 7. Delegate — Cơ chế phát thanh báo tin

**Delegate** hoạt động giống như một **kênh loa phát thanh**:
* Khi một sự kiện xảy ra (ví dụ: người chơi ghi kỷ lục điểm mới), hệ thống sẽ **phát loa thông báo**.
* Tất cả những bộ phận quan tâm (như Giao diện UI, Hiệu ứng pháo hoa, Âm thanh) chỉ cần **đăng ký nghe loa** là tự động cập nhật mà không cần ai phải gọi trực tiếp.

---

## 8. Slate — Giao diện UI viết bằng mã nguồn

Giao diện trong trận đấu (Nút Start, Đồng hồ đếm ngược, Bảng điểm) được xây dựng bằng **Slate** — công nghệ giao diện hiệu năng cao chạy trực tiếp bằng C++ của Unreal.

* Chạy cực kỳ nhẹ, tối ưu cho game mobile tốc độ cao.
* Tách biệt rõ ràng: **Giao diện hiển thị** (View) chỉ nhận dữ liệu từ **Bộ não hiển thị** (ViewModel) chứ không tự tính toán luật chơi.

---

## 9. Bảng tra chữ cái đầu tên file

Unreal có quy ước đặt tên rất rõ ràng. Bạn chỉ cần nhìn chữ cái đầu tiên là biết file đó là gì:

| Chữ cái đầu | Loại đối tượng | Giải thích dễ hiểu | Ví dụ trong game |
|:---:|---|---|---|
| **`A`** | **Actor** | Vật thể đặt được trên bản đồ 3D | `ACharacterGas` (Nhân vật) |
| **`U`** | **Object / Subsystem** | Bộ phận logic hoặc quản lý dữ liệu | `UStudentRushGridSubsystem` |
| **`F`** | **Struct** | Gói gom nhóm thông tin dữ liệu thuần túy | `FStudentRushNetState` (Gói dữ liệu mạng) |
| **`E`** | **Enum** | Danh sách lựa chọn cố định | `EStudentRushRowType` (Cỏ, Đường, Sông) |
| **`S`** | **Slate Widget** | Một thành phần giao diện màn hình | `SStudentRushInGameHUD` (Màn hình chơi game) |
| **`b`** | **Boolean** | Biến cờ Đúng / Sai (True / False) | `bIsAlive` (Còn sống hay không) |

---

## 10. Bố cục thư mục mã nguồn

```
Source/StudentRush/
   Public/     <- Nơi chứa file (.h) định nghĩa các bộ phận, mở cho các nơi khác xem
   Private/    <- Nơi chứa file (.cpp) hiện thực chi tiết bên trong
```

Trong dự án này, `Public/` và `Private/` luôn **soi gương nhau**: nếu bạn thấy file `Public/Gameplay/Grid/X.h`, chắc chắn sẽ có file `Private/Gameplay/Grid/X.cpp` nằm ở vị trí tương ứng.

---

## Đọc tiếp theo

Bây giờ bạn đã nắm vững toàn bộ các thuật ngữ cơ bản. Hãy tiếp tục khám phá:
* **[Theo dấu một nước đi](/guides/walkthrough-mot-nuoc-di/)**: Xem trọn vẹn hành trình một cú nhảy diễn ra từ ngón tay đến màn hình.
* **[Bản đồ hệ thống](/systems/architecture/)**: Khám phá kiến trúc tổng thể của game.
