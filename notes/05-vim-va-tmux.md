---
tags:
  - linux
  - vim
  - tmux
  - editors
---
# 05 · Vim va tmux

> **Nega kerak:** serverda GUI yo'q — config fayllarni (`/etc/nginx/...`, `*.service`) terminalda tahrirlaysiz, bu esa vim yoki nano degani. tmux esa bitta SSH ulanishda bir nechta oyna beradi va ulanish uzilsa ham sessiyani saqlaydi.

## Tushunchalar

**Muharrirlar**

- Serverlarda deyarli doim `nano` va `vim` bor (`vi` ko'p tizimda vim'ning o'zi yoki ixcham varianti).
- `nano` — oson: `Ctrl+O` saqlash, `Ctrl+X` chiqish. Pastdagi yordam qatori hamma tugmani ko'rsatadi.
- `vim` — rejimli muharrir: bitta tugma qaysi rejimda ekaningizga qarab har xil ish qiladi.
- git yoki `systemctl edit` sizni kutilmaganda vim'ga tushirishi mumkin — chiqishni bilish shart.

**Vim rejimlari**

```txt
          i / a / o                 :
 NORMAL  ----------->  INSERT     NORMAL  ------>  COMMAND-LINE (:w, :q ...)
 (buyruq) <-----------  (yozish)            <------  Enter yoki Esc
               Esc
```

- **Normal** — vim shu rejimda ochiladi. Tugmalar matn yozmaydi, buyruq bo'lib ishlaydi (eski noteda "visual mode" deyilgan — noto'g'ri; Visual `v` bilan alohida ochiladigan belgilash rejimi).
- **Insert** — matn yozish: `i` (kursor oldidan), `a` (kursordan keyin), `o` (pastda yangi qator ochib).
- `Esc` — har doim Normal'ga qaytaradi. Adashsangiz: `Esc`, keyin buyruq.
- `:` bilan boshlanadigan buyruqlar (`:w`, `:q`) Normal rejimda yoziladi va `Enter` bilan bajariladi. Ular terminal buyrug'i emas.
- `dd` qatorni **o'chiradi** va xotiraga oladi (ya'ni "kesib oladi"), `yy` qatorni **nusxalaydi** (yank), `p` joylaydi. Eski notedagi "dd = yank" xato.

**Vim xatolari (eslab qoling)**

- `E37: No write since last change` — saqlanmagan o'zgarish bor, `:q` ishlamaydi. `:w` yoki `:q!`.
- `E32: No file name` — fayl nomsiz ochilgan. `:w fayl.txt` bilan nom berib saqlang.
- `E212: Can't open file for writing` — ruxsat yo'q (masalan `/etc` ichida). Faylni `sudo vim` bilan qayta oching (qarang: **04 · Permissions va chmod**).

**tmux — terminal multiplexer**

```txt
 tmux server
 └── session "deploy"        (tmux new -s deploy)
     ├── window 0            (Ctrl+b c)
     │   ├── pane: ./app     (Ctrl+b %  -> chap | o'ng)
     │   └── pane: curl      (Ctrl+b "  -> tepa / past)
     └── window 1
```

- **Session** — terminaldan alohida yashaydi: terminalni yopsangiz yoki SSH uzilsa ham ichidagi dasturlar ishlayveradi (detach).
- **Window** — sessiya ichidagi "tab". **Pane** — oynani bo'laklarga bo'lish; har birida alohida shell.
- Hamma tmux tugmalari **prefix**dan keyin: `Ctrl+b` bosib qo'yib yuboring, keyin tugma.
- Asosiy foyda: bitta SSH ulanishda bir panelda dastur ishlaydi, ikkinchisida uni `curl` bilan tekshirasiz.
- Chegaralar: server reboot bo'lsa sessiya yo'qoladi; dastur yiqilsa tmux uni qayta ishga tushirmaydi — bu systemd ishi (**08 · Systemd va service fayllar**). nohup/disown farqi: **06 · Protsesslar va signallar**.

**Shell unumdorligi: Ctrl+R**

- `Ctrl+R` — buyruqlar tarixidan teskari qidiruv (`(reverse-i-search)`). Buyruqning bir qismini yozing.
- `Enter` — darhol bajaradi; `→` — bajarmasdan satrga qo'yadi (tahrirlash uchun); yana `Ctrl+R` — eskiroq moslik.
- Dastur ishlab turgan paytda `Ctrl+R` ishlamaydi (faqat `^R` chiqadi) — avval `Ctrl+C`. `history` buyrug'i: **03 · Fayl mazmuni, pipe va redirection**.

## Cheat-sheet

**Vim**

| Buyruq | Nima qiladi | Misol |
| --- | --- | --- |
| `vim fayl` | Faylni ochadi (yo'q bo'lsa, saqlaganda yaratadi) | `sudo vim /etc/nginx/nginx.conf` |
| `i` / `a` / `o` | Insert: kursor oldidan / keyin / pastda yangi qator | `.bashrc` oxiriga qator: `G`, `o` |
| `Esc` | Normal rejimga qaytish | yozib bo'lgach `Esc` |
| `:w` / `:w fayl` | Saqlash / shu nom bilan saqlash | `:w salomlash.txt` |
| `:q` / `:q!` | Chiqish / saqlamasdan majburan chiqish | adashsangiz `:q!` |
| `:wq`, `:x`, `ZZ` | Saqlab chiqish | `Esc`, keyin `ZZ` |
| `h j k l` | Chap / past / tepa / o'ng (strelkalar ham ishlaydi) | `5j` — 5 qator pastga |
| `w` / `b` | Keyingi so'z boshiga / oldingi so'z boshiga | `3w` |
| `0` / `^` / `$` | Qator boshi / birinchi belgi / qator oxiri (`^` = Shift+6, `$` = Shift+4) | `$` keyin `a` — oxiriga yozish |
| `gg` / `G` | Fayl boshi / fayl oxiri | `G` — log oxiriga |
| `x` | Kursordagi belgini o'chirish | |
| `dd` | Qatorni o'chirish (kesib olish) | `3dd` — 3 qator |
| `yy` | Qatorni nusxalash (yank) | `yy` keyin `p` — qatorni dublikat |
| `p` / `P` | Kursordan keyin (pastga) / oldin (tepaga) joylash | `dd`, keyin `p` — qatorni ko'chirish |
| `u` / `Ctrl+r` | Undo / redo | |
| `/so'z`, `n`, `N` | Qidirish, keyingi / oldingi moslik | `/proxy_pass` |

**tmux** (`C-b` = `Ctrl+b`, bosib qo'yib yuboriladi)

| Buyruq | Nima qiladi | Misol |
| --- | --- | --- |
| `tmux` / `tmux new -s nom` | Yangi sessiya / nomli sessiya | `tmux new -s deploy` |
| `tmux ls` | Sessiyalar ro'yxati | |
| `tmux attach` / `tmux attach -t nom` | Oxirgi / nomli sessiyaga qaytish | `tmux attach -t deploy` |
| `tmux kill-session -t nom` | Sessiyani yopish | |
| `C-b d` | Detach — sessiyadan chiqish, ichi ishlayveradi | SSH'ni yopishdan oldin |
| `C-b %` | Pane: chap \| o'ng bo'lish | |
| `C-b "` | Pane: tepa / past bo'lish | |
| `C-b strelka` | Pane'lar orasida o'tish | |
| `C-b z` | Joriy pane'ni to'liq ekran / qaytarish (zoom) | |
| `C-b x` | Joriy pane'ni yopish (tasdiq so'raydi) | yoki shell'da `exit` |
| `C-b c` / `C-b n` / `C-b p` | Yangi window / keyingi / oldingi | |
| `C-b :` | tmux buyruq satri | `set mouse on` |
| `~/.tmux.conf` | Doimiy sozlama | `set -g mouse on` |

## Best practices

- vim'da adashsangiz: `Esc` ikki marta, keyin `:q!` — hech narsa buzilmaydi.
- `/etc` va boshqa tizim fayllarini boshidanoq `sudo vim` bilan oching — `E212` ga tushib, yozganingizni yo'qotmaysiz.
- Config'ni o'zgartirishdan oldin nusxa oling: `sudo cp nginx.conf nginx.conf.bak`.
- Serverda uzoq ishlaydigan qo'lda ish (deploy, migration, `tail -f`) — doim tmux ichida; ulanish uzilsa `tmux attach`.
- Sessiyalarga ma'noli nom bering (`tmux new -s deploy`) — `tmux ls`da adashmaysiz.
- `Ctrl+R` bilan topilgan buyruqni `Enter`dan oldin to'liq o'qing — tarixda `rm -rf` ham bor.
- Doimiy ishlashi kerak bo'lgan dastur uchun tmux emas, systemd service yozing.

## Ko'p uchraydigan xatolar

- Normal rejimda matn yozish — har bir harf buyruq bo'lib ishlaydi (`d`, `x` o'chiradi). Avval `i`.
- `:wq`ni Insert rejimida yozish — faylga matn bo'lib tushadi. Avval `Esc`.
- `dd`ni "nusxalash" deb o'ylash — u qatorni o'chiradi; nusxa uchun `yy`.
- `C-b` va tugmani bir vaqtda bosib turish — prefix'ni qo'yib yuborib, keyin tugmani bosing.
- tmux'dan `exit` bilan chiqish — bu shell'ni (oxirgisi bo'lsa sessiyani) yopadi va ichidagi dastur o'ladi. Qoldirish uchun `C-b d`.

## Mashq

**1.** `vim salom.txt` oching, "salom devops42!" yozing, saqlab chiqing. `cat salom.txt` bilan tekshiring.

<details><summary>Yechim</summary>

`vim salom.txt` → `i` → matn yozing → `Esc` → `:wq` (yoki `ZZ`) → `cat salom.txt`.
</details>

**2.** Faylni nomsiz oching (`vim`), bir qator yozing va `ZZ` bosing. Qanday xato chiqadi va qanday hal qilasiz?

<details><summary>Yechim</summary>

`E32: No file name`. `:w uxla.txt`, keyin `ZZ` (yoki `:q`).
</details>

**3.** 5 qatorli fayl yarating. Vim ichida: 2-qatorni nusxalab oxiriga qo'ying, 1-qatorni o'chiring, so'ng o'chirishni bekor qiling.

<details><summary>Yechim</summary>

`gg` `j` (2-qator) → `yy` → `G` → `p` → `gg` → `dd` → `u`. Natijani `:wq` bilan saqlang.
</details>

**4.** `~/.bashrc` oxiriga `alias ll='ls -la'` qatorini qo'shing va `source ~/.bashrc` bilan tekshiring.

<details><summary>Yechim</summary>

`vim ~/.bashrc` → `G` → `o` → qatorni yozing → `Esc` → `:wq` → `source ~/.bashrc` → `ll`. (`.bashrc` haqida batafsil: **07 · Bash script va shell muhiti**)
</details>

**5.** `work` nomli tmux sessiya oching, ekranni chap/o'ngga bo'ling: chapda `python3 -m http.server 8000`, o'ngda `curl localhost:8000`. Keyin detach qilib, sessiyaga qayting.

<details><summary>Yechim</summary>

`tmux new -s work` → `C-b %` → chapda `python3 -m http.server 8000` → `C-b →` → `curl localhost:8000` → `C-b d` → `tmux ls` → `tmux attach -t work`. Tugatgach: `tmux kill-session -t work`.
</details>

**6.** tmux'da sichqonchani doimiy yoqing va `Ctrl+R` bilan 5-mashqdagi `http.server` buyrug'ini portni 9000 ga almashtirib qayta ishga tushiring.

<details><summary>Yechim</summary>

`echo 'set -g mouse on' >> ~/.tmux.conf`, keyin tmux'ni qayta ishga tushiring (yoki `C-b :` → `source-file ~/.tmux.conf`). Dasturni `Ctrl+C` bilan to'xtating → `Ctrl+R` → `http.s` → `→` → `8000`ni `9000`ga o'zgartiring → `Enter`.
</details>

## Recall

<details><summary>vim qaysi rejimda ochiladi va matn yozish uchun nima bosiladi?</summary>

Normal rejimda. `i` (yoki `a`, `o`) — Insert rejimi; `Esc` — qaytish.
</details>

<details><summary>`:q`, `:q!`, `:wq` va `ZZ` farqi?</summary>

`:q` — chiqish (saqlanmagan o'zgarish bo'lsa ruxsat bermaydi, E37). `:q!` — saqlamasdan chiqish. `:wq` va `ZZ` (`:x` ham) — saqlab chiqish.
</details>

<details><summary>`dd` va `yy` farqi nima?</summary>

`dd` qatorni o'chiradi (kesib oladi), `yy` nusxalaydi. Ikkalasidan keyin `p` bilan joylanadi.
</details>

<details><summary>`$`, `^` va `0` qayerga olib boradi?</summary>

`$` — qator oxiri (Shift+4), `^` — qatordagi birinchi bo'sh bo'lmagan belgi (Shift+6), `0` — qatorning eng boshi.
</details>

<details><summary>`E212: Can't open file for writing` nimani bildiradi?</summary>

Faylga yozish ruxsati yo'q (masalan `/etc` ichidagi fayl sudosiz ochilgan). `:q!` va `sudo vim fayl`.
</details>

<details><summary>nano'da qanday saqlanadi va chiqiladi?</summary>

`Ctrl+O` — saqlash (write out), `Ctrl+X` — chiqish.
</details>

<details><summary>tmux prefix nima va qanday bosiladi?</summary>

`Ctrl+b`. Bosib qo'yib yuboriladi, keyin buyruq tugmasi (masalan `d`, `%`).
</details>

<details><summary>Detach nima va sessiyaga qanday qaytasiz?</summary>

`C-b d` — sessiyadan chiqish, ichidagi dasturlar ishlashda davom etadi. Qaytish: `tmux attach` yoki `tmux attach -t nom`.
</details>

<details><summary>`C-b %` va `C-b "` farqi?</summary>

`%` — chap va o'ng ikki pane, `"` — tepa / past ikki pane.
</details>

<details><summary>Server reboot bo'lsa tmux sessiyasi saqlanadimi? Yiqilgan dasturni qayta yuritadimi?</summary>

Yo'q va yo'q. Doimiy ishlash va avtomatik restart uchun systemd service kerak.
</details>

<details><summary>`Ctrl+R` bilan topilgan buyruqni bajarmasdan tahrirlash uchun nima bosiladi?</summary>

`→` (o'ng strelka) — buyruq satrga tushadi, keyin tahrirlab `Enter`.
</details>

## Manbalar

- Notion eski note: [Linux](arxiv-linux.md) — tmux tugmalari, vim jadvali (dd/yy tuzatildi).
- Notion eski note: [Shell bor joyda yo'l bor](arxiv-shell-bor-joyda-yol-bor.md) — vim saqlash/chiqish, ZZ.
- [42.uz](http://42.uz): [Qo'shimcha: vim asoslari](https://42.uz/course/devops/linux-shell-bor-joyda-yol-bor/vim-asoslari-rejimlar-saqlash-va-chiqish) — rejimlar, E37, E32, ZZ.
- [42.uz](http://42.uz): [SSH orqali dastur, curl va tmux](https://42.uz/course/devops/protsesslar-bash-skript-va-systemd/ssh-orqali-serverda-dasturni-ishga-tushirish-curl-va-tmux) — tmux o'rnatish, detach, `%`.
- [42.uz](http://42.uz): [Ctrl+R va tmux](https://42.uz/course/devops/protsesslar-bash-skript-va-systemd/ctrlr-bilan-tarixdan-qidirish-va-tmux) — reverse search, mouse, .tmux.conf.
- [42.uz](http://42.uz): [.bashrc va source](https://42.uz/course/devops/protsesslar-bash-skript-va-systemd/sozlamani-saqlash-bashrc-va-source) — vim `o` bilan qator qo'shish.
- [42.uz](http://42.uz): [Servis va journalctl](https://42.uz/course/devops/protsesslar-bash-skript-va-systemd/servisni-ishga-tushirish-va-journalctl-bilan-xatoni-topish) — E212, sudo vim.
- YouTube, Hafta 1: [nano va vim](https://www.youtube.com/watch?v=sHhTKILZo_w&t=1339s), [vim'dan chiqish](https://www.youtube.com/watch?v=sHhTKILZo_w&t=1399s).
- YouTube, Hafta 2: [dd va p nginx config'da](https://www.youtube.com/watch?v=35cfPugay84&t=8938s).
- YouTube, Express Backend: [tmux nega kerak](https://www.youtube.com/watch?v=PcoP1mykdEs&t=1106s), [tmux sessiyalar](https://www.youtube.com/watch?v=PcoP1mykdEs&t=1233s), [oynani bo'lish](https://www.youtube.com/watch?v=PcoP1mykdEs&t=1375s), [Vim](https://www.youtube.com/watch?v=PcoP1mykdEs&t=4732s).
