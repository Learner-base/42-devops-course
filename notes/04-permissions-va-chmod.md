---
tags:
  - linux
  - permissions
  - security
---
# 04 · Permissions va chmod

> **Nega kerak:** "Permission denied" — serverdagi eng ko'p uchraydigan xato. Ruxsatni to'g'ri bermaslik yoki servis ishlamay qoladi (nginx faylni o'qiy olmaydi), yoki xavfsizlik teshigi ochiladi (`chmod 777`).

## Tushunchalar

- Har fayl va katalog 3 savolga javob beradi: kim **o'qiy oladi (r)**, **yoza oladi (w)**, **bajara oladi (x)** — va bu 3 toifa uchun alohida: **u** (user/owner — egasi), **g** (group — guruh a'zolari), **o** (others — mashinadagi qolgan hamma). `a` = hammasi.

```txt
-rwxr-x---  1 ali  devops  2048  deploy.sh
│└┬┘└┬┘└┬┘     │     │
│ │  │  │      │     └── guruh (group)
│ │  │  │      └──────── egasi (owner)
│ │  │  └── others: ---  hech narsa
│ │  └───── group:  r-x  o'qish, bajarish
│ └──────── user:   rwx  hammasi
└────────── tur: - fayl, d katalog, l symlink
```

- Kernel tekshiruvni tartib bilan qiladi va **birinchi mos toifada to'xtaydi**: egasimisiz → faqat user bitlari; aks holda guruhdamisiz → faqat group bitlari; aks holda → others. Egasi `---`, guruh `rwx` bo'lsa, egasi o'qiy olmaydi.
- **root** bu tekshiruvlarni chetlab o'tadi (istisno: hech bir `x` bit bo'lmasa, root ham faylni dastur sifatida ishga tushira olmaydi).
- Fayl va katalogda bitlarning ma'nosi har xil:

| Bit | Faylda | Katalogda |
| --- | --- | --- |
| r | mazmunini o'qish | ichidagi nomlar ro'yxati (`ls`) |
| w | mazmunini o'zgartirish | ichida yaratish, o'chirish, qayta nomlash |
| x | dastur sifatida ishga tushirish | ichiga kirish (`cd`) va fayllarga murojaat |

- Faylni **o'chirish** faylning emas, **katalogning w** bitiga bog'liq. Katalogda `x` yo'q bo'lsa, ichidagi fayl ruxsati qanday bo'lmasin — yetib bo'lmaydi.
- **Octal yozuv:** har uchlik bitta raqam, bitlar yig'indisi: **r=4, w=2, x=1** (2², 2¹, 2⁰). `rwx`=7, `rw-`=6, `r-x`=5, `r--`=4, `---`=0. Tartib: user, group, others.

| Raqam | Bitlar | Qayerda |
| --- | --- | --- |
| 755 | rwxr-xr-x | skriptlar, dasturlar, ochiq kataloglar |
| 644 | rw-r--r-- | oddiy fayllar, config'lar |
| 750 | rwxr-x--- | guruh ishlatadigan, others'ga yopiq |
| 640 | rw-r----- | guruh o'qiydigan config |
| 700 | rwx------ | shaxsiy katalog (`~/.ssh`) |
| 600 | rw------- | sirlar: SSH kalit, parol fayli |
| 400 | r-------- | faqat egasi o'qiydi, hech kim yozmaydi |

- **chmod** ikki uslubda: **octal** (`chmod 640 f`) — hamma bitlarni bir yo'la o'rnatadi; **simvolik** (`chmod g+w,o-r f`) — faqat aytilganini o'zgartiradi. Sintaksis: `[ugoa][+-=][rwxX]`.
- Katta **`X`** — faqat kataloglarga va allaqachon bajariladigan fayllarga `x` beradi. Rekursiv o'zgartirishda shu kerak.
- **umask** — yangi fayl ruxsatidan olib tashlanadigan bitlar. Dastur fayl uchun 666, katalog uchun 777 so'raydi:

```txt
so'ralgan  666 (rw-rw-rw-)     777 (rwxrwxrwx)
umask      022                 022
natija     644 (rw-r--r--)     755 (rwxr-xr-x)
```

- umask 002 bo'lsa (Ubuntu'da oddiy user uchun ko'p uchraydi) — 664 / 775. 027 — serverlar uchun yaxshi tanlov (640 / 750). umask process xossasi, bola process'larga meros o'tadi.
- **`chown user:group f`** — egasi va guruhini o'zgartiradi; egani faqat root o'zgartira oladi. **chgrp** — faqat guruh (oddiy user faqat o'zi a'zo bo'lgan guruhga).
- **Sticky bit (`t`)** — umumiy kataloglarda (`/tmp`, `drwxrwxrwt`) hamma yoza olsa ham, har kim faqat **o'z faylini** o'chira oladi. O'rnatish: `chmod +t dir` yoki `chmod 1775 dir` / `chmod 1777 dir`; tekshirish: `ls -ld dir` (oxirida `t` yoki `T`).
- **`chattr` / `lsattr`** — fayl atributlari. `sudo chattr +i f` — immutable flag: hatto egasi ham faylni tasodifan o'zgartira yoki o'chira olmaydi; `-i` bilan olib tashlanadi, `lsattr f` bilan tekshiriladi.
- **sudo** — bitta buyruqni root huquqi bilan bajarish. Doimiy root bo'lib ishlamang: root hamma narsani qila oladi, xatoni qaytarish qiyin — oddiy user + `sudo`. Yangi user yaratish — **10 · Server va nginx**.
- **`sudo !!`** — `!!` = oldingi buyruq; uni sudo bilan qayta bajaradi (masalan, `/etc` dagi faylni sudo'siz ochib qo'yganda).
- Servislar o'z user'i bilan ishlaydi: nginx — `www-data`. root yaratgan faylni nginx o'qiy olmasa — ruxsat yoki egasini to'g'rilang, `error.log` ga qarang.
- `x` ruxsatsiz skriptni `./skript.sh` qilsangiz — Permission denied, exit code 126 (**03 · Fayl mazmuni, pipe va redirection**). Shebang va skript — **07 · Bash script va shell muhiti**.

## Cheat-sheet

| Buyruq | Nima qiladi | Misol |
| --- | --- | --- |
| `ls -l` | fayl ruxsati, egasi, guruhi | `ls -l skript.sh` |
| `ls -ld dir` | katalogning o'z ruxsati (ichini emas) | `ls -ld /tmp` |
| `stat -c '%a %n'` | ruxsatni octal ko'rinishda | `stat -c '%a %n' skript.sh` → `644 skript.sh` |
| `chmod NNN` | octal: hamma bitlarni o'rnatish | `chmod 755 skript.sh` |
| `chmod u+x` | egasiga bajarishni qo'shish | `chmod u+x deploy.sh` |
| `chmod g+w,o-r` | bir nechta o'zgarish, vergul bilan | `chmod g+w,o-r config.yml` |
| `chmod go=` | group va others'dan hammasini olish | `chmod go= secret.env` |
| `chmod -R u=rwX,go=rX` | rekursiv, fayllarga x bermasdan | `chmod -R u=rwX,go=rX site/` |
| `chown user:group` | egasi va guruhini o'zgartirish | `sudo chown -R www-data:www-data /var/www/site` |
| `chgrp group` | faqat guruhni o'zgartirish | `chgrp devops deploy.sh` |
| `chmod +t` / `chmod 1777` | sticky bit: faylni faqat egasi o'chira oladi | `chmod +t umumiy_papka`; `ls -ld umumiy_papka` |
| `chattr +i` / `lsattr` | immutable flag qo'yish / tekshirish | `chmod 400 ~/maxfiy.txt && sudo chattr +i ~/maxfiy.txt` |
| `find -exec chmod {} +` | topilgan fayllarga ruxsat berish | `find ~/skriptlar -type f -name "*.sh" -exec chmod u+x {} +` |
| `umask` | joriy umask / o'rnatish | `umask` → `0022`; `umask 027` |
| `id` / `groups` | user'ning UID, GID va guruhlari | `id deploy` |
| `sudo cmd` | buyruqni root huquqi bilan | `sudo less /var/log/syslog` |
| `sudo !!` | oldingi buyruqni sudo bilan | `cat /etc/shadow` → `sudo !!` |

## Best practices

- **777 deyarli har doim xato** — muammoni yashiradi, hal qilmaydi. Kimga kirish kerakligini aniqlang va aynan unga huquq bering (least privilege).
- Sirlar `600`, `~/.ssh` `700`, egasi — servis user'i. SSH juda ochiq kalitni ishlatishdan bosh tortadi.
- Veb server kodini yoza olmasligi kerak: kod root yoki deploy user'iga tegishli, server faqat o'qiydi.
- Rekursiv o'zgartirishda `chmod -R 755` emas, `chmod -R u=rwX,go=rX` — fayllar bajariladigan bo'lib qolmaydi.
- Mavjud huquqlarni buzmaslik uchun simvolik rejim (`u+x`), aniq holat kerak bo'lsa octal (`600`).
- O'zgartirishdan keyin `ls -l` yoki `stat -c '%a %n'` bilan tekshiring.
- `sudo !!` dan oldin oxirgi buyruq aynan qaysi ekanini tekshiring.

## Ko'p uchraydigan xatolar

- `chmod 777` qilib qo'yish — endi istalgan user faylni o'zgartira oladi.
- `chmod -R 755 dir` — hamma oddiy fayllar ham bajariladigan bo'ladi.
- Katalogga `r` berib, `x` ni unutish — ichiga kirib bo'lmaydi.
- `/etc` dagi faylni sudo'siz `vim` da ochib tahrirlash → saqlashda `E212: Can't open file for writing`. `:q!` bilan chiqib, `sudo !!` qiling.
- Eski note'dagi xato: "1-read, 2-write, 3-execute" emas — **r=4, w=2, x=1**.

## Mashq

Lab'dagi `skript.sh` (`-rw-r--r--`) bilan boshlang.

**1.** `skript.sh` ruxsatini octal ko'rinishda toping va `ls -l` qatorini o'qib bering.

<details><summary>Yechim</summary>

```bash
stat -c "%a %n" skript.sh   # 644 skript.sh
```

`rw-` (egasi 6), `r--` (guruh 4), `r--` (others 4).
</details>

**2.** Egasiga bajarish huquqini qo'shing, keyin ruxsatni 755 ga o'rnating. Ikkala usulning farqi nimada?

<details><summary>Yechim</summary>

```bash
chmod u+x skript.sh && ls -l skript.sh   # -rwxr--r--
chmod 755 skript.sh                       # -rwxr-xr-x
```

`u+x` faqat bitta bitni qo'shadi, qolganiga tegmaydi; `755` hamma 9 bitni qaytadan o'rnatadi.
</details>

**3.** (Lab topshirig'i) `~/skriptlar` dagi barcha `.sh` fayllar egasi uchun bajariladigan bo'lsin (group/others o'zgarmasin), `README.md` ga tegilmasin. `~/maxfiy.txt` ni faqat egasi o'qiy olsin, hatto egasi ham tasodifan o'zgartira olmasin.

<details><summary>Yechim</summary>

```bash
chmod u+x ~/skriptlar/*.sh && chmod 400 ~/maxfiy.txt
stat -c '%a %n' ~/skriptlar/* ~/maxfiy.txt
```
</details>

**4.** `mkdir sir && touch sir/a && chmod 600 sir` qiling. Keyin `ls sir`, `cd sir`, `cat sir/a` ni sinab ko'ring. Nima bo'ladi va nega?

<details><summary>Yechim</summary>

`r` bor, `x` yo'q: `ls sir` nomlarni ko'rsatadi (lekin tafsilotlar uchun Permission denied), `cd sir` va `cat sir/a` ishlamaydi — katalog uchun `x` "ichidan o'tish" degani. Tuzatish: `chmod 700 sir`.
</details>

**5.** Joriy umask'ni ko'ring, yangi fayl va katalog qanday ruxsat bilan tug'ilishini tekshiring. Keyin umask 027 bilan takrorlang.

<details><summary>Yechim</summary>

```bash
umask
touch f1 && mkdir d1 && stat -c '%a %n' f1 d1      # 022 -> 644/755, 002 -> 664/775
( umask 027; touch f2 && mkdir d2 ) && stat -c '%a %n' f2 d2   # 640 / 750
```

Qavslar subshell ochadi — umask faqat o'sha ichida o'zgaradi.
</details>

**6.** `cat /etc/shadow` ni bajaring, xatoni ko'ring va buyruqni qayta yozmasdan root huquqi bilan takrorlang.

<details><summary>Yechim</summary>

```bash
cat /etc/shadow    # Permission denied
sudo !!            # -> sudo cat /etc/shadow
```
</details>

## Recall

<details><summary>`chmod 640` kimga nima beradi?</summary>

Egasi: o'qish+yozish (6), guruh: faqat o'qish (4), others: hech narsa (0).
</details>

<details><summary>`-rwxr-x---` ni o'qing va octal'ga o'giring.</summary>

Oddiy fayl; egasi rwx, guruh r-x, others yo'q → 750.
</details>

<details><summary>r, w, x ning raqamli qiymatlari?</summary>

r=4, w=2, x=1. Uchlik qiymati — yig'indi.
</details>

<details><summary>Katalogda `x` biti nima beradi?</summary>

Ichiga kirish (`cd`) va ichidagi fayllarga murojaat qilish.
</details>

<details><summary>`-r--r--r--` faylni o'chira olasizmi?</summary>

Ha, agar katalogda `w` (va `x`) huquqingiz bo'lsa — o'chirish katalogga bog'liq.
</details>

<details><summary>`chmod u+x f` bilan `chmod 744 f` farqi?</summary>

`u+x` faqat bitta bitni qo'shadi; `744` hamma bitlarni qaytadan o'rnatadi (avvalgi holatdan qat'i nazar).
</details>

<details><summary>`chmod -R u=rwX,go=rX dir` dagi katta `X` nima qiladi?</summary>

`x` ni faqat kataloglarga va allaqachon bajariladigan fayllarga beradi.
</details>

<details><summary>umask 022 bo'lsa yangi fayl va katalog ruxsati?</summary>

Fayl 644 (666−022), katalog 755 (777−022).
</details>

<details><summary>Nega `chmod 777` yomon?</summary>

Har qanday user faylni o'zgartira oladi — muammo yashiriladi, xavfsizlik teshigi ochiladi.
</details>

<details><summary>SSH private key va `~/.ssh` uchun qaysi rejim?</summary>

Kalit 600, `~/.ssh` 700.
</details>

<details><summary>`sudo !!` nima qiladi?</summary>

Oldingi buyruqni `sudo` bilan qayta bajaradi.
</details>

<details><summary>Faylning egasini kim o'zgartira oladi va qanday?</summary>

Faqat root: `sudo chown user:group fayl`.
</details>

## Manbalar

- Notion eski note: [Linux](arxiv-linux.md) — chmod, rwx, octal (4-2-1 xatosi tuzatildi)
- [lab.42.uz](http://lab.42.uz): [04 · Ruxsatlar va chmod](https://lab.42.uz/darslar/linux/3) — asosiy manba: bitlar, octal, umask, chown, mashqlar
- [42.uz](http://42.uz): [Bash skript: shebang, sikl va bajarish ruxsati](https://42.uz/course/devops/protsesslar-bash-skript-va-systemd/bash-skript-shebang-sikl-va-bajarish-ruxsati) — `chmod +x`
- [42.uz](http://42.uz): [Servisni ishga tushirish: sudo !!, journalctl](https://42.uz/course/devops/protsesslar-bash-skript-va-systemd/servisni-ishga-tushirish-va-journalctl-bilan-xatoni-topish) — E212, `sudo !!`
- YouTube Hafta 1: [permissions, ls -l (14:35)](https://www.youtube.com/watch?v=sHhTKILZo_w&t=875s) — rwx tushunchasi
- YouTube Hafta 1: [owner/group/others (16:11)](https://www.youtube.com/watch?v=sHhTKILZo_w&t=971s) — 3 toifa
- YouTube Hafta 1: [octal, 750 (17:33)](https://www.youtube.com/watch?v=sHhTKILZo_w&t=1053s) — 4-2-1 hisob
- YouTube Express: [root va sudo (33:25)](https://www.youtube.com/watch?v=PcoP1mykdEs&t=2005s) — sudo
- YouTube Express: [Permissions va chmod 1 (39:28)](https://www.youtube.com/watch?v=PcoP1mykdEs&t=2368s) — chmod
- YouTube Express: [Permissions va chmod 2 (47:21)](https://www.youtube.com/watch?v=PcoP1mykdEs&t=2841s) — chmod amalda
- YouTube Hafta 2: [root'dan voz keching (14:21)](https://www.youtube.com/watch?v=35cfPugay84&t=861s) — oddiy user + sudo
- YouTube Hafta 2: [nginx www-data va ruxsat (1:50:42)](https://www.youtube.com/watch?v=35cfPugay84&t=6642s) — servis user'i
