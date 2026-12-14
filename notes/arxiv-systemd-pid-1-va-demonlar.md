---
tags:
  - archive
  - systemd
  - processes
---
# Systemd: eng bosh protses (PID 1) va demonlar

link: https://42.uz/course/devops/protsesslar-bash-skript-va-systemd/systemd-pid-1-va-demonlar

notes:

- device ishga tushganda eng yuqoridagi protsess bo'ladi → **systemd** (linuxda) → D - demon. buning PID (Process ID) ⇒ 1, yani root bo'lib turadi
- systemd ga o'zimiz birorta dasturlarni ham biriktirib, device yonganda ishga tushursak bo'ladi. yani systemd disown qiladi, shunchaki child processni o'zidan olib tashlaydi va alohida ishlaydi
- **nohup** → **no hang up** → systemd dek ishlaydi lekin bir xilmas. nohup parentga ulamasdan run qiladi, disown qilmaydi.
- **disown** → shellning dasturdan "voz kechishi", ya'ni dastur "yetim dastur" bo'lib qoladi.
- **Yetim (orphan) protsess** – ota protsessi tugagan, o'zi esa hali ishlab turgan protsess. U egasiz qolmaydi: uni systemd (PID 1) yoki shu vazifaga tayinlangan boshqa protsess o'z qaramog'iga oladi.
- **Zombi protsess** – ishini tugatib bo'lgan, lekin ota protsessi uning yakuniy natijasini hali qabul qilib olmagan protsess. U ishlamaydi, protsessor va xotirani deyarli band qilmaydi, faqat protsesslar ro'yxatida yozuv bo'lib turadi. Bunday yozuvlar ko'payib ketsa, odatda ota dasturda xato borligini bildiradi.
- **systemctl** → system control → systemd ni boshqarish uchun ishlatiladi. o'zimizning servicesimizni ulash uchun:
  - dasturimiz uchun service fayl yozamiz `/etc/systemd/system/{name}.service`
  - shuni `systemctl enable {name of our service}` bilan enable va start qilamiz. enable qilingandan keyin biz start qilishimiz kerak. undan tashqari biz `restart`, `reload` (configlarni yangidan yuklab oladi, serviceni o'chirmasdan) qilishimiz mumkin.
  - **daemon reload** → agar bizning `.service` fayl o'zgarsa, systemd qaytadan o'qiydi: `systemctl daemon-reload`
  - `stop` → active serviceni stop qiladi
  - `disable` → serviceni stop qilsak agar device restart bo'lsa qaytadan ishga tushadi, shuni oldini olish uchun biz disable qilishimiz kerak

| Buyruq | Vazifasi |
| --- | --- |
| `enable` | kompyuter yonganda avtomatik ishga tushirishni yoqadi |
| `start` | servisni hozir ishga tushiradi |
| `restart` | to'xtatib, qaytadan ishga tushiradi |
| `reload` | protsessni o'chirmasdan konfiguratsiyani qayta o'qitadi |
| `daemon-reload` | systemd'ga servis fayllarini qayta o'qitadi |

Servis fayl yozish (darsdagi lab43 misoli):

Maqsad: **lab42** dasturini systemd orqali 8085 portda ishga tushirish. Videoda yangi servisning nomi **lab43**, dastur faylining nomi esa **lab42**. Servis nomi dastur nomi bilan bir xil bo'lishi shart emas.

Tayyor namunadan boshlaymiz: serverdagi tayyor servis fayli — **jprq** klientini ishga tushiradi. jprq serverdagi dasturni internetdagi domen orqali ochib beradi. Uning systemd orqali yuritilishi sababi: internet uzilib qolsa ham, klient doim ishlab turishi kerak.

```bash
vim /etc/systemd/system/jprq.service
```

Namuna fayl:

```txt
[Unit]
Description=jprq-client
After=network-online.target docker.socket firewalld.service containerd.service time-set.target
Wants=network-online.target containerd.service
Requires=docker.socket

[Service]
Type=simple
User=developer
Restart=always
RestartSec=1s
StandardOutput=append:/var/log/jprq/access.log
StandardError=append:/var/log/jprq/error.log
WorkingDirectory=/home/developer/
ExecStart=/usr/local/bin/jprq http 8081 -s lab42 -c lab.42.uz

[Install]
WantedBy=multi-user.target
```

Yangi servis fayli:

```bash
sudovim /etc/systemd/system/lab43.service
```

> **Diqqat:** `/etc` ichidagi faylni tahrirlash uchun `sudo` kerak. Videoda fayl `sudo`siz ochilgan, shuning uchun uni saqlashda `permission denied` xatosi chiqadi. Siz boshidanoq `sudo` bilan oching.

Tahrirdan keyingi to'liq fayl:

```txt
[Unit]
Description=bu servis lab42ni 8085 port da ishga tushiradi.
After=network-online.target docker.socket firewalld.service containerd.service time-set.target
Wants=network-online.target containerd.service
Requires=docker.socket

[Service]
Type=simple
User=developer
Restart=always
RestartSec=1s
StandardOutput=append:/var/log/lab43/access.log
StandardError=append:/var/log/lab43/error.log
WorkingDirectory=/home/developer/
ExecStart=/home/developer/lab42 --addr=:8085

[Install]
WantedBy=multi-user.target
```

Fayl uch bo'limdan iborat: `[Unit]`, `[Service]` va `[Install]`.

- **`Description`** – servis haqida o'zingiz uchun qisqa izoh.
- **`After`** – servis qaysi narsalardan **keyin** ishga tushishi. Masalan, tarmoq tayyor bo'lgandan, Docker yoki firewall ishga tushgandan keyin.
- **`Wants`** – birga ishga tushirishga harakat qilinadigan boshqa unitlar.
- **`Requires`** – servis uchun **majburiy** unit: u ishga tushmasa, bizniki ham ishga tushmaydi.

`After` faqat tartibni belgilaydi, o'zi hech narsani ishga tushirmaydi.

lab42'ga Docker haqiqatan kerak: u konteynerlar ochadi, buning uchun Docker ishlab turishi lozim. Dasturingizga Docker kerak bo'lmasa, Docker'ga oid qiymatlarni olib tashlang.

- **`Type=simple`** – servis turi: `ExecStart` ishga tushirgan protsessning o'zi servis hisoblanadi.
- **`User=developer`** – dastur `root` emas, `developer` nomidan ishlaydi.
- **`Restart=always`** – dastur xato bilan to'xtadimi yoki boshqa sababdanmi, systemd uni qayta ishga tushiradi (`systemctl stop` bilan o'zingiz to'xtatsangiz, bundan mustasno).
- **`RestartSec=1s`** – qayta ishga tushirishdan oldin 1 soniya kutiladi.

Kutish vaqti nega muhim? Dastur ketma-ket yiqilib, tinimsiz qayta ishga tushsa, masalan, ma'lumotlar bazasiga juda ko'p so'rov yuborib, uni ham qiynab qo'yishi mumkin. Kerak bo'lsa, kutishni uzunroq qiling, masalan `RestartSec=10s`.

| `Restart` qiymati | Qachon qayta ishga tushiradi? |
| --- | --- |
| `no` (odatiy qiymat) | hech qachon |
| `on-failure` | faqat dastur xato bilan tugaganda |
| `always` | har qanday holatda to'xtaganda |

> **Eslatma:** videoda bir lahza `Restart=onError` deb yozib ko'riladi, keyin `always`ga qaytariladi. `onError` degan qiymat yo'q: "faqat xatoda" uchun `on-failure` yoziladi.

**Loglarni faylga yozish:** `StandardOutput` va `StandardError` dasturning oddiy chiqishi va xato xabarlari qaysi fayllarga yozilishini belgilaydi.

- **`append:`** yangi yozuvlarni fayl **oxiriga qo'shadi**, servis qayta ishga tushsa ham eski loglar saqlanib, davomidan yoziladi. `append:` o'rniga `file:` yozilsa, dastur faylning boshidan yozadi va eski yozuvlar ustidan yozilib ketishi mumkin.

> **Diqqat:** `/var/log/lab43/` papkasi oldindan mavjud bo'lishi kerak. U yo'q bo'lsa, servis ishga tushmaydi.

**ExecStart va WorkingDirectory**

- **`WorkingDirectory`** – dastur ishlaydigan papka.
- Eng muhim qator – **`ExecStart`**: u systemd'ga qaysi dasturni qanday ishga tushirishni aytadi. Unga dasturning **to'liq yo'li** va argumentlari yoziladi. Namunadagi jprq buyrug'i o'rniga o'zimizning dasturimizni yozdik: `ExecStart=/home/developer/lab42 --addr=:8085`
- `[Install]` bo'limidagi **`WantedBy=multi-user.target`** esa `enable` qilinganda servis tizimning odatiy yuklanish bosqichiga ulanishini bildiradi.

- `sudo !!` oldingi buyruqni sudo bilan ishga tushiradi
- `nginx -t` → nginx reload va restart bo'lishidan oldin test qiladi, agar successful bo'lsa keyin reload qilish kerak
