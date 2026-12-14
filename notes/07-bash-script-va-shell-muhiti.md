---
tags:
  - linux
  - bash
  - shell
---
# 07 · Bash script va shell muhiti

> **Nega kerak:** takrorlanadigan ishni (log tekshirish, backup, deploy) bir faylga yozib, bitta buyruq bilan bajarish — DevOps avtomatlashtirishning eng oddiy va eng ko'p ishlatiladigan vositasi. Shell muhiti (PATH, export, .bashrc) esa buyruqlar qayerdan topilishi va sozlamalar qayerda yashashini belgilaydi.

## Tushunchalar

**Bash script asoslari**

- Bash — shell va to'liq dasturlash tili: o'zgaruvchi, `if`, `for`, funksiyalar. Script — oddiy matn fayl, ichida buyruqlar ketma-ketligi.
- **Shebang** — 1-qator, faylni qaysi interpretator bajarishini aytadi: `#!/bin/bash` yoki `#!/usr/bin/env bash` (bash PATH'dan topiladi). Python uchun `#!/usr/bin/env python3`.
- Ishga tushirish: `chmod +x script.sh` → `./script.sh` (`./` = joriy papkadagi fayl; ruxsatlar: **04 · Permissions va chmod**). Yoki `bash script.sh` — bunda `x` ruxsati shart emas.
- Bash default'da xatodan keyin ham keyingi qatorga o'tib ketaveradi. Shuning uchun script tepasiga: `set -euo pipefail`
  - `-e` — biror buyruq xato (exit kod ≠ 0) bilan tugasa, script darhol to'xtaydi.
  - `-u` — e'lon qilinmagan o'zgaruvchi ishlatilsa — xato va to'xtash.
  - `-o pipefail` — pipe ichidagi istalgan buyruq xato bersa, butun pipe xato hisoblanadi (default'da faqat oxirgi buyruqning kodi olinadi).
  - Nozik joy: `-e` `if`/`while` shartidagi buyruqlarda ishlamaydi. `&&` / `||` zanjirida esa faqat **oxirgi** buyruq xatosi scriptni to'xtatadi: `false && echo x` — davom etadi, `true && false` — to'xtaydi.
- Real hodisa (Steam for Linux, 2015): scriptda `rm -rf "$STEAMROOT/"*` — o'zgaruvchi bo'sh qolgan, buyruq `rm -rf /*` ga aylanib, foydalanuvchilar fayllarini o'chirgan. `set -u` bunday holatda to'xtatgan bo'lardi.

**O'zgaruvchi, qo'shtirnoq, argument**

- Yozish: `ism="Azimjon"` — `$` yo'q, `=` atrofida **bo'sh joy yo'q** (`ism = x` → bash `ism` degan buyruqni qidiradi). O'qish: `$ism` yoki `${ism}`.
- `"..."` ichida o'zgaruvchi ochiladi: `"Salom, $ism"`. `'...'` — hamma narsa literal: `'$ism'` → `$ism`.
- O'zgaruvchini doim qo'shtirnoqda ishlat: `rm "$file"`. Qo'shtirnoqsiz `file="mening hisobotim.pdf"` → `rm $file` ikki argument oladi: `mening` va `hisobotim.pdf`.
- Buyruq natijasini olish: `files=$(find .)`, `n=$(wc -l < "$f")`. `${...}` — faqat o'zgaruvchi uchun; ichiga buyruq yozilsa `bad substitution`.
- Argumentlar: `$1`, `$2`, … ; `"$@"` — hamma argumentlar, har biri alohida; `${1:-dunyo}` — 1-argument, berilmasa `dunyo`.
- `$?` — oxirgi buyruqning exit kodi: 0 = muvaffaqiyat, 1–255 = xato (127 = command not found, 130 = Ctrl+C). Kod har doim 0…255. Batafsil: **03 · Fayl mazmuni, pipe va redirection**.
- Sonlarni solishtirish: `[ "$a" -gt 5 ]` (`-gt`, `-lt`, `-eq`, `-ne`, `-ge`, `-le`). `[ ]` ichida `>` — solishtirish emas, redirect.
- Sikl: `for ... do ... done`; `if ... then ... fi`. `{0..10}` — sonlar ketma-ketligi.
- Scriptdagi nisbiy yo'l (`date.txt`) **joriy papkaga** (pwd) nisbatan, script turgan papkaga emas.
- `trap 'buyruq' EXIT` — script qanday tugasa ham (xato bilan ham) oxirida bajariladi; boshqa tillardagi `finally`ga o'xshash. Vaqtinchalik fayllarni tozalash uchun.

Mustahkam script shabloni:

```bash
#!/usr/bin/env bash
set -euo pipefail                  # xato bo'lsa — darhol to'xta

tmp="$(mktemp -d)"                 # vaqtinchalik papka
trap 'rm -rf "$tmp"' EXIT          # har qanday chiqishda tozalash

ism="${1:-dunyo}"                  # 1-argument yoki "dunyo"
echo "Salom, $ism!"

for f in /var/log/*.log; do        # asosiy ish
  echo "$f: $(wc -l < "$f") qator"
done
```

**Shell muhiti: PATH, export, .bashrc**

- Ko'p buyruqlar — diskdagi oddiy dastur fayllari (`/usr/bin/ls`). `which ls` qaysi fayl ishga tushishini ko'rsatadi. `cd`, `export` kabi builtin'lar shell'ning o'zida.
- **PATH** — `:` bilan ajratilgan papkalar ro'yxati. Shell ularni chapdan o'ngga tekshiradi, birinchi topilgan fayl ishlaydi; hech qayerda bo'lmasa — `command not found` (exit 127). Joriy papka PATH'da yo'q — shuning uchun `./script.sh`.
- O'z buyrug'ingni nomi bilan chaqirishning 2 yo'li: faylni PATH'dagi papkaga qo'yish (`/usr/local/bin`) yoki papkani PATH'ga qo'shish. PATH faqat bajariladigan (`x`) fayllarni topadi.
- `export` — o'zgaruvchini **child process'larga** o'tadigan qiladi. Exportsiz o'zgaruvchi faqat shu shell'da qoladi.

```txt
bash (terminal 1)
 ├─ X=1            exportsiz: faqat shu shell
 ├─ export Y=2     child'larga o'tadi
 │    └─ ./script.sh    Y bor, X yo'q
 └─ (parent'ga ham, terminal 2 ga ham hech narsa o'tmaydi)

bash (terminal 2) — alohida process: doimiy sozlama ~/.bashrc da bo'lishi kerak
```

- `~/.bashrc` — har yangi interaktiv bash ochilganda o'qiladigan **fayl** (papka emas). Doimiy sozlamalar (`export PATH=…`, `alias`) shu yerga.
- `.bashrc` o'zgargach, joriy shell'da qayta o'qitish: `source ~/.bashrc` yoki `. ~/.bashrc`. `bash ~/.bashrc` esa child shell'da ishlaydi — sizning shell'ga ta'sir qilmaydi.

## Cheat-sheet

| Buyruq | Nima qiladi | Misol |
| --- | --- | --- |
| `#!/usr/bin/env bash` | shebang — qaysi interpretator | scriptning 1-qatori |
| `set -euo pipefail` | xato / bo'sh o'zgaruvchi / pipe xatosida to'xtash | 2-qator |
| `chmod +x`, keyin `./` | scriptni bajariladigan qilish va ishga tushirish | `chmod +x date.sh && ./date.sh` |
| `bash script.sh` | `x` ruxsatisiz ishga tushirish | `bash date.sh` |
| `var="qiymat"` | o'zgaruvchi (bo'sh joysiz) | `ism="Azimjon"` |
| `"$var"` / `'$var'` | qiymat / literal matn | `echo "Salom, $ism"` |
| `$(cmd)` | buyruq natijasini olish | `today=$(date +%F)` |
| `$1`, `"$@"` | argumentlar | `for a in "$@"; do echo "$a"; done` |
| `${1:-default}` | argument bo'lmasa default | `ism="${1:-dunyo}"` |
| `$?` | oxirgi exit kod | `grep -q x f.txt; echo $?` |
| `[ a -gt b ]` | sonlarni solishtirish | `if [ "$n" -gt 100 ]; then echo "ko'p"; fi` |
| `for` | sikl | `for i in {1..5}; do echo "$i"; sleep 1; done` |
| `trap … EXIT` | chiqishda tozalash | `trap 'rm -rf "$tmp"' EXIT` |
| `xargs -P N` | N tadan parallel bajarish | `xargs -P 10 -n 1 ping -c 1 < servers.txt` |
| `echo $PATH` | buyruq qidiriladigan papkalar | `echo $PATH` |
| `which` / `whereis` | buyruq fayli qayerda | `which ls` |
| `export` | o'zgaruvchini child'larga o'tkazish | `export PATH="$PATH:$HOME/bin"` |
| `source` / `.` | faylni joriy shell'da bajarish | `source ~/.bashrc` |
| Ctrl+A / Ctrl+E | buyruq qatori boshiga / oxiriga | — |

## Best practices

- Har scriptni shebang + `set -euo pipefail` bilan boshla.
- O'zgaruvchilarni doim qo'shtirnoqda yoz: `"$f"`, `"$@"`. Ayniqsa `rm` yonida.
- Sikl ichida biror narsani faylga yozsang — `sleep` qo'y; kutishsiz sikl diskni va CPU'ni tez to'ldiradi.
- Scriptda fayl yo'llarini to'liq (absolute) yoz yoki avval kerakli papkaga `cd` qil — script qayerdan chaqirilishi noma'lum.
- PATH'ni kengaytirganda eski qiymatni saqla: `export PATH="$PATH:/yangi/papka"`.
- Doimiy sozlama — `~/.bashrc`ga; o'zgartirgach `source ~/.bashrc`.
- Vaqtinchalik fayllar uchun `mktemp` + `trap … EXIT`.

## Ko'p uchraydigan xatolar

- `ism = "Azimjon"` yoki `$ism="Azimjon"` — `=` atrofida bo'sh joy va yozishda `$` mumkin emas.
- `export PATH=/root` — `$PATH:` unutilgan: `ls`, `date` topilmay qoladi (yangi terminal ochsang tiklanadi).
- `export date.sh` — `export` fayl bilan emas, o'zgaruvchi bilan ishlaydi: `not a valid identifier`.
- `.bashrc`ni tahrirlab, `source` qilmasdan "ishlamayapti" deyish. Eski note'dagi "`.bashrc` folder" — aslida fayl.
- `set -e` hamma xatoni ushlaydi deb o'ylash — `if` shartidagi va `&&`/`||` zanjiridagi (oxirgisidan boshqa) buyruq xatosida to'xtamaydi.

## Mashq

1. `salom.sh` yoz: 1-argument bo'lsa `Salom, <ism>!`, bo'lmasa `Salom, dunyo!` chiqarsin. Ikkala holatda ishga tushir.

   <details><summary>Yechim</summary>

   ```bash
   cat > salom.sh <<'EOF'
   #!/usr/bin/env bash
   set -euo pipefail
   ism="${1:-dunyo}"
   echo "Salom, $ism!"
   EOF
   chmod +x salom.sh
   ./salom.sh            # Salom, dunyo!
   ./salom.sh Azimjon    # Salom, Azimjon!
   ```
   </details>

2. `date.sh` yoz: har soniyada joriy vaqtni `date.txt` oxiriga qo'shsin (42000 marta). Ishga tushir, bir necha soniyadan keyin Ctrl+C va natijani tekshir.

   <details><summary>Yechim</summary>

   ```bash
   #!/bin/bash
   for second in {0..42000}; do
       date >> date.txt    # >> — qo'shadi, > — ustidan yozardi
       sleep 1             # sleep'siz — disk bir zumda to'ladi
   done
   ```

   ```bash
   chmod +x date.sh && ./date.sh
   # Ctrl+C
   tail -n 3 date.txt
   ```
   </details>

3. `date.sh` istalgan papkadan faqat nomi bilan (`date.sh`) ishlasin — avval faqat shu terminalda, keyin har yangi terminalda ham.

   <details><summary>Yechim</summary>

   ```bash
   pwd                                   # masalan /root
   export PATH="$PATH:/root"             # faqat shu shell va uning child'lari
   cd /tmp && date.sh                    # ishlaydi (date.txt /tmp da paydo bo'ladi)

   echo 'export PATH="$PATH:/root"' >> ~/.bashrc
   source ~/.bashrc                      # yangi terminallarda o'zi o'qiladi
   ```
   </details>

4. `set -u` va `pipefail` farqini ko'rsat: bo'sh o'zgaruvchi va `false | true` bilan.

   <details><summary>Yechim</summary>

   ```bash
   bash -c 'echo "[$YOQ]"; echo davom'             # [] davom  — xato sezilmadi
   bash -c 'set -u; echo "[$YOQ]"; echo davom'     # YOQ: unbound variable, to'xtadi

   bash -c 'false | true; echo $?'                 # 0
   bash -c 'set -o pipefail; false | true; echo $?' # 1
   ```
   </details>

5. `/var/log/*.log` fayllarining har biridagi qatorlar sonini chiqaradigan script yoz.

   <details><summary>Yechim</summary>

   ```bash
   #!/usr/bin/env bash
   set -euo pipefail
   for f in /var/log/*.log; do
     echo "$f: $(wc -l < "$f") qator"
   done
   ```
   </details>

6. Vaqtinchalik papka yaratib, unda ishlab, script xato bilan tugasa ham papkani o'chiradigan script yoz.

   <details><summary>Yechim</summary>

   ```bash
   #!/usr/bin/env bash
   set -euo pipefail
   tmp="$(mktemp -d)"
   trap 'rm -rf "$tmp"; echo "tozalandi: $tmp"' EXIT

   echo "ish" > "$tmp/a.txt"
   false                      # ataylab xato — trap baribir ishlaydi
   ```
   </details>

## Recall

<details><summary>Shebang nima va qayerda yoziladi?</summary>

Scriptning 1-qatori, masalan `#!/bin/bash` yoki `#!/usr/bin/env bash` — faylni qaysi interpretator bajarishini aytadi.
</details>

<details><summary>`set -euo pipefail` ning har bir qismi nima qiladi?</summary>

`-e` — xato buyruqda to'xta; `-u` — e'lon qilinmagan o'zgaruvchida xato; `-o pipefail` — pipe'dagi istalgan buyruq xatosi butun pipe xatosi.
</details>

<details><summary>`${1:-dunyo}` nima beradi?</summary>

1-argumentni; u berilmagan (yoki bo'sh) bo'lsa — `dunyo`.
</details>

<details><summary>`echo '$ism'` va `echo "$ism"` farqi?</summary>

Bittalik qo'shtirnoq literal: `$ism` chiqadi. Ikkitalik — o'zgaruvchi qiymati chiqadi.
</details>

<details><summary>`file="mening hisobotim.pdf"; rm $file` — nima bo'ladi?</summary>

Qo'shtirnoqsiz o'zgaruvchi bo'sh joyda bo'linadi: `rm` `mening` va `hisobotim.pdf` degan ikki faylni o'chirishga urinadi. To'g'ri: `rm "$file"`.
</details>

<details><summary>Buyruq natijasini o'zgaruvchiga qanday olasan?</summary>

`var=$(buyruq)`, masalan `files=$(find .)`.
</details>

<details><summary>`echo $?` nima chiqaradi? 0, 127, 130 nimani bildiradi?</summary>

Oxirgi buyruqning exit kodi. 0 — muvaffaqiyat, 127 — command not found, 130 — Ctrl+C (128 + 2).
</details>

<details><summary>Nega `date.sh` deb yozsang `command not found`, `./date.sh` esa ishlaydi?</summary>

Shell buyruqni faqat PATH papkalaridan qidiradi, joriy papka PATH'da yo'q. `./` — aniq yo'l beradi.
</details>

<details><summary>`export` nima qiladi? Exportlangan o'zgaruvchi boshqa terminalda ko'rinadimi?</summary>

O'zgaruvchini child process'larga o'tadigan qiladi. Parent'ga ham, boshqa terminalga ham o'tmaydi — doimiy bo'lishi uchun `~/.bashrc`.
</details>

<details><summary>`source ~/.bashrc` va `bash ~/.bashrc` farqi?</summary>

`source` (yoki `.`) faylni joriy shell'da bajaradi — o'zgarishlar shu terminalda kuchga kiradi. `bash ~/.bashrc` child shell'da ishlaydi, natija sizning shell'ga o'tmaydi.
</details>

<details><summary>`trap '...' EXIT` nima uchun kerak?</summary>

Script qanday tugasa ham (xato bilan ham) oxirida buyruqni bajaradi — vaqtinchalik fayllarni tozalash uchun (`finally` analogi).
</details>

<details><summary>Bash'da "5 katta 3 dan" qanday tekshiriladi?</summary>

`[ 5 -gt 3 ]` (yoki `test 5 -gt 3`). `>` — `[ ]` ichida redirect bo'lib qoladi.
</details>

## Manbalar

- Notion eski note — [Hafta 1](arxiv-hafta-1.md): `set -euo pipefail` slaydi, `salom.sh` misoli.
- Notion eski note — [Protsesslar, bash script va systemd](arxiv-protsesslar-bash-script-va-systemd.md): shebang, PATH, export, .bashrc (xatolar tuzatildi).
- [42.uz](http://42.uz) — [Buyruqlar qayerda turadi: /bin, which, PATH](https://42.uz/course/devops/linux-shell-bor-joyda-yol-bor/buyruqlar-qayerda-turadi-bin-which-va-path): which, PATH qidiruvi.
- [42.uz](http://42.uz) — [Bash skript: shebang, sikl, bajarish ruxsati](https://42.uz/course/devops/protsesslar-bash-skript-va-systemd/bash-skript-shebang-sikl-va-bajarish-ruxsati): `date.sh`, chmod +x, sleep.
- [42.uz](http://42.uz) — [Skriptni nomi bilan chaqirish: PATH va export](https://42.uz/course/devops/protsesslar-bash-skript-va-systemd/skriptni-nomi-bilan-chaqirish-path-va-export): export, $PATH: xatosi.
- [42.uz](http://42.uz) — [Sozlamani saqlash: .bashrc va source](https://42.uz/course/devops/protsesslar-bash-skript-va-systemd/sozlamani-saqlash-bashrc-va-source): .bashrc, source, exit 127.
- [42.uz](http://42.uz) — [Fondagi skriptni to'xtatish](https://42.uz/course/devops/protsesslar-bash-skript-va-systemd/fondagi-skriptni-toxtatish-proc-kill-va-kill-9): nisbiy yo'l muammosi.
- YouTube Hafta 1 — [bash script nima](https://www.youtube.com/watch?v=sHhTKILZo_w&t=1746s), [set -e](https://www.youtube.com/watch?v=sHhTKILZo_w&t=1825s), [argument va default qiymat](https://www.youtube.com/watch?v=sHhTKILZo_w&t=1861s), [Steam rm -rf hodisasi](https://www.youtube.com/watch?v=sHhTKILZo_w&t=2038s).
- YouTube Hafta 2 (bash viktorina) — [o'zgaruvchi e'lon qilish](https://www.youtube.com/watch?v=35cfPugay84&t=9745s), [qo'shtirnoqlar](https://www.youtube.com/watch?v=35cfPugay84&t=9852s), [$( ) va qo'shtirnoqsiz o'zgaruvchi](https://www.youtube.com/watch?v=35cfPugay84&t=9994s), [mustahkam script tartibi va trap](https://www.youtube.com/watch?v=35cfPugay84&t=10555s), [xargs -P va barcha argumentlar](https://www.youtube.com/watch?v=35cfPugay84&t=10631s).
