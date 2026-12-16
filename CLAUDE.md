# Qarz daftari (Qarız dápteri)

Do'konlar uchun nasiya (qarz) daftari: veb-sayt + Telegram Mini App + Telegram bot + do'kon egasi paneli + bosh admin paneli.
Bitta Next.js 15 (App Router) loyiha. Tillar: qoraqalpoq (asosiy, `kaa`), o'zbek (`uz`), rus (`ru`), ingliz (`en`).

## Manzillar va identifikatorlar
- Production: https://qarz-daftari-mu.vercel.app
- Mini App kirish nuqtasi: https://qarz-daftari-mu.vercel.app/tg
- Bot: @QarzDapteriBot (webhook: `/api/telegram/webhook`)
- Vercel loyiha nomi: `qarz-daftari` (projectId `prj_Ov6lffwelOSA41kKG7tDxIl9SQwx`, team `team_tTJsDEGb0281Uz64P3TeIZKV`)
- Baza: Neon Postgres `qarz-daftari-db` (Vercel Marketplace orqali ulangan; `DATABASE_URL`, `DATABASE_URL_UNPOOLED` Vercel o'zi beradi)
- Bosh admin Telegram ID: `SUPER_ADMIN_TG_ID` (8713362650)

## Deploy tartibi
1. `.vercel/project.json` bo'lmasa: `{"projectId":"prj_Ov6lffwelOSA41kKG7tDxIl9SQwx","orgId":"team_tTJsDEGb0281Uz64P3TeIZKV"}`
2. `npx vercel deploy --prod --yes --token "$VERCEL_TOKEN"`
3. Build paytida `scripts/migrate.mjs` avtomatik ishlaydi (`npm run build` = migratsiya + `next build`). Jadvallar `create table if not exists` — qayta ishga tushirish xavfsiz. Yangi ustun kerak bo'lsa `alter table ... add column if not exists` qo'shing.
4. Domen yoki bot o'zgarsa: `GET /api/telegram/setup?key=$CRON_SECRET` (webhook, buyruqlar, menyu tugmasi qayta o'rnatiladi).

## Muhit o'zgaruvchilari (Vercel → Settings → Environment Variables)
| Nomi | Vazifasi |
|---|---|
| `DATABASE_URL`, `DATABASE_URL_UNPOOLED` | Neon (integratsiya o'zi qo'yadi) |
| `BOT_TOKEN` | @BotFather tokeni |
| `BOT_USERNAME`, `NEXT_PUBLIC_BOT_USERNAME` | `QarzDapteriBot` |
| `SUPER_ADMIN_TG_ID` | bosh admin Telegram ID |
| `SESSION_SECRET` | sessiya (JWT) imzosi |
| `CRON_SECRET` | `/api/cron` va `/api/telegram/setup` himoyasi (Vercel Cron o'zi `Authorization: Bearer` yuboradi) |
| `APP_URL` (ixtiyoriy) | bo'lmasa `VERCEL_PROJECT_PRODUCTION_URL` ishlatiladi |
| `TG_DRY_RUN=1` (faqat lokal) | Telegram'ga yubormaydi, `tg_outbox` jadvaliga yozadi |

## Loyiha tuzilishi
```
app/
  page.tsx              — sotuv sahifasi (landing)
  login/                — telefon + Telegram'ga keladigan kod bilan kirish
  tg/                   — Mini App kirish: initData → /api/auth/tg
  app/                  — do'kon ilovasi (egasi va sotuvchi): bosh sahifa, mijozlar, qarz yozish (debt),
                          to'lov (pay), ta'minotchilar, hisobotlar, sotuvchilar, jurnal, o'chirilganlar, sozlamalar
  admin/                — bosh admin paneli (faqat SUPER_ADMIN_TG_ID)
  api/                  — barcha server API (route.ts)
components/             — UI (app-context: api() + i18n + mavzu; shell: navigatsiya; ui; charts; customers; icons)
lib/
  auth.ts               — sessiya, getCtx/requireShop/requireSuper (har so'rovda do'kon a'zoligi tekshiriladi)
  ledger.ts             — qarz, bo'lib to'lash, to'lovni taqsimlash (eng eskisidan), eslatma bosqichlari
  daily.ts              — kunlik ish: eslatmalar, ertalabki hisobot, obuna eslatmasi, ishonch belgisi
  bot.ts                — Telegram bot (start, til, kontakt, mijoz/sotuvchi ulash, tasdiq tugmalari)
  notify.ts, telegram.ts, akt.ts (PDF), queries.ts, demo.ts (namunaviy ma'lumot)
locales/*.json          — tarjimalar (QO'LDA TAHRIRLAMANG — generatsiya qilinadi)
scripts/i18n/part*.py   — tarjimalar manbasi: a("kalit", kaa, uz, ru, en); `python3 scripts/i18n/build.py`
scripts/migrate.mjs     — baza sxemasi
fonts/                  — PDF uchun DejaVu shriftlari (qoraqalpoq harflari)
docs/                   — qo'llanmalar
```

## Qoidalar
- Har bir do'kon API'si `requireShop(req, { perm, owner, write })` orqali; SQL'da doim `shop_id = ctx.shop.id` sharti.
- Yozish amallari `write: true` — obuna tugagan/bloklangan do'kon faqat ko'rish rejimida.
- O'chirish — "yumshoq" (`deleted_at`), jurnal — `audit_log`.
- Sanalar Asia/Tashkent (UTC+5) bo'yicha (`lib/dates.ts`). Mijozlarga xabar faqat 09:00–20:00.
- Cron kuniga 1 marta (04:00 UTC = 09:00). Har qanday API/bot so'rovida `maybeRunDaily()` ham ishlaydi — cron o'tkazib yuborilsa ham eslatmalar ketadi. Eslatmalar `installments.reminder_stage` orqali takrorlanmaydi.
- Qoraqalpoqcha matnlar — lotin (2016), ı ń ǵ ú ó á; qozoq/o'zbek so'zlari aralashmasin.
- Rasmlar brauzerda siqiladi va `images` jadvalida saqlanadi (tashqi xotira kerak emas).
- SMS (Eskiz.uz) hali ulanmagan: `lib/telegram.ts` yonida `sms.ts` qo'shib, `daily.ts` → `customerReminders` da bot ulanmagan mijozlar uchun chaqirish mumkin.

## Lokal ishga tushirish va test
```
service postgresql start   # lokal Postgres
cp .env.local.example .env.local   # yoki qo'lda: DATABASE_URL, BOT_TOKEN, ..., TG_DRY_RUN=1
npm install && npm run migrate && npm run build && npm start
```
Rollar bo'yicha test: Mini App `initData` ni bot tokeni bilan imzolab `/api/auth/tg` ga yuborish orqali istalgan foydalanuvchi sifatida kirish mumkin.
