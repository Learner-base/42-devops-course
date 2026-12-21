---
tags:
  - networking
  - ports
  - tcp
  - ss
---
# 15 · Portlar va soketlar: ss

> **Nega kerak:** "xizmat ishlayapti, lekin ulanib bo'lmayapti" degan muammoda `ss` ikki narsani darhol aytadi: dastur qaysi manzil va portda tinglayapti va ulanishlar qaysi holatda turibdi.

## Tushunchalar

### Port va soket

- **Port** — bitta IP ichidagi "kvartira raqami": veb `80`, SSH `22`, PostgreSQL `5432`.
- **Soket** — dastur bilan tarmoq orasidagi aloqa uchi.
- **`ss`** (Socket Statistics) — soketlar, ochiq portlar va ulanishlarni ko'rsatadigan zamonaviy buyruq, `netstat` o'rnida.
- Tizim har TCP ulanishni 5 ta qiymat bilan ajratadi: `(protokol, manba IP, manba port, nishon IP, nishon port)`. Shuning uchun bitta server porti (`5432`) minglab mijozga xizmat qiladi: har mijozning IP'si yoki porti boshqa.

| Port diapazoni | Ma'nosi |
| --- | --- |
| `0–1023` | ma'lum (well-known) portlar; Linux'da tinglash uchun root yoki `CAP_NET_BIND_SERVICE` kerak |
| `1024–49151` | ro'yxatga olingan portlar (`8080`, `5432`, `6379`...) |
| `32768–60999` | Linux mijoz ulanishlariga avtomatik beradigan vaqtinchalik (ephemeral) portlar |

- Oxirgi ikki diapazon kesishadi: birinchisi — IANA ro'yxati, ikkinchisi — Linux sozlamasi (`cat /proc/sys/net/ipv4/ip_local_port_range`).

### Tinglash manzili

| Manzil | Kim ulana oladi |
| --- | --- |
| `127.0.0.1:5432` | **faqat shu mashinadan** |
| `0.0.0.0:80` | barcha IPv4 interfeyslardan |
| `[::]:22` | barcha IPv6 (va ko'pincha IPv4) interfeyslardan |
| `10.0.0.5:8080` | faqat shu manzil orqali |

> "Xizmat ishlayapti, lekin tashqaridan ulanmaydi" — ko'pincha servis `127.0.0.1` da tinglayotgani uchun.

### `ss` opsiyalari va filtrlari

| Opsiya | Ma'nosi |
| --- | --- |
| `-t` / `-u` | TCP / UDP |
| `-l` | faqat tinglayotganlar (listening) |
| `-n` | raqamlar bilan (nomga aylantirmaydi — tezroq) |
| `-p` | protsess nomi va PID (boshqa user'larniki uchun `sudo`) |
| `-a` | hammasi: tinglayotganlar ham, ulanishlar ham |
| `-i` | TCP ichki ma'lumoti: RTT, oyna, qayta yuborishlar |
| `-s` | umumiy statistika, holatlar bo'yicha |
| `-H` | sarlavha qatorisiz (sanash va skriptlar uchun) |

- Filtrlar: holat (`state established`) va port (`'( dport = :443 )'`).
- **`sport`** (source port) — **shu mashinaning** porti. Serverning 80-portiga ulangan mijozlar soni:

```bash
ss -Htn state established '( sport = :80 )' | wc -l
```

- **`dport`** (destination port) — **qarshi tomonning** porti. Tashqi 443-portga chiquvchi ulanishlar:

```bash
ss -tn state established '( dport = :443 )'
```

- Qo'shtirnoq shart: aks holda Bash qavslarni o'zicha talqin qiladi. `-H` bo'lmasa, `wc -l` sarlavhani ham sanaydi (natija 1 taga ko'p).

### TCP holatlari

```txt
mijoz                          server
  SYN         ------>          (LISTEN)
  (SYN-SENT)  <------  SYN-ACK (SYN-RECV)
  ACK         ------>          ESTABLISHED
  ... ma'lumot ...
  FIN         ------>          (CLOSE-WAIT: ilova close() qilishi kerak)
  (TIME-WAIT 60 s)  <------  FIN
```

- `SYN` — ulanishni boshlash, `ACK` — qabul qilinganini tasdiqlash, `FIN` — ulanishni yakunlash signali.
- Yuqorida ulanishni mijoz yopdi. Server ham birinchi bo'lib yopishi mumkin: `TIME-WAIT` **birinchi yopgan** tomonda, `CLOSE-WAIT` esa narigi tomonda paydo bo'ladi.

| Holat | Ko'p bo'lsa nimani anglatadi |
| --- | --- |
| `SYN-SENT` | mijoz javob kutyapti — firewall paketni tashlayapti yoki server o'chiq |
| `SYN-RECV` | server javob berdi, mijoz yakunlamadi — SYN flood yoki qaytish yo'li buzilgan |
| `ESTABLISHED` | faol ulanishlar |
| `CLOSE-WAIT` | **ilova xatosi**: qarshi tomon yopgan, ilova soketni yopmayapti (deskriptorlar oqib ketadi) |
| `TIME-WAIT` | normal (60 s kutish); minglab bo'lsa — qisqa ulanishlar ko'p, keep-alive yo'q |

Holatlar bo'yicha tez hisob:

```bash
ss -Htan | awk '{print $1}' | sort | uniq -c
```

- `sort` bir xil holatlarni yonma-yon keltiradi, chunki `uniq -c` faqat qo'shni takrorlarni sanaydi.

### `refused`, `timed out`, `no route`

| Xato | Ma'nosi | Qayerdan qidirish |
| --- | --- | --- |
| `Connection refused` | host javob berdi (RST): portda hech kim tinglamayapti yoki `REJECT` qoidasi | servis va tinglash manzili |
| `Connection timed out` | javob yo'q: firewall `DROP`, marshrut yo'q yoki host o'chiq | tarmoq va firewall |
| `No route to host` | marshrut, ARP yoki ICMP unreachable muammosi | **17 · Marshrut jadvallari: ip route** |

### `ss` dan PID ajratib olish

```txt
LISTEN 0  5  0.0.0.0:8000  0.0.0.0:*  users:(("python3",pid=113,fd=3))
$1     $2 $3 $4            $5         $6
```

```bash
sudo ss -Htlnp 'sport = :8000' | awk '{print $6}' | cut -d'=' -f2 | cut -d',' -f1
sudo ss -Htlnp 'sport = :8000' | awk -F'[=,]' '{print $3}'     # ikki ajratuvchi: = va ,
```

- `awk` dasturini **bitta qo'shtirnoq** (`'...'`) ichida yozing: qo'shaloq qo'shtirnoqda Bash `$6` ni o'z o'zgaruvchisi deb bo'sh qatorga almashtiradi.

## Cheat-sheet

| Buyruq | Nima qiladi | Misol |
| --- | --- | --- |
| `ss -tlnp` | tinglayotgan TCP portlar va egalari | `sudo ss -tlnp` |
| `ss -ulnp` | tinglayotgan UDP portlar | `sudo ss -ulnp` |
| `ss -tan` | hamma TCP soketlar, holati bilan | `ss -tan` |
| `ss -s` | umumiy statistika | `ss -s` |
| `ss 'sport = :P'` | shu port bo'yicha filtr | `sudo ss -tlnp 'sport = :80'` |
| `ss state S` | holat bo'yicha filtr | `ss -tn state close-wait` |
| `ss -ti` | RTT va qayta yuborishlar | `ss -ti state established` |
| `nc -zv HOST PORT` | portga tashqaridan ulanib ko'rish | `nc -zv 10.0.0.5 5432` |

## Best practices

- "Ulanmayapti" holatida avval serverda `sudo ss -tlnp`: port bormi va qaysi manzilda?
- Xato matniga qarab yo'nalish tanlang: `refused` — servis tomoni, `timed out` — tarmoq/firewall tomoni.
- `CLOSE-WAIT` soni o'sib borsa, tarmoqni emas, ilova kodini tekshiring.
- Portni bo'shatishda avval egasini aniqlang (`ps -p PID -o pid,user,cmd`), keyin oddiy `kill`, `kill -9` esa oxirgi chora: **06 · Protsesslar va signallar**.

## Ko'p uchraydigan xatolar

- `sport` va `dport` ni adashtirish: serverga kelgan mijozlar uchun `sport`.
- `-p` ni `sudo` siz ishlatib, "portning egasi yo'q" deb o'ylash.
- `buyruq > fayl | keyingisi`: chiqish butunlay faylga ketadi, pipe'ga hech narsa bormaydi. Ikkalasi kerak bo'lsa — `buyruq | tee fayl | keyingisi`.
- `awk "{print $6}"` — qo'shaloq qo'shtirnoq tufayli `$6` yo'qoladi va butun qator chiqadi.
- `TIME-WAIT` ni xato deb hisoblash — bu normal holat.

## Mashq

1. 8000-portda server ishga tushirib, uning PID'ini bitta qator buyruq bilan toping va to'xtating.

   <details><summary>Yechim</summary>

   ```bash
   python3 -m http.server 8000 --bind 127.0.0.1 &
   PID=$(ss -Htlnp 'sport = :8000' | awk -F'[=,]' '{print $3}')
   echo "$PID"
   kill "$PID"
   ```

   Protsess o'zingizniki, shuning uchun `sudo` shart emas.
   </details>

2. Mashinangizdagi TCP soketlarni holatlar bo'yicha sanang.

   <details><summary>Yechim</summary>

   `ss -Htan | awk '{print $1}' | sort | uniq -c | sort -rn`. Umumiy ko'rinish uchun `ss -s`.
   </details>

3. Tashqi HTTPS serverlarga nechta faol ulanishingiz bor?

   <details><summary>Yechim</summary>

   `ss -Htn state established '( dport = :443 )' | wc -l`. Bu yerda `dport`, chunki 443 — qarshi tomonning porti.
   </details>

4. `Connection refused` va `timed out` ni o'zingiz hosil qiling.

   <details><summary>Yechim</summary>

   ```bash
   nc -zv 127.0.0.1 9999         # hech kim tinglamaydi -> refused
   nc -zv -w 3 192.0.2.1 80      # hujjatlar uchun ajratilgan IP, javob yo'q -> timed out
   ```
   </details>

5. Do'stingiz `ss -tlnp` da `127.0.0.1:3000` ni ko'rdi, brauzerdan esa ulana olmayapti. Sabab?

   <details><summary>Yechim</summary>

   Dastur faqat loopback'da tinglayapti. Yo `0.0.0.0` ga bog'lash (va firewall'ni ochish), yo oldiga nginx qo'yish kerak: **10 · Server va nginx**.
   </details>

## Recall

<details><summary>TCP ulanish qaysi 5 qiymat bilan aniqlanadi?</summary>

Protokol, manba IP, manba port, nishon IP, nishon port.
</details>

<details><summary>`0.0.0.0:80`, `127.0.0.1:80` va `10.0.0.5:80` farqi?</summary>

Barcha IPv4 interfeyslar; faqat shu mashina; faqat `10.0.0.5` manzili orqali.
</details>

<details><summary>`sport` va `dport` nimani bildiradi?</summary>

`sport` — shu mashinaning porti, `dport` — qarshi tomonning porti.
</details>

<details><summary>`CLOSE-WAIT` ko'payib ketdi. Kim aybdor?</summary>

Ilova: qarshi tomon ulanishni yopgan, ilova esa soketni `close()` qilmayapti.
</details>

<details><summary>`TIME-WAIT` qaysi tomonda paydo bo'ladi va qancha turadi?</summary>

Ulanishni birinchi yopgan tomonda; Linux'da 60 soniya. Bu normal.
</details>

<details><summary>`SYN-SENT` da turib qolgan ulanish nimani bildiradi?</summary>

SYN yuborildi, javob yo'q: firewall paketni tashlayapti yoki server o'chiq.
</details>

<details><summary>Nega `uniq -c` dan oldin `sort` kerak?</summary>

`uniq` faqat yonma-yon turgan takrorlarni birlashtiradi.
</details>

<details><summary>`buyruq > fayl | wc -l` nega 0 beradi?</summary>

`>` butun chiqishni faylga yuboradi, pipe'ga hech narsa bormaydi. Ikkalasi uchun `tee`.
</details>

## Manbalar

- [lab.42.uz](http://lab.42.uz): [Portlar va soketlar: ss](https://lab.42.uz/darslar/net/3).
- Notion draft: "Portlar va sketlar: ss".
- `man ss`, `man 7 tcp`, `man nc`.
