---
tags:
  - linux
  - commands
  - cheat-sheet
  - reference
---
# 100 ta eng ko'p ishlatiladigan buyruq

> **Nega kerak:** serverdagi kundalik ishning deyarli hammasi shu 100 ta buyruq ustida turadi. Ro'yxat 11 ta mavzuga bo'lingan; har buyruq yonida qisqa vazifasi, misol va batafsil yozilgan note bor.

## Tushunchalar

**Buyruq tuzilishi**

- Buyruq odatda 3 qismdan iborat: **nomi**, **opsiyalar** (`-` yoki `--` bilan boshlanadi) va **argumentlar** (fayl, katalog, host).
- Qisqa opsiyalarni birlashtirish mumkin: `ls -l -a -h` = `ls -lah`.

```txt
ls -lah /var/log
│   │    └── argument: /var/log
│   └─────── opsiyalar: -l -a -h
└─────────── buyruq nomi
```

- Buyruqlarni ulash (pipe, `>`, `>>`, `2>`, `&&`, `||`, `;`): **03 · Fayl mazmuni, pipe va redirection**. `$(cmd)` — buyruq natijasini boshqa buyruq ichiga qo'yadi: `echo "Bugun: $(date +%F)"`.
- `cmd &` — buyruqni fonda ishga tushiradi: **06 · Protsesslar va signallar**.

**Foydali tugmalar**

| Tugma | Vazifasi |
| --- | --- |
| Tab | buyruq va yo'lni to'ldirish (ikki marta — variantlar) |
| Ctrl+C / Ctrl+Z | to'xtatish / pauza (keyin `bg`/`fg`) |
| Ctrl+D | kiritish tugadi (EOF) / shell'dan chiqish |
| Ctrl+R | buyruqlar tarixidan qidirish |
| Ctrl+L | ekranni tozalash (`clear` kabi) |
| Ctrl+A / Ctrl+E | qator boshiga / oxiriga |
| Ctrl+U / Ctrl+K | kursordan oldingi / keyingi qismni o'chirish |
| ↑ / ↓ | oldingi buyruqlar |

**Qanday o'qish**

- Jadvaldagi "Note" ustuni buyruq batafsil yozilgan note'ga olib boradi. `—` — buyruq hozircha faqat shu sahifada.
- Har buyruq uchun `man buyruq` yoki `buyruq --help` — eng ishonchli manba.

## Buyruqlar

### 01 · Fayl tizimi va fayllar

| # | Buyruq | Nima qiladi | Misol | Note |
| --- | --- | --- | --- | --- |
| 1 | `pwd` | joriy katalogning to'liq yo'li (`-P` — symlink'siz haqiqiy yo'l) | `pwd -P` | [02](02-navigatsiya-va-fayllar-bilan-ishlash.md) |
| 2 | `ls` | katalog tarkibi; `-l` uzun, `-a` yashirinlar, `-h` hajm K/M/G | `ls -lah /var/log` | [02](02-navigatsiya-va-fayllar-bilan-ishlash.md) |
| 3 | `cd` | katalogga o'tish; `cd -` oldingisiga, `cd` home'ga | `cd /etc/nginx` | [02](02-navigatsiya-va-fayllar-bilan-ishlash.md) |
| 4 | `mkdir` | katalog yaratish; `-p` oraliqlari bilan | `mkdir -p loyiha/{src,docs}` | [02](02-navigatsiya-va-fayllar-bilan-ishlash.md) |
| 5 | `rmdir` | faqat bo'sh katalogni o'chiradi | `rmdir eski` | [02](02-navigatsiya-va-fayllar-bilan-ishlash.md) |
| 6 | `touch` | bo'sh fayl yaratish / vaqtni yangilash | `touch reja.txt` | [02](02-navigatsiya-va-fayllar-bilan-ishlash.md) |
| 7 | `cp` | nusxalash; `-r` katalog, `-a` archive | `cp -a site/ site.bak/` | [02](02-navigatsiya-va-fayllar-bilan-ishlash.md) |
| 8 | `mv` | ko'chirish yoki qayta nomlash | `mv eski.txt yangi.txt` | [02](02-navigatsiya-va-fayllar-bilan-ishlash.md) |
| 9 | `rm` | o'chirish (qaytmaydi); `-r` rekursiv, `-i` so'raydi | `rm -i *.tmp` | [02](02-navigatsiya-va-fayllar-bilan-ishlash.md) |
| 10 | `ln` | link; `-s` symlink | `ln -s /etc/nginx/nginx.conf ~/nginx.conf` | [01](01-linux-falsafasi-va-fayl-tizimi.md) |
| 11 | `tree` | katalogni daraxt ko'rinishida (`-L N` — chuqurlik) | `tree -L 2 /etc/nginx` | [02](02-navigatsiya-va-fayllar-bilan-ishlash.md) |
| 12 | `stat` | fayl metadata: hajm, inode, ruxsat, vaqtlar | `stat -c '%a %n' skript.sh` | [02](02-navigatsiya-va-fayllar-bilan-ishlash.md) |
| 13 | `file` | fayl turini mazmuniga qarab aniqlaydi | `file /usr/bin/ls` | [03](03-fayl-mazmuni-pipe-va-redirection.md) |

### 02 · Fayllarni ko'rish va tahrirlash

| # | Buyruq | Nima qiladi | Misol | Note |
| --- | --- | --- | --- | --- |
| 14 | `cat` | fayl mazmunini chiqarish / fayllarni ulash | `cat /etc/hostname` | [03](03-fayl-mazmuni-pipe-va-redirection.md) |
| 15 | `less` | katta faylni varaqlash (`q` — chiqish) | `less /var/log/syslog` | [03](03-fayl-mazmuni-pipe-va-redirection.md) |
| 16 | `head` | faylning boshi (default 10 qator) | `head -n 20 access.log` | [03](03-fayl-mazmuni-pipe-va-redirection.md) |
| 17 | `tail` | faylning oxiri; `-f`/`-F` jonli kuzatish | `tail -F /var/log/nginx/error.log` | [03](03-fayl-mazmuni-pipe-va-redirection.md) |
| 18 | `nano` | oddiy muharrir: Ctrl+O saqlash, Ctrl+X chiqish | `sudo nano /etc/hosts` | [05](05-vim-va-tmux.md) |
| 19 | `vim` | kuchli muharrir: `i` yozish, `:wq` saqlab chiqish | `vim config.yml` | [05](05-vim-va-tmux.md) |
| 20 | `echo` | matn yoki o'zgaruvchini chiqarish | `echo "PATH=$PATH"` | [03](03-fayl-mazmuni-pipe-va-redirection.md) |
| 21 | `printf` | formatli chiqarish; o'zi `\n` qo'shmaydi | `printf "%s: %d\n" disk 85` | — |
| 22 | `wc` | qatorlar (`-l`), so'zlar (`-w`), baytlar (`-c`) | `wc -l access.log` | [03](03-fayl-mazmuni-pipe-va-redirection.md) |

### 03 · Matn bilan ishlash

| # | Buyruq | Nima qiladi | Misol | Note |
| --- | --- | --- | --- | --- |
| 23 | `grep` | matn ichidan naqsh bo'yicha qator qidirish | `grep -rn "listen" /etc/nginx/` | [03](03-fayl-mazmuni-pipe-va-redirection.md) |
| 24 | `sed` | oqim muharriri: almashtirish, qatorlarni chiqarish; `-i` faylning o'zini o'zgartiradi | `sed -i 's/8080/9090/g' app.conf` | [03](03-fayl-mazmuni-pipe-va-redirection.md) |
| 25 | `awk` | ustunli ma'lumot: `$1` — 1-ustun, `-F` — ajratuvchi | `awk '{print $1}' access.log` | — |
| 26 | `cut` | qatordan ustun yoki belgilarni kesib olish | `cut -d: -f1 /etc/passwd` | — |
| 27 | `sort` | qatorlarni saralash; `-n` son, `-r` teskari, `-u` takrorsiz | `sort -n sonlar.txt` | [03](03-fayl-mazmuni-pipe-va-redirection.md) |
| 28 | `uniq` | **yonma-yon** takrorlarni olib tashlaydi; `-c` sanaydi | `sort ip.txt \| uniq -c` | — |
| 29 | `tr` | belgilarni almashtirish (`-d` — o'chirish) | `echo salom \| tr a-z A-Z` | — |
| 30 | `diff` | ikki faylni solishtirish; `-u` qulay format | `diff -u eski.conf yangi.conf` | — |
| 31 | `tee` | stdin'ni ham ekranga, ham faylga yozadi; `-a` oxiriga | `ls \| tee royxat.txt` | — |
| 32 | `xargs` | stdin'dagi qatorlarni buyruqqa argument qiladi | `find . -name "*.tmp" -print0 \| xargs -0 rm` | [03](03-fayl-mazmuni-pipe-va-redirection.md) |

- Log tahlilining klassik zanjiri: `awk '{print $1}' access.log | sort | uniq -c | sort -rn | head` — eng ko'p so'rov yuborgan IP'lar.
- `uniq` faqat ketma-ket turgan takrorlarni ko'radi, shuning uchun oldin `sort`.
- `sudo` faylga `>` bilan yozishga yordam bermaydi (`>` ni sizning shell'ingiz ochadi). O'rniga: `echo "..." | sudo tee -a /etc/hosts`.

### 04 · Qidirish

| # | Buyruq | Nima qiladi | Misol | Note |
| --- | --- | --- | --- | --- |
| 33 | `find` | fayl tizimidan nom, tur, hajm, vaqt bo'yicha qidirish | `find /var/log -name "*.log" -mtime +7` | [03](03-fayl-mazmuni-pipe-va-redirection.md) |
| 34 | `locate` | tayyor bazadan tez qidirish (bazani `sudo updatedb` yangilaydi) | `locate nginx.conf` | — |
| 35 | `which` | buyruqning qaysi fayli ishga tushishi (`PATH` bo'yicha) | `which python3` | [07](07-bash-script-va-shell-muhiti.md) |
| 36 | `whereis` | binar, manba va man sahifalarining joyi | `whereis nginx` | [07](07-bash-script-va-shell-muhiti.md) |
| 37 | `type` | buyruq turi: alias, builtin yoki fayl | `type cd` | — |

- `find` — har safar diskni aylanadi (sekin, lekin yangi). `locate` — kunlik yangilanadigan bazadan (tez, lekin yangi fayl hali bazada bo'lmasligi mumkin).
- `which` faqat `PATH` dagi fayllarni ko'radi; `cd` kabi builtin'larni `type` ko'rsatadi.

### 05 · Ruxsatlar va foydalanuvchilar

| # | Buyruq | Nima qiladi | Misol | Note |
| --- | --- | --- | --- | --- |
| 38 | `chmod` | ruxsatlarni o'zgartirish (octal yoki simvolik) | `chmod 640 config.env` | [04](04-permissions-va-chmod.md) |
| 39 | `chown` | egasi va guruhini o'zgartirish | `sudo chown -R www-data:www-data /var/www/site` | [04](04-permissions-va-chmod.md) |
| 40 | `umask` | yangi fayllarning standart ruxsat niqobi | `umask 027` | [04](04-permissions-va-chmod.md) |
| 41 | `sudo` | bitta buyruqni root huquqi bilan | `sudo systemctl restart nginx` | [04](04-permissions-va-chmod.md) |
| 42 | `su` | boshqa user'ga o'tish; `su -` uning muhiti bilan | `su - deploy` | — |
| 43 | `whoami` | joriy user nomi | `whoami` | [02](02-navigatsiya-va-fayllar-bilan-ishlash.md) |
| 44 | `id` | UID, GID va guruhlar | `id deploy` | [04](04-permissions-va-chmod.md) |
| 45 | `useradd` | yangi user (past darajali; Ubuntu'da qulayrog'i `adduser`) | `sudo useradd -m -s /bin/bash ali` | [10](10-server-va-nginx.md) |
| 46 | `usermod` | user'ni o'zgartirish; `-aG` guruhga qo'shish | `sudo usermod -aG sudo deploy` | [10](10-server-va-nginx.md) |
| 47 | `userdel` | user'ni o'chirish; `-r` home bilan birga | `sudo userdel -r ali` | — |
| 48 | `passwd` | parolni o'zgartirish (`sudo passwd USER` — boshqasiniki) | `passwd` | — |
| 49 | `groups` | user a'zo bo'lgan guruhlar | `groups deploy` | [04](04-permissions-va-chmod.md) |

- `usermod -G` (`-a` siz) user'ni **boshqa hamma** qo'shimcha guruhlardan chiqarib yuboradi. Doim `-aG`.
- Guruh o'zgarishi yangi login'dan keyin kuchga kiradi.

### 06 · Protsesslar

| # | Buyruq | Nima qiladi | Misol | Note |
| --- | --- | --- | --- | --- |
| 50 | `ps` | protsesslar ro'yxati | `ps aux \| grep nginx` | [06](06-protsesslar-va-signallar.md) |
| 51 | `top` | protsesslar va resurslarni jonli kuzatish | `top` | [06](06-protsesslar-va-signallar.md) |
| 52 | `htop` | `top` ning qulay, rangli varianti (`sudo apt install htop`) | `htop` | — |
| 53 | `kill` | PID'ga signal yuborish (default SIGTERM) | `kill 1234` | [06](06-protsesslar-va-signallar.md) |
| 54 | `killall` | **aniq nom** bo'yicha hamma protsesslarga signal | `killall sleep` | — |
| 55 | `pkill` | nomning bir qismi (naqsh) bo'yicha signal; `-f` butun buyruq qatori | `pkill -f "python3 app.py"` | — |
| 56 | `pgrep` | naqsh bo'yicha PID'larni topish; `-a` buyruq qatori bilan | `pgrep -a nginx` | — |
| 57 | `jobs` | shu shell'dagi fon vazifalari | `jobs` | [06](06-protsesslar-va-signallar.md) |
| 58 | `bg` | pauzadagi vazifani fonda davom ettirish | `bg %1` | [06](06-protsesslar-va-signallar.md) |
| 59 | `fg` | vazifani oldinga chiqarish | `fg %1` | [06](06-protsesslar-va-signallar.md) |
| 60 | `nohup` | terminal yopilsa ham ishlashda davom etish | `nohup ./backup.sh &` | [06](06-protsesslar-va-signallar.md) |

- `pgrep` + `kill` = `pkill`. Avval `pgrep -a` bilan nima topilishini ko'ring, keyin `pkill` — naqsh kutilmagan protsessni ham ushlashi mumkin.

### 07 · Tizim ma'lumoti va disklar

| # | Buyruq | Nima qiladi | Misol | Note |
| --- | --- | --- | --- | --- |
| 61 | `uname` | kernel va tizim ma'lumoti; `-r` kernel versiyasi, `-a` hammasi | `uname -r` | [01](01-linux-falsafasi-va-fayl-tizimi.md) |
| 62 | `hostname` | kompyuter nomi; `-I` IP manzillar | `hostname -I` | — |
| 63 | `uptime` | tizim qancha vaqtdan beri ishlayapti va load average | `uptime` | — |
| 64 | `free` | RAM va swap sarfi; `-h` odam o'qiydigan | `free -h` | — |
| 65 | `df` | disklarning bo'sh joyi; `-i` inode'lar | `df -h /` | [01](01-linux-falsafasi-va-fayl-tizimi.md) |
| 66 | `du` | fayl/katalog diskda egallagan hajm | `du -sh /var/log/*` | [02](02-navigatsiya-va-fayllar-bilan-ishlash.md) |
| 67 | `lsblk` | disklar va bo'limlar daraxti | `lsblk` | [18](18-backup-va-snapshot.md) |
| 68 | `mount` | fayl tizimini katalogga ulash | `sudo mount /dev/sdb1 /mnt` | [01](01-linux-falsafasi-va-fayl-tizimi.md) |
| 69 | `umount` | ulashni olib tashlash (`unmount` emas) | `sudo umount /mnt` | [18](18-backup-va-snapshot.md) |
| 70 | `date` | sana va vaqt; `+FORMAT` bilan | `date +%F` | [07](07-bash-script-va-shell-muhiti.md) |
| 71 | `dmesg` | kernel xabarlari (disk, USB, OOM killer) | `sudo dmesg -T \| tail` | — |

- `free` dagi `available` ustuni — yangi dasturlar uchun haqiqatda qancha RAM borligi. `free` ustuni kichik bo'lishi normal: Linux bo'sh RAM'ni kesh uchun ishlatadi.
- "Disk to'la" bo'lsa: `df -h` qaysi disk, `du -sh /var/* | sort -h` qaysi katalog.
- `umount` "target is busy" desa — katalog ichida turgan shell yoki ochiq fayl bor (`lsof`): **06 · Protsesslar va signallar**.

### 08 · Tarmoq

| # | Buyruq | Nima qiladi | Misol | Note |
| --- | --- | --- | --- | --- |
| 72 | `ip` | interfeyslar, IP manzillar va marshrutlar | `ip a` | [12](12-interfeyslar-va-ip-addr.md), [17](17-marshrut-jadvallari-ip-route.md) |
| 73 | `ping` | host bilan aloqani tekshirish (ICMP); `-c N` — N ta paket | `ping -c 4 8.8.8.8` | [09](09-tarmoq-asoslari.md), [13](13-ping-va-icmp.md) |
| 74 | `curl` | HTTP so'rov; `-I` faqat header, `-v` batafsil | `curl -I https://42.uz` | [09](09-tarmoq-asoslari.md), [16](16-curl-bilan-http.md) |
| 75 | `wget` | faylni yuklab olish; `-c` uzilganini davom ettirish | `wget https://example.com/file.tar.gz` | [09](09-tarmoq-asoslari.md) |
| 76 | `ss` | socket va portlar; `-tlnp` — tinglayotgan TCP portlar | `sudo ss -tlnp` | [09](09-tarmoq-asoslari.md), [15](15-portlar-va-soketlar-ss.md) |
| 77 | `dig` | DNS so'rov; `+short` faqat javob | `dig +short 42.uz` | [09](09-tarmoq-asoslari.md), [14](14-dns-dig-va-resolv.md) |
| 78 | `nslookup` | oddiy DNS so'rov (Windows'da ham bor) | `nslookup 42.uz` | — |
| 79 | `traceroute` | paket yo'lidagi routerlar va kechikish | `traceroute 8.8.8.8` | [13](13-ping-va-icmp.md) |
| 80 | `ssh` | masofaviy serverga xavfsiz kirish | `ssh deploy@1.2.3.4` | [10](10-server-va-nginx.md) |
| 81 | `scp` | SSH ustidan fayl nusxalash (`-r` papka) | `scp app.tar.gz deploy@1.2.3.4:~/` | [10](10-server-va-nginx.md) |
| 82 | `rsync` | faqat o'zgarganini ko'chiradigan aqlli nusxa | `rsync -avz site/ deploy@1.2.3.4:/var/www/site/` | [02](02-navigatsiya-va-fayllar-bilan-ishlash.md), [18](18-backup-va-snapshot.md) |

- `rsync` da manba oxiridagi `/` muhim: `site/` — papkaning **ichini**, `site` — papkaning **o'zini** ko'chiradi. `--delete` manzildagi ortiqcha fayllarni o'chiradi — avval `-n` (dry run).

### 09 · Arxivlash va siqish

| # | Buyruq | Nima qiladi | Misol | Note |
| --- | --- | --- | --- | --- |
| 83 | `tar` | arxiv: `-c` yaratish, `-x` ochish, `-t` ro'yxat, `-z` gzip, `-f` fayl nomi | `tar -czf backup.tar.gz /etc/nginx` | [18](18-backup-va-snapshot.md) |
| 84 | `gzip` | faylni siqadi va **aslini o'chiradi** (`-k` — saqlaydi) | `gzip -k access.log` | — |
| 85 | `gunzip` | `.gz` ni ochadi (`gzip -d` bilan bir xil) | `gunzip access.log.gz` | — |
| 86 | `zip` | `.zip` arxiv; `-r` papka bilan | `zip -r site.zip site/` | — |
| 87 | `unzip` | `.zip` ni ochish; `-d` qayerga | `unzip site.zip -d /tmp/site` | — |

```bash
tar -czf backup.tar.gz /etc/nginx     # create, gzip, file
tar -tzf backup.tar.gz                # ichini ko'rish (ochmasdan)
tar -xzf backup.tar.gz -C /tmp        # /tmp ga ochish
```

- `tar` da `-f` dan keyin darhol fayl nomi keladi: `-czf arxiv.tar.gz`, `-cfz` emas.
- Siqilgan logni ochmasdan o'qish: `zcat`, `zless`, `zgrep` — **03 · Fayl mazmuni, pipe va redirection**.

### 10 · Paketlar, servislar va avtomatlashtirish

| # | Buyruq | Nima qiladi | Misol | Note |
| --- | --- | --- | --- | --- |
| 88 | `apt` | paketlar (Debian/Ubuntu): `update`, `install`, `remove` | `sudo apt update && sudo apt install nginx` | [10](10-server-va-nginx.md) |
| 89 | `dpkg` | past darajali paket vositasi; `-l` o'rnatilganlar | `dpkg -l \| grep nginx` | — |
| 90 | `systemctl` | systemd servislarini boshqarish | `sudo systemctl status nginx` | [08](08-systemd-va-service-fayllar.md) |
| 91 | `journalctl` | systemd loglari; `-u` servis, `-f` jonli | `journalctl -u nginx -f` | [08](08-systemd-va-service-fayllar.md) |
| 92 | `crontab` | jadval bo'yicha vazifalar; `-e` tahrirlash, `-l` ro'yxat | `crontab -e` | [18](18-backup-va-snapshot.md) |
| 93 | `ufw` | oddiy firewall | `sudo ufw allow 22/tcp` | [10](10-server-va-nginx.md) |

```txt
# crontab qatori: daqiqa soat kun oy hafta-kuni  buyruq
*/5 * * * *  /home/deploy/check.sh          # har 5 daqiqada
0 3 * * *    /home/deploy/backup.sh         # har kuni 03:00 da
```

- cron'da muhit minimal (`PATH` qisqa): skriptlarda mutlaq yo'l yozing va natijani logga yuboring: `... >> /home/deploy/cron.log 2>&1`.
- `crontab -r` hamma vazifani so'ramasdan o'chiradi — `-e` bilan yonma-yon turadi, ehtiyot bo'ling.

### 11 · Shell muhiti va yordam

| # | Buyruq | Nima qiladi | Misol | Note |
| --- | --- | --- | --- | --- |
| 94 | `history` | buyruqlar tarixi; `!N` — N-buyruqni qayta | `history \| grep ssh` | [03](03-fayl-mazmuni-pipe-va-redirection.md) |
| 95 | `alias` | buyruqqa qisqa nom (doimiy — `~/.bashrc` da) | `alias ll='ls -lah'` | [07](07-bash-script-va-shell-muhiti.md) |
| 96 | `export` | o'zgaruvchini bola protsesslarga ham beradi | `export APP_ENV=prod` | [07](07-bash-script-va-shell-muhiti.md) |
| 97 | `env` | muhit o'zgaruvchilari ro'yxati / o'zgaruvchi bilan ishga tushirish | `env \| grep PATH` | — |
| 98 | `man` | rasmiy qo'llanma (`/so'z` qidirish, `q` chiqish) | `man tar` | [02](02-navigatsiya-va-fayllar-bilan-ishlash.md) |
| 99 | `clear` | ekranni tozalash (Ctrl+L) | `clear` | — |
| 100 | `watch` | buyruqni har N soniyada qayta ishga tushirish | `watch -n 2 df -h` | [06](06-protsesslar-va-signallar.md) |

## Mashq

1. Linux tizimida eng ko'p ishlatiladigan 100 ta asosiy buyruqni o'rganing va amalda qo'llang. Kuniga 5–10 ta buyruq: har birini o'z serveringizda (yoki VM'da) ishga tushiring va `man` dan kamida bitta yangi opsiyani sinang. `rm`, `chmod -R`, `ufw` kabi xavfli buyruqlarni avval test muhitida sinang, masalan konteynerda: `docker run -it --rm ubuntu bash`.

2. access.log'dan eng ko'p so'rov yuborgan 5 ta IP'ni chiqaring (IP — 1-ustun).

<details><summary>Yechim</summary>

```bash
awk '{print $1}' access.log | sort | uniq -c | sort -rn | head -n 5
```

`uniq -c` faqat yonma-yon takrorlarni sanaydi, shuning uchun avval `sort`. Oxirgi `sort -rn` — son bo'yicha kamayish tartibida.
</details>

3. `/etc/passwd` dan faqat user nomlarini alifbo tartibida chiqaring.

<details><summary>Yechim</summary>

```bash
cut -d: -f1 /etc/passwd | sort
# yoki: awk -F: '{print $1}' /etc/passwd | sort
```
</details>

4. `/etc/nginx` ni sanali arxivga oling, ichini ochmasdan tekshiring va `/tmp/tekshir` ga oching.

<details><summary>Yechim</summary>

```bash
sudo tar -czf nginx-$(date +%F).tar.gz /etc/nginx
tar -tzf nginx-$(date +%F).tar.gz | head
mkdir -p /tmp/tekshir && tar -xzf nginx-$(date +%F).tar.gz -C /tmp/tekshir
```
</details>

5. Serverning holatini bir qarashda ko'ring: kernel versiyasi, ishlash vaqti, RAM, disk va eng katta 5 ta katalog `/var` ichida.

<details><summary>Yechim</summary>

```bash
uname -r && uptime
free -h && df -h /
sudo du -sh /var/* 2>/dev/null | sort -h | tail -n 5
```
</details>

6. `check.sh` skriptini har 5 daqiqada ishga tushiradigan cron vazifa qo'shing, natija `~/cron.log` ga yozilsin.

<details><summary>Yechim</summary>

```bash
crontab -e
# ochilgan faylga:
*/5 * * * * /home/deploy/check.sh >> /home/deploy/cron.log 2>&1
crontab -l     # tekshirish
```
</details>

## Recall

<details><summary>`awk '{print $1}'` nima qiladi?</summary>

Har qatorning 1-ustunini (bo'sh joy bo'yicha ajratilgan) chiqaradi. Boshqa ajratuvchi uchun `-F`: `awk -F: '{print $1}' /etc/passwd`.
</details>

<details><summary>Nega `uniq` dan oldin `sort` kerak?</summary>

`uniq` faqat yonma-yon turgan bir xil qatorlarni birlashtiradi. `sort` bir xillarini yonma-yon qo'yadi.
</details>

<details><summary>`sudo echo x > /etc/f` nega ishlamaydi va to'g'risi qanday?</summary>

`>` ni sudo emas, sizning shell'ingiz (oddiy user) ochadi. To'g'risi: `echo x | sudo tee /etc/f` (oxiriga qo'shish — `tee -a`).
</details>

<details><summary>`killall`, `pkill` va `pgrep` farqi?</summary>

`killall` — aniq nom bo'yicha signal. `pkill` — naqsh bo'yicha signal (`-f` butun buyruq qatori). `pgrep` — naqsh bo'yicha faqat PID'larni topadi, signal yubormaydi.
</details>

<details><summary>`find` va `locate` farqi?</summary>

`find` har safar diskni aylanadi — sekin, lekin har doim yangi. `locate` tayyor bazadan qidiradi — tez, lekin yangi fayl `updatedb` gacha bazada yo'q.
</details>

<details><summary>`which` va `type` farqi?</summary>

`which` `PATH` dagi faylni ko'rsatadi. `type` alias, builtin va funksiyalarni ham ko'radi: `type cd` → `cd is a shell builtin`.
</details>

<details><summary>`free -h` da qaysi ustun haqiqiy bo'sh RAM'ni ko'rsatadi?</summary>

`available`. `free` ustuni kichik bo'lishi normal — Linux bo'sh RAM'ni kesh uchun ishlatadi va kerak bo'lganda bo'shatadi.
</details>

<details><summary>`tar -czf` dagi harflar nimani bildiradi?</summary>

`c` — create (yaratish), `z` — gzip bilan siqish, `f` — undan keyin arxiv fayl nomi keladi. Ochish: `-xzf`, ro'yxat: `-tzf`.
</details>

<details><summary>`gzip access.log` dan keyin `access.log` nima bo'ladi?</summary>

O'chadi — o'rniga `access.log.gz` qoladi. Aslini saqlash uchun `gzip -k`.
</details>

<details><summary>`usermod -G docker ali` nega xavfli?</summary>

`-a` siz `-G` user'ni boshqa hamma qo'shimcha guruhlardan (masalan, `sudo`) chiqarib yuboradi. To'g'risi: `usermod -aG docker ali`.
</details>

<details><summary>`*/5 * * * *` cron'da qachon ishlaydi?</summary>

Har 5 daqiqada. Maydonlar: daqiqa, soat, oy kuni, oy, hafta kuni.
</details>

<details><summary>`rsync -av site/ server:/var/www/site/` va `rsync -av site server:/var/www/site/` farqi?</summary>

Oxirida `/` bo'lsa papkaning ichi ko'chadi; `/` siz papkaning o'zi ko'chadi va `/var/www/site/site/` hosil bo'ladi.
</details>

## Manbalar

- "Linux terminal: The 100 most used commands" (PDF qo'llanma, 2026) — 11 mavzu, har buyruq uchun sintaksis, opsiyalar va misollar.
- Notion draft: "grep va find bilan qidirish" — 12-bo'lim, Amaliy vazifa: 100 ta asosiy buyruq.
- [lab.42.uz: Linux asoslari](https://lab.42.uz/course/linux) — buyruqlarni lab muhitida sinash.
- Har buyruq uchun: `man buyruq`, `buyruq --help`.
