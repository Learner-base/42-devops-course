---
tags:
  - linux
  - processes
  - signals
---
# 06 · Protsesslar va signallar

> **Nega kerak:** dasturchi kod yozadi, DevOps esa o'sha dastur doim ishlab turishiga javob beradi. Ishga tushgan dastur — process: uni topish, kuzatish, signal yuborish va terminal yopilganda o'lib qolmasligini ta'minlash shu sahifada.

## Tushunchalar

- **Program** — diskdagi fayl (buyruqlar ketma-ketligi), o'zi hech narsa qilmaydi. **Process** — ishga tushgan program. Bitta programdan bir nechta process bo'lishi mumkin.
- Resurslar (CPU, xotira, fayl, port) faqat process'ga beriladi. Bitta thread bir vaqtda bitta CPU'da ishlaydi: bitta thread'li process (masalan, Node.js) ko'p CPU'li VM'da ham faqat bittasini band qiladi — qolganlari uchun bir nechta worker process kerak.
- **PID** — process raqami, uni OS beradi. Bir vaqtda ikkita bir xil PID bo'lmaydi, lekin tugagan process raqami keyin boshqasiga berilishi mumkin — `kill`dan oldin PID'ni qayta tekshir.
- **PPID** — ota (parent) process PID'i. Terminalda ishga tushgan dastur shell'ning bolasi. `$$` — joriy shell PID'i.
- **PID 1** — odatda systemd, hamma process'larning bosh otasi (batafsil: **08 · Systemd va service fayllar**). Lab konteynerida PID 1 = `sleep infinity` — unga tegma, konteyner o'chadi.
- **TTY** (teletype) — process ulangan terminal, masalan `pts/1`. `?` — boshqaruvchi terminali yo'q (daemon'lar).
- `ps` — bir lahzalik "surat" (ro'yxatda `ps`ning o'zi ham chiqadi), `top` — jonli kuzatish.
- ps'da chiziqchali va chiziqchasiz flag'lar farq qiladi: `-e` = hamma process, `e` = buyruq yonida muhit o'zgaruvchilari; `-f` = batafsil (PPID ustuni), `f` = ASCII forest (daraxt).
- `ps aux`: `a` — terminalga ulangan hamma (boshqa user'lar ham) process'lar, `u` — user-oriented format (USER, %CPU, %MEM), `x` — TTY'siz process'larni ham qo'shadi ("execute" emas).
- STAT ustuni: `R` ishlayapti, `S` uxlayapti, `T` to'xtatilgan (Ctrl+Z), `Z` zombie, `N` — nice qiymati oshirilgan (past ustuvorlik), `+` — terminalning foreground guruhida.

**Signal** — process'ga yuboriladigan xabar. `kill`ning asosiy vazifasi signal yuborish, faqat "o'ldirish" emas.

| Signal | Raqam | Qanday yuboriladi | Ma'nosi |
| --- | --- | --- | --- |
| SIGHUP | 1 | terminal/SSH yopilganda | "aloqa uzildi" — odatda dastur tugaydi |
| SIGINT | 2 | Ctrl+C, `kill -2` | interrupt; dastur o'zi qanday javob berishni hal qiladi |
| SIGKILL | 9 | `kill -9` | yadro darhol to'xtatadi; ushlab yoki e'tiborsiz qoldirib bo'lmaydi |
| SIGTERM | 15 | `kill` (default) | muloyim "to'xta": dastur fayllarni yopib, DB ulanishini uzib chiqadi |
| SIGTSTP | 20 | Ctrl+Z | pauza: process xotirada turadi, lekin ishlamaydi |
| SIGCONT | 18 | `fg`, `bg` | pauzadagi process'ni davom ettiradi |

- Signal bilan tugagan process'ning exit kodi = 128 + signal raqami: Ctrl+C → 130, `kill -9` → 137. `$?` va exit kodlar: **03 · Fayl mazmuni, pipe va redirection**.
- **Ctrl+D signal emas**: bo'sh qatorda bosilsa, terminal "kirish tugadi" (EOF) deydi. stdin'dan o'qiyotgan dastur (masalan, argumentsiz `grep 42`) ma'lumot tugaganini ko'rib, o'zi tugaydi. Faylda maxsus "EOF belgisi" saqlanmaydi — o'qishga narsa qolmaganini OS bildiradi.

**Foreground / background (job control)**

```txt
          Ctrl+Z               bg
[foreground] ─────► [stopped] ─────► [background]
      ▲                 │                 │
      └────── fg ───────┴─────── fg ──────┘

cmd &   →  darhol background'da ishga tushadi:  [1] 2916  (job raqami, PID)
```

- Background'dagi dasturga Ctrl+C yetmaydi: `fg` qilib Ctrl+C bos, yoki `kill %1` / `kill PID`.
- Job'lar (`jobs`, `%1`) faqat shu shell'ga tegishli. Background dastur ham xato xabarlarini (stderr) shu terminalga chiqaraveradi.
- Ko'p dasturlardagi `-d` (daemon/detached) — dasturning o'z flag'i, umumiy qoida emas. Umumiy usul — `&`.

**nice — CPU ustuvorligi**

- nice qiymati (niceness) −20 … 19, default 0. **Qiymat qancha katta bo'lsa, ustuvorlik shuncha PAST** — process boshqalarga "yo'l beradi". `nice -n 5 cmd` ustuvorlikni pasaytiradi.
- Manfiy qiymat (yuqori ustuvorlik) faqat root uchun. `top`dagi `NI` ustuni — nice qiymati, `PR` — yadro ustuvorligi.

**/proc va file descriptor**

- `/proc/PID/` — yadro ko'rsatadigan virtual papka (diskda yo'q): `status`, `environ`, `limits`, `fd`. Uni `rm` qilib process'ni to'xtatib bo'lmaydi; process tugasa, papka o'zi yo'qoladi. `/proc` Linux'da bor, macOS'da yo'q.
- **File descriptor (FD)** — process fayl ochganda OS qaytaradigan butun son; dastur faylga shu son orqali murojaat qiladi. Har process'ning o'z ro'yxati bor: 0 stdin, 1 stdout, 2 stderr, keyingilari 3, 4, … Bash skript faylini odatda 255-FD'da ushlab turadi.
- `lsof` (list open files) — qaysi process (PID) qaysi faylni qaysi FD bilan ochgan: `3w` = 3-FD, yozish uchun.
- Ochiq faylni `rm` qilsang, faqat nomi o'chadi; mazmuni process faylni yopguncha diskda qoladi (joy bo'shamaydi). Ishlab turgan dastur faylini o'chirsang ham dastur ishlayveradi — lekin restart bo'lganda topilmaydi.
- `environ`da parol/token bo'lishi mumkin — natijani hech kimga yuborma.

**Orphan, zombie, terminal yopilganda**

- **Orphan (yetim)** — ota process tugagan, o'zi hali ishlayapti. Egasiz qolmaydi: uni PID 1 (yoki shu vazifadagi boshqa process) asrab oladi.
- **Zombie** (STAT `Z`, `<defunct>`) — ishini tugatgan, lekin ota hali uning exit kodini qabul qilmagan. CPU/xotira deyarli olmaydi, faqat ro'yxatda yozuv. Uni `kill -9` ham "o'ldirmaydi" — u allaqachon o'lik; ota uni qabul qilganda (yoki ota tugaganda) yo'qoladi. Zombie ko'paysa — ota dasturda bug.
- Terminal yoki SSH yopilsa, shell SIGHUP oladi va o'z job'lariga uzatadi → ichida ishlagan dastur o'chadi.
- `disown` — shell job'ni o'z ro'yxatidan chiqaradi va unga SIGHUP yubormaydi ("sen endi mening qaramog'imda emassan"). Faqat job'larga ishlaydi — odatda avval `&` (yoki Ctrl+Z, `bg`) bilan fonga yuboriladi.
- `nohup cmd &` (no hang up) — dastur SIGHUP'ni e'tiborsiz qoldiradi; terminalga chiqishi kerak bo'lgan output `nohup.out` fayliga yoziladi.
- Ikkalasi ham dastur crash bo'lsa yoki server reboot bo'lsa qayta ishga tushirmaydi → buning uchun systemd: **08 · Systemd va service fayllar**.

## Cheat-sheet

| Buyruq | Nima qiladi | Misol |
| --- | --- | --- |
| `ps` | faqat shu terminal process'lari | `ps` |
| `ps aux` | hamma process, batafsil | `ps aux \| grep nginx` |
| `ps -ef` | hamma process, PPID ustuni bilan | `ps -ef` |
| `ps auxf` | process daraxti (f = forest) | `ps auxf` |
| `ps -o … -p` | tanlangan ustunlar, aniq PID'lar uchun | `ps -o pid,ppid,stat,ni,cmd -p $$` |
| `ps --ppid N` | otasi N bo'lgan process'lar (N'ning **bolalari**) | `ps --ppid 3528` |
| `ps --help all` | barcha flag'lar; `less` ichida `/ppid` bilan qidir | `ps --help all \| less` |
| `top` | jonli kuzatish; `NI` = nice; chiqish `q` | `top` |
| `kill PID` | SIGTERM — muloyim to'xtatish | `kill 2916` |
| `kill -9 PID` | SIGKILL — majburiy, oxirgi chora | `kill -9 2916` |
| `kill -2 PID` | SIGINT (boshqa terminaldan "Ctrl+C") | `kill -INT 45` yoki `kill -s INT 45` |
| `kill -l` | signallar ro'yxati | `kill -l` |
| `cmd &` | background'da ishga tushirish | `sleep 42 &` |
| Ctrl+C / Ctrl+Z / Ctrl+D | SIGINT / pauza (SIGTSTP) / EOF | — |
| `jobs` | shu shell job'lari; `-l` PID bilan | `jobs -l` |
| `bg` / `fg` | pauzadagini fonda davom ettir / oldinga chiqar | `fg %1` |
| `kill %N` | N-job'ga signal | `kill %1` |
| `nice -n N cmd` | past ustuvorlik bilan ishga tushirish | `nice -n 10 tar czf b.tgz /data` |
| `renice` | ishlab turgan process nice qiymatini o'zgartirish | `renice -n 10 -p 2916` |
| `lsof` | ochiq fayllar va ularni ochgan process'lar | `lsof \| grep lab42.txt` |
| `ls -l /proc/PID/fd` | process FD'lari qayerga ulangan | `ls -l /proc/$$/fd` |
| `/proc/PID/environ` | process muhit o'zgaruvchilari | `cat /proc/PID/environ \| tr '\0' '\n'` |
| `disown` | job'ni shell'dan ajratish | `python3 server.py &` keyin `disown` |
| `nohup cmd &` | SIGHUP'ga chidamli ishga tushirish | `nohup python3 bot.py &` |
| `watch -n 1 cmd` | buyruqni har soniyada qayta bajarish | `watch -n 1 date` |

## Best practices

- Avval `kill` (SIGTERM) — dasturga toza yopilish imkonini ber; bir oz kutib, javob bermasa `kill -9`.
- Signal yuborishdan oldin `ps`da PID, COMMAND va STAT'ni o'qi. PID 1'ga tegma.
- `ps aux | grep X` natijasida `grep X` qatorining o'zi ham chiqadi — uni haqiqiy process deb o'ylama.
- Og'ir fon ishlarni (backup, arxivlash) `nice -n 10…19` bilan yurgiz — server javob berishda davom etadi.
- Disk o'sib ketyaptimi? Faylni darhol `rm` qilma: `lsof` bilan uni yozayotgan process'ni top va o'shani tuzat/to'xtat.
- Flag'ni yodlama — `ps --help all | less`, `kill --help`, `man` dan top.
- Serverda doimiy ishlashi kerak bo'lgan dastur uchun `nohup`/`disown` emas, systemd ishlat (08). Qo'lda tez sinov uchun tmux ham bor (**05 · Vim va tmux**).

## Ko'p uchraydigan xatolar

- "`nice` yuqori priority beradi" — teskari: musbat nice qiymati ustuvorlikni **pasaytiradi**.
- `ps --ppid N` N'ning otasini ko'rsatadi deb o'ylash — u N'ning **bolalarini** ko'rsatadi. N'ning otasi: `ps -o ppid= -p N`. `-ppid` (bitta chiziqcha) esa sintaksis xatosi.
- `ps -f`/`ps f` va `ps -e`/`ps e` ni bir xil deb o'ylash; `ps x` ni "execute" deb tushunish (aslida TTY'siz process'lar).
- Zombie'ni `kill -9` bilan o'chirishga urinish — muammo ota process'da.
- Ctrl+Z dasturni to'xtatadi deb o'ylash — u faqat pauza qiladi, process xotirada qoladi (`jobs`da `Stopped`).

## Mashq

1. `sleep 300 &` ishga tushir. Uning PID, PPID, STAT va CMD'sini bitta qatorda chiqar. PPID kimga tegishli?

   <details><summary>Yechim</summary>

   ```bash
   sleep 300 &
   ps -o pid,ppid,stat,cmd -p $!      # $! = oxirgi fon process PID'i
   ps -o pid,cmd -p $$                # PPID = joriy shell (bash)
   ```
   </details>

2. `sleep 60` ni foreground'da ishga tushir, pauza qil, fonda davom ettir, keyin yana oldinga chiqarib Ctrl+C bilan to'xtat.

   <details><summary>Yechim</summary>

   ```bash
   sleep 60
   # Ctrl+Z   -> [1]+ Stopped  sleep 60
   jobs -l
   bg         # [1]+ sleep 60 &
   fg %1      # yana terminalni egallaydi
   # Ctrl+C
   echo $?    # 130 = 128 + 2 (SIGINT)
   ```
   </details>

3. 1-terminalda `watch -n 1 date`. 2-terminaldan uni xuddi Ctrl+C bosilgandek to'xtat.

   <details><summary>Yechim</summary>

   ```bash
   ps aux | grep 'watch -n 1 date'   # PID'ni top
   kill -2 PID                      # yoki kill -INT PID / kill -s INT PID
   ```
   </details>

4. `sleep 300` ni nice 10 bilan fonda ishga tushir va nice qiymati haqiqatan 10 ekanini ikki xil usulda tekshir.

   <details><summary>Yechim</summary>

   ```bash
   nice -n 10 sleep 300 &
   ps -o pid,ni,stat,cmd -p $!   # NI=10, STAT'da N
   top                           # NI ustuni; chiqish: q
   ```
   </details>

5. `sleep 300 > /tmp/out.txt &` ishga tushir. `/proc` va `lsof` orqali uning 1-FD'si qaysi faylga ulanganini ko'rsat. Keyin process'ni muloyim to'xtat.

   <details><summary>Yechim</summary>

   ```bash
   sleep 300 > /tmp/out.txt &
   ls -l /proc/$!/fd          # 1 -> /tmp/out.txt
   lsof /tmp/out.txt          # FD ustunida 1w
   kill $!                    # SIGTERM
   ```
   </details>

6. `nohup sleep 600 &` ishga tushir, terminalni (yoki SSH'ni) yop. Yangi terminalda process tirikligini va endi uning otasi kimligini tekshir.

   <details><summary>Yechim</summary>

   ```bash
   nohup sleep 600 &
   exit
   # yangi terminal:
   ps -o pid,ppid,cmd -C sleep    # PPID endi 1 (yoki boshqa "asrab oluvchi" process)
   ```
   </details>

## Recall

<details><summary>Program va process farqi nima?</summary>

Program — diskdagi fayl. Process — uning ishga tushgan nusxasi (PID, xotira, ochiq fayllar bilan). Bitta programdan bir nechta process bo'lishi mumkin.
</details>

<details><summary>`kill PID` va `kill -9 PID` farqi?</summary>

`kill` — SIGTERM (15): dastur toza yopilib chiqishi mumkin, uni ushlab qolishi ham mumkin. `kill -9` — SIGKILL: yadro darhol to'xtatadi, fayllar toza yopilmaydi.
</details>

<details><summary>Ctrl+C, Ctrl+Z, Ctrl+D nima yuboradi?</summary>

Ctrl+C — SIGINT (2). Ctrl+Z — SIGTSTP (pauza). Ctrl+D — signal emas, EOF: "kirish tugadi".
</details>

<details><summary>Ctrl+C bilan to'xtatilgan dasturdan keyin `echo $?` nima chiqaradi va nega?</summary>

130 = 128 + 2 (SIGINT raqami).
</details>

<details><summary>`nice -n 10 cmd` ustuvorlikni oshiradimi yoki pasaytiradimi?</summary>

Pasaytiradi. Nice katta = ustuvorlik past. Manfiy nice (yuqori ustuvorlik) faqat root uchun.
</details>

<details><summary>`ps aux`dagi `a`, `u`, `x` nima?</summary>

`a` — terminalga ulangan hamma user process'lari, `u` — user-oriented batafsil format, `x` — TTY'siz process'larni ham qo'shadi.
</details>

<details><summary>`ps -f` va `ps f` farqi?</summary>

`-f` — batafsil ro'yxat (PPID ustuni bilan). `f` — ASCII forest, process daraxtini chizadi.
</details>

<details><summary>Fondagi job'ni qanday to'xtatasan (terminalni yopmasdan)?</summary>

`fg` qilib Ctrl+C, yoki `kill %1`, yoki boshqa terminaldan `kill PID`.
</details>

<details><summary>0, 1, 2 file descriptor'lar nima? Qayerda ko'rinadi?</summary>

0 stdin, 1 stdout, 2 stderr. `ls -l /proc/PID/fd` yoki `lsof -p PID`.
</details>

<details><summary>Zombie va orphan farqi?</summary>

Orphan — ota tugagan, o'zi ishlayapti (PID 1 asrab oladi). Zombie — o'zi tugagan, ota exit kodini hali qabul qilmagan (`Z`, `<defunct>`).
</details>

<details><summary>`nohup` va `disown` farqi? Nima uchun ikkalasi ham serverda yetarli emas?</summary>

`nohup` dasturni SIGHUP'ga chidamli qilib ishga tushiradi (output `nohup.out`ga). `disown` allaqachon fonda ishlayotgan job'ni shell ro'yxatidan chiqaradi. Ikkalasi ham crash yoki reboot'dan keyin qayta ishga tushirmaydi — systemd kerak.
</details>

<details><summary>Disk to'lyapti, bitta log fayl o'syapti. Birinchi qadam?</summary>

`lsof | grep fayl` (yoki `lsof fayl`) bilan uni yozayotgan process'ni topish. Faylni shunchaki `rm` qilish joyni bo'shatmaydi — process uni ochib turibdi.
</details>

## Manbalar

- Notion eski note — [Hafta 1](arxiv-hafta-1.md): program vs process, ps aux, kill, `&`.
- Notion eski note — [Protsesslar, bash script va systemd](arxiv-protsesslar-bash-script-va-systemd.md): ps flag'lari, jobs, nice, lsof, FD (xatolar tuzatildi).
- Notion eski note — [Systemd: PID 1 va demonlar](arxiv-systemd-pid-1-va-demonlar.md): orphan, zombie, nohup, disown.
- [42.uz](http://42.uz) — [ps, TTY va process daraxti](https://42.uz/course/devops/protsesslar-bash-skript-va-systemd/ps-tty-va-protsesslar-daraxti): ps flag'lari, TTY, forest.
- [42.uz](http://42.uz) — [Fon rejimi: Ctrl+Z, bg, fg, jobs](https://42.uz/course/devops/protsesslar-bash-skript-va-systemd/fon-rejimi-ctrlz-bg-fg-va-jobs): job control.
- [42.uz](http://42.uz) — [nice, top, EOF va exit kodlar](https://42.uz/course/devops/protsesslar-bash-skript-va-systemd/nice-top-eof-va-exit-kodlar): nice, NI, Ctrl+D, 130.
- [42.uz](http://42.uz) — [lsof, /proc va FD](https://42.uz/course/devops/protsesslar-bash-skript-va-systemd/lsof-proc-va-fayl-deskriptorlar): lsof, environ, FD.
- [42.uz](http://42.uz) — [Boshqa terminaldan SIGINT](https://42.uz/course/devops/protsesslar-bash-skript-va-systemd/boshqa-terminaldan-sigint-yuborish): kill -l, kill -2.
- [42.uz](http://42.uz) — [Fondagi skriptni to'xtatish: /proc, kill, kill -9](https://42.uz/course/devops/protsesslar-bash-skript-va-systemd/fondagi-skriptni-toxtatish-proc-kill-va-kill-9): kill %1, zombie.
- [42.uz](http://42.uz) — [/proc/PID/fd](https://42.uz/course/devops/protsesslar-bash-skript-va-systemd/procpidfd-ishlab-turgan-skript-ichiga-qarash): FD 255, o'chirilgan fayl.
- [42.uz](http://42.uz) — [PID, PPID va FD](https://42.uz/course/devops/protsesslar-bash-skript-va-systemd/pid-ppid-va-fayl-deskriptorlar): --ppid, ps -o, PID qayta ishlatilishi.
- [42.uz](http://42.uz) — [Terminal yopilganda: disown, nohup, yetim va zombi](https://42.uz/course/devops/protsesslar-bash-skript-va-systemd/terminal-yopilganda-disown-nohup-yetim-va-zombi-protsesslar): SIGHUP, disown, nohup.
- [wiki.42.uz](http://wiki.42.uz) — [Exec](https://wiki.42.uz/Exec.md): exec, fork + exec, bash'dagi `exec`.
- YouTube Hafta 1 — [program vs process](https://www.youtube.com/watch?v=sHhTKILZo_w&t=1472s), [kill = signal](https://www.youtube.com/watch?v=sHhTKILZo_w&t=1610s), [SIGKILL](https://www.youtube.com/watch?v=sHhTKILZo_w&t=1663s), [SIGTERM](https://www.youtube.com/watch?v=sHhTKILZo_w&t=1679s), [sleep, Ctrl+Z, fg, jobs demo](https://www.youtube.com/watch?v=sHhTKILZo_w&t=6238s).
- YouTube Hafta 2 — [ota o'chsa bola ham o'chadi](https://www.youtube.com/watch?v=35cfPugay84&t=8452s), [nohup](https://www.youtube.com/watch?v=35cfPugay84&t=8499s), [nohup yetarli emas, systemd kerak](https://www.youtube.com/watch?v=35cfPugay84&t=8527s).
