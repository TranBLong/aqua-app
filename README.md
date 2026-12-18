# AquaFarm – App Expo

Ứng dụng React Native JavaScript dùng Expo SDK 54 và Expo Router. App dùng Firebase
Auth cho phiên đăng nhập, REST API cho dữ liệu và lệnh, Firebase Realtime Database
để đọc latest/alerts theo quyền user, và MQTT WebSocket để subscribe sensors/status.
Lệnh điều khiển thiết bị chỉ gửi qua `POST /ponds/:pondId/control`.

## Cấu hình

```bash
npm install
```

Trước khi chạy, kiểm tra `src/config.js`:

- `API_URL`: URL của aqua-api. Khi chạy API trong LAN, dùng IPv4 của máy chủ thay
  vì `localhost` (ví dụ `http://192.168.1.10:3000`).
- `firebaseConfig`: web app config có `databaseURL`; cần bật Email/Password Auth
  và Realtime Database trong Firebase.
- `MQTT_URL`, `MQTT_FALLBACK_URL`, `MQTT_PREFIX`: broker WebSocket và prefix phải
  khớp firmware/API. Cấu hình hiện tại dùng HiveMQ công khai.

Firebase Realtime Database cần áp dụng rules từ
`../aqua-project/aqua-api/database.rules.json` khi hai repo nằm cạnh nhau. Rules
cho phép user đã đăng nhập đọc dữ liệu thuộc ao của họ; ghi dữ liệu do API thực
hiện bằng Firebase Admin.

## Chạy

Terminal 1, từ repo aqua-project:

```bash
cd aqua-api
npm install
npm run dev
```

Terminal 2, từ repo aqua-app:

```bash
npx expo start -c
```

Để chạy native development build:

```bash
npx expo run:android
# hoặc
npx expo run:ios
```

Điện thoại và máy chạy API cần cùng mạng khi dùng API local. Kiểm tra
`http://<IP-máy-chạy-API>:3000/health` nếu app không kết nối được.

## Luồng MQTT và giới hạn cấu hình hiện tại

- App subscribe `.../<pondId>/sensors` và `.../<pondId>/status` với QoS 0; app không
  publish MQTT.
- MQTT app hiện không gửi username/password. URL chính là WSS; URL dự phòng là WS
  không mã hóa. Không dùng cấu hình này cho dữ liệu riêng tư nếu broker không có
  phân quyền phù hợp.
- Mosquitto mẫu của API chỉ mở TCP port 1883 và ACL mẫu chỉ có user `api`/`esp32`;
  cấu hình đó chưa cung cấp WebSocket/credentials cho app. Nếu đổi broker, cần
  listener WebSocket tương thích và cấp ACL đọc sensors/status cho app.
- Nếu MQTT app không kết nối được, app vẫn có đường đọc latest/alerts qua Firebase
  Realtime Database; thao tác ghi/lệnh vẫn cần API hoạt động.

## Tính năng

- Đăng ký, đăng nhập, đăng xuất, đổi mật khẩu và gửi email đặt lại mật khẩu qua
  Firebase Auth.
- Danh sách ao tìm kiếm/lọc/sắp xếp/phân trang; kéo để làm mới, trạng thái tải và
  trạng thái rỗng.
- Chi tiết ao với dữ liệu realtime, ngưỡng cảm biến, trạng thái online/MQTT, điều
  khiển pump/aerator/feeder và chờ xác nhận trạng thái.
- Lịch sử cảm biến, biểu đồ và xuất CSV; cảnh báo và thao tác đánh dấu đã đọc;
  quản lý lịch cho ăn và nhật ký.
- Chỉnh ngưỡng trên API; backend lưu Firebase và gửi retained config xuống ESP32.
- Chọn ảnh đại diện ao; upload qua API lên Cloudinary, giới hạn server 5 MB; hiển
  thị hình mặc định khi thiếu ảnh hoặc tải ảnh lỗi.
- Theme tự động theo chế độ sáng/tối, Ionicons, haptic và thông báo trong app.
- Đăng ký Expo Push Token sau khi đăng nhập; việc gửi/nhận push phụ thuộc token,
  quyền notification và cấu hình build/device.

## Kiểm tra mã nguồn

```bash
npm run lint
npx expo-doctor
npx expo export --platform android
```

Kịch bản kiểm thử thủ công và kiến trúc chi tiết nằm trong
`aqua-project/docs/BAO_CAO_BO_SUNG.md`.
