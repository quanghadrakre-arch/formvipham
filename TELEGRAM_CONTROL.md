# Telegram điều khiển FormVipHam (giống cơ chế meo)

FormVipHam dùng cơ chế giống `meo`: mỗi phiên có `sessionId`, Telegram bấm nút để gửi command cho đúng session, web poll `/api/control` và tự đổi bước modal.

## Cơ chế
- Khi user điền form (`/api/send`), tin nhắn Telegram sẽ có **inline keyboard** điều khiển (gắn `sessionId`).
- Bấm nút trên Telegram -> `POST /api/telegram/webhook` lưu command theo session (`tele:cmd:<sessionId>` trong KV `VINEXT_KV_CACHE`).
- Trang `/contact/[slug]` poll `GET /api/control?sessionId=...&page=...` mỗi 2s và áp command:
  - `auto`: giữ hành vi cũ
  - `init/password/verify/final`: tự mở modal và ép bước
  - `off`: tắt modal

## Lệnh Telegram
- `/start` hoặc `/status`
- `/mode <auto|init|password|verify|final|off> <sessionId>`

## API
- `GET /api/control?sessionId=...&page=...` - client poll command
- `POST /api/control` `{ sessionId, mode }` - set command thủ công
- `POST /api/telegram/webhook` - Telegram webhook
- `GET /api/telegram/setup` - set webhook tự động

## Cấu hình secrets/vars (Cloudflare Worker)
- `TELEGRAM_BOT_TOKEN` (bắt buộc)
- `TELEGRAM_CHAT_ID` (chat nhận tin nhắn form; nếu bỏ trống sẽ dùng giá trị mặc định trong code hiện tại)
- `TELEGRAM_ALLOWED_CHAT_ID` (khuyến nghị)
- `TELEGRAM_WEBHOOK_SECRET` (khuyến nghị)
- `PUBLIC_BASE_URL` (khuyến nghị)

## Setup webhook
```bash
curl https://<your-worker-domain>/api/telegram/setup
```

## Test local nhanh
```powershell
# xem command
Invoke-RestMethod "http://localhost:3000/api/control?sessionId=test123&page=/contact/test"

# ép bước password cho session test123
Invoke-RestMethod -Method Post -Uri "http://localhost:3000/api/control" -ContentType "application/json" -Body '{"sessionId":"test123","mode":"password"}'
```

Lưu ý: local Next dev không share memory giữa route workers, nên code có fallback file tạm (`%TEMP%/fp-tele-<sessionId>.json`) khi không có KV. Trên Cloudflare deploy thật sẽ dùng KV.
