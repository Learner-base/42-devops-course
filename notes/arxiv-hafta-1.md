---
tags:
  - archive
  - linux
  - filesystem
  - devops
---
# Hafta 1

Linked files: [Linux](arxiv-linux.md)

YouTube link: https://youtu.be/sHhTKILZo_w?si=D6rpEziQYNw22xlV

**DevOps muhandisining asosiy vazifasi** tizimlarni muntazam va xatosiz ishlab turishini ta'minlashdir.

## Linux Fayl Tizimi

Linuxda papkalar va ularning vazifalari:

- `/` – **Root**: Barcha fayllar va papkalarning asosi (ildizi).
- `/etc` – **Settings**: Tizim sozlamalari va konfiguratsiyalari saqlanadigan joy.
- `/var/log` – **Variables**: Doim o'zgarib turadigan ma'lumotlar, asosan tizim **loglari** (qaydnomalar) shu yerda joylashadi.
- `/home` – Foydalanuvchi (user) papkalari va ular ishlayotgan shaxsiy muhit.
- `/tmp` – **Temporary**: Vaqtinchalik fayllar. Bu yerdagi ma'lumotlar uzoq vaqt saqlanishi shart emas.
- `/proc` – Tizimda ishlayotgan jarayonlar (protsesslar) haqida jonli ma'lumotlar. Bu haqiqiy papka emas, balki **virtual papka** hisoblanadi.
- `/dev/null` – "Qora tuynuk". Xotira talab qilmaydigan, kerakmas ma'lumotlar yo'naltirilib, butunlay o'chirib yuboriladigan joy.

> **Eslatma:** Linux tizimida **Trash (Savat)** tushunchasi va **CTRL+Z** orqali o'chirilgan faylni tiklash imkoniyati yo'q.

## Dastur va Protsess

- **Dastur (Program):** Buyruqlar ketma-ketligi yozilgan fayl. U xotirada shunchaki yotadi, o'z-o'zidan hech narsa qilmaydi.
- **Protsess (Process):** Ishga tushirilgan, bajarilayotgan dastur. Bitta dasturni bir necha marta ishga tushirish mumkin. Har bir protsess o'zining **PID (Process ID)** raqamiga ega.

### Protsesslarni Boshqarish Buyruqlari

- `ps aux` – Barcha ishlayotgan protsesslar ro'yxatini to'liq ko'rsatadi.
- `ps aux | grep nginx` – Protsesslar orasidan keraklisini (masalan, nginx) qidirib topadi.
- `top` – Protsesslarni jonli (live) rejimda kuzatish. (`-f` bayrog'i ham jarayonlarni jonli kuzatish uchun ishlatiladi).
- `kill <PID>` – Protsessni to'xtatishni so'rash (**SIGTERM** - Signal Terminate).
- `kill -9 <PID>` – Protsessni majburan, darhol to'xtatish (**SIGKILL** - Signal Kill).
- `command &` – Buyruqni orqa fonda (background) ishga tushirish.

## Bash Skript Yozish

Ko'p ishlatiladigan buyruqlarni bitta skript fayliga birlashtirish orqali ishlarni avtomatlashtirish mumkin.

- BASH shunchaki qobiq (shell) emas, balki to'laqonli **dasturlash tili** hisoblanadi.
- **Xatoliklarni boshqarish:** Bash skriptda xatolik yuz bersa ham, u to'xtab qolmaydi va keyingi qatorni o'qib ketaveradi. Agar xato chiqqanda dasturni darhol to'xtatish kerak bo'lsa, skript tepasiga quyidagi qator qo'shiladi:

```shell
set -euo pipefail
```

> **Muhim:** Linux tizimida `0` qiymati odatda **xatolik yo'q** (success) degan ma'noni anglatadi.

## Systemd

**Systemd** – barcha dastur va jarayonlarning "otasi". Tizim ishga tushganda eng birinchi bo'lib systemd ishga tushadi.

- **Daemon (D):** Orqa fonda mustaqil ishlaydigan jarayonlar.
- **Avtomatik tiklanish:** Systemd dasturlarda crash bo'lsa yoki qurilma o'chib-yonsa ham, dasturlarni qayta ishga tushirib beradi.
- **Analoglar:** macOS tizimida `launchd`, Windows tizimida `Autostart`.

## Muloqot: IP, Port va Protokollar

Dasturlar to'g'ridan-to'g'ri IP manzilda emas, balki **portlarda** ishga tushadi.

- **IP (Internet Protocol):** Tizim manzilini, kompyuterni o'zini belgilab beradi (masalan, IPv4).
- **Port:** Muayyan dasturga tegishli raqamli muloqot nuqtasi. Bitta portda faqat bitta dastur yuritsa bo'ladi.
- **Protokol:** Dasturlar o'zaro gaplashadigan til. Masalan: HTTP, SSH, TCP (HTTP tagidagi asosiy protokol).

### Maxsus IP Manzillar

- `127.0.0.1` – **Localhost** (Loopback). Mashinaning o'ziga qaytib keladigan ichki so'rovlar uchun.
- `0.0.0.0` – Istalgan tashqi tarmoq so'rovlarini qabul qilish uchun.

### Asosiy Portlar

| Port Raqami | Protokol / Dastur |
| --- | --- |
| 22 | SSH |
| 53 | DNS |
| 80 | HTTP |
| 443 | HTTPS |
| 5432 | PostgreSQL |
| 6379 | Redis |

### Tarmoq Asboblari

- `ip addr` – Qurilmaning IP manzilini chiqarib beradi.
- `ping 8.8.8.8` – Host bilan aloqa borligini va u javob berayotganini tekshiradi (ICMP protokoli).
- `dig muxsinjon.uz` – Domenga qaysi IP ulanganligini (DNS qanday javob berishini) ko'rsatadi.
- `ss -tlnp` – Tizimda qaysi portni qaysi dastur tinglayotganini ko'rsatadi.
- `curl -v http://localhost:8080` – HTTP so'rov yuborish. `-v` (verbose) bayrog'i orqali ko'proq tafsilotlarni ko'rish mumkin.
- `sudo ufw allow 22/tcp` – Xavfsizlik devorida (Firewall) kerakli portni ochish.

## Uy Vazifasi

1. Linux uchun eng ko'p ishlatiladigan 100 ta asosiy buyruqni (commands) o'rganish.
