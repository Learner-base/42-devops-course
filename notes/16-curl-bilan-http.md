---
tags:
  - networking
  - http
  - curl
  - tls
---
# 16 · curl bilan HTTP

> **Nega kerak:** `curl` — frontend va backend o'rtasidagi betaraf hakam: so'rovni aynan yozilganidek yuboradi va javobni sarlavhalari bilan ko'rsatadi. Brauzer keshi va redirect'lari xalaqit bermaydi, shuning uchun API, nginx va TLS muammolari u bilan ajratiladi.

## Tushunchalar

### `-v`: so'rov va javob anatomiyasi

```txt
*   Trying 127.0.0.1:80...                  <- DNS va TCP ulanish
* Connected to api.internal (127.0.0.1) port 80
> GET /eski HTTP/1.1                        <- so'rov qatori: metod, yo'l, versiya
> Host: api.internal                        <- so'rov sarlavhalari
> User-Agent: curl/8.5.0
>
< HTTP/1.1 301 Moved Permanently            <- javob holati
< Location: http://api.internal/yangi       <- javob sarlavhalari
< Content-Length: 0
```

- `>` — siz yuborgan, `<` — server qaytargan, `*` — curl'ning o'z izohlari (DNS, ulanish, TLS).
- Diagnostikada `-v` — birinchi qadam. HTTP so'rov va javobning tuzilishi: **11 · Muloqot: IP, port va protokollar**.

### Foydali opsiyalar

| Opsiya | Vazifasi |
| --- | --- |
| `-I` | faqat sarlavhalar (`HEAD` so'rovi) |
| `-i` | javob sarlavhalari + tana |
| `-L` | redirect'larga ergashish |
| `-s` / `-S` | jim rejim / jim rejimda ham xatolarni ko'rsatish |
| `-f` (`--fail`) | 4xx/5xx da xato kodi bilan chiqish |
| `-o FAYL` / `-O` | tanani faylga saqlash / fayl nomini URL'dan olish |
| `-H 'Nom: qiymat'` | so'rov sarlavhasi |
| `-d '...'` | so'rov tanasi; metod avtomatik `POST` bo'ladi |
| `--json '...'` | `-d` kabi, `Content-Type` va `Accept` ni ham o'zi qo'yadi (curl 7.82+) |
| `-w '...'` | tanlangan o'lchovlarni chiqarish: `%{http_code}`, `%{time_total}` |
| `--resolve host:port:IP` | DNS'ni chetlab, nomni aniq IP'ga bog'lash |
| `--max-time S` | butun so'rov uchun vaqt chegarasi |
| `-k` | TLS sertifikatini tekshirmaslik (faqat sinov uchun) |

### `Host` sarlavhasi va SNI

- Bitta IP'da yuzlab sayt bo'lishi mumkin. Server qaysi saytni berishni `Host` sarlavhasidan biladi, shuning uchun to'g'ridan-to'g'ri IP bo'yicha so'rov default sahifani qaytarishi mumkin.
- **TLS** (Transport Layer Security) — HTTPS ulanishini shifrlaydigan va sertifikatni tekshiradigan protokol.
- HTTPS'da `Host` shifrlangan ulanish ichida keladi, sertifikat esa undan oldin kerak. Shuning uchun mijoz domen nomini TLS boshlanishida ochiq bildiradi — bu **SNI** (Server Name Indication).

DNS'ni o'zgartirmasdan sinash:

```bash
# HTTP: Host sarlavhasi yetarli
curl -H 'Host: shop.example.com' http://10.0.0.5/

# HTTPS: --resolve — SNI va sertifikat tekshiruvi ham haqiqiy nom bilan ishlaydi
curl --resolve shop.example.com:443:10.0.0.5 https://shop.example.com/
```

### Redirect'lar

| Kod | Ma'nosi | Metod saqlanadimi |
| --- | --- | --- |
| `301` | doimiy ko'chdi (keshlanadi!) | tarixan `POST` → `GET` ga aylanishi mumkin |
| `302` | vaqtinchalik | xuddi shunday |
| `307` | vaqtinchalik | ha |
| `308` | doimiy | ha |

- Brauzer `301` ni uzoq keshlaydi — xato `301` ni qaytarish qiyin. Yangi redirect'ni avval `302` bilan sinang.
- `curl -L` zanjirga ergashadi. Cheksiz halqada default 50 ta redirect'dan keyin to'xtaydi; chegarani `--max-redirs N` bilan o'zgartirasiz.

### Vaqt qayerga ketyapti

```bash
curl -o /dev/null -s -w 'dns=%{time_namelookup} tcp=%{time_connect} tls=%{time_appconnect} ttfb=%{time_starttransfer} jami=%{time_total}\n' https://42.uz
```

- Qiymatlar **so'rov boshidan** hisoblanadi, ya'ni yig'ilib boradi. Bosqichning o'zi — ikki qiymat ayirmasi:
  - TCP ulanish = `tcp − dns`;
  - TLS kelishuvi = `tls − tcp`;
  - server o'ylagan vaqt ≈ `ttfb − tls` (HTTP'da `ttfb − tcp`);
  - tanani yuklash = `jami − ttfb`.
- **TTFB** (time to first byte) — birinchi baytgacha o'tgan vaqt. Shu bo'lak katta bo'lsa, ilova yoki DB sekin.

### Skriptlarda curl

- `curl` 4xx/5xx javobni xato deb hisoblamaydi va `0` qaytaradi. Skriptda `-f` qo'shing — shunda exit code `22` bo'ladi.
- `--retry 3` faqat vaqtinchalik xatolarda (timeout, 408, 429, 500, 502, 503, 504) qayta urinadi. `Connection refused` uchun `--retry-connrefused` ham kerak.

```bash
curl -fsS --max-time 5 --retry 3 --retry-delay 1 http://api.internal/health
```

## Cheat-sheet

| Buyruq | Nima qiladi | Misol |
| --- | --- | --- |
| `curl -sI` | faqat sarlavhalar | `curl -sI http://api.internal` |
| `curl -sIL` | redirect zanjiri | `curl -sIL URL \| grep -iE '^(HTTP\|location)'` |
| `curl -d` | JSON `POST` | `curl -s -H 'Content-Type: application/json' -d '{"salom":"dunyo"}' URL` |
| `curl -d @FAYL` | tanani fayldan olish | `curl -s -H 'Content-Type: application/json' -d @tana.json URL` |
| `curl -w` | faqat status kod | `curl -s -o /dev/null -w '%{http_code}\n' URL` |
| `curl -L -o` | redirect'ga ergashib, faylga saqlash | `curl -L -o ~/sahifa.html URL` |
| `curl --resolve` | DNS'siz aniq serverni sinash | `curl --resolve cs50.uz:443:1.2.3.4 https://cs50.uz/` |
| `curl -fsS --max-time` | health-check | `curl -fsS --max-time 5 URL` |
| `curl -H @FAYL` | sarlavhani (token) fayldan olish | `curl -H @token.txt URL` |

## Best practices

- Health-check skriptida doim `curl -fsS --max-time 5`: xato kodi ham, vaqt chegarasi ham bo'lsin.
- Token va parolni buyruq qatoriga yozmang: `-H 'Authorization: ...'` `ps` ro'yxatida ko'rinadi. `-H @fayl` yoki `--config fayl` ishlating, fayl ruxsati `600` bo'lsin.
- HTTPS saytni DNS o'zgarishidan oldin `--resolve` bilan tekshiring.
- `-d` bilan `-X POST` yozish shart emas. `-L` bilan birga `-X POST` esa zararli: redirect'dan keyin ham majburan `POST` yuboradi.

## Ko'p uchraydigan xatolar

- Skriptda `-f` ni unutish: server `500` qaytaradi, skript esa "hammasi joyida" deydi.
- `-k` ni production'da qoldirish — sertifikat tekshiruvi butunlay o'chadi, o'rtadagi odam (MITM) trafikni o'qiy oladi.
- `curl -oL sahifa.html URL`: `-o` o'zidan keyin darhol fayl nomini kutadi, shuning uchun `L` — fayl nomi, `sahifa.html` esa URL deb tushuniladi. To'g'risi: `curl -L -o sahifa.html URL`.
- Saytni IP bo'yicha ochib, "nginx boshqa sahifani beryapti" deyish — `Host` mos emas.
- `-w` dagi `time_*` qiymatlarini alohida bosqichlar deb o'qish — ular yig'ma.

## Mashq

1. `http://github.com` ning redirect zanjirini chiqaring: har qadamda status va `Location`.

   <details><summary>Yechim</summary>

   ```bash
   curl -sIL http://github.com | grep -iE '^(HTTP|location)'
   ```

   `301` va `location: https://github.com/`, keyin `200`. HTTP/2 da sarlavhalar kichik harfda keladi, shuning uchun `grep -i`.
   </details>

2. `https://42.uz` uchun DNS, TCP, TLS va server vaqtini alohida hisoblang.

   <details><summary>Yechim</summary>

   Yuqoridagi `-w` buyrug'ini yurgizing. Masalan `dns=0.012 tcp=0.050 tls=0.130 ttfb=0.210 jami=0.215`: TCP = 38 ms, TLS = 80 ms, server ≈ 80 ms, yuklash = 5 ms.
   </details>

3. Lokal server ko'tarib, mavjud bo'lmagan sahifa uchun exit code'ni `-f` bilan va usiz solishtiring.

   <details><summary>Yechim</summary>

   ```bash
   python3 -m http.server 8000 --bind 127.0.0.1 &
   curl -s -o /dev/null http://127.0.0.1:8000/yoq; echo $?     # 0
   curl -fsS -o /dev/null http://127.0.0.1:8000/yoq; echo $?   # 22
   kill %1
   ```
   </details>

4. JSON faylni `POST` bilan yuboring va so'rovning o'zini ko'ring.

   <details><summary>Yechim</summary>

   ```bash
   nc -l 8001                          # 1-terminal
   echo '{"salom":"dunyo"}' > tana.json    # 2-terminal
   curl --max-time 3 -H 'Content-Type: application/json' -d @tana.json http://127.0.0.1:8001/echo
   ```

   `nc` da `POST /echo HTTP/1.1`, sarlavhalar va tana chiqadi. `nc` javob bermaydi, shuning uchun curl 3 soniyadan keyin timeout bilan tugaydi.
   </details>

## Recall

<details><summary>`curl -v` dagi `>`, `<` va `*` nimani bildiradi?</summary>

`>` — yuborilgan so'rov, `<` — server javobi, `*` — curl'ning izohlari (DNS, TCP, TLS).
</details>

<details><summary>SNI nega kerak?</summary>

Bitta IP'da bir nechta HTTPS sayt bo'lsa, server qaysi sertifikatni berishni TLS boshlanishida bilishi kerak — `Host` hali shifrlangan ulanish ichida keladi.
</details>

<details><summary>HTTPS'ni DNS'siz sinashda nega `-H 'Host: ...'` emas, `--resolve`?</summary>

`--resolve` SNI va sertifikat tekshiruvini ham haqiqiy domen nomi bilan bajaradi. `-H` faqat HTTP sarlavhasini o'zgartiradi.
</details>

<details><summary>`301` va `308` farqi?</summary>

Ikkalasi doimiy. `308` metodni saqlaydi, `301` da `POST` `GET` ga aylanishi mumkin.
</details>

<details><summary>Server `500` qaytardi. `curl` ning exit code'i nima bo'ladi?</summary>

`0` — default'da bu xato emas. `-f` bilan `22`.
</details>

<details><summary>`time_starttransfer` da TCP va TLS vaqti ham bormi?</summary>

Ha, qiymatlar so'rov boshidan hisoblanadi. Server vaqti ≈ `ttfb − tls`.
</details>

<details><summary>Tokenni `-H` da ochiq yozish nega xavfli?</summary>

Buyruq qatori `ps` da boshqa user'larga ham ko'rinadi. `-H @fayl` yoki `--config` ishlating.
</details>

<details><summary>`curl -oL sahifa.html URL` da nima xato?</summary>

`-o` dan keyingi `L` fayl nomi bo'lib qoladi: redirect'ga ergashmaydi, `sahifa.html` esa URL deb olinadi.
</details>

## Manbalar

- [lab.42.uz](http://lab.42.uz): [curl bilan HTTP](https://lab.42.uz/darslar/net/4).
- Notion draft: "curl bilan HTTP".
- `man curl`, [everything.curl.dev](https://everything.curl.dev).
