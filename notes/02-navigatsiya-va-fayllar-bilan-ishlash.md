---
tags:
  - linux
  - navigation
  - files
---
# 02 · Navigatsiya va fayllar bilan ishlash

> **Nega kerak:** notanish serverda yo'l topish — har qanday tergovning birinchi qadami. `rm` savatsiz va so'roqsiz o'chiradi: bitta shoshilinch buyruq kimningdir bir haftalik ishini yo'q qiladi.

## Tushunchalar

**Qayerdaman: yo'llar**

- `pwd` — joriy katalog, `whoami` — joriy user. Labda: `/home/talaba`, user `talaba`.
- Mutlaq yo'l `/` dan boshlanadi (`/home/talaba/hujjatlar`) — qayerda bo'lmang bir xil joy. Nisbiy yo'l joriy katalogdan (`hujjatlar/reja.txt`).
- Maxsus nomlar: `.` joriy katalog, `..` ota katalog, `~` home, `-` (`cd -` da) oldingi katalog.
- Joriy katalog — protsessning xossasi. `cd` shell'ning ichki buyrug'i (builtin): boshqa dastur shell'ning katalogini o'zgartira olmaydi. Skript ichidagi `cd` terminalingizga ta'sir qilmaydi.
- Linux katta-kichik harfni farqlaydi: `Reja.txt` va `reja.txt` — ikki fayl.
- Nomi `.` bilan boshlangan fayl yashirin (`.bashrc`, `.ssh/`). Bu xavfsizlik emas, tartib uchun konvensiya.

**`ls -l` ni o'qish**

```txt
-rw-r--r-- 1 talaba talaba 1234 Oct 9 10:12 reja.txt
drwxr-xr-x 2 talaba talaba 4096 Oct 9 10:10 hujjatlar
lrwxrwxrwx 1 talaba talaba   11 Oct 9 10:11 havola -> reja.txt
│└─ruxsat─┘ │ egasi  guruh   hajm  o'zgarish vaqti
tur       link soni
```

- Tur: `-` oddiy fayl, `d` katalog, `l` symlink, `c`/`b` qurilma. Ruxsatlar: **04 · Permissions va chmod**. Link soni: **01 · Linux falsafasi va fayl tizimi**.

**`cp`, `mv`, `rm` aslida nima qiladi** (fayl = nom → inode → ma'lumot)

| Buyruq | Nima bo'ladi | Ta'siri |
| --- | --- | --- |
| `mv eski yangi` (bir FS ichida) | Faqat katalog yozuvi qayta nomlanadi | Bir zumda, 50 GB faylda ham |
| `mv` boshqa diskka | Nusxalaydi, keyin aslini o'chiradi | Sekin, hajmga bog'liq |
| `cp a b` | Yangi inode, ma'lumot nusxalanadi | Ikki mustaqil fayl |
| `rm fayl` | Katalog yozuvi o'chadi, link soni kamayadi | Link soni 0 va hech kim ochmagan bo'lsa — joy bo'shaydi |

- `rm` da Trash yo'q, Ctrl+Z yo'q, odatda "Ishonchingiz komilmi?" ham yo'q. Ruxsat yetsa — bajariladi.
- `cp` va `mv` mavjud faylning ustiga **so'ramasdan** yozadi.
- `mv` nomini o'zgartirish uchun ham ishlatiladi: `mv reja.txt loyihalar` — `loyihalar` papkasi bo'lmasa, fayl shunchaki `loyihalar` deb qayta nomlanadi. `loyihalar/` deb yozsangiz, papka yo'q bo'lganda xato beradi.

**Glob va brace expansion**

- `rm *.log` da `*.log` ni `rm` emas, **shell** kengaytiradi — buyruq ishga tushishidan oldin nomlar ro'yxatiga aylanadi.

| Naqsh | Mos keladi |
| --- | --- |
| `*` | istalgan belgilar (bo'sh ham), `.` bilan boshlanmaganlar |
| `?` | aynan bitta belgi |
| `[abc]`, `[0-9]` | ro'yxatdagi bitta belgi |
| `{a,b}` | brace expansion (glob emas): mos fayl bo'lmasa ham `a` va `b` yaratiladi |

- Glob katta-kichik harfga sezgir: `*.jpg` `.JPG` ni olmaydi → `*.[jJ][pP][gG]`.
- `[!abc]` — ro'yxatda **bo'lmagan** bitta belgi. Oddiy glob rekursiv emas: faqat ko'rsatilgan katalog darajasidagi fayllarga mos keladi.
- `echo rm *.log` — "quruq yugurish": nima o'chishini oldin ko'rsatadi.
- Bo'sh joyli nom qo'shtirnoqda yoki `\ ` bilan: `cd "Mening hujjatlarim"`. Aks holda shell ikki argument deb tushunadi.

**touch va vaqtlar**

- `touch` ning asl vazifasi — vaqt belgilarini yangilash; fayl yo'q bo'lsa bo'sh fayl yaratadi.
- `stat` vaqtlari: Access (o'qilgan), Modify (mazmun o'zgargan), Change (metadata o'zgargan), Birth (yaratilgan). `touch` Access va Modify'ni yangilaydi, ular bilan Change ham yangilanadi; Birth o'zgarmaydi.

**Qidirish va yordam**

- `ls` — odamlar uchun, bitta darajani ko'rsatadi. Skriptda va rekursiv qidiruvda `find` ishlating.
- `man ls` — to'liq qo'llanma (`/so'z` bilan qidirish, `q` chiqish). Labda man yo'q bo'lsa — `ls --help`.
- `-h` har joyda "help" emas: `ls -h` = human-readable. Shubha bo'lsa `man` ga qarang.
- Buyruq qayerda turishi va qanday topilishi (`which`, PATH): **07 · Bash script va shell muhiti**.

## Cheat-sheet

| Buyruq | Nima qiladi | Misol |
| --- | --- | --- |
| `pwd` / `whoami` | joriy katalog / joriy user | `pwd` |
| `cd DIR` | katalogga o'tish | `cd /var/log` |
| `cd` yoki `cd ~` | home'ga qaytish | `cd` |
| `cd ..` / `cd ../..` | bir / ikki daraja yuqori | `cd ..` |
| `cd -` | oldingi katalogga (pult kabi) | `cd -` |
| `ls -la` | hammasi, yashirinlar bilan, uzun ro'yxat | `ls -la ~` |
| `ls -A` | `.` va `..` siz hammasi | `ls -A` |
| `ls -lh` | hajm K/M/G da | `ls -lh /var/log` |
| `ls -lt` / `ls -lS` | vaqt / hajm bo'yicha tartib | `ls -lhS /var/log \| head` |
| `tree -L N` | daraxt, N daraja chuqurlikda | `tree -L 2 /etc` |
| `mkdir -p` | oraliq kataloglar bilan; mavjud bo'lsa xato yo'q | `mkdir -p loyiha/{src,tests,docs}` |
| `touch` | bo'sh fayl / vaqtni yangilash | `touch reja.txt` |
| `stat` | fayl vaqtlari va metadata | `stat reja.txt` |
| `cp` | nusxa (manba, keyin manzil) | `cp reja.txt zaxira.txt` |
| `cp -r` | katalogni nusxalash | `cp -r src/ src-copy/` |
| `cp -a` | archive: ruxsat, egasi, vaqt, symlink saqlanadi | `cp -av hujjatlar/ zaxira/` |
| `cp -n` / `cp -i` | ustiga yozmaydi / so'raydi | `cp -n a.txt b.txt` |
| `mv` | ko'chirish yoki qayta nomlash | `mv reja.txt loyihalar/` |
| `mv -n` / `mv -i` | ustiga yozmaydi / so'raydi | `mv -i a.txt b.txt` |
| `rm` | faylni o'chirish (qaytmaydi) | `rm zaxira.txt` |
| `rm -i` | har faylda so'raydi | `rm -i *.tmp` |
| `rm -r` / `rm -rf` | rekursiv / rekursiv + so'ramasdan, xatosiz | `rm -r eski-papka/` |
| `rmdir` | faqat bo'sh katalogni o'chiradi | `rmdir yuklamalar` |
| `du -sh` | fayl/katalog diskda egallagan hajm (disk usage) | `du -sh /var/log` |
| `find DIR -type f` | barcha darajadagi fayllar (`-type d` — kataloglar) | `find /var/log -type f -name "*.log"` |
| `man` / `--help` | qo'llanma / qisqa yordam | `man cp`, `ls --help` |

## Best practices

- O'chirishdan oldin `ls` (yoki `echo rm ...`) bilan aynan nima o'chishini ko'ring — ayniqsa `*` bilan.
- Muhim narsani darhol o'chirmang: `mkdir -p ~/.trash && mv eski-fayl.txt ~/.trash/`.
- Nomlarni Tab bilan to'ldiring (ikki marta Tab — variantlar). Xato nom yozish ehtimoli kamayadi.
- `mv`/`cp` da manzil papka bo'lsa oxiriga `/` qo'ying: `mv reja.txt loyihalar/`.
- Zaxira uchun `cp -a`; katta va masofaviy nusxalar uchun `rsync` (faqat o'zgarganini ko'chiradi).
- Skriptlarda mutlaq yo'l, `mkdir -p` va `find` ishlating; serverda fayl nomida bo'sh joy ishlatmang.
- Muhim ma'lumotning backup'i bo'lsin — `rm` dan keyin yagona najot shu. Qanday olish va tiklash: **18 · Backup va snapshot**.

## Ko'p uchraydigan xatolar

- `rm -rf "$DIR"/*` skriptda: `$DIR` bo'sh bo'lsa `rm -rf /*` ga aylanadi (GNU `rm` faqat `/` ning o'zini himoya qiladi, `/*` ni emas). `rm -rf "${DIR:?}"/*` bilan himoyalaning. `rm -rf /` ni hech qachon sinamang.
- `mv`/`cp` bilan mavjud faylni bilmasdan ustidan yozish — `-n` yoki `-i` ishlating.
- `mv fayl papka` da papka yo'q bo'lsa, fayl qayta nomlanib qoladi.
- Nisbiy va mutlaq yo'lni chalkashtirish: `hujjatlar/` joriy katalogdan, `/hujjatlar` ildizdan.
- Bo'sh joyli nomni qo'shtirnoqsiz yozish: `touch mening hisobotim.pdf` ikki fayl yaratadi.

## Mashq

1. Qayerdaligingizni, kimligingizni bilib oling; yashirin fayllar bilan ro'yxatni ko'ring; `hujjatlar` ga kirib, chiqing va `cd -` bilan qayting.

<details><summary>Yechim</summary>

```bash
pwd && whoami
ls -la
cd hujjatlar && cd ..
cd -        # yana hujjatlar ichiga
cd          # home'ga
```
</details>

2. `reja.txt` bo'sh fayl va `loyihalar` katalog yarating. `zaxira.txt` nusxa oling, aslini `loyihalar` ga ko'chiring, nusxani o'chiring.

<details><summary>Yechim</summary>

```bash
touch reja.txt && mkdir loyihalar
cp reja.txt zaxira.txt && mv reja.txt loyihalar/
rm zaxira.txt && ls
# hujjatlar  loyihalar
```
</details>

3. `touch` faylni qayta yaratmasligini isbotlang: `stat` dagi vaqtlarni solishtiring.

<details><summary>Yechim</summary>

```bash
stat loyihalar/reja.txt
touch loyihalar/reja.txt
stat loyihalar/reja.txt   # Access/Modify/Change yangilandi, Birth o'zgarmadi
```
</details>

4. Bitta buyruq bilan `loyiha/src`, `loyiha/tests`, `loyiha/docs` yarating va `hujjatlar` ni barcha atributlari bilan `zaxira-hujjatlar` ga nusxalang.

<details><summary>Yechim</summary>

```bash
mkdir -p loyiha/{src,tests,docs}
cp -av hujjatlar/ zaxira-hujjatlar/
tree loyiha    # yoki: find loyiha
```
</details>

5. (Lab 01) `~/hujjatlar` ichidagi BARCHA fayllarning (ichki va yashirinlari bilan) mutlaq yo'llarini alifbo tartibida `~/xarita.txt` ga yozing.

<details><summary>Yechim</summary>

```bash
find /home/talaba/hujjatlar -type f | sort > ~/xarita.txt && cat ~/xarita.txt
```

`ls` bitta darajani ko'rsatadi va yashirinlarni yashiradi; `find` mutlaq yo'l bilan berilsa natija ham mutlaq. `|` va `>`: **03 · Fayl mazmuni, pipe va redirection**.
</details>

6. (Lab 02) `~/yuklamalar` ni tartiblang: `.jpg`/`.JPG` → `~/tartib/rasmlar`, `.pdf` va `.txt` → `~/tartib/hujjatlar`, `.tmp` o'chsin, bo'sh `~/yuklamalar` ham o'chsin. Nomlar (bo'sh joylilari ham) o'zgarmasin.

<details><summary>Yechim</summary>

```bash
mkdir -p ~/tartib/rasmlar ~/tartib/hujjatlar
mv ~/yuklamalar/*.[jJ][pP][gG] ~/tartib/rasmlar/
mv ~/yuklamalar/*.pdf ~/yuklamalar/*.txt ~/tartib/hujjatlar/
rm ~/yuklamalar/*.tmp
rmdir ~/yuklamalar
find ~/tartib -type f | sort
```

Glob bo'sh joyli nomlarni ham to'g'ri uzatadi. `rmdir` faqat bo'sh katalogni o'chiradi — qolib ketgan fayl bo'lsa xato beradi (bu yaxshi himoya).
</details>

7. Linux tizimida eng ko'p ishlatiladigan 100 ta asosiy buyruqni o'rganing va amalda qo'llang. Ro'yxat, misollar va mashqlar: **100 ta eng ko'p ishlatiladigan buyruq**.

## Recall

<details><summary>`cd -` va argumentsiz `cd` nima qiladi?</summary>

`cd -` — oldingi katalogga qaytaradi. `cd` — home'ga (`~`).
</details>

<details><summary>Nega `cd` alohida dastur emas, shell builtin?</summary>

Joriy katalog protsessning xossasi; boshqa dastur (child protsess) shell'ning katalogini o'zgartira olmaydi.
</details>

<details><summary>`ls -la`, `ls -A`, `ls -lh` farqi?</summary>

`-la` — hammasi, `.` va `..` bilan, uzun ro'yxat. `-A` — `.` va `..` siz hammasi. `-lh` — hajm K/M/G da.
</details>

<details><summary>`mkdir -p` oddiy `mkdir` dan nimasi bilan yaxshi?</summary>

Oraliq kataloglarni ham yaratadi va katalog mavjud bo'lsa xato bermaydi — skriptlarda qulay.
</details>

<details><summary>`touch` ning asl vazifasi nima?</summary>

Fayl vaqt belgilarini (Access/Modify) yangilash. Fayl yo'q bo'lsagina bo'sh fayl yaratadi.
</details>

<details><summary>`cp -r` va `cp -a` farqi?</summary>

`-r` — katalogni rekursiv nusxalaydi, lekin vaqt va egasi o'zgaradi. `-a` — rekursiv + ruxsat, egasi, vaqt va symlink'larni saqlaydi (backup uchun).
</details>

<details><summary>Nega bir FS ichida 50 GB faylni `mv` qilish bir zumda bo'ladi?</summary>

Ma'lumot ko'chmaydi — faqat katalog yozuvi (nom → inode) o'zgaradi.
</details>

<details><summary>`mv reja.txt loyihalar` — `loyihalar` papkasi yo'q bo'lsa nima bo'ladi?</summary>

`reja.txt` `loyihalar` nomli faylga qayta nomlanadi. `loyihalar/` deb yozilsa xato beradi.
</details>

<details><summary>`rm *.log` da `*` ni kim kengaytiradi va xavfsiz tekshirish qanday?</summary>

Shell, buyruqdan oldin. `echo rm *.log` yoki `ls *.log` bilan nima o'chishini ko'ring.
</details>

<details><summary>`{a,b}` va `[ab]` farqi?</summary>

`[ab]` — glob, faqat mavjud fayllarga mos keladi. `{a,b}` — brace expansion, fayl bo'lmasa ham ikkala so'zni hosil qiladi.
</details>

<details><summary>`rm -rf "$DIR"/*` nega xavfli va qanday himoyalanadi?</summary>

`$DIR` bo'sh bo'lsa `rm -rf /*` bo'ladi. `"${DIR:?}"` — o'zgaruvchi bo'sh bo'lsa xato berib to'xtaydi.
</details>

<details><summary>`ls -h` va ko'p dasturlardagi `-h` farqi?</summary>

`ls` da `-h` = human-readable; ko'p dasturda `-h` = help. Aniqligi uchun `man`.
</details>

## Manbalar

- Notion eski note: [Linux](arxiv-linux.md) — pwd/cd/ls/mkdir/cp/mv/rm ro'yxati.
- Notion eski note: [02 - File yaratish va kochirish](arxiv-02-file-yaratish-va-kochirish.md) — cp/mv/rm ichki ishi, glob.
- Notion eski note: [Hafta 1](arxiv-hafta-1.md) — Trash va Ctrl+Z yo'q.
- [42.uz](http://42.uz): [Foydalanuvchilar, papkalar va nega terminal](https://42.uz/course/devops/linux-shell-bor-joyda-yol-bor/foydalanuvchilar-papkalar-va-nega-terminal) — whoami, pwd, ls, cd.
- [42.uz](http://42.uz): [1-laboratoriya: pwd, ls, cd](https://42.uz/course/devops/linux-shell-bor-joyda-yol-bor/1-laboratoriya-pwd-ls-cd-va-fayl-tizimi) — ls -lah, man/--help, cd ...
- [42.uz](http://42.uz): [Fayllar bilan ishlash: ortga qaytib bo'lmaydi](https://42.uz/course/devops/linux-shell-bor-joyda-yol-bor/fayl-buyruqlari-ortga-qaytib-bolmaydi) — rm xavfi, ~/.trash.
- [42.uz](http://42.uz): [2-laboratoriya: touch, stat, mkdir, cp, mv, rm](https://42.uz/course/devops/linux-shell-bor-joyda-yol-bor/2-laboratoriya-touch-stat-mkdir-cp-mv-rm) — stat vaqtlari, mv tuzog'i.
- [lab.42.uz](http://lab.42.uz): [01 · Fayl tizimida harakatlanish](https://lab.42.uz/darslar/linux/0) — yo'llar, ls -l, xarita mashqi.
- [lab.42.uz](http://lab.42.uz): [02 · Fayl yaratish va ko'chirish](https://lab.42.uz/darslar/linux/1) — cp -a/-n, glob, yuklamalar mashqi.
- [lab.42.uz](http://lab.42.uz): [Linux asoslari kursi](https://lab.42.uz/course/linux) — lab tuzilmasi.
- YouTube Hafta 1: [pwd, ls (11:25)](https://www.youtube.com/watch?v=sHhTKILZo_w&t=685s) — asosiy buyruqlar.
- YouTube Hafta 1: [rm savatsiz (13:58)](https://www.youtube.com/watch?v=sHhTKILZo_w&t=838s) — undo yo'q.
- YouTube Hafta 1: [rm -rf (33:11)](https://www.youtube.com/watch?v=sHhTKILZo_w&t=1991s) — -r va -f.
- YouTube Hafta 1: [man va --help (45:42)](https://www.youtube.com/watch?v=sHhTKILZo_w&t=2742s) — argumentlarni o'rganish.
- YouTube Hafta 1: [touch asl vazifasi (1:20:57)](https://www.youtube.com/watch?v=sHhTKILZo_w&t=4857s) — vaqt belgilar.
- YouTube Hafta 1: [ls vs find (1:31:45)](https://www.youtube.com/watch?v=sHhTKILZo_w&t=5505s) — skriptda find.
- YouTube Hafta 2: [Bo'sh joyli nom (2:48:47)](https://www.youtube.com/watch?v=35cfPugay84&t=10127s) — qo'shtirnoq/escape.
- YouTube Express: [ls, cd, touch, mkdir (7:20)](https://www.youtube.com/watch?v=PcoP1mykdEs&t=440s), [cp, rm, mv (12:33)](https://www.youtube.com/watch?v=PcoP1mykdEs&t=753s), [find va tree (31:13)](https://www.youtube.com/watch?v=PcoP1mykdEs&t=1873s) — buyruqlar demo.
