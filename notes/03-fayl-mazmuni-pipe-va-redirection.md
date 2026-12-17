---
tags:
  - linux
  - pipes
  - redirection
  - text-processing
---
# 03 · Fayl mazmuni, pipe va redirection

> **Nega kerak:** serverdagi deyarli hamma narsa matn — config, log, dastur chiqishi. Logni tez o'qish, filtrlash, sanash va xatolarni ajratish — DevOps'ning kundalik ishi.

## Tushunchalar

- Har bir process'da 3 ta standart oqim (file descriptor) bor: **0 = stdin**, **1 = stdout**, **2 = stderr**.

```txt
stdin (0) ──► dastur ──► stdout (1)  → ekran / fayl / pipe
                 │
                 └─────► stderr (2)  → ekran (alohida yo'naltiriladi)
```

- **Pipe `|`** — chapdagi buyruqning **stdout**'ini o'ngdagining stdin'iga beradi. Ma'lumot oraliq faylga yozilmaydi, RAM'dagi bufer orqali o'tadi. stderr pipe'dan o'tmaydi — ekranga chiqaveradi.
- **Redirection** — oqimni ekran o'rniga faylga yuborish: `>` ustidan yozadi (eski mazmun o'chadi), `>>` oxiriga qo'shadi (append), `2>` faqat stderr, `2>&1` stderr'ni stdout ketayotgan joyga yuboradi.
- `2>` **birga** yoziladi: `2 > f` da `2` oddiy argumentga aylanadi. `>` dan keyingi bo'sh joy muhim emas.
- **`/dev/null`** — "qora tuynuk" maxsus fayl: unga yozilgan hamma narsa yo'qoladi. `/dev` = **device**, developer emas.
- Ko'p dasturlar (cat, grep, tac, wc) fayl berilmasa **stdin'dan o'qiydi**. Kiritishni tugatish: bo'sh qatorda **Ctrl+D** (EOF — "ma'lumot tugadi"). Faylda maxsus EOF belgisi saqlanmaydi — o'qishga narsa qolmaganini OS bildiradi.
- **Exit code** — har buyruq tugaganda 0–255 oralig'ida son qaytaradi: `0` = muvaffaqiyat, `>0` = xato. Oxirgisini `echo $?` ko'rsatadi.

| Exit code | Ma'nosi |
| --- | --- |
| 0 | muvaffaqiyat (grep: moslik topildi) |
| 1 | umumiy xato (grep: hech narsa topilmadi) |
| 126 | buyruq topildi, lekin bajarib bo'lmaydi (x ruxsat yo'q) |
| 127 | command not found |
| 130 | Ctrl+C bilan uzildi (128 + SIGINT 2) |

- 126 va 130 kodlari ortidagi mavzular: ruxsatlar — **04 · Permissions va chmod**, signallar — **06 · Protsesslar va signallar**. Skriptlarda `$?` va `set -e` — **07 · Bash script va shell muhiti**.
- **Zanjir:** `a ; b` — a qanday tugashidan qat'i nazar b ishlaydi. `a && b` — faqat a muvaffaqiyatli (0) bo'lsa. `a || b` — faqat a xato bo'lsa.
- **Fayl ko'rish vositalari:** `cat` (concatenate — fayllarni ulab chiqaradi, kichik fayl uchun), `tac` (teskari tartib), `head`/`tail` (boshi/oxiri, default 10 qator), `tail -f` (jonli kuzatish), `less` (varaqlash, faylni bo'lak-bo'lak o'qiydi), `wc` (qator/so'z/bayt sanash), `grep` (g/re/p — namunaga mos **butun qatorni** chiqaradi, filtr).
- `head`, `tail`, `less`, `grep` faylni oqim sifatida o'qiydi — 50 GB logda ham ishlaydi. `cat` katta faylni terminalga to'kib yuboradi.

**grep va find bilan qidirish**

- `grep` — fayl **ichidan** naqsh bo'yicha qator qidiradi. `find` — fayl tizimidan **fayllarni** mezonlar bo'yicha (nom, tur, hajm, vaqt) qidiradi.
- Asosiy regex belgilari (`grep`):

| Belgi | Ma'nosi | Misol |
| --- | --- | --- |
| `.` | istalgan bitta belgi | `h.t` → `hat`, `hot` |
| `*` | oldingi belgi 0 yoki ko'p marta | `ab*c` → `ac`, `abc`, `abbc` |
| `^` / `$` | qator boshi / qator oxiri | `^ERROR`, `\.conf$` |
| `[...]` / `[^...]` | to'plamdagi / to'plamda bo'lmagan bitta belgi | `[0-9]`, `[^ ]` |
| `\` | escape: maxsus belgini oddiyga aylantiradi | `\.` — haqiqiy nuqta |

- Kengaytirilgan regex (`grep -E`): `+` (1 yoki ko'p marta), `?` (0 yoki 1 marta), `|` (yoki), `(...)` (guruhlash), `{n,m}` (n dan m martagacha).
- `grep` naqshini doim bitta qo'shtirnoqqa (`'...'`) oling — shell `*`, `$` va bo'sh joylarni talqin qilmasin.
- `find` mezonlari: `-name "*.log"` / `-iname` (qo'shtirnoq majburiy — shell oldindan kengaytirmasin), `-type f`/`d`/`l` (fayl, katalog, symlink), `-size +100M` / `-size -1k`, `-mtime +7` (7 kundan eski) / `-mmin -30` (oxirgi 30 daqiqada), `-user`, `-perm`, `-maxdepth N`, `-xdev` (boshqa disk va virtual tizimlarga o'tmaslik), `-o` (yoki), `!` (emas).
- Topilgan fayllarga buyruq qo'llash: pipe `stdin` uzatadi, `chmod` yoki `rm` esa fayl yo'llarini **argument** sifatida kutadi. Shuning uchun:
  - `-exec cmd {} +` — `{}` topilgan fayl yo'li o'rniga qo'yiladigan to'ldiruvchi (placeholder), `+` barcha mos fayllarni bitta buyruqqa argument qilib yig'adi; `\;` har fayl uchun alohida ishga tushiradi.
  - `xargs` — `stdin`'dan kelgan yo'llarni o'qib, keyingi buyruqqa argument qilib beradi. Nomida bo'sh joy bo'lsa: `find ... -print0 | xargs -0 cmd`.
  - `-delete` — topilganlarni o'chiradi; doim barcha filtrlardan keyin, oxirida yoziladi.

## Cheat-sheet

| Buyruq | Nima qiladi | Misol |
| --- | --- | --- |
| `cat f1 f2` | fayllarni ketma-ket chiqaradi / birlashtiradi | `cat qism1.txt qism2.txt > hammasi.txt` |
| `cat -A f` | yashirin belgilarni ko'rsatadi (CRLF `^M$`) | `cat -A skript.sh` |
| `tac f` | qatorlarni oxiridan boshiga (saralamaydi) | `tac date.txt` |
| `head -n N` | birinchi N qator (default 10) | `head -n 5 access.log` |
| `tail -n N` | oxirgi N qator | `tail -n 3 access.log` |
| `tail -f` / `tail -F` | jonli kuzatish; `-F` log rotatsiyadan keyin yangi faylga o'tadi | `tail -F /var/log/nginx/error.log` |
| `sed -n 'A,Bp' f` | A–B qatorlar oralig'i | `sed -n '100,110p' access.log` |
| `less f` | varaqlash: Space/b, g/G, `/so'z` (pastga) / `?so'z` (tepaga), n/N, F, q; `-S` — uzun qatorlarni o'ramaydi | `less -S access.log` |
| `wc -l` / `-w` / `-c` | qatorlar / so'zlar / baytlar soni | `wc -l access.log` |
| `grep PATTERN f` | mos qatorlar (avval pattern, keyin fayl) | `grep "10.0.4.12" access.log` |
| `grep -v` | mos **kelmaydigan** qatorlar (invert) | `grep -v healthz access.log` |
| `grep -i` / `-n` / `-c` | katta-kichik harfsiz / qator raqami bilan / sonini | `grep -in error app.log` |
| `grep -r PATTERN dir` | papka ichidagi fayllardan rekursiv qidirish | `grep -rn "5432" /etc 2>/dev/null` |
| `grep -l` | faqat moslik topilgan fayl nomlari | `grep -rl TODO ~/src` |
| `grep -w` | faqat butun so'z bo'yicha | `grep -w root /etc/passwd` |
| `grep -E` | kengaytirilgan regex (`\|`, `+`, `?`, `()`, `{n,m}`) | `grep -E ' (404\|500) ' access.log \| wc -l` |
| `grep -F` | naqsh regex emas, oddiy matn | `grep -F '1.2.3.4' access.log` |
| `grep -A/-B/-C N` | moslikdan keyin / oldin / atrofida N qator | `grep -C 3 ERROR app.log` |
| `find -size` / `-mtime` | hajm / o'zgartirilgan vaqt bo'yicha | `find /var/log -size +100M -mtime +7` |
| `find -exec cmd {} +` | topilganlarni buyruqqa argument qilib berish | `find ~/src -type f -exec grep -l "TODO" {} + > ~/todo.txt` |
| `find -print0 \| xargs -0` | bo'sh joyli nomlar bilan xavfsiz | `find . -name "*.tmp" -print0 \| xargs -0 rm` |
| `find -delete` | topilganlarni o'chirish (oxirida yoziladi) | `find /tmp -name "*.tmp" -mtime +7 -delete` |
| `a \| b` | a stdout → b stdin | `grep GET access.log \| wc -l` |
| `>` / `>>` | stdout faylga: ustidan / oxiriga | `date >> log.txt` |
| `2>` | stderr faylga | `cmd > out.txt 2> err.txt` |
| `2>/dev/null` | xatolarni tashlab yuborish | `find / -name "*.conf" 2>/dev/null` |
| `> f 2>&1` | ikkala oqim bitta faylga (bash'da `&> f` ham) | `./deploy.sh > deploy.log 2>&1` |
| `2>&1 \|` | stderr'ni ham pipe'ga | `make 2>&1 \| less` |
| `echo $?` | oxirgi buyruqning exit code'i | `grep x f; echo $?` |
| `;` `&&` `\|\|` | ketma-ket / muvaffaqiyatda / xatoda | `sudo apt update && sudo apt upgrade` |
| `history` / Ctrl+R | buyruqlar tarixi / tarixdan teskari qidiruv | `history \| grep ssh` |
| `file f` | fayl turini aniqlash (matnmi, binarmi) | `file /usr/bin/ls` |

## Best practices

- Katta faylni ochishdan oldin hajmini tekshiring (`ls -lh`, `wc -l`); gigabaytlik logga `tail`, `grep`, `less` — `cat` yoki muharrir emas.
- Loglarni kuzatishda `tail -F` ishlating: rotatsiyadan keyin ham yangi faylni kuzataveradi.
- Siqilgan loglar (`access.log.2.gz`) uchun `zcat`, `zless`, `zgrep` — ochmasdan o'qiydi.
- `>` dan oldin bir to'xtang: mavjud fayl mazmuni bir zumda o'chadi. Qo'shish kerak bo'lsa `>>`.
- Shovqinli xatolarni (`Permission denied`) `2>/dev/null` ga yuboring, lekin debug paytida stderr'ni yashirmang — sabab aynan o'sha yerda.
- Bog'liq qadamlarni `&&` bilan ulang: oldingi qadam yiqilsa, keyingisi bajarilmaydi.
- Root'ga tegishli logni o'qish uchun butun shell'ni root qilmang: `sudo less /var/log/...`.

## Ko'p uchraydigan xatolar

- `2 > file` (bo'sh joy bilan) — xato baribir ekranga chiqadi. To'g'ri: `2> file`.
- `cmd 2>&1 > f` — tartib muhim: stderr hali ekranga ulangan paytda nusxalanadi, faylga faqat stdout tushadi. To'g'ri: `cmd > f 2>&1`.
- `grep access.log GET` — tartib teskari: grep `GET` ni fayl deb qidiradi (No such file or directory).
- Qatorlarni teskari chiqarish uchun `grep -v` (bu invert-filtr) yoki `sort -r` (bu saralash) emas — `tac`.
- Binar faylni `cat` qilish terminalni buzadi (`reset` tiklaydi). Avval `file` bilan tekshiring.

## Mashq

Lab'dagi `access.log` va `notes.txt` bilan ishlang.

**1.** `head` default nechta qator chiqarishini pipe orqali tekshiring.

<details><summary>Yechim</summary>

```bash
head access.log | wc -l   # 10
```
</details>

**2.** access.log'dagi GET so'rovlari va 404 javoblari sonini toping.

<details><summary>Yechim</summary>

```bash
grep GET access.log | wc -l    # 42.uz darsidagi faylda 199
grep -c " 404" access.log      # yoki: grep 404 access.log | wc -l
```
</details>

**3.** access.log'ning 100–110-qatorlarini (ikkalasi ham kiradi, 11 qator) `~/oraliq.txt` ga ajratib oling.

<details><summary>Yechim</summary>

```bash
sed -n '100,110p' ~/access.log > ~/oraliq.txt && wc -l ~/oraliq.txt
# yoki: head -n 110 ~/access.log | tail -n 11 > ~/oraliq.txt
```
</details>

**4.** `ls /etc/hostname /mavjud-emas` natijasini `output.txt` ga, xatosini `error.txt` ga yozing. Keyin ikkalasini bitta `all.txt` ga.

<details><summary>Yechim</summary>

```bash
ls /etc/hostname /mavjud-emas > output.txt 2> error.txt
ls /etc/hostname /mavjud-emas > all.txt 2>&1
```
</details>

**5.** `/etc` ichidagi barcha `.conf` fayllar sonini toping, `Permission denied` xatolari ekranda chiqmasin.

<details><summary>Yechim</summary>

```bash
find /etc -name "*.conf" 2>/dev/null | wc -l
```

stderr pipe'dan o'tmaydi, shuning uchun uni alohida `/dev/null` ga yuboramiz.
</details>

**6.** `grep 42` ni fayl bermasdan ishga tushiring, bir necha qator yozing. Bir marta Ctrl+D, bir marta Ctrl+C bilan tugatib, `$?` ni solishtiring. Keyin `mkdir -p demo && cd demo || echo "xato"` ni tushuntiring.

<details><summary>Yechim</summary>

Ctrl+D (EOF) → `echo $?` = `0`. Ctrl+C → `130` (128 + SIGINT 2). Mos qator yo'q bo'lsa grep `1` qaytaradi.

`mkdir` muvaffaqiyatli bo'lsa `cd` ishlaydi; zanjirning birorta qismi xato bersa `echo "xato"` ishlaydi.
</details>

## Recall

<details><summary>stdin, stdout, stderr qaysi raqamlar?</summary>

0, 1, 2.
</details>

<details><summary>`>` va `>>` farqi?</summary>

`>` faylni tozalab ustidan yozadi, `>>` oxiriga qo'shadi.
</details>

<details><summary>`2>&1` nima qiladi? `cmd > f 2>&1` bilan `cmd 2>&1 > f` farqi?</summary>

stderr'ni stdout hozir ketayotgan joyga yo'naltiradi. Birinchisida ikkala oqim faylga, ikkinchisida stderr ekranda qoladi.
</details>

<details><summary>Nega `cmd 2 > /dev/null` xatoni yashirmaydi?</summary>

`2` va `>` orasida bo'sh joy: `2` argumentga aylanadi, `>` esa stdout'ni yo'naltiradi.
</details>

<details><summary>Pipe stderr'ni uzatadimi?</summary>

Yo'q, faqat stdout. stderr'ni ham uzatish: `cmd 2>&1 | ...`.
</details>

<details><summary>`;`, `&&`, `||` farqi?</summary>

`;` — doim keyingisi; `&&` — faqat oldingi 0 bilan tugasa; `||` — faqat oldingi xato bersa.
</details>

<details><summary>Exit code 0, 1, 127, 130 nimani bildiradi?</summary>

0 — muvaffaqiyat; 1 — umumiy xato (grep: topilmadi); 127 — command not found; 130 — Ctrl+C (128+2).
</details>

<details><summary>grep'ni Ctrl+C'siz qanday toza tugatasiz?</summary>

Bo'sh qatorda Ctrl+D — EOF yuboradi. Exit code: moslik bo'lgan bo'lsa 0, bo'lmasa 1.
</details>

<details><summary>Qatorlarni teskari tartibda chiqarish uchun nima? Nega `sort -r` emas?</summary>

`tac`. `sort -r` saralaydi — tartib alifbo bo'yicha o'zgaradi, faqat ag'darilmaydi.
</details>

<details><summary>`tail -f` va `tail -F` farqi?</summary>

`-f` fayl deskriptorini kuzatadi (rotatsiyadan keyin eski faylda qoladi), `-F` fayl nomini kuzatadi va yangi faylga o'tadi.
</details>

<details><summary>access.log'dagi 404 qatorlar sonini bitta qatorda qanday topasiz?</summary>

`grep 404 access.log | wc -l` yoki `grep -c 404 access.log`.
</details>

<details><summary>`less` ichida qidirish, keyingi moslik va chiqish tugmalari?</summary>

`/so'z`, `n` (keyingi) / `N` (oldingi), `q`.
</details>

## Manbalar

- Notion eski note: [Linux](arxiv-linux.md) — zanjir, pipe, `>`/`>>`, grep
- Notion eski note: [03 - Fayl mazmunini ko'rish](arxiv-03-fayl-mazmunini-korish.md) — lab havolasi
- Notion eski note: [Shell bor joyda yo'l bor](arxiv-shell-bor-joyda-yol-bor.md) — stdin/stdout/stderr, grep nomi
- Notion eski note: [Protsesslar, bash script va systemd](arxiv-protsesslar-bash-script-va-systemd.md) — `2>`, `/dev/null`, tac, `$?`
- [lab.42.uz](http://lab.42.uz): [03 · Fayl mazmunini ko'rish](https://lab.42.uz/darslar/linux/2) — cat/head/tail/wc/less, mashqlar
- [lab.42.uz](http://lab.42.uz): [grep va find bilan qidirish](https://lab.42.uz/darslar/linux/4) — grep bayroqlari, regex, find mezonlari, -exec va xargs
- [42.uz](http://42.uz): [Standart oqimlar, pipe va grep](https://42.uz/course/devops/linux-shell-bor-joyda-yol-bor/standart-oqimlar-pipe-va-grep) — oqimlar, grep tarixi
- [42.uz](http://42.uz): [3-laboratoriya: cat va > yo'naltirish](https://42.uz/course/devops/linux-shell-bor-joyda-yol-bor/3-laboratoriya-cat-va-yonaltirish) — cat, `>`
- [42.uz](http://42.uz): [head, tail -f, wc va less](https://42.uz/course/devops/linux-shell-bor-joyda-yol-bor/head-tail-f-wc-va-less) — fayl ko'rish vositalari
- [42.uz](http://42.uz): [Amaliyot: head, tail, wc -l, less va more](https://42.uz/course/devops/linux-shell-bor-joyda-yol-bor/amaliyot-head-tail-wc-l-less-va-more) — less qidiruv, more
- [42.uz](http://42.uz): [Pipe amalda: grep | wc | less](https://42.uz/course/devops/linux-shell-bor-joyda-yol-bor/pipe-amalda-grep-wc-less) — pipe zanjirlari
- [42.uz](http://42.uz): [stderr (2>) va /dev/null](https://42.uz/course/devops/protsesslar-bash-skript-va-systemd/stderrni-yonaltirish-2-va-devnull) — stderr yo'naltirish
- [42.uz](http://42.uz): [tac va sort -r](https://42.uz/course/devops/protsesslar-bash-skript-va-systemd/qatorlarni-teskari-tartiblash-tac-va-sort-r) — tac, invert vs reverse
- [42.uz](http://42.uz): [nice, top, EOF va exit kodlar](https://42.uz/course/devops/protsesslar-bash-skript-va-systemd/nice-top-eof-va-exit-kodlar) — Ctrl+D, `$?`, 130
- [42.uz](http://42.uz): [Ctrl+R bilan tarixdan qidirish](https://42.uz/course/devops/protsesslar-bash-skript-va-systemd/ctrlr-bilan-tarixdan-qidirish-va-tmux) — history qidiruvi
- YouTube Hafta 1: [pipe, cat, grep, wc (18:40)](https://www.youtube.com/watch?v=sHhTKILZo_w&t=1120s) — pipe misoli
- YouTube Hafta 1: [exit code, Ctrl+D/Ctrl+C (1:25:16)](https://www.youtube.com/watch?v=sHhTKILZo_w&t=5116s) — `$?` demo
- YouTube Hafta 1: [grep -v va less (1:28:10)](https://www.youtube.com/watch?v=sHhTKILZo_w&t=5290s) — filtrlash
- YouTube Hafta 1: [find 2>/dev/null | grep (1:34:19)](https://www.youtube.com/watch?v=sHhTKILZo_w&t=5659s) — stderr'ni yashirish
- YouTube Hafta 2: [exit code 127 (2:45:45)](https://www.youtube.com/watch?v=35cfPugay84&t=9945s) — command not found kodi
- YouTube Express: [ketma-ket yuritish ; && || (55:09)](https://www.youtube.com/watch?v=PcoP1mykdEs&t=3309s) — zanjirlar
- YouTube Express: [faylga yozish va o'qish (1:08:37)](https://www.youtube.com/watch?v=PcoP1mykdEs&t=4117s) — `>`, `>>`
- YouTube Express: [less, head, tail (1:13:42)](https://www.youtube.com/watch?v=PcoP1mykdEs&t=4422s) — fayl ko'rish
