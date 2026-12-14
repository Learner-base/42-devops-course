---
tags:
  - archive
  - processes
  - bash
  - systemd
---
# Protsesslar, bash script va systemd

link: https://42.uz/course/devops/protsesslar-bash-skript-va-systemd/ps-tty-va-protsesslar-daraxti

notes:

- **ps** → protsesslarni ko'rish. **tty** → teletype, input oladigan protsesslar. `ps` natijasidagi TTY ustuni protsess qaysi terminalga ulanganini ko'rsatadi, masalan `pts/1`. U yerda `?` tursa, protsessning boshqaruvchi terminali yo'q.
  - `ps a` → hammasi
  - `ps u` → user ishlatgan barchasi
  - `ps e` → barcha protsesslarni chiqaradi
  - `ps x` → execute → protsesslarni tty siz chiqarib beradi
  - `ps f` → forest → tree qilib ko'rsatadi. `ps -f` batafsil ro'yxat beradi. Undagi **PPID** ustuni har bir protsessning ota protsessini ko'rsatadi, lekin daraxt chizilmaydi. Chiziqchali `-f` va chiziqchasiz `f` – har xil argumentlar.
  - `ps --help` → nima ekanligi, qanday ekanlini ko'rsatadi
  - `ps -e` – tizimdagi **hamma** protsesslar;
  - `ps a` – terminalga ulangan protsesslar, qo'shimcha `STAT` (holat) ustuni bilan;
  - `ps e` (chiziqchasiz) – butunlay boshqa narsa: har bir buyruq yonida uning **muhit o'zgaruvchilari** ham chiqadi (`PATH=...`).
- ishlab turgan dasturni orqa fonga o'tkazish → Ctrl+Z (pauza qiladi) → `bg` (backgroundda qaytadan ishlatishni boshlaydi)
- orqa fonda ishlayotgan narsani oldinga (foreground) ishlatish uchun → `fg`
- protsesslarni pause qilish uchun → Ctrl+Z
- protsesslarni pause qilinganlarni davom ettirish uchun → `fg`
- **nice** → protsesslarga berilgan ustivorlik. agar bir biror protsessni nice bilan ishga tushursak unga highest priority beradi: `nice -n 1 {protsess}`
- `STAT` ustunidagi **N** harfi protsessning ustuvorligi pasaytirilganini bildiradi.
- grepni toza yakunlash → Ctrl+D
- `echo $?` oxirgi buyruqni ko'radi
- **SIGINT →** SIGNAL INTERRUPT
- **lsof** → list open files → bir file o'zib bormoqda va shuni qayerda ekanligini topsa bo'ladi. protsesslarni topib kill qilinadi
- **fd** → file descriptor. qaysi protsessni qaysi filega ulaganini fd bilan hal qiladi. **file descriptor** (fayl deskriptori). Dastur fayl ochganda operatsion tizim unga **butun son** qaytaradi. Dastur keyin faylga manzil bilan emas, shu son orqali murojaat qiladi
- protsesni kill qilish uchun PID berish kerak
- **SIGTERM** → Signal Terminate
- boshqa terminaldan protsessni kill qilish uchun signal yuborish kerak. `kill --help` ⇒ qanday yuborishni ko'rsatadi. `kill -l` ⇒ signallarni ko'rsatadi shulardan kerakli signalni yuborsak bo'ladi
- bash scriptdagi **Shebang** → `#!/bin/bash` → bash bilan execute qil degan manoda
- date ni echo qilish kerakmas, date o'zi echo qilinadi
- **tac** → cat ni teskarisi → chiqarib berganda teskari tartibda chiqaradi, sort qilib turmasdan oson yechim
- agar o'zimizning executable codelarimizni global terminalda ishlaydigan qilmoqchi bo'lsak oldin `echo $PATH` qilib qayerdagi commandlar global ishlashini ko'ramiz va undan keyin o'zimizning executable codelarimizni o'sha joyga export qilamiz: `export PATH=$PATH:/folder/custom-commands` → this is our PWD → we can write like this: `export PATH=$PATH:$(pwd)` → this will get our PWD. ⇒ bundan keyin shu bizning command global ishlaydi. doimiy boshqa terminallarda ham ishlaydigan command qo'shmoqchi bo'lsak `.bashrc` ga qo'shishimiz kerak dasturimizni
- **.bashrc** → bash ishga tushishidan oldin yuradi
- biror faylni qayta yuklash uchun shuni faylni chaqirish kerak: `. .bashrc` → `.bashrc` o'rniga boshqa fayl nomi ishlatsa ham bo'ladi
- biz ishlab turgan dasturimizning faylini o'chirib yuborsak ham ishlab turadi, chunki cacheda saqlab qo'ygan bo'ladi
- xatolarni redirect qilish uchun `2>` qilish kerak. 2 qilinishidan sabab standart error file 2ga saqlanadi va biz shularni `2>` bilan redirect qilishimiz mumkin. lekin 2 va > orasida ochiq joy bo'lmasligi kerak. birga yozilishi kerak. Yo'naltirish belgisi oldiga oqim raqami **2** yoziladi:

```bash
kjhahjksdfasd2> out.txt
cat out.txt
bash: kjhahjksdfasd: command not found
```

xatolarni alohida saqlashimizdan maqsad ba'zida keraksiz errorlar ko'payib ketadi, masalan permission denied, biz shularni `/dev/null` folderga redirect qilib yuborishimiz mumkin, va hech narsa saqlanmaydi, shunchaki yo'qoladi.

```bash
kjhahjksdfasd 2> /dev/null
```

bundagi `/dev` developer emas, DEVICE

- agar biz `1>` qiladigan bo'lsak standart errorni emas, standart outputni yuborishimiz mumkin

| Yozuv | Nima yo'naltiriladi? |
| --- | --- |
| `>` yoki `1>` | standard output |
| `2>` | standard error |
| `2> /dev/null` | xatolar butunlay tashlab yuboriladi |
| `> /dev/null 2>&1` | ikkala oqim ham tashlab yuboriladi |

- protsesslar nega muhim? dasturchi kod yozadi, DevOps'chi dastur doimiy ishlab turishi uchun javobgar va u doimiy protsesslarni qarab turishi kerak
- protsess parent id ko'rish uchun → `ps --ppid <PID>` → ko'rmoqchi bo'lgan protsessning ID'sini berishimiz kerak. bir nechta protsessni so'rash uchun ketma-ket yozib ketaverish kerak.
