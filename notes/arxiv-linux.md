---
tags:
  - archive
  - linux
  - filesystem
---
# Linux

Linked files: [Hafta 1](arxiv-hafta-1.md)

video: https://www.youtube.com/watch?v=PcoP1mykdEs

related:
- https://wiki.42.uz/inode.md
- https://wiki.42.uz/Hard-link.md
- https://wiki.42.uz/Filesystem.md

# Linux Poydevori - 42.uz DevOps Kursi

## 1. Falsafa va Asosiy Konsepsiyalar

- **Linux:** DevOps kasbining poydevori, chunki serverlarning asosiy operatsion tizimi hisoblanadi.
- **Oltin qoida:** "Linuxda barcha narsa fayl". Fayllarning asosiy vazifasi — ma'lumot saqlash.
- **Fikrlash tarzidagi farq:**
  - **Dasturchi:** "Bu dastur qanday qurilgan?" deb o'ylaydi.
  - **DevOps:** "Bu nima muammoni yechadi va qanday qilib barqaror yuritaman?" deb o'ylaydi.
- **Tracing (Kuzatuv):** So'rov bajarilayotganda qaysi funksiyadan keyin qaysi biri chaqirilayotgani va qancha vaqt olayotganini ko'rsatadi.
- **Mentor:** Darslar Azim Pulat (ex-Google, Amazon) tomonidan "Shell bor joyda, yo'l bor" shiori ostida o'tiladi.

## 2. Tizimda Harakatlanish va Fayllar

- `pwd`: Qaysi papkada turganingizni ko'rsatadi (Print Working Directory).
- `whoami`: Hozirgi foydalanuvchi nomini ko'rsatadi.
- `cd`: Papkadan papkaga o'tish.
- `cd -`: Orqaga qaytish tugmasi kabi ishlaydi — to'g'ridan-to'g'ri o'zingiz oldin turgan papkaga qaytaradi.
- `ls`: Papka ichidagilarni ko'rsatish (`-l` uzun ro'yxat, `-h` o'qishga qulay hajm, `-a` yashirin fayllar; masalan `ls -lha`).
- `mkdir`: Yangi papka ochish (`mkdir -p a/b/c` ichma-ich yaratadi).
- `touch`: Yangi bo'sh fayl yaratish.
- `cp` / `mv`: Faylni nusxalash (Copy) / ko'chirish yoki nomini o'zgartirish (Move).
- `rm`: Faylni o'chirish (`rm -rf` papkani ichidagi narsalari bilan so'ramasdan o'chiradi).
- `sudo`: Buyruqni SuperUser (Admin) huquqi bilan bajarish.
- Symlink (`ln -s /original/path shortcut`): Asl faylga yo'naltiruvchi maxsus yorliq (shortcut). Agar `shortcut` orqali faylni o'zgartirsangiz, asl fayl o'zgaradi. Asl fayl o'chirilsa, symlink buziladi.

## 3. Zanjirlar, Quvurlar va O'qish (Pipes & Redirection)

- **Zanjirlash (Chaining):**
  - `;` : Birinchisi tugasa, keyingisini ishga tushirilaveradi.
  - `&&` : Birinchisi **muvaffaqiyatli** ishlasagina, keyingisi ishlaydi.
  - `||` : Birinchisi **xato qilsagina**, keyingisi ishlaydi.
- `|` (Pipe): Bir buyruqning natijasini olib, keyingisiga input sifatida beradi.
- `wc` (Word Count): Qatorlar, so'zlar yoki belgilarni sanaydi. Masalan, `ls -l | wc -l` papkadagi fayllar sonini chiqaradi.
- `>` / `>>`: `>` faylga ustidan yozadi (tozalab), `>>` esa fayl davomidan qo'shib yozadi (append).
- Fayl o'qish:
  - `less`: Faylni alohida oynada, skroll qilib o'qish.
  - `head` / `tail`: Faylning boshidan yoki oxiridan ma'lum qatorlarni o'qish.
  - `tail -f`: Log fayllarni **jonli (live)** kuzatish uchun.
- `grep`: Matn ichidan kerakli so'zni qidirish va bo'yab ko'rsatish (`-v` shu so'z yo'q qatorlarni ko'rsatadi).

## 4. Fayl Ruxsatlari (`chmod`)

Fayllar uchun huquqlar 3 ta guruhga bo'linadi: **User** (Ega), **Group** (Guruh), **Others** (Boshqalar).

Hisoblash (Ikkilik sanoq): **Read = 4, Write = 2, Execute = 1**

- `-rw-rw-r--` (664 - Odatdagi fayl):
  - `-` : Oddiy fayl.
  - `rw-` (User): O'qish va yozish (4+2 = 6)
  - `rw-` (Group): O'qish va yozish (4+2 = 6)
  - `r--` (Others): Faqat o'qish (4)
- `drwxrwxr-x` (775 - Odatdagi papka):
  - `d` : Papka (directory).
  - `rwx` (User): O'qish, yozish, kirish (4+2+1 = 7)
  - `rwx` (Group): O'qish, yozish, kirish (4+2+1 = 7)
  - `r-x` (Others): O'qish va kirish (4+1 = 5)

## 5. Tmux (Terminal Multiplexer)

Server bilan aloqa uzilsa ham jarayonlarni orqa fonda ushlab turuvchi (persistence) vosita. Hamma qisqartmalar **Prefix (`Ctrl + b`)** bosib qo'yib yuborilgandan keyin ishlaydi.

- `tmux`: Yangi sessiya ochish.
- `tmux ls`: Ochiq sessiyalarni ko'rish.
- `tmux attach -t <nomi>`: Sessiyaga qayta ulanish.
- `Ctrl+b, d`: Sessiyadan chiqish (orqa fonda ishlashda davom etadi).
- `Ctrl+b, %` / `"`: Oynani vertikal (`%`) yoki gorizontal (`"`) ikkiga bo'lish (Pane).
- `Ctrl+b, c`: Yangi oyna (Window) ochish.
- `Ctrl+b, n / p`: Keyingi (next) yoki oldingi (prev) oynaga o'tish.
- `Ctrl+b, z`: Hozirgi bo'limni (pane) to'liq ekran qilish (zoom).

## 6. Vim Matn Muharriri

Fayllarni to'g'ridan-to'g'ri terminalda tahrirlash uchun vosita. Dastlab **Normal mode** (buyruqlar) rejimida ochiladi.

| Buyruq | Vazifasi |
| --- | --- |
| `i` | Insert mode (yozish rejimiga o'tish) |
| `Esc` | Normal rejimga qaytish |
| `:` | Buyruq yozish qatorini ochish |
| `:q` / `:q!` | Chiqish / Saqlamasdan majburiy chiqish |
| `:w` / `:wq` | Saqlash / Saqlab chiqish |
| `w` / `b` | So'zma-so'z oldinga / orqaga sakrash |
| `Shift + 4` / `Shift + 6` | Qatorning eng oxiriga / eng boshiga borish |
| `dd` / `p` | Qatorni kesib olish (Yank) / Qo'yish (Paste) |
| `u` | Orqaga qaytarish (Undo) |
| `/so'z` | Fayl ichidan so'zni qidirish |

> Linux bu devops kasbining poydevori. Bu biror mashina uchun OS

- Tracing – so'rov bajarilayotganda qaysi funksiyadan keyin qaysi biri chaqirilayotgani va har biri qancha vaqt olayotganini ko'rsatadi.
- linuxda barcha narsa file
- Dasturchi - bu qanday qurilgan deb savol beradi
- DevOpschi - bu nima muammoni yechadi va qanday yuritaman deb savol beradi
- file nima qila oladi → ma'lumot saqlay oladi.

video: https://youtu.be/PcoP1mykdEs

notes:

### commands and some notes

- echo
- man + echo + ls
- pwd
- whoami
- ls + options (-l → list, -h→human readable, -a→all hidden files === "ls lha"
- cd
- touch
- mkdir + options
- cp
- rm
- mv
- tmux cheat sheet and more
- date + watch
- rm -rf
- sudo
- -rw-r—r— read and write permissions. -rw- ⇒ what this user can do. r— ⇒ what group's other user can do. r— ⇒ what everyone else can do (this is the 3rd one)
- chmod
- 2lik sanoq siztemasi with 000, 001, 010, 011, 100 for chmod giving permissions
- \# for caching
- 000 → 1, 001→1, 010→2, 011→3, 100→4, 101→5, 110→6, 111→7 ⇒ agar bularni bit deb hisoblasak va permission deb olsak bo'ladi ⇒ 1-read, 2-write, 3-excute ⇒ RWX
- permission berganda 3ta sonnni belgilash kerak ⇒ user o'zi uchun, guruh uchun, others uchun
- commandlarni bir biriga bog'lash ⇒ agar commands orasida ; qo'ysak hamasini ketma ket ishga tushaveradi. agar && qo'ysak birinchisi ishlasa keyingi ishlaydi, agar xatolik bersa keyingisi ishlamaydi. agar || qo'ysak birinchisi ishlasa keyingisi ishlamaydi, yani birinchi ishlagan commanddan keyingilari ishlamaydi
- buyruqlar - dastur, ular userdan input oladi va input ustida nimadirlar qilib, ekranga chiqaradi
- pipe - " | " bu belgi o'zidan oldingi commandni outini olib keyingisiga beradi ⇒ ls -l | wc -l
- history + grep ( history | grep ls). grep natijalarni bo'yab ko'rsatadi. -v ⇒ shu berilgandan tashqari qolganlarini ko'rsatadi
- \> ⇒ filedagilarni o'chirib ularni o'rniga qo'yib beradi. agar >> qilsak filelarni ichidagilanri davomidan yozib beradi, append qiladi
- less ⇒ dastur natijasini oladi va alohida windowga chiqaradi. cat file.txt | less
- head ⇒ boshidan nechta qator kerak bo'lsa shularni beradi
- -f ⇒ live ko'rsatib turadi. tail -f⇒ eng oxirida nimalar bo'laotganini ko'rib turadi. buni biz biror dastur ishlab turganda u nimadirlar yozayotgan bo'lsa shularni live ko'rib tursak bo'ladi
- vim ⇒ buyruqlar : dan boshlanadi. vim ochilganda visual modeda ochiladi, insert qilish uchun "i" ni bosishimiz kerak, insert modedan chiqish uchun esc bosish kerak. :q ⇒ quit, :wq ⇒ wite & quit, :q! ⇒ quit (don't save), :w ⇒ write (don't quit). vimda W bosilda so'zma-so'z pastga tushadi, B bilan tepaga chiqdi. shift+4 qatorni eng oxirga olib boradi, shift+6 qator boshiga olib keladi. DD (ctrl+x) yank qilish, qatorni kesib oladi. P (paste) qatorni paste qiladi. U → undo (xtrl+z). search qilish uchun / bosib keyin qidirsak shu so'zga olib borib qo'yadi.
