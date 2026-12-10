# ลัคกี้ & ยูฟ่า — บันทึกรายรับ–รายจ่าย

เว็บแอปไฟล์เดียว (`index.html`) สำหรับบันทึกรายรับ–รายจ่ายรายวันของนายและเจน ซิงค์ข้ามเครื่องผ่าน Firebase Realtime Database และเผยแพร่ด้วย GitHub Pages

## ทดสอบ

ไม่มี dependency ต้องติดตั้ง ใช้ Node.js อย่างเดียว

```bash
# ตรวจ syntax, id ที่อ้างถึง, ฟังก์ชันใน onclick และ class ที่ไม่มี CSS
node tests/static-check.js --classes

# เปิดเว็บในเครื่อง แล้วเข้า http://localhost:5173/
node tests/serve.js 5173
```

Smoke test ในเบราว์เซอร์ (ใช้ Firebase จำลอง ไม่แตะข้อมูลจริง): เปิดหน้าเว็บจาก `serve.js` แล้วรันใน devtools console

```js
(0,eval)(await (await fetch('/tests/smoke.js')).text()); await __runSmoke()
```

ผลลัพธ์ `{width, passed, skipped, failed:[]}` บางเทสต์รันเฉพาะความกว้างจอ 375 / 768 / 1280 ให้ปรับขนาดจอแล้วรันซ้ำ
