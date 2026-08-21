---
title: "StudentRush là game gì"
description: "Luật chơi StudentRush: màn hình trông ra sao, chơi thế nào, thắng thua bằng gì."
---
Owner: — · Kiểm chứng lần cuối: 2026-08-19

Trang này không có code. Đọc xong bạn hình dung được người chơi thấy gì và làm gì. Mọi trang kỹ
thuật khác đều giả định bạn đã đọc trang này.

---

## Một câu

Game đua kiểu **Crossy Road**: nhân vật nhảy từng ô về phía trước, né xe trên đường và nhảy lên
ván trôi để qua sông, trong khi một bức tường bò từ sau lên. Chơi được nhiều người cùng lúc.

---

## Sân chơi

Thế giới là một **lưới ô**. Nhân vật luôn đứng gọn trong một ô, không đứng giữa hai ô.

```
        Lane 0   1   2   3   4   5   6   7   8   9
              +---+---+---+---+---+---+---+---+---+---+
   Row 8      | ~ | ~ |###|###| ~ | ~ | ~ |###|###| ~ |   SONG  - nuoc = chet duoi
              +---+---+---+---+---+---+---+---+---+---+          ### = van tro (dung duoc)
   Row 7      | ~ |###|###| ~ | ~ |###|###| ~ | ~ | ~ |
              +---+---+---+---+---+---+---+---+---+---+
   Row 6      |   |   |   |   |   |   |   |   |   |   |   CO    - di lai binh thuong
              +---+---+---+---+---+---+---+---+---+---+
   Row 5      |   | ^ |   |   |   | ^ |   |   | ^ |   |          ^ = cay/da (chan)
              +---+---+---+---+---+---+---+---+---+---+
   Row 4      |   |   |>>>|   |   |   |   |>>>|   |   |   DUONG - >>> = xe, dung vao = chet
              +---+---+---+---+---+---+---+---+---+---+
   Row 3      |   |   |   |   |<<<|   |   |   |   |   |
              +---+---+---+---+---+---+---+---+---+---+
   Row 2      |   |   |   |   | P |   |   |   |   |   |   P = nguoi choi
              +---+---+---+---+---+---+---+---+---+---+
   Row 1      |   |   |   |   |   |   |   |   |   |   |
              +---+---+---+---+---+---+---+---+---+---+
   Row 0      |###############################|###|###|   TUONG BIEN bo tu duoi len
              +---+---+---+---+---+---+---+---+---+---+

                       Row tang dan  ==>  huong tien toi
```

**Row** là hàng, tăng dần về phía trước. **Lane** là cột, đánh số từ 0. Hiện có **10 Lane**, mỗi ô
rộng **100 đơn vị** trong thế giới Unreal.

> Trong code, Row ứng với trục `X` của Unreal, Lane ứng với trục `Y`.

---

## Ba loại địa hình

Mỗi hàng thuộc đúng một trong ba loại. Chúng lặp lại theo chu kỳ cố định.

| Loại | Trong code | Người chơi gặp gì |
|---|---|---|
| **Cỏ** | `Ground` | Đi lại bình thường. Có cây/đá đứng yên **chặn** đường (không giết, chỉ không đi qua được). |
| **Đường** | `Road` | Xe chạy ngang. Đứng vào ô có xe là **chết ngay**. |
| **Sông** | `River` | Nước là **chết đuối**. Phải nhảy lên ván trôi và để nó chở qua. |

Với cấu hình đang chạy: cứ **20 hàng có 3 hàng đường liền nhau**, và cứ **30 hàng có 3 hàng sông
liền nhau**. Còn lại là cỏ.

---

## Người chơi làm được gì

**Vuốt** màn hình theo bốn hướng, hoặc bấm phím:

```
          vuot len
             |
             v
        [ Tien 1 o ]

  vuot trai            vuot phai
      |                    |
      v                    v
 [ Sang trai ]        [ Sang phai ]

        [ Lui 1 o ]
             ^
             |
        vuot xuong
```

Mỗi lần vuốt là **một cú nhảy sang ô kề bên**, mất **0.35 giây**. Trong lúc đang bay thì không
nhảy tiếp được — nhưng nếu bạn vuốt sớm, cú vuốt đó được **giữ lại trong hàng đợi** và tự động
chạy ngay khi hạ cánh. Nhờ vậy chuỗi nhảy liên tục mượt, không bị "nuốt" thao tác.

Ngoài cú nhảy thường, code còn có sẵn hai nước đi đặc biệt:

| Nước đi | Đi mấy ô | Mất bao lâu | Ghi chú |
|---|---|---|---|
| Nhảy thường | 1 | 0.35s | Phải đáp đúng ô kề, ô bị chặn thì không nhảy được |
| **Dash** | 2 | 0.12s | Nếu ô đích không an toàn, tự tìm ô an toàn gần nhất trong bán kính 3 |
| **Teleport** | 3 | tức thời | Tự tìm ô an toàn gần nhất trong bán kính 4 |

Dash và Teleport đã có trong code nhưng cần được gán vào nhân vật trong Blueprint mới dùng được.

---

## Chết bằng cách nào

Có đúng **bốn** nguyên nhân, và code đặt tên chúng là `EStudentRushDeathCause`:

| Nguyên nhân | Xảy ra khi |
|---|---|
| `Obstacle` | Đứng vào ô có xe / obstacle đánh dấu là chết người |
| `Drown` | Đứng trên ô nước mà không có ván trôi đỡ, **hoặc** ván trôi chở bạn ra khỏi rìa lưới |
| `Border` | Tường biên đuổi kịp |
| `Unknown` | Chưa xác định (giá trị mặc định) |

Có một trường hợp **không** chết: ô bị **chặn** (cây, đá, thân xe đứng yên). Bạn chỉ đơn giản không
nhảy vào được — cú vuốt bị bỏ qua.

---

## Ván trôi hoạt động thế nào

Đây là cơ chế đặc biệt nhất của game, và là nguồn gốc của phần lớn độ phức tạp trong code.

```
Thoi diem T:                      Thoi diem T + 2 giay:

  Lane  3   4   5   6              Lane  3   4   5   6   7
      +---+---+---+---+                 +---+---+---+---+---+
Row 7 | ~ |###|###| ~ |           Row 7 | ~ | ~ |###|###| ~ |
      +---+-P-+---+---+                 +---+---+-P-+---+---+
             ^                                     ^
      nguoi choi dung tren             van da troi sang phai 1 o,
      dau ben trai cua van             nguoi choi troi theo
```

Người chơi **không tự di chuyển** — ván chở đi. Trong code, việc này được biểu diễn bằng một khái
niệm gọi là **Seat** (chỗ ngồi): thay vì ghi "người chơi ở ô (7,4)", code ghi "người chơi ngồi ở
**vị trí thứ 0 tính từ đầu ván số 1203**". Ván trôi tới đâu, ô của người chơi được **tính ra** từ
đó.

Vì sao lại vòng vo như vậy thay vì lưu thẳng toạ độ ô? Câu trả lời ở
[ADR-0001](/decisions/0001-seat-la-obstacle-id-va-offset/) — tóm tắt: toạ độ ô thay đổi theo thời
gian, mà server và client không bao giờ có cùng đồng hồ chính xác, nên nếu đồng bộ bằng toạ độ ô
thì hai máy sẽ bất đồng và người chơi bị giật hoặc chết oan.

---

## Tường biên

Một bức tường bò từ phía sau lên với tốc độ **1 hàng/giây** (tăng dần theo tiến độ, tối đa 2.5
hàng/giây). Bị nó đuổi kịp là chết.

Tường có một luật quan trọng cho chế độ nhiều người: **nó không bao giờ tụt lại quá 10 hàng sau
người chơi cuối cùng**. Nghĩa là nếu cả nhóm chạy nhanh, tường bị kéo theo — người chậm nhất luôn
bị siết.

Tường cũng là mốc để game **xoá bỏ phần bản đồ phía sau**, giữ bộ nhớ không phình ra vô hạn.

---

## Một trận diễn ra thế nào

```
1. WaitingToStart   Moi nguoi vao map, bam nut Start
                    Chi khi TAT CA nguoi choi da bam thi moi sang buoc sau

2. Countdown        Dem nguoc 3 giay
                    Man hinh hien 3 - 2 - 1

3. Playing          Input duoc nhan, obstacle chay, tuong bien bat dau bo
                    Nguoi choi chet thi bi LOAI, nhung tran VAN CHAY TIEP

4. Ended            Choi mot minh:   het khi ban chet
                    Choi nhieu nguoi: het khi chi con <= 1 nguoi song
                    Nguoi con song duoc danh dau la nguoi thang
```

Nguồn: [StudentRushRulerGas_Endless.cpp](../Source/StudentRush/Private/Gameplay/Ruler/Rulers/StudentRushRulerGas_Endless.cpp)

---

## Tính điểm

Điểm = **hàng xa nhất bạn từng tới**, tính từ chỗ bạn xuất phát. Trong code là
`AStudentRushPlayerStateGas::MaxRowReached`.

Kỷ lục cá nhân (`BestRow`) được lưu xuống máy người chơi.

---

## Vị trí xuất phát

Người chơi xuất phát ở giữa lưới, toả ra hai bên:

```
Lane:   0   1   2   3   4   5   6   7   8   9
                        P3  P1  P0  P2  P4
                            ^^^^^^^
                        giua luoi (Lane 5 khi co 10 Lane)
```

Người thứ nhất ở giữa, người thứ hai lệch trái 1 ô, người thứ ba lệch phải 1 ô, và cứ thế.
Nguồn: `AStudentRushGameModeGas::GetSpawnLaneForPlayer`.

---

## Theme

Game có nhiều bộ hình ảnh môi trường (`Theme_City`, và các theme khác trong `DT_ThemeData`).
Trong chế độ nhiều người, khi một người **dẫn trước** đối thủ đủ xa, theme của cả trận sẽ đổi —
kèm hiệu ứng sóng lan từ vị trí người đó.

Luật sắt: **đổi theme chỉ đổi hình ảnh, tuyệt đối không đổi gameplay.** Cùng một con xe, ở theme
thành phố hay theme rừng, vẫn phải chạy cùng tốc độ, cùng kích thước, cùng luật va chạm. Chi tiết:
[theme-decorator.md](/systems/theme-decorator/).

---

## Ba điều làm dự án này khác các game Unreal thông thường

Ba điều này là nguồn gốc của gần như mọi thứ "lạ" bạn sẽ thấy trong code. Đọc trước thì mọi thứ về
sau dễ hiểu hơn nhiều.

### 1. Xe và ván trôi **không phải là Actor**

Trong game Unreal thông thường, mỗi chiếc xe là một Actor, tick mỗi frame, replicate vị trí qua
mạng. Ở đây thì không. Xe là **một công thức toán**:

```
vi tri cua xe = f(seed cua vung ban do, so thu tu khe spawn, thoi diem t)
```

Muốn biết xe ở đâu lúc 10 giây trước? Thay `t` bằng giá trị đó. Không cần lưu lịch sử.

Vì sao: [ADR-0004](/decisions/0004-obstacle-la-ham-thuan-cua-thoi-gian/).

### 2. Bản đồ **không được gửi qua mạng**

Server không gửi nội dung bản đồ cho client. Nó chỉ gửi vài con số gọi là **seed**, rồi client
chạy **đúng cùng một hàm sinh map** để dựng lại y hệt bản đồ đó.

Vì sao: [ADR-0005](/decisions/0005-replicate-chunk-seed-thay-vi-o-luoi/).

### 3. Client nhảy **trước**, server duyệt **sau**

Khi bạn vuốt, nhân vật nhảy ngay lập tức trên máy bạn — không đợi server. Server nhận thông tin,
**tua ngược thế giới về đúng thời điểm bạn bấm**, phân xử, rồi gửi kết quả về. Nếu kết quả khác dự
đoán, máy bạn sẽ tự sửa lại.

Vì sao: [movement-net.md](/systems/movement-net/).

---

## Đọc tiếp

- Muốn hiểu các từ trong code: [GLOSSARY.md](/glossary/)
- Muốn thấy toàn bộ ba điều trên chạy trong một ví dụ: [Theo dấu một nước đi](/guides/walkthrough-mot-nuoc-di/)
- Muốn chỉnh game cho dễ/khó hơn: [Chỉnh gameplay](/guides/tuning-gameplay/)
