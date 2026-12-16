# Botni Mini App sifatida ulash — qadamma-qadam qo'llanma

Sayt manzili: **https://qarz-daftari-mu.vercel.app**
Mini App manzili: **https://qarz-daftari-mu.vercel.app/tg** (oxirida `/tg` bo'lishi shart)

> Yaxshi xabar: botning pastki chap burchagidagi **menyu tugmasi** va buyruqlar (`/start`, `/qarz`, `/lang`) allaqachon avtomatik o'rnatildi. Quyidagi qadamlar botni yanada "tayyor mahsulot" ko'rinishiga keltiradi.

## 1-qadam. BotFather'ni oching
1. Telegram'da qidiruvga **@BotFather** deb yozing (nomi yonida ko'k galochka bo'lsin).
2. **Start** tugmasini bosing (avval bosgan bo'lsangiz shart emas).

## 2-qadam. Asosiy Mini App'ni yoqing (bot profilida "Open App" tugmasi chiqadi)
1. BotFather'ga `/mybots` deb yuboring.
2. Ro'yxatdan **@QarzDapteriBot** ni tanlang.
3. **Bot Settings** tugmasini bosing.
4. **Configure Mini App** tugmasini bosing.
5. **Enable Mini App** tugmasini bosing.
6. BotFather manzil so'raydi. Quyidagini nusxalab yuboring:
   ```
   https://qarz-daftari-mu.vercel.app/tg
   ```
7. "Success" degan javob keladi. Endi bot profilida **Open App** tugmasi paydo bo'ladi.

## 3-qadam. Menyu tugmasini tekshiring (ixtiyoriy)
Bu avtomatik qilingan. Agar o'zgartirmoqchi bo'lsangiz:
1. `/mybots` → **@QarzDapteriBot** → **Bot Settings** → **Menu Button**.
2. **Edit menu button URL** (yoki "Configure menu button") ni bosing.
3. Manzil: `https://qarz-daftari-mu.vercel.app/tg`
4. Tugma nomi: `Qarız dápteri`

## 4-qadam. Bot rasmi (logotip)
1. `/mybots` → **@QarzDapteriBot** → **Edit Bot** → **Edit Botpic**.
2. Kvadrat rasm yuboring (masalan, loyihadagi `public/icon-512.png` fayli).

## 5-qadam. Mini App uchun qisqa havola (ixtiyoriy, reklama uchun qulay)
1. BotFather'ga `/newapp` deb yuboring.
2. **@QarzDapteriBot** ni tanlang.
3. Nomi: `Qarız dápteri`. Tavsif: `Dúkanlar ushın qarız dápteri`.
4. Rasm: 640×360 o'lchamli istalgan rasm (masalan, sayt skrinshoti).
5. GIF so'rasa: `/empty` deb yuboring.
6. Manzil: `https://qarz-daftari-mu.vercel.app/tg`
7. Qisqa nom: `app`
8. Natijada havola tayyor bo'ladi: **https://t.me/QarzDapteriBot/app**. Uni do'konchilarga yuborsangiz, bir bosishda ilova ochiladi.

## Tekshirish
1. Telefoningizdan **@QarzDapteriBot** ni oching va **Start** ni bosing.
2. Tilni tanlang, keyin **📱 Telefon raqamni yuborish** tugmasini bosing.
3. Pastki chapdagi **Qarız dápteri** tugmasini bosing — ilova ochiladi.
4. Siz bosh adminsiz: menyuda **Bas admin** bo'limi bor. U yerda **Namuna dúkanı** (20 ta sinov mijozi) turibdi. Uni xohlagan payt **🗑 Óshiriw** tugmasi bilan o'chirasiz.

## Muhim
- Bot tokenini hech kimga bermang. Agar token tarqalib ketsa: BotFather → `/mybots` → bot → **API Token** → **Revoke current token**. Keyin yangi tokenni Vercel'da `BOT_TOKEN` ga yozib, loyihani qayta deploy qilish va `…/api/telegram/setup?key=CRON_SECRET` manzilini bir marta ochish kerak (buni Claude'dan so'rashingiz mumkin).
- Sayt manzili o'zgarsa (masalan, o'z domeningizni ulasangiz), 2- va 3-qadamlardagi manzilni ham yangilang.
