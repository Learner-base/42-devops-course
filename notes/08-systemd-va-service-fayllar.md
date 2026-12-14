---
tags:
  - linux
  - systemd
  - services
  - processes
---
# 08 · Systemd va service fayllar

> **Nega kerak:** serverdagi dastur SSH'dan chiqqanda, crash bo'lganda va reboot'dan keyin ham o'zi ishlab turishi kerak. Buni systemd ta'minlaydi — har bir backend deploy'ning oxirgi qadami.

## Tushunchalar

- Kernel yuklangach bitta bosh protsessni ishga tushiradi — Linux'da odatda **systemd**, PID = 1. Qolgan hamma protsess uning avlodi.
- systemd to'xtasa butun tizim to'xtaydi, uni o'chirishga urinmang. Uning sozlamasini yangilash uchun `daemon-reload` yetarli.
- **Daemon** — fonda, oynasiz doim ishlab turadigan dastur. Nomidagi `d` shundan: `systemd`, `sshd`, `dockerd`.
- **Unit** — systemd boshqaradigan obyekt. Servis uniti `NOM.service` fayli bilan yoziladi.
- systemd'da ro'yxatdan o'tgan dastur: SSH'dan chiqsangiz o'chmaydi, crash yoki `kill` bo'lsa qayta tiriladi, reboot'dan keyin o'zi yonadi.
- `nohup`/`&` yetmaydi: ular faqat terminal yopilishidan himoya qiladi, crash yoki reboot'dan keyin dasturni hech kim qayta yoqmaydi. Batafsil: **06 · Protsesslar va signallar**
- Analoglar: macOS — `launchd`, Windows — autostart.
- `systemctl` — systemd'ga buyruq berish (ctl = control, `kubectl` kabi). `journalctl` — systemd loglarini o'qish.
- `apt install nginx` kabi paketlar servisini systemd'ga o'zi ro'yxatdan o'tkazadi.

```txt
systemd (PID 1)
├── sshd
├── nginx
└── lab43.service  →  /home/developer/lab42 --addr=:8085
```

### Fayllar qayerda

| Yo'l | Nima |
| --- | --- |
| `/etc/systemd/system/NOM.service` | o'zingiz yozadigan servis fayllari (ustun turadi) |
| `/usr/lib/systemd/system/` | paket (apt) o'rnatgan servislar, masalan `nginx.service` — qo'lda tahrirlamang |
| `/etc/systemd/system/NOM.service.d/override.conf` | `systemctl edit` yozadigan qo'shimcha (override) fayl |
| `/etc/systemd/system/multi-user.target.wants/` | `enable` qilingan servislarga symlink'lar |

### Servis fayli (darsdagi lab43)

Servis nomi (`lab43`) dastur nomi (`lab42`) bilan bir xil bo'lishi shart emas. `ExecStart`'da haqiqiy dastur fayli turadi.

```txt
[Unit]
Description=bu servis lab42ni 8085 portda ishga tushiradi
After=network-online.target docker.socket firewalld.service containerd.service time-set.target
Wants=network-online.target containerd.service
Requires=docker.socket

[Service]
Type=simple
User=developer
Restart=always
RestartSec=1s

Environment=VAR1=salom
Environment=VAR2=salom2
StandardOutput=append:/var/log/lab43/access.log
StandardError=append:/var/log/lab43/error.log
WorkingDirectory=/home/developer/
ExecStart=/home/developer/lab42 --addr=:8085

[Install]
WantedBy=multi-user.target
```

lab42'ga Docker haqiqatan kerak. Dasturingizga kerak bo'lmasa, Docker'ga oid qiymatlarni (`docker.socket`, `containerd.service`) olib tashlang.

| Kalit | Bo'lim | Ma'nosi |
| --- | --- | --- |
| `Description` | Unit | o'zingiz uchun izoh |
| `After` | Unit | faqat tartib: shulardan **keyin** ishga tush. O'zi hech narsani yoqmaydi |
| `Wants` | Unit | birga ishga tushirishga harakat qil (bo'lmasa ham davom etadi) |
| `Requires` | Unit | majburiy: u ishga tushmasa, bizniki ham ishga tushmaydi |
| `Type=simple` | Service | `ExecStart` ochgan protsessning o'zi servis |
| `User` | Service | qaysi user nomidan ishlaydi (root emas) |
| `WorkingDirectory` | Service | dastur ishlaydigan papka |
| `ExecStart` | Service | eng muhim qator: dasturning **to'liq yo'li** va argumentlari |
| `Environment` | Service | muhit o'zgaruvchilari: har biri alohida qatorda yoki `Environment="A=1" "B=2"` |
| `EnvironmentFile` | Service | o'zgaruvchilarni alohida (.env kabi) fayldan o'qish |
| `Restart` / `RestartSec` | Service | qachon qayta ishga tushirish va oldin qancha kutish |
| `StandardOutput` / `StandardError` | Service | stdout/stderr qayerga yozilsin. Yozilmasa — journal'ga |
| `ExecReload` | Service | `systemctl reload` bajaradigan buyruq. Yo'q bo'lsa reload xato beradi |
| `WantedBy=multi-user.target` | Install | `enable` qilinganda odatiy yuklanish bosqichiga ulanadi |

| `Restart` qiymati | Qachon qayta ishga tushiradi |
| --- | --- |
| `no` (odatiy) | hech qachon |
| `on-failure` | faqat xato bilan tugaganda (nol bo'lmagan exit code, signal bilan o'ldirilganda — SIGTERM/SIGINT/SIGHUP dan tashqari, timeout) |
| `always` | har qanday to'xtashda. Faqat `systemctl stop` bundan mustasno |

- `RestartSec` nega kerak: tinimsiz yiqilib-tirilayotgan dastur, masalan, DB'ga so'rov yog'dirib uni ham qiynaydi. Kerak bo'lsa `RestartSec=10s`.
- `append:` — fayl oxiriga qo'shadi, restart'dan keyin eski loglar saqlanadi. `file:` — boshidan yozadi, eski yozuvlar ustidan yozilishi mumkin.
- Log papkasi (`/var/log/lab43/`) oldindan bo'lishi shart. Papka bo'lsa, faylni systemd o'zi yaratadi.

<details><summary>Asl namuna: darsdagi jprq.service</summary>

jprq — serverdagi dasturni internetdagi domen orqali ochib beradigan klient. Internet uzilsa ham doim ishlab turishi kerak, shuning uchun systemd yuritadi. lab43 shu fayldan nusxalangan.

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
</details>

### Buyruqlar mantig'i

| Juftlik | Farqi |
| --- | --- |
| `enable` vs `start` | `enable` — boot'da avtomatik ishga tushish ro'yxatiga qo'shadi (symlink yaratadi), hozir **yoqmaydi**. `start` — hozir ishga tushiradi (ishlab turgan bo'lsa, hech narsa qilmaydi) |
| `stop` vs `disable` | `stop` — hozir to'xtatadi, lekin enabled bo'lsa reboot'da qaytadi. `disable` — avtostartni o'chiradi, ishlab turganini **to'xtatmaydi** |
| `restart` vs `reload` | `restart` — to'xtatib qayta yoqadi (yangi binar/versiya uchun). `reload` — protsessni o'chirmay config'ni qayta o'qitadi (dastur qo'llab-quvvatlashi kerak, masalan nginx) |
| `daemon-reload` | systemd'ning o'zi servis fayllarini qayta o'qiydi. Ishlab turgan servisni qayta yoqmaydi — keyin `restart` kerak |

- `enable` aslida symlink yaratadi: `multi-user.target.wants/nginx.service → /usr/lib/systemd/system/nginx.service`. Symlink haqida: **01 · Linux falsafasi va fayl tizimi**. nginx'ning `sites-enabled` papkasi ham xuddi shu g'oya: **10 · Server va nginx**
- Ishlab turgan dastur xotiraga yuklangan: binar faylni almashtirsangiz ham eski versiya ishlayveradi — yangi versiya uchun `restart`.
- `systemctl edit NOM` override fayl ochadi va saqlagach systemd'ni o'zi qayta yuklaydi. Butun faylni tahrirlash: `systemctl edit --full NOM`.
- `sudo` sizning muhit o'zgaruvchilaringizni o'tkazmaydi: `export EDITOR=vim` dan keyin ham `sudo systemctl edit` nano ochishi mumkin. Yechim: `sudo SYSTEMD_EDITOR=vim systemctl edit NOM`. `export` haqida: **07 · Bash script va shell muhiti**

### status o'qish

```txt
● lab43.service - bu servis lab42ni 8085 portda ishga tushiradi
     Loaded: loaded (/etc/systemd/system/lab43.service; enabled)
     Active: active (running)
   Main PID: 2950167 (lab42)
```

- `Loaded:` — fayl qayerdan o'qildi va `enabled`/`disabled`.
- `Active:` — `active (running)` ishlayapti, `inactive (dead)` to'xtatilgan, `failed` yiqilgan.
- `status=209/STDOUT` — systemd stdout'ni ulay olmadi (ko'pincha log papkasi yo'q). Dastur yo'li emas!
- `Start request repeated too quickly` — servis qisqa vaqtda ko'p yiqildi, systemd urinishni to'xtatdi. Sababni `journalctl`'dan toping.

## Cheat-sheet

| Buyruq | Nima qiladi | Misol |
| --- | --- | --- |
| `systemctl status NOM` | holat, Main PID, oxirgi log qatorlari (`q` — chiqish) | `sudo systemctl status nginx` |
| `systemctl start / stop NOM` | hozir yoqish / to'xtatish | `sudo systemctl start lab43` |
| `systemctl restart NOM` | to'xtatib qayta yoqish | `sudo systemctl restart lab43` |
| `systemctl reload NOM` | config'ni uzilishsiz qayta o'qitish | `sudo systemctl reload nginx` |
| `systemctl enable / disable NOM` | boot'dagi avtostartni yoqish / o'chirish | `sudo systemctl enable lab43` |
| `systemctl enable --now NOM` | enable + start birdaniga | `sudo systemctl enable --now lab43` |
| `systemctl daemon-reload` | servis fayllarini qayta o'qitish | `sudo systemctl daemon-reload` |
| `systemctl is-active / is-enabled NOM` | bir so'zli javob (skriptlar uchun) | `systemctl is-enabled nginx` |
| `systemctl cat NOM` | systemd o'qigan faylni (override bilan) ko'rsatadi | `systemctl cat lab43` |
| `systemctl edit [--full] NOM` | override (yoki butun faylni) tahrirlash | `sudo systemctl edit lab43` |
| `systemctl show NOM -p KALIT` | systemd ko'rgan qiymat | `systemctl show lab43 -p Environment` |
| `systemd-analyze verify FAYL` | noma'lum kalit va xatolarni topadi | `sudo systemd-analyze verify /etc/systemd/system/lab43.service` |
| `journalctl -u NOM` | bitta servisning to'liq logi | `sudo journalctl -u lab43` |
| `journalctl -u NOM -f` | jonli kuzatish (`tail -f` kabi) | `sudo journalctl -u lab43 -f` |
| `journalctl -u NOM -n 50 --no-pager` | oxirgi 50 qator, pager'siz | `sudo journalctl -u lab43 -n 50 --no-pager` |
| `ps -p 1 -o pid,comm` | PID 1 kimligini ko'rish | `ps -p 1 -o pid,comm` |

## Best practices

- Yangi servis tartibi: fayl yoz → `daemon-reload` → `enable --now` → `status` → `journalctl -u`.
- Faylni o'zgartirdingizmi: `daemon-reload`, keyin `restart`. Faqat `daemon-reload` ishlab turgan protsessga tegmaydi.
- `/etc` ichidagi faylni boshidanoq `sudo vim` bilan oching. Unutgan bo'lsangiz: `:q!`, keyin `sudo !!` (avval oxirgi buyruq qaysiligini tekshiring). Vim: **05 · Vim va tmux**
- Servisni root emas, alohida `User=` bilan yuriting. `RestartSec` qo'ying (1–10s).
- Parol va token'larni `Environment=` ichiga yozmang — boshqa userlar ko'rib qolishi mumkin. `EnvironmentFile=` + cheklangan ruxsat (`chmod 600`): **04 · Permissions va chmod**
- Paket servisini (`/usr/lib/...`) tahrirlamang — `systemctl edit` bilan override qiling.
- Taxmin qilmang, logni o'qing: xato xabarini oxirigacha, barcha qatorlari bilan.

## Ko'p uchraydigan xatolar

- `systemctl deamon reload` — noto'g'ri. To'g'risi: `systemctl daemon-reload` (daemon, chiziqcha bilan).
- `Restart=onError` — bunday qiymat yo'q. "Faqat xatoda" uchun `Restart=on-failure`.
- Kalitdagi typo (`Envrioment=`) servisni to'xtatmaydi: systemd noma'lum kalitni logga ogohlantirish yozib, e'tiborsiz qoldiradi, o'zgaruvchi esa dasturga bormaydi. `systemd-analyze verify` va `systemctl show -p Environment` bilan tekshiring. `Environment=A=1:B=2` ham xato — `:` ajratuvchi emas.
- `enable` hozir yoqadi, `disable` to'xtatadi deb o'ylash. Ikkalasi faqat boot'dagi avtostartga tegishli.
- `Failed at step STDOUT ... No such file or directory` ni ko'rib dastur yo'lini qidirish. Haqiqiy sabab — `StandardOutput`'dagi log papkasi yo'q: `sudo mkdir /var/log/lab43`.

## Mashq

**1.** PID 1 kimligini toping va `ssh` hamda `nginx` (bo'lsa) servislarining holatini ko'ring: ishlayaptimi, enabled'mi?

<details><summary>Yechim</summary>

```bash
ps -p 1 -o pid,comm
systemctl status ssh          # boshqa distroda: sshd
systemctl is-active nginx
systemctl is-enabled nginx
```
</details>

**2.** Har soniyada sanani chiqaradigan `~/tick.sh` skript yozing va uni `tick.service` sifatida systemd'ga ulang: avtostart yoqilgan, xatoda qayta tirilsin. Loglarni jonli kuzating.

<details><summary>Yechim</summary>

```bash
cat > ~/tick.sh <<'EOF'
#!/usr/bin/env bash
while true; do date; sleep 1; done
EOF
chmod +x ~/tick.sh
sudo vim /etc/systemd/system/tick.service
```

```txt
[Unit]
Description=har soniyada sana yozadi

[Service]
Type=simple
User=SIZNING_USER
ExecStart=/home/SIZNING_USER/tick.sh
Restart=always
RestartSec=1s

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now tick
systemctl status tick
sudo journalctl -u tick -f      # StandardOutput yozilmagan — stdout journal'ga boradi
```
</details>

**3.** Avtomatik tiklanishni sinang: Main PID'ni toping, protsessni `kill -9` bilan o'ldiring va 1–2 soniyadan keyin PID'ni yana ko'ring.

<details><summary>Yechim</summary>

```bash
systemctl show tick -p MainPID
sudo kill -9 <PID>
sleep 2
systemctl show tick -p MainPID   # boshqa raqam: systemd yangi protsess ochdi
```

`Restart=always` (va `on-failure` ham) SIGKILL'dan keyin qayta yoqadi. Muhim serverda bu sinovni qilmang.
</details>

**4.** Skriptga `NAME` muhit o'zgaruvchisini bering (`echo "salom $NAME"; date`), o'zgarishni kuchga kiriting va systemd ko'rgan qiymatni tekshiring. Bonus: kalitni ataylab `Enviroment=` deb yozib, xatoni toping.

<details><summary>Yechim</summary>

```txt
[Service]
Environment=NAME=Ali
```

```bash
sudo systemctl daemon-reload
sudo systemctl restart tick
systemctl show tick -p Environment
sudo systemd-analyze verify /etc/systemd/system/tick.service   # typo bo'lsa: Unknown key name 'Enviroment'
```
</details>

**5.** `StandardOutput=append:/var/log/tick/out.log` qo'shing, papkani yaratmasdan restart qiling. Xatoni `status` va `journalctl`'da toping, keyin tuzating.

<details><summary>Yechim</summary>

```bash
sudo systemctl daemon-reload && sudo systemctl restart tick
systemctl status tick            # failed ... status=209/STDOUT
sudo journalctl -u tick -n 20    # Failed to set up standard output: No such file or directory
sudo mkdir /var/log/tick
sudo systemctl restart tick
tail -f /var/log/tick/out.log
```

`Start request repeated too quickly` chiqib start bo'lmasa: `sudo systemctl reset-failed tick`, keyin `restart`.
</details>

**6.** Tozalang: servisni to'xtating, avtostartni o'chiring, symlink yo'qolganini tekshiring, faylni o'chirib systemd'ga xabar bering.

<details><summary>Yechim</summary>

```bash
sudo systemctl disable --now tick
ls /etc/systemd/system/multi-user.target.wants/ | grep tick   # bo'sh
sudo rm /etc/systemd/system/tick.service
sudo systemctl daemon-reload
```
</details>

## Recall

<details><summary>PID 1 kim va u to'xtasa nima bo'ladi?</summary>

systemd — kernel ishga tushiradigan birinchi protsess, hammaning otasi. U to'xtasa butun tizim to'xtaydi.
</details>

<details><summary>Daemon nima, `sshd` dagi `d` nimani bildiradi?</summary>

Fonda, oynasiz doim ishlaydigan dastur. `d` = daemon.
</details>

<details><summary>O'z servis faylingiz qayerga yoziladi? Paket o'rnatgan servislar qayerda?</summary>

`/etc/systemd/system/NOM.service`. Paketniki — `/usr/lib/systemd/system/`.
</details>

<details><summary>`enable` va `start` farqi? `enable` aslida nima yaratadi?</summary>

`enable` — boot'da avtostart (hozir yoqmaydi), `multi-user.target.wants/` ichida symlink yaratadi. `start` — hozir ishga tushiradi.
</details>

<details><summary>`stop` va `disable` farqi?</summary>

`stop` — hozir to'xtatadi, enabled bo'lsa reboot'da qaytadi. `disable` — avtostartni o'chiradi, ishlab turganini to'xtatmaydi.
</details>

<details><summary>`reload` va `restart` farqi? `reload` har doim ishlaydimi?</summary>

`reload` — protsessni o'chirmay config'ni qayta o'qitadi (uzilish yo'q), `restart` — o'chirib yoqadi. Reload faqat dastur qo'llasa va `ExecReload` berilgan bo'lsa ishlaydi.
</details>

<details><summary>`daemon-reload` qachon kerak va u ishlab turgan servisni yangilaydimi?</summary>

Servis faylini yaratgan/o'zgartirgandan keyin. Yo'q — faqat systemd faylni qayta o'qiydi, yangi sozlama uchun keyin `restart`.
</details>

<details><summary>`Restart=no`, `on-failure`, `always` farqi? `Restart=onError` to'g'rimi?</summary>

`no` — hech qachon, `on-failure` — faqat xato bilan tugaganda, `always` — har qanday to'xtashda (`systemctl stop` dan tashqari). `onError` yo'q.
</details>

<details><summary>`RestartSec` nima uchun kerak?</summary>

Qayta yoqishdan oldin kutish — yiqilib-tirilish sikli DB va boshqa servislarni qiynamasligi uchun.
</details>

<details><summary>`After=` va `Requires=` farqi?</summary>

`After` — faqat tartib (keyin ishga tush), hech narsani yoqmaydi. `Requires` — majburiy bog'liqlik: u ishga tushmasa, bizniki ham tushmaydi.
</details>

<details><summary>Bitta servis logini jonli qanday kuzatasiz?</summary>

`journalctl -u NOM -f`
</details>

<details><summary>`status=209/STDOUT` ko'rsangiz birinchi nimani tekshirasiz?</summary>

`StandardOutput`/`StandardError`'dagi log papkasi mavjudligini.
</details>

## Manbalar

- Notion eski note: [Systemd: PID 1 va demonlar](arxiv-systemd-pid-1-va-demonlar.md) — systemctl jadvali, servis fayli, Restart
- Notion eski note: [Hafta 1](arxiv-hafta-1.md) — systemd asoslari, analoglar
- [42.uz](http://42.uz): [2.14 systemd: PID 1 va demonlar](https://42.uz/course/devops/protsesslar-bash-skript-va-systemd/systemd-pid-1-va-demonlar) — PID 1, daemon
- [42.uz](http://42.uz): [2.16 Servis fayli: joylashuv va kalitlar](https://42.uz/course/devops/protsesslar-bash-skript-va-systemd/servis-fayli-joylashuv-va-asosiy-kalitlar) — /etc/systemd/system, ExecStart
- [42.uz](http://42.uz): [2.17 systemctl: enable, start, restart, reload, daemon-reload](https://42.uz/course/devops/protsesslar-bash-skript-va-systemd/systemctl-enable-start-restart-reload-va-daemon-reload) — buyruqlar farqi
- [42.uz](http://42.uz): [2.20 Servis faylini yozish](https://42.uz/course/devops/protsesslar-bash-skript-va-systemd/servis-faylini-yozish-execstart-loglar-va-restart) — jprq namunasi, kalitlar, Restart
- [42.uz](http://42.uz): [2.21 Ishga tushirish va journalctl](https://42.uz/course/devops/protsesslar-bash-skript-va-systemd/servisni-ishga-tushirish-va-journalctl-bilan-xatoni-topish) — 209/STDOUT debug, sudo !!
- [42.uz](http://42.uz): [2.22 stop, disable va systemctl edit](https://42.uz/course/devops/protsesslar-bash-skript-va-systemd/stop-disable-va-systemctl-edit) — override, EDITOR
- [42.uz](http://42.uz): [2.23 Environment, daemon-reload, kill sinovi](https://42.uz/course/devops/protsesslar-bash-skript-va-systemd/environment-daemon-reload-va-qayta-tiklanishni-sinash) — Environment, verify
- [42.uz](http://42.uz): [2.24 Laboratoriya: status, reload, restart](https://42.uz/course/devops/protsesslar-bash-skript-va-systemd/laboratoriya-status-reload-va-restart) — status o'qish
- [42.uz](http://42.uz): [2.26 enable va simvolik link](https://42.uz/course/devops/protsesslar-bash-skript-va-systemd/enable-va-simvolik-link-sites-available-va-sites-enabled) — enable = symlink
- YouTube: [Hafta 1, 0:34:53 — systemd va daemonlar](https://www.youtube.com/watch?v=sHhTKILZo_w&t=2093s)
- YouTube: [Hafta 1, 0:36:30 — avtomatik tiklanish, reboot](https://www.youtube.com/watch?v=sHhTKILZo_w&t=2190s)
- YouTube: [Hafta 2, 2:22:57 — nohup yetmaydi, unit kerak](https://www.youtube.com/watch?v=35cfPugay84&t=8577s)
- YouTube: [Hafta 2, 2:23:17 — unit fayl yozish](https://www.youtube.com/watch?v=35cfPugay84&t=8597s)
- YouTube: [Hafta 2, 2:25:37 — enable vs start, status](https://www.youtube.com/watch?v=35cfPugay84&t=8737s)
- YouTube: [Hafta 2, 2:26:21 — journalctl -u, -f](https://www.youtube.com/watch?v=35cfPugay84&t=8781s)
- YouTube: [Hafta 2, 2:26:59 — kill bilan qayta tiklanish demo](https://www.youtube.com/watch?v=35cfPugay84&t=8819s)
