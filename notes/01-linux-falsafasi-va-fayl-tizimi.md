---
tags:
  - linux
  - filesystem
  - devops
---
# 01 · Linux falsafasi va fayl tizimi

> **Nega kerak:** serverlarning deyarli hammasi Linux'da ishlaydi. Config qayerda, log qayerda, fayl aslida nima ekanini bilmasangiz, production'dagi nosozlikni topa olmaysiz.

## Tushunchalar

**DevOps mindset**

- DevOps = Development + Operations. Ilgari sysadmin (server) va dasturchi (kod) alohida edi; tizimlar murakkablashgani uchun ikkalasini biladigan odam kerak bo'ldi.
- Dasturchi so'raydi: "Bu qanday qurilgan?" DevOps so'raydi: "Bu qaysi muammoni hal qiladi, qanday ishga tushiraman va barqaror yurgizaman?"
- Dasturchi dastur ustida, DevOps protsess ustida ishlaydi: vazifa — protsess doim ishlab turishi. "Hech narsa o'z-o'zidan doim ishlamaydi."
- DevOps faqat deploy emas: avtomatlashtirish, CI/CD, log, metrika, tracing (so'rov qaysi funksiyalardan qancha vaqtda o'tgani), dashboard.
- Google'da bu yo'nalish SRE (Site Reliability Engineering) deb ataladi.

**Linux, kernel, GNU, Unix**

- Linux — aslida faqat kernel (yadro): hardware va dasturlar o'rtasida turadi, turli qurilmalarga yagona interfeys beradi.
- `ls`, `cp`, `grep` kabi buyruqlar — GNU loyihasidan (coreutils, C'da yozilgan). GNU = "GNU's Not Unix" (rekursiv qisqartma).
- Linux kernel + GNU vositalari = ishlatishga tayyor OS. Distributivlar: Ubuntu (Debian'dan), RHEL va h.k.
- Linux g'oyaviy jihatdan Unix'dan kelgan; macOS ham Unix asosida (buyruqlarning ko'pi ishlaydi). Windows'da WSL yoki VM kerak.
- Linux ochiq tizim: ichini ko'rib o'rganish mumkin; ko'p narsani (hatto kernel paketini) o'chirmasdan yangilash mumkin, yangi kernel esa reboot'dan keyin kuchga kiradi.
- Nega terminal: GUI serverda resurs yeydi, faqat tugmadagi ishni qiladi; shell tez, masofadan ishlaydi va avtomatlashtiriladi. "Where there is a shell, there is a way."

**Unix falsafasi**

- 1-qoida: "Do one thing and do it well" — har buyruq bitta ishni yaxshi qiladi, keyin ular pipe bilan ulanadi (**03 · Fayl mazmuni, pipe va redirection**).
- 2-qoida: "Everything is a file" — disk, terminal, qurilma (`/dev/null`), protsess ma'lumoti (`/proc`), hatto TCP socket ham fayl kabi o'qiladi/yoziladi.
- Buyruqlar — kichik dasturlar: kiruvchi ma'lumot (input) oladi, ustida amal bajaradi va natijani (output) chiqaradi.
- Shuning uchun bir xil vositalar (`cat`, `ls`, `grep`) hamma joyda ishlaydi. Lekin "hamma narsa fayl" — "hamma narsa diskda" degani emas (`/proc` virtual).

**Fayl tizimi daraxti (FHS)**

- Bitta daraxt, ildizi `/` (root). Windows'dagi `C:`, `D:` yo'q — disklar, USB, tarmoq papkalari daraxtning biror papkasiga mount qilinadi.
- Daraxt teskari: ildiz tepada; `/` dan yuqoriga chiqib bo'lmaydi. Papka ham faylning maxsus turi.
- Qoida: config — `/etc`, log — `/var/log`, dastur — `/usr/bin`. Har qanday Linux serverda shunday.

```txt
/
├── bin -> usr/bin   dasturlar (ls, cp); qanday topilishi: 07-sahifa (PATH)
├── etc              config fayllar (matn): /etc/nginx, /etc/systemd
├── home             foydalanuvchilar: /home/talaba  (~ shu)
├── root             root foydalanuvchining uyi
├── var              o'zgaruvchan ma'lumot: var/log (loglar), var/lib (bazalar), var/www
├── tmp              vaqtinchalik; ko'pincha reboot'da tozalanadi
├── proc, sys        kernel'ning virtual fayl tizimlari (diskda yo'q)
├── dev              qurilmalar: disklar, terminal, /dev/null
└── srv, opt         servis ma'lumoti, qo'shimcha dasturlar
```

- `/etc` — eslab qolish uchun "edit to configure" (aslida lotincha et cetera).
- `/proc` — ishlayotgan protsesslar haqida jonli ma'lumot (`/proc/<PID>`: CPU, memory, ochiq fayllar). Batafsil: **06 · Protsesslar va signallar**.
- `/dev/null` — "qora tuynuk": unga yozilgan hamma narsa yo'qoladi.

**Fayl = nom + inode + ma'lumot**

```txt
katalog yozuvi          inode #1048601                    ma'lumot bloklari
"reja.txt" ──────────>  egasi, ruxsatlar, hajm,  ──────>  [ ... baytlar ... ]
                        vaqtlar, link soni, bloklar
```

- inode (index node) — faylning "pasporti": UID/GID, ruxsatlar, hajm, vaqtlar, link soni, data bloklar manzili. **Fayl nomi inode'da yo'q.**
- Katalog — shunchaki "nom → inode raqami" jadvali. Nom — katalogdagi yozuv xolos.
- inode'lar soni cheklangan: diskda joy bo'lsa ham, inode tugasa fayl yaratib bo'lmaydi (`df -i`, `IUse%` 100%).
- Filesystem (ext4, XFS, Btrfs...) — diskdagi baytlarni fayl va papkaga aylantiradigan tartib.
- Kengaytma (`.txt`, `.sh`, `.log`) — nomning nuqtadan keyingi qismi. Linux uchun majburiy emas, faqat fayl turini bilishga yordam beradi.

**Hardlink va symlink**

| | Hardlink (`ln a b`) | Symlink (`ln -s a b`) |
| --- | --- | --- |
| Nima | Bitta inode'ga ikkinchi nom | Yo'lni saqlovchi alohida kichik fayl (o'z inode'i bor) |
| Asl o'chsa | Ma'lumot qoladi (link soni kamayadi) | Link "osilib" qoladi (broken) |
| Katalogga | Yo'q | Ha |
| Boshqa disk/FS | Yo'q | Ha |
| `ls -l` da | Oddiy fayl, link soni 2+ | `l` turi, `havola -> nishon` |

- Ma'lumot faqat link soni 0 bo'lib, hech bir protsess faylni ochib turmaganda o'chadi.
- Real misol: nginx `sites-available` → `sites-enabled` symlink; `systemctl enable` ham symlink yaratadi (**08 · Systemd va service fayllar**).

## Cheat-sheet

| Buyruq | Nima qiladi | Misol |
| --- | --- | --- |
| `ls -i` | inode raqamini ko'rsatadi | `ls -li reja.txt` |
| `stat` | inode ma'lumotlari: hajm, link soni, vaqtlar | `stat reja.txt` |
| `df -h` | disk bo'sh joyi (odam o'qiydigan) | `df -h /` |
| `df -i` | inode bo'sh joyi | `df -i /` |
| `ln` | hardlink yaratish | `ln asl.txt ikkinchi.txt` |
| `ln -s` | symlink: `ln -s NISHON LINK_NOMI` | `ln -s /etc/nginx/sites-available/app /etc/nginx/sites-enabled/` |
| `readlink -f` | symlink oxirida qaysi faylga borishini ko'rsatadi | `readlink -f /bin` |
| `find -inum` | bitta inode'ning barcha nomlarini topish | `find / -inum 1048601 2>/dev/null` |
| `mount` | diskni daraxtga ulash | `sudo mount /dev/sdb1 /mnt/usb` |
| `uname -a` | kernel nomi, versiyasi, arxitektura (`x86_64`/`arm64`) | `uname -a` |
| `cat /proc/...` | kernel/protsess ma'lumotini fayl sifatida o'qish | `head -5 /proc/cpuinfo` |

## Best practices

- Notanish serverda avval `/etc` (config) va `/var/log` (log) ga qarang.
- Muhim faylni `/tmp` da saqlamang — reboot'da yo'qolishi mumkin.
- Config'larni bitta joyda saqlab, kerakli joyga symlink qiling (nginx sites-enabled uslubi) — nusxa emas, link.
- "Disk to'la" xabarida ikkalasini tekshiring: `df -h` (joy) va `df -i` (inode).
- Arxitekturani bilib oling (`uname -m`): `arm64` uchun build qilingan dastur `x86_64` serverda ishlamaydi.
- "Nega shunday?" rabbit hole'ga tushmang: bitta tizimda (Linux) power user bo'ling.

## Ko'p uchraydigan xatolar

- Symlink'ni nusxa deb o'ylash: link orqali tahrirlasangiz asl fayl o'zgaradi.
- `ln -s` da nisbiy yo'l: nishon link turgan katalogga nisbatan hisoblanadi, joriy katalogga emas — shubha bo'lsa mutlaq yo'l bering.
- Hardlink'ni katalogga yoki boshqa diskka qilishga urinish — faqat symlink mumkin.
- "Linux = butun OS" deyish: Linux — kernel; buyruqlar GNU'dan.
- `/proc` dagi fayllarni diskdagi oddiy fayl deb o'ylash: ular kernel tomonidan o'qilayotgan paytda yaratiladi.

## Mashq

1. `/` ga o'ting va ro'yxatni ko'ring. nginx config'i va loglari qaysi papkada bo'lishini ayting.

<details><summary>Yechim</summary>

```bash
cd / && ls
ls /etc/nginx      # config
ls /var/log/nginx  # loglar
```
</details>

2. "Hamma narsa fayl"ni tekshiring: protsessor ma'lumotini va kernel versiyasini fayl orqali o'qing, `/dev/null` turini ko'ring.

<details><summary>Yechim</summary>

```bash
head -5 /proc/cpuinfo
cat /proc/version
ls -l /dev/null      # birinchi belgi c = character device
echo "yo'qoladi" > /dev/null
```
</details>

3. `asl.txt` yarating, unga hardlink va symlink qiling. `ls -li` bilan inode raqamlari va link sonini solishtiring.

<details><summary>Yechim</summary>

```bash
echo "salom" > asl.txt
ln asl.txt hard.txt
ln -s asl.txt soft.txt
ls -li asl.txt hard.txt soft.txt
# asl.txt va hard.txt: bir xil inode, link soni 2
# soft.txt: boshqa inode, l turi, soft.txt -> asl.txt
```
</details>

4. Endi `asl.txt` ni o'chiring. `hard.txt` va `soft.txt` ni o'qing — nima bo'ldi va nega?

<details><summary>Yechim</summary>

```bash
rm asl.txt
cat hard.txt   # salom — inode hali bor, link soni 1
cat soft.txt   # No such file or directory — nishon nomi yo'q (broken link)
```

Hardlink inode'ga ishora qiladi, symlink esa nomga.
</details>

5. `stat` bilan fayl inode'ini o'qing va tizimdagi inode zaxirasini tekshiring.

<details><summary>Yechim</summary>

```bash
stat hard.txt   # Inode, Links, Access/Modify/Change/Birth
df -i /         # IUsed, IFree, IUse%
df -h /         # bo'sh joy
```
</details>

6. `/bin` haqiqiy papkami yoki symlink? Tekshiring.

<details><summary>Yechim</summary>

```bash
ls -ld /bin        # lrwxrwxrwx ... /bin -> usr/bin
readlink -f /bin   # /usr/bin
```

Yangi Ubuntu'da `/bin` → `/usr/bin` symlink.
</details>

## Recall

<details><summary>"Everything is a file" amalda nimani anglatadi?</summary>

Disk, terminal, qurilmalar, protsess ma'lumoti va socket'lar bir xil interfeys (o'qish/yozish) orqali ishlaydi, shuning uchun `cat`, `ls`, `grep` hamma joyda ishlaydi.
</details>

<details><summary>Config'ni, log'ni va dasturni qayerdan qidirasiz?</summary>

Config — `/etc`, log — `/var/log`, dastur — `/usr/bin` (`/bin`).
</details>

<details><summary>`/proc` nega diskda joy egallamaydi?</summary>

U virtual fayl tizimi: kernel ma'lumotni o'qilayotgan paytda xotiradan beradi.
</details>

<details><summary>inode'da nima saqlanadi va nima saqlanmaydi?</summary>

Egasi, ruxsatlar, hajm, vaqtlar, link soni, data bloklar manzili. Fayl nomi saqlanmaydi — u katalogda.
</details>

<details><summary>Asl fayl o'chirilsa hardlink va symlink bilan nima bo'ladi?</summary>

Hardlink orqali ma'lumot qoladi (inode hali bor). Symlink broken bo'ladi.
</details>

<details><summary>Nega hardlink boshqa diskka qilinmaydi?</summary>

inode raqami faqat bitta filesystem ichida ma'noga ega. Boshqa disk uchun symlink kerak.
</details>

<details><summary>`df -h` bo'sh joy ko'rsatyapti, lekin fayl yaratib bo'lmayapti. Sabab?</summary>

inode'lar tugagan bo'lishi mumkin — `df -i` bilan `IUse%` ni tekshiring.
</details>

<details><summary>Linux va GNU farqi nima?</summary>

Linux — kernel. `ls`, `cp`, `grep` kabi vositalar — GNU (coreutils). Birgalikda OS bo'ladi.
</details>

<details><summary>Windows'dagi `D:` diskka Linux'da nima mos keladi?</summary>

Alohida harf yo'q: disk `/` daraxtidagi biror papkaga mount qilinadi (masalan `/mnt/usb`), qurilmaning o'zi `/dev` da.
</details>

<details><summary>Yangi dasturni ko'rganda dasturchi va DevOps qanday savol beradi?</summary>

Dasturchi: "Qanday qurilgan?" DevOps: "Qaysi muammoni hal qiladi, qanday ishga tushiraman va barqaror yurgizaman?"
</details>

<details><summary>`/tmp` ga muhim fayl qo'yish to'g'rimi?</summary>

Yo'q: `/tmp` vaqtinchalik, ko'pincha reboot'da tozalanadi.
</details>

## Manbalar

- Notion eski note: [Linux](arxiv-linux.md) — DevOps mindset, symlink.
- Notion eski note: [Hafta 1](arxiv-hafta-1.md) — FHS papkalar ro'yxati.
- Notion eski note: [02 - File yaratish va kochirish](arxiv-02-file-yaratish-va-kochirish.md) — inode, hardlink/symlink.
- [42.uz](http://42.uz): [DevOps nima?](https://42.uz/course/devops/linux-shell-bor-joyda-yol-bor/devops-va-sre-kasb-qanday-paydo-bolgan) — DevOps, SRE, tracing.
- [42.uz](http://42.uz): [Nega Linux?](https://42.uz/course/devops/linux-shell-bor-joyda-yol-bor/nega-aynan-linux) — ochiq tizim, jonli yangilash.
- [42.uz](http://42.uz): [Unix falsafasi](https://42.uz/course/devops/linux-shell-bor-joyda-yol-bor/unix-falsafasi-bitta-ish-va-hamma-narsa-fayl) — ikki qoida, DevOps fikrlash.
- [42.uz](http://42.uz): [Yadro (kernel) va GNU](https://42.uz/course/devops/linux-shell-bor-joyda-yol-bor/yadro-kernel-va-gnu) — kernel, GNU.
- [42.uz](http://42.uz): [Foydalanuvchilar, papkalar va nega terminal](https://42.uz/course/devops/linux-shell-bor-joyda-yol-bor/foydalanuvchilar-papkalar-va-nega-terminal) — nega terminal.
- [42.uz](http://42.uz): [1-laboratoriya: pwd, ls, cd va fayl tizimi](https://42.uz/course/devops/linux-shell-bor-joyda-yol-bor/1-laboratoriya-pwd-ls-cd-va-fayl-tizimi) — daraxt, /etc, /var.
- [42.uz](http://42.uz): [enable va simvolik link](https://42.uz/course/devops/protsesslar-bash-skript-va-systemd/enable-va-simvolik-link-sites-available-va-sites-enabled) — symlink, `ln -s`.
- [lab.42.uz](http://lab.42.uz): [01 · Fayl tizimida harakatlanish](https://lab.42.uz/darslar/linux/0) — FHS sxema, "hamma narsa fayl".
- [lab.42.uz](http://lab.42.uz): [02 · Fayl yaratish va ko'chirish](https://lab.42.uz/darslar/linux/1) — inode modeli, link'lar.
- [wiki.42.uz](http://wiki.42.uz): [inode](https://wiki.42.uz/inode.md), [Hard-link](https://wiki.42.uz/Hard-link.md), [Filesystem](https://wiki.42.uz/Filesystem.md) — inode, df -i, mount.
- YouTube Hafta 1: [Nega Linux (1:45)](https://www.youtube.com/watch?v=sHhTKILZo_w&t=105s) — serverlar Linux'da.
- YouTube Hafta 1: [DevOps mindset (6:24)](https://www.youtube.com/watch?v=sHhTKILZo_w&t=384s) — protsess ustida ishlash.
- YouTube Hafta 1: [Fayl tizimi (7:18)](https://www.youtube.com/watch?v=sHhTKILZo_w&t=438s) — `/`, `/etc`, `/var`, `/tmp`.
- YouTube Hafta 1: [/proc (10:20)](https://www.youtube.com/watch?v=sHhTKILZo_w&t=620s) — virtual papka.
- YouTube Hafta 1: [GNU va Unix falsafasi (59:20)](https://www.youtube.com/watch?v=sHhTKILZo_w&t=3560s) — Linux faqat kernel.
- YouTube Hafta 1: [Virtual fayl, mount (1:02:11)](https://www.youtube.com/watch?v=sHhTKILZo_w&t=3731s) — hamma narsa fayl.
- YouTube Hafta 2: [Symlink sites-enabled (22:52)](https://www.youtube.com/watch?v=35cfPugay84&t=1372s) — nusxa emas, link.
- YouTube Express: [Nega Linux? (0:00)](https://www.youtube.com/watch?v=PcoP1mykdEs&t=0s) — kirish.
