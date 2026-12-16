from part1 import a, T

# admin
a("adm.to_app", "Qosımshaǵa", "Ilovaga", "В приложение", "To app")
a("adm.revenue_month", "Usı aydaǵı túsim", "Shu oydagi tushum", "Доход за месяц", "Revenue this month")
a("adm.revenue_total", "Barlıǵı", "Jami", "Всего", "Total")
a("adm.shops_total", "Dúkanlar", "Do'konlar", "Магазины", "Shops")
a("adm.active", "aktiv", "faol", "активных", "active")
a("adm.active7", "7 kúnde islegen", "7 kunda ishlagan", "работали за 7 дн.", "used in 7 days")
a("adm.expiring", "{n} dúkannıń abonementi 3 kún ishinde pitedi", "{n} ta do'konning obunasi 3 kun ichida tugaydi", "У {n} магазинов подписка закончится в течение 3 дней", "{n} shops expire within 3 days")
a("adm.add_shop", "Dúkan qosıw", "Do'kon qo'shish", "Добавить магазин", "Add shop")
a("adm.broadcast", "Daǵaza", "E'lon", "Объявление", "Broadcast")
a("adm.settings", "Sazlawlar", "Sozlamalar", "Настройки", "Settings")
a("adm.demo_shop", "Sınaw dúkanın jasaw (20 klient)", "Sinov do'konini yaratish (20 mijoz)", "Создать демо-магазин (20 клиентов)", "Create demo shop (20 customers)")
a("adm.blocked", "bloklanǵan", "bloklangan", "заблокирован", "blocked")
a("adm.expired", "Múddeti pitken", "Muddati tugagan", "Истекла", "Expired")
a("adm.days_left", "{n} kún qaldı", "{n} kun qoldi", "осталось {n} дн.", "{n} days left")
a("adm.paid_until", "Tólengen múddet", "To'langan muddat", "Оплачено до", "Paid until")
a("adm.last_active", "Sońǵı aktivlik", "Oxirgi faollik", "Последняя активность", "Last activity")
a("adm.members", "xızmetkerler", "xodimlar", "сотрудников", "staff")
a("adm.paid", "Tólendi", "To'landi", "Оплачено", "Paid")
a("adm.block", "Bloklaw", "Bloklash", "Заблокировать", "Block")
a("adm.unblock", "Blokttan shıǵarıw", "Blokdan chiqarish", "Разблокировать", "Unblock")
a("adm.block_q", "Dúkandı bloklaysız ba? Olar qosımshaǵa kire almaydı, maǵlıwmatlar saqlanadı.", "Do'konni bloklaysizmi? Ular ilovaga kira olmaydi, ma'lumotlar saqlanadi.", "Заблокировать магазин? Вход закроется, данные сохранятся.", "Block the shop? They lose access; data is kept.")
a("adm.unblock_q", "Dúkandı blokttan shıǵarasız ba?", "Do'konni blokdan chiqarasizmi?", "Разблокировать магазин?", "Unblock the shop?")
a("adm.del_demo", "Óshiriw", "O'chirish", "Удалить", "Delete")
a("adm.del_demo_q", "Sınaw dúkanı hám onıń barlıq maǵlıwmatları óshiriledi.", "Sinov do'koni va uning barcha ma'lumotlari o'chiriladi.", "Демо-магазин и все его данные будут удалены.", "The demo shop and all its data will be deleted.")
a("adm.months", "{n} ay", "{n} oy", "{n} мес.", "{n} mo")
a("adm.amount", "Alınǵan summa", "Olingan summa", "Полученная сумма", "Amount received")
a("adm.confirm_paid", "Tólemdi tastıyıqlaw", "To'lovni tasdiqlash", "Подтвердить оплату", "Confirm payment")
a("adm.owner_phone", "Iyesiniń telefonı", "Egasining telefoni", "Телефон владельца", "Owner's phone")
a("adm.trial_days", "Biypul kúnler", "Bepul kunlar", "Бесплатных дней", "Free days")
a("adm.add_hint", "Iye botta «Start» basıp, usı nomerdi jibergende dúkanı avtomat ashıladı.", "Egasi botda «Start» bosib, shu raqamni yuborganda do'koni avtomatik ochiladi.", "Когда владелец нажмёт «Start» в боте и отправит этот номер, магазин откроется автоматически.", "When the owner presses Start in the bot and shares this number, the shop opens for them.")
a("adm.broadcast_ph", "Barlıq dúkan iyelerine jiberiletuǵın tekst…", "Barcha do'kon egalariga yuboriladigan matn…", "Текст для всех владельцев магазинов…", "Text for all shop owners…")
a("adm.include_sellers", "Satıwshılarǵa da jiberiw", "Sotuvchilarga ham yuborish", "Также продавцам", "Also send to sellers")
a("adm.send", "Jiberiw", "Yuborish", "Отправить", "Send")
a("adm.sent", "Jiberildi: {n} / {total}", "Yuborildi: {n} / {total}", "Отправлено: {n} / {total}", "Sent: {n} / {total}")
a("adm.price", "Aylıq baha (swm)", "Oylik narx (so'm)", "Цена в месяц (сум)", "Monthly price (UZS)")
a("adm.pay_info", "Tólem rekvizitleri (dúkanlarǵa kórinedi)", "To'lov rekvizitlari (do'konlarga ko'rinadi)", "Реквизиты оплаты (видны магазинам)", "Payment details (shown to shops)")
a("adm.pay_info_ph", "Mısalı: Karta 8600 **** **** 1234 (A. Berdaqov), Click: +998 90 …", "Masalan: Karta 8600 **** **** 1234 (A. Karimov), Click: +998 90 …", "Например: карта 8600 …, Click: +998 90 …", "e.g. Card 8600 …, Click: +998 90 …")
a("adm.support", "Járdem ushın baylanıs", "Yordam uchun aloqa", "Контакт поддержки", "Support contact")
# errors
for k, v in {
  "generic": ("Qátelik júz berdi. Qaytadan urınıp kóriń.", "Xatolik yuz berdi. Qayta urinib ko'ring.", "Произошла ошибка. Попробуйте ещё раз.", "Something went wrong. Please try again."),
  "network": ("Internet joq yamasa júdá áste. Qaytadan urınıń.", "Internet yo'q yoki juda sekin. Qayta urining.", "Нет интернета или он очень медленный. Повторите.", "No or very slow internet. Try again."),
  "server": ("Serverde qátelik. Birazdan qaytadan urınıń.", "Serverda xatolik. Birozdan keyin urining.", "Ошибка сервера. Попробуйте чуть позже.", "Server error. Try again shortly."),
  "unauthorized": ("Qaytadan kiriń.", "Qaytadan kiring.", "Войдите снова.", "Please sign in again."),
  "forbidden": ("Bul ámel ushın huqıqıńız joq.", "Bu amal uchun huquqingiz yo'q.", "Нет прав на это действие.", "You don't have permission."),
  "read_only": ("Abonement pitken — tek kóriw rejimi.", "Obuna tugagan — faqat ko'rish rejimi.", "Подписка закончилась — только просмотр.", "Subscription expired — view only."),
  "blocked": ("Dúkan bloklanǵan.", "Do'kon bloklangan.", "Магазин заблокирован.", "Shop is blocked."),
  "no_shop": ("Dúkan tabılmadı.", "Do'kon topilmadi.", "Магазин не найден.", "Shop not found."),
  "not_found": ("Tabılmadı.", "Topilmadi.", "Не найдено.", "Not found."),
  "bad_phone": ("Telefon nomeri qáte.", "Telefon raqami noto'g'ri.", "Неверный номер.", "Invalid phone number."),
  "phone_not_found": ("Bul nomer tabılmadı. Aldın botta «Start» basıp, nomerińizdi jiberiń.", "Bu raqam topilmadi. Avval botda «Start» bosib, raqamingizni yuboring.", "Номер не найден. Сначала нажмите «Start» в боте и отправьте номер.", "Number not found. Press Start in the bot and share your number first."),
  "too_fast": ("Bir minut kútip, qaytadan urınıń.", "Bir daqiqa kutib, qayta urining.", "Подождите минуту.", "Wait a minute and try again."),
  "send_failed": ("Telegram'ǵa jiberilmedi. Bottı bloklamaǵanıńızdı tekseriń.", "Telegram'ga yuborilmadi. Botni bloklamaganingizni tekshiring.", "Не удалось отправить в Telegram. Проверьте, не заблокирован ли бот.", "Couldn't send to Telegram. Check you haven't blocked the bot."),
  "bad_code": ("Kod qáte yamasa eskirgen.", "Kod noto'g'ri yoki eskirgan.", "Неверный или устаревший код.", "Wrong or expired code."),
  "bad_name": ("Atın jazıń (keminde 2 hárip).", "Nomini yozing (kamida 2 harf).", "Введите имя (минимум 2 буквы).", "Enter a name (at least 2 letters)."),
  "too_many_shops": ("Dúkanlar sanı sheklengen.", "Do'konlar soni cheklangan.", "Слишком много магазинов.", "Too many shops."),
  "no_customer": ("Klient tabılmadı.", "Mijoz topilmadi.", "Клиент не найден.", "Customer not found."),
  "bad_amount": ("Summanı jazıń.", "Summani kiriting.", "Введите сумму.", "Enter an amount."),
  "bad_schedule": ("Bólip tólew grafigi qáte.", "Bo'lib to'lash grafigi noto'g'ri.", "Неверный график рассрочки.", "Invalid installment plan."),
  "schedule_sum": ("Bólekler jıyındısı jámi summaǵa teń emes", "Bo'laklar yig'indisi umumiy summaga teng emas", "Сумма частей не равна общей сумме", "Parts don't add up to the total"),
  "bad_due": ("Múddetti tańlań.", "Muddatni tanlang.", "Выберите срок.", "Choose a due date."),
  "debt_has_payments": ("Bul qarızǵa tólem túsken. Aldın sol tólemdi óshiriń.", "Bu qarzga to'lov tushgan. Avval o'sha to'lovni o'chiring.", "По этому долгу есть оплата. Сначала удалите оплату.", "This debt has payments. Delete them first."),
  "below_paid": ("Summa tólengen summadan kem bolmawı kerek.", "Summa to'langan summadan kam bo'lmasligi kerak.", "Сумма не может быть меньше оплаченной.", "Amount can't be below what's paid."),
  "bad_part": ("Qáte bólek.", "Noto'g'ri bo'lak.", "Неверная часть.", "Invalid part."),
  "overpay": ("Tólem qarızdan kóp bolıp ketti.", "To'lov qarzdan ko'p bo'lib ketdi.", "Оплата больше долга.", "Payment exceeds the debt."),
  "bad_debt": ("Qarız tabılmadı.", "Qarz topilmadi.", "Долг не найден.", "Debt not found."),
  "cannot_restore": ("Qayta tiklew múmkin emes: qarız ózgergen.", "Tiklab bo'lmaydi: qarz o'zgargan.", "Нельзя восстановить: долг изменился.", "Can't restore: the debt has changed."),
  "not_linked": ("Klient botqa jalǵanbaǵan.", "Mijoz botga ulanmagan.", "Клиент не подключён к боту.", "Customer isn't linked to the bot."),
  "quiet_hours": ("Xabarlar tek 09:00–20:00 aralıǵında jiberiledi.", "Xabarlar faqat 09:00–20:00 oralig'ida yuboriladi.", "Сообщения отправляются только с 09:00 до 20:00.", "Messages are sent only 09:00–20:00."),
  "no_tg": ("Sizdiń Telegram akkauntıńız jalǵanbaǵan.", "Telegram akkauntingiz ulanmagan.", "Ваш Telegram не подключён.", "Your Telegram isn't linked."),
  "seller_limit": ("5 satıwshıdan kóp qosıw múmkin emes.", "5 tadan ortiq sotuvchi qo'shib bo'lmaydi.", "Не больше 5 продавцов.", "Up to 5 sellers."),
  "bad_image": ("Súwret qáte.", "Rasm noto'g'ri.", "Неверное изображение.", "Invalid image."),
  "too_big": ("Súwret júdá úlken.", "Rasm juda katta.", "Изображение слишком большое.", "Image too large."),
  "no_supplier": ("Tovar beriwshini tańlań.", "Ta'minotchini tanlang.", "Выберите поставщика.", "Choose a supplier."),
  "only_demo": ("Tek sınaw dúkanın óshiriw múmkin.", "Faqat sinov do'konini o'chirish mumkin.", "Удалить можно только демо-магазин.", "Only the demo shop can be deleted."),
  "empty": ("Tekst bos.", "Matn bo'sh.", "Пустой текст.", "Empty text."),
  "bad_init_data": ("Telegram maǵlıwmatı tastıyıqlanbadı. Qosımshanı qaytadan ashıń.", "Telegram ma'lumoti tasdiqlanmadi. Ilovani qayta oching.", "Данные Telegram не прошли проверку. Откройте приложение заново.", "Telegram data check failed. Reopen the app."),
  "error": ("Qátelik júz berdi.", "Xatolik yuz berdi.", "Ошибка.", "Error."),
}.items():
    a("err." + k, *v)

a("adm.del_shop_q", "DÍQQAT: dúkan hám onıń BARLÍQ maǵlıwmatları qaytarıp bolmaytuǵın etip óshiriledi. Tastıyıqlaw ushın dúkan atın dál jazıń: {name}", "DIQQAT: do'kon va uning BARCHA ma'lumotlari qaytarib bo'lmaydigan qilib o'chiriladi. Tasdiqlash uchun do'kon nomini aynan yozing: {name}", "ВНИМАНИЕ: магазин и ВСЕ его данные будут удалены безвозвратно. Для подтверждения введите название: {name}", "WARNING: the shop and ALL its data will be deleted permanently. Type the shop name to confirm: {name}")
a("err.confirm_name", "Dúkan atı sáykes kelmedi — óshirilmedi.", "Do'kon nomi mos kelmadi — o'chirilmadi.", "Название не совпало — не удалено.", "Name didn't match — not deleted.")
