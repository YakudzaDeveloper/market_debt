from part1 import a, T

# reminder templates (customer language)
a("tpl.before",
  "Assalawma áleykum, {name}!\n«{shop}» dúkanınan alǵan nasiyańızdı tólew múddetine {days} kún qaldı.\nTólenetuǵın summa: {amount}\nMúddeti: {date}\nJámi qarızıńız: {total}",
  "Assalomu alaykum, {name}!\n«{shop}» do'konidan olgan nasiyangizni to'lash muddatiga {days} kun qoldi.\nTo'lanadigan summa: {amount}\nMuddat: {date}\nJami qarzingiz: {total}",
  "Здравствуйте, {name}!\nДо срока оплаты долга в магазине «{shop}» осталось {days} дн.\nСумма к оплате: {amount}\nСрок: {date}\nВаш общий долг: {total}",
  "Hello, {name}!\nYour payment to «{shop}» is due in {days} days.\nAmount due: {amount}\nDue date: {date}\nTotal balance: {total}")
a("tpl.today",
  "Assalawma áleykum, {name}!\nBúgin «{shop}» dúkanına nasiya tólew kúni.\nTólenetuǵın summa: {amount}\nJámi qarızıńız: {total}",
  "Assalomu alaykum, {name}!\nBugun «{shop}» do'koniga nasiya to'lash kuni.\nTo'lanadigan summa: {amount}\nJami qarzingiz: {total}",
  "Здравствуйте, {name}!\nСегодня срок оплаты долга в магазине «{shop}».\nСумма к оплате: {amount}\nВаш общий долг: {total}",
  "Hello, {name}!\nToday is the due date for your payment to «{shop}».\nAmount due: {amount}\nTotal balance: {total}")
a("tpl.overdue",
  "Assalawma áleykum, {name}!\n«{shop}» dúkanınan alǵan nasiyańızdıń tólew múddeti {days} kún aldın ótip ketti ({date}).\nTólenbegen summa: {amount}\nJámi qarızıńız: {total}\nÓtinemiz, tólewdi keshiktirmeń.",
  "Assalomu alaykum, {name}!\n«{shop}» do'konidan olgan nasiyangizning to'lash muddati {days} kun oldin o'tib ketdi ({date}).\nTo'lanmagan summa: {amount}\nJami qarzingiz: {total}\nIltimos, to'lovni kechiktirmang.",
  "Здравствуйте, {name}!\nСрок оплаты долга в магазине «{shop}» прошёл {days} дн. назад ({date}).\nНеоплаченная сумма: {amount}\nВаш общий долг: {total}\nПожалуйста, не откладывайте оплату.",
  "Hello, {name}!\nYour payment to «{shop}» was due {days} days ago ({date}).\nUnpaid amount: {amount}\nTotal balance: {total}\nPlease don't delay the payment.")
a("tpl.nodebt",
  "Assalawma áleykum, {name}! «{shop}» dúkanında qarızıńız joq. Raxmet!",
  "Assalomu alaykum, {name}! «{shop}» do'konida qarzingiz yo'q. Rahmat!",
  "Здравствуйте, {name}! У вас нет долга в магазине «{shop}». Спасибо!",
  "Hello, {name}! You have no balance at «{shop}». Thank you!")

# bot
a("bot.welcome",
  "👋 Assalawma áleykum! Bul — «Qarız dápteri» boti.\nDúkanlar bul jerde nasiya hám tólemlerdi esapqa aladı, klientler bolsa óz qarızın kóredi hám eske salıwlar aladı.",
  "👋 Assalomu alaykum! Bu — «Qarz daftari» boti.\nDo'konlar bu yerda nasiya va to'lovlarni hisobga oladi, mijozlar esa o'z qarzini ko'radi va eslatmalar oladi.",
  "👋 Здравствуйте! Это бот «Долговая тетрадь».\nМагазины ведут здесь учёт долгов и оплат, а клиенты видят свой долг и получают напоминания.",
  "👋 Hello! This is the Debt Book bot.\nShops track credit and payments here, and customers see their balance and get reminders.")
a("bot.you_are_member", "Siz {shops} dúkanında isleysiz. Qosımshanı ashıw ushın tómendegi túymeni basıń.", "Siz {shops} do'konida ishlaysiz. Ilovani ochish uchun pastdagi tugmani bosing.", "Вы работаете в {shops}. Нажмите кнопку ниже, чтобы открыть приложение.", "You work at {shops}. Tap the button below to open the app.")
a("bot.open_shop_hint", "Dúkanıńız bar ma? Óz dúkanıńızdı dizimnen ótkeriń — 14 kún biypul.", "Do'koningiz bormi? O'z do'koningizni ro'yxatdan o'tkazing — 14 kun bepul.", "У вас магазин? Зарегистрируйте его — 14 дней бесплатно.", "Have a shop? Register it — 14 days free.")
a("bot.open_shop", "Dúkandı dizimnen ótkeriw", "Do'konni ro'yxatdan o'tkazish", "Зарегистрировать магазин", "Register shop")
a("bot.open_app", "Qarız dápterin ashıw", "Qarz daftarini ochish", "Открыть тетрадь", "Open Debt Book")
a("bot.my_debts", "Meniń qarızlarım", "Mening qarzlarim", "Мои долги", "My debts")
a("bot.change_lang", "Tildi ózgertiw", "Tilni o'zgartirish", "Сменить язык", "Change language")
a("bot.choose_lang", "Tildi tańlań:", "Tilni tanlang:", "Выберите язык:", "Choose a language:")
a("bot.choose_lang_first", "Tildi tańlań · Tilni tanlang · Выберите язык · Choose language", "Tildi tańlań · Tilni tanlang · Выберите язык · Choose language", "Tildi tańlań · Tilni tanlang · Выберите язык · Choose language", "Tildi tańlań · Tilni tanlang · Выберите язык · Choose language")
a("bot.share_phone", "Saytqa kiriw hám qarızlarıńızdı avtomat kóriw ushın telefon nomerińizdi jiberiń 👇", "Saytga kirish va qarzlaringizni avtomatik ko'rish uchun telefon raqamingizni yuboring 👇", "Отправьте номер телефона, чтобы входить на сайт и автоматически видеть свои долги 👇", "Share your phone number to sign in on the website and see your balances automatically 👇")
a("bot.share_phone_btn", "Telefon nomerin jiberiw", "Telefon raqamni yuborish", "Отправить номер", "Share phone number")
a("bot.own_contact", "Ótinemiz, óz nomerińizdi túyme arqalı jiberiń.", "Iltimos, o'z raqamingizni tugma orqali yuboring.", "Пожалуйста, отправьте свой номер кнопкой.", "Please share your own number with the button.")
a("bot.phone_saved", "Telefon nomerińiz saqlandı.", "Telefon raqamingiz saqlandi.", "Номер сохранён.", "Phone number saved.")
a("bot.auto_linked", "Siz {shops} dúkanınıń klienti sıpatında avtomat jalǵandıńız. Endi qarızlarıńız hám eske salıwlar usı jerge keledi.", "Siz {shops} do'konining mijozi sifatida avtomatik ulandingiz. Endi qarzlaringiz va eslatmalar shu yerga keladi.", "Вы автоматически подключены как клиент {shops}. Долги и напоминания будут приходить сюда.", "You've been linked as a customer of {shops}. Balances and reminders will come here.")
a("bot.linked", "✅ {name}, siz «{shop}» dúkanına jalǵandıńız. Endi nasiya, tólemler hám eske salıwlar usı jerge keledi.", "✅ {name}, siz «{shop}» do'koniga ulandingiz. Endi nasiya, to'lovlar va eslatmalar shu yerga keladi.", "✅ {name}, вы подключены к магазину «{shop}». Долги, оплаты и напоминания будут приходить сюда.", "✅ {name}, you're linked to «{shop}». Credit, payments and reminders will come here.")
a("bot.owner_linked", "{name} botqa jalǵandı. Endi oǵan eske salıwlar baradı.", "{name} botga ulandi. Endi unga eslatmalar boradi.", "{name} подключился к боту. Теперь он получает напоминания.", "{name} linked to the bot and will get reminders.")
a("bot.bad_link", "Bul link qáte yamasa eskirgen. Dúkannan jańa link sorap alıń.", "Bu havola noto'g'ri yoki eskirgan. Do'kondan yangi havola so'rang.", "Ссылка неверна или устарела. Попросите новую у магазина.", "This link is invalid or expired. Ask the shop for a new one.")
a("bot.no_link", "Siz ele hesh bir dúkanǵa jalǵanbaǵansız. Dúkannan jeke linkti sorap alıń yamasa telefon nomerińizdi jiberiń.", "Siz hali hech bir do'konga ulanmagansiz. Do'kondan shaxsiy havolani so'rang yoki telefon raqamingizni yuboring.", "Вы пока не подключены ни к одному магазину. Попросите ссылку у магазина или отправьте номер.", "You're not linked to any shop yet. Ask the shop for your link or share your number.")
a("bot.joined", "✅ Siz «{shop}» dúkanına satıwshı sıpatında qosıldıńız.", "✅ Siz «{shop}» do'koniga sotuvchi sifatida qo'shildingiz.", "✅ Вы присоединились к «{shop}» как продавец.", "✅ You joined «{shop}» as a seller.")
a("bot.owner_seller_joined", "Jańa satıwshı qosıldı: {name}", "Yangi sotuvchi qo'shildi: {name}", "Новый продавец: {name}", "New seller joined: {name}")
a("bot.debt_new", "🧾 Siz búgin «{shop}» dúkanınan <b>{amount}</b> muǵdarında nasiya aldıńız.\nTólew múddeti: <b>{date}</b>", "🧾 Siz bugun «{shop}» do'konidan <b>{amount}</b> miqdorida nasiya oldingiz.\nTo'lash muddati: <b>{date}</b>", "🧾 Сегодня вы взяли в долг в магазине «{shop}» на <b>{amount}</b>.\nСрок оплаты: <b>{date}</b>", "🧾 Today you took <b>{amount}</b> on credit at «{shop}».\nDue date: <b>{date}</b>")
a("bot.debt_parts", "Bólip tólew: {n} bólek", "Bo'lib to'lash: {n} bo'lak", "Рассрочка: {n} частей", "Installments: {n} parts")
a("bot.total_debt", "Jámi qarızıńız: <b>{total}</b>", "Jami qarzingiz: <b>{total}</b>", "Ваш общий долг: <b>{total}</b>", "Your total balance: <b>{total}</b>")
a("bot.confirm_q", "Tastıyıqlaysız ba?", "Tasdiqlaysizmi?", "Подтверждаете?", "Do you confirm?")
a("bot.yes", "Awa, tastıyıqlayman", "Ha, tasdiqlayman", "Да, подтверждаю", "Yes, I confirm")
a("bot.no", "Yaq, men almadım", "Yo'q, men olmadim", "Нет, я не брал", "No, I didn't")
a("bot.confirmed", "Tastıyıqlandı", "Tasdiqlandi", "Подтверждено", "Confirmed")
a("bot.disputed", "Siz qarsılıq bildirdińiz. Dúkan iyesine xabar berildi.", "Siz e'tiroz bildirdingiz. Do'kon egasiga xabar berildi.", "Вы оспорили долг. Владелец магазина уведомлён.", "You disputed it. The shop owner was notified.")
a("bot.already_answered", "Siz aldın juwap bergensiz", "Siz avval javob bergansiz", "Вы уже ответили", "Already answered")
a("bot.owner_disputed", "{name} {amount} muǵdarındaǵı qarızdı moyınlamadı. Tekserip kóriń.", "{name} {amount} miqdoridagi qarzga e'tiroz bildirdi. Tekshirib ko'ring.", "{name} оспорил долг на {amount}. Проверьте.", "{name} disputed the {amount} debt. Please check.")
a("bot.payment_ok", "✅ «{shop}» dúkanı: tólem qabıllandı — <b>{amount}</b>.\nQalǵan qarız: <b>{rest}</b>", "✅ «{shop}» do'koni: to'lov qabul qilindi — <b>{amount}</b>.\nQolgan qarz: <b>{rest}</b>", "✅ Магазин «{shop}»: оплата принята — <b>{amount}</b>.\nОстаток долга: <b>{rest}</b>", "✅ «{shop}»: payment received — <b>{amount}</b>.\nRemaining balance: <b>{rest}</b>")
a("bot.digest_today", "Búgin múddeti pitetuǵınlar: {n} adam, {sum}", "Bugun muddati tugaydiganlar: {n} kishi, {sum}", "Срок сегодня: {n} чел., {sum}", "Due today: {n} people, {sum}")
a("bot.digest_overdue", "Múddeti ótkenler: {n} adam, {sum}", "Muddati o'tganlar: {n} kishi, {sum}", "Просрочено: {n} чел., {sum}", "Overdue: {n} people, {sum}")
a("bot.digest_suppliers", "Tovar beriwshilerge tólew múddeti jaqınlap qaldı:", "Ta'minotchilarga to'lov muddati yaqinlashdi:", "Скоро срок оплаты поставщикам:", "Supplier payments due soon:")
a("bot.sub_soon", "⏳ «{shop}» dúkanınıń abonement múddeti {date} kúni pitedi ({days} kún qaldı). Ótinemiz, tólewdi umıtpań.", "⏳ «{shop}» do'konining obuna muddati {date} kuni tugaydi ({days} kun qoldi). Iltimos, to'lovni unutmang.", "⏳ Подписка магазина «{shop}» заканчивается {date} (осталось {days} дн.). Не забудьте оплатить.", "⏳ «{shop}» subscription ends on {date} ({days} days left). Please don't forget to pay.")
a("bot.sub_expired", "⛔ «{shop}» dúkanınıń abonement múddeti pitti. Qosımsha tek kóriw rejiminde isleydi, maǵlıwmatlar óshpeydi. Tólem qılǵannan keyin hámme múmkinshilikler qayta ashıladı.", "⛔ «{shop}» do'konining obuna muddati tugadi. Ilova faqat ko'rish rejimida ishlaydi, ma'lumotlar o'chmaydi. To'lovdan keyin barcha imkoniyatlar qayta ochiladi.", "⛔ Подписка магазина «{shop}» закончилась. Приложение работает только на просмотр, данные сохранены. После оплаты всё снова откроется.", "⛔ «{shop}» subscription has expired. The app is view-only; data is safe. Everything unlocks after payment.")
a("bot.sub_paid", "«{shop}» ushın tólem qabıllandı. Abonement {date} shekem uzaytıldı. Raxmet!", "«{shop}» uchun to'lov qabul qilindi. Obuna {date} gacha uzaytirildi. Rahmat!", "Оплата за «{shop}» получена. Подписка продлена до {date}. Спасибо!", "Payment for «{shop}» received. Subscription extended to {date}. Thank you!")
a("bot.support", "Járdem: {contact}", "Yordam: {contact}", "Поддержка: {contact}", "Support: {contact}")
a("bot.admin_expiring", "Abonementi pitip atırǵan dúkanlar:", "Obunasi tugayotgan do'konlar:", "Магазины с истекающей подпиской:", "Shops with expiring subscriptions:")
a("bot.login_code", "🔐 Saytqa kiriw kodı: {code}\nKodtı hesh kimge aytpań. Ol 5 minut isleydi.", "🔐 Saytga kirish kodi: {code}\nKodni hech kimga aytmang. U 5 daqiqa amal qiladi.", "🔐 Код для входа на сайт: {code}\nНикому не сообщайте его. Действует 5 минут.", "🔐 Your sign-in code: {code}\nDon't share it with anyone. Valid for 5 minutes.")

# statistika: kun / hafta / oy / kalendar
a("stat.title", "Statistika hám kalendar", "Statistika va kalendar", "Статистика и календарь", "Statistics and calendar")
a("stat.tab_day", "Kún", "Kun", "День", "Day")
a("stat.tab_week", "Hápte", "Hafta", "Неделя", "Week")
a("stat.tab_month", "Ay", "Oy", "Месяц", "Month")
a("stat.tab_cal", "Kalendar", "Kalendar", "Календарь", "Calendar")
a("stat.now", "Búgin", "Bugun", "Сегодня", "Today")
a("stat.expected", "Tólew kútilgen", "To'lov kutilgan", "Ожидалось к оплате", "Payments due")
a("stat.payers", "{n} klient tólegen", "{n} mijoz to'lagan", "заплатили: {n}", "{n} customers paid")
a("stat.daily", "Kúnlik ketiw", "Kunma-kun", "По дням", "Day by day")
a("stat.empty_day", "Bul kúni háreket bolmaǵan", "Bu kunda harakat bo'lmagan", "В этот день ничего не было", "Nothing happened on this day")
a("stat.due_day", "Tólew múddeti bar klientler", "To'lov muddati bor mijozlar", "Срок оплаты у клиентов", "Customers with payment due")
a("stat.paid_day", "Alınǵan tólemler", "Qabul qilingan to'lovlar", "Принятые оплаты", "Payments received")
a("stat.given_day", "Berilgen nasiyalar", "Berilgan nasiyalar", "Выданные в долг", "Credit given")
a("stat.cal_hint", "Qızıl nokat — tólew múddeti bar, jasıl — pul alınǵan. Kúndi basıń.", "Qizil nuqta — to'lov muddati bor, yashil — pul olingan. Kunni bosing.", "Красная точка — срок оплаты, зелёная — получены деньги. Нажмите на день.", "Red dot — payment due, green — money received. Tap a day.")
for i, (k, u, r, e) in enumerate([
    ("Dú", "Du", "Пн", "Mo"), ("Si", "Se", "Вт", "Tu"), ("Sá", "Cho", "Ср", "We"), ("Pi", "Pa", "Чт", "Th"),
    ("Ju", "Ju", "Пт", "Fr"), ("Se", "Sha", "Сб", "Sa"), ("Ek", "Ya", "Вс", "Su")], start=1):
    a(f"wd.{i}", k, u, r, e)
