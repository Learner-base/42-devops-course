---
tags:
  - networking
  - protocols
  - tcp
  - ssh
---
# 11 · Muloqot: IP, port va protokollar

> **Nega kerak:** har bir ulanish — SSH, sayt, DB — bir nechta qatlam ustida turadi: IP paketni kompyutergacha, port dasturgacha yetkazadi, TCP yoki UDP esa yetkazish qoidasini belgilaydi. Biror narsa ishlamasa, muammo qaysi qatlamda ekanini topish kerak.

## Tushunchalar

### Protokol va qatlamlar

- **Protokol** — ikki tomon ma'lumotni qanday tuzilishda almashishi haqidagi kelishuv. U brauzer bilan server yoki telefon bilan kompyuter qanday "gaplashishini" belgilaydi.
- Protokollar bir-birining ustiga quriladi:

```txt
 HTTP, SSH, WebSocket, DB protokollari   <- dasturlar tili
 TCP  |  UDP                             <- yetkazish qoidasi, port
 IP                                      <- manzil, paketni kompyutergacha yetkazadi
```

### IP — Internet Protokoli

- IP — eng pastdagi protokol. U paketni bitta kompyuterdan boshqasiga yetkazishga **urinadi**, lekin kafolat bermaydi: paket yo'qolishi, tartibi almashishi mumkin.
- Butun dunyo bo'ylab **rauterlar** o'rnatilgan va ular bir-biriga ulangan. Sizning kompyuteringiz uydagi rauterga ulanadi.
- Internetdagi yirik rauterlarning ishi uydagi rauternikiga o'xshaydi: paketni qabul qilib, keyingisiga jo'natish.
- Har paketda **TTL** (time to live) bor, ko'pi bilan 255. Har rauter uni 1 ga kamaytiradi; 0 ga yetsa paket tashlab yuboriladi. Shunda adashgan paket tarmoqda abadiy aylanib yurmaydi.
- **IP — resurs**, xuddi PID yoki fayl deskriptori kabi. O'zingizga istalgan manzilni e'lon qila olmaysiz: manzillar hududlar va tashkilotlarga taqsimlanadi, so'ng qurilmalarga **tayinlanadi**. Masalan, noutbuk uydagi Wi-Fi'ga ulanganda rauter unga mahalliy tarmoqdagi IP beradi.
- IPv4 manzillar soni cheklangan (~4,3 mlrd); private va public IP: **09 · Tarmoq asoslari**.

### TCP — ishonchli yetkazish

- **TCP** (Transmission Control Protocol, uzatishni boshqarish protokoli) IP ustiga qurilgan va ma'lumot yetib borishini nazorat qiladi.
- Misol: rasm yuborish kerak. Rasm bitta paketga sig'masa, TCP uni bo'laklarga bo'lib, birma-bir yuboradi. Biror bo'lak yetib bormasa, TCP uni qayta yuboradi va bo'laklarni to'g'ri tartibda yig'adi. Shu nazorat uchun TCP sekinroq.
- SSH, server bilan noutbuk orasidagi ulanish, DB — hammasi TCP ustida ishlaydi.

### UDP — yupqa qatlam

- **UDP** (User Datagram Protocol) — IP ustidagi yupqa qatlam. U asosan port qo'shadi va ma'lumot buzilmaganini tekshiradi (checksum).
- TCP'dan farqli o'laroq, UDP:
  - oldindan ulanish o'rnatmaydi;
  - yetib borganini tekshirmaydi va qayta yubormaydi;
  - bo'laklarning tartibini nazorat qilmaydi.
- Shuning uchun UDP tez. DNS, video qo'ng'iroqlar va o'yinlar unga tayanadi: bitta kech kelgan bo'lakni kutgandan ko'ra o'tkazib yuborgan yaxshi.

### Port va ulanishlar

- IP manzil paketni **kompyutergacha** yetkazadi. Kompyuter esa paketni qaysi **dasturga** berishni bilishi kerak — buni **port** raqami hal qiladi. Asosiy portlar: **09 · Tarmoq asoslari**.
- Har bir ochiq ulanish serverda bitta fayl deskriptorini egallaydi. Shuning uchun server nechta fayl ocha olsa, shuncha ulanishni ushlab tura oladi (`ulimit -n`).
- "Dastur nechta mijozga xizmat qilishi faqat kodga bog'liq" deb o'ylash xato. DevOps muhandisi tizimni ham sozlaydi: ochiq fayllar limiti, portlar diapazoni va tarmoq parametrlari. To'g'ri sozlangan bitta server juda ko'p ulanishni ushlab turishi mumkin.
- **Firewall** (tarmoq to'sig'i) kompyuterga kim va qaysi portdan ulana olishini nazorat qiladi. `ufw` va cloud firewall: **10 · Server va nginx**.

### HTTP, WebSocket va HTTP/3

- **HTTP** — brauzer va server gaplashadigan til. U TCP ustida ishlaydi: so'rov → javob.
- Mobil va desktop ilovalar o'zi TCP ulanish ochib, uning ustiga o'z protokolini qura oladi. Brauzerdagi sahifa esa to'g'ridan-to'g'ri TCP ocha olmaydi — ikki tomonlama doimiy aloqa uchun **WebSocket** ishlatadi. WebSocket HTTP so'rovi bilan boshlanadi, keyin ulanish ochiq qoladi. nginx'da WebSocket proxy: **10 · Server va nginx**.
- **HTTP/3** ulanishni tezroq o'rnatadi va TCP'dagi bir muammoni kamaytiradi: bitta yo'qolgan paket boshqa oqimlarni ham kutdirib qo'yishi (**head-of-line blocking**). Buning uchun u TCP o'rniga UDP ustida ishlaydi.

### SSH — xavfsiz shell

- **SSH** (Secure SHell) — eng muhim protokollardan biri. U ikki kompyuterni **shifrlangan** ulanish bilan bog'laydi: masofadagi kompyuterning shell'ida xavfsiz ishlaysiz. SSH orqali fayl ham yuborish va olish mumkin (`scp`).
- `ssh-keygen` — yangi kalit juftligini yaratadi: private key sizda qoladi, public key serverga qo'yiladi.
- **`known_hosts`** (sizning kompyuteringizda, `~/.ssh/known_hosts`) — siz tanigan **serverlar**ning kalitlari. Serverga birinchi marta ulanganda SSH so'raydi; "yes" desangiz kalitni saqlab qo'yadi. Keyingi safar kalit o'zgargan bo'lsa ogohlantiradi.
- **`authorized_keys`** (serverda, `~/.ssh/authorized_keys`) — shu hisobga **kirishga ruxsat berilgan** public key'lar. Server kirish uchun kalitlarni shu faylda saqlaydi.
- `passwd` — VM'ga kirgandan keyin shu user uchun parolni o'zgartiradi.
- Yangi VM'ni SSH bilan sozlash va parol bilan kirishni o'chirish: **10 · Server va nginx**.

## Cheat-sheet

| Buyruq | Nima qiladi | Misol |
| --- | --- | --- |
| `ping` | host javob beradimi, paket necha ms'da borib-qaytadi (`ttl=` ham ko'rinadi) | `ping -c 4 8.8.8.8` |
| `traceroute` | paket qaysi rauterlardan o'tishini ko'rsatadi | `traceroute 42.uz` |
| `ss -tn` | ochiq (established) TCP ulanishlar | `ss -tn state established` |
| `ss -tlnp` | qaysi dastur qaysi TCP portni tinglayapti | `sudo ss -tlnp` |
| `ss -ulnp` | xuddi shu, UDP uchun | `sudo ss -ulnp` |
| `ulimit -n` | bitta protsess ocha oladigan fayllar (ulanishlar) limiti | `ulimit -n` |
| `ssh-keygen -t ed25519` | yangi kalit juftligi | `ssh-keygen -t ed25519` |
| `ssh-copy-id` | public key'ni serverdagi `authorized_keys` ga qo'shadi | `ssh-copy-id user@SERVER_IP` |
| `ssh-keygen -R` | serverning eski kalitini `known_hosts` dan o'chiradi | `ssh-keygen -R SERVER_IP` |
| `scp` | SSH orqali fayl yuborish yoki olish | `scp app.tar.gz user@SERVER_IP:~/` |
| `passwd` | joriy user parolini o'zgartirish | `passwd` |

## Best practices

- Muammoni qatlam bo'yicha qidiring: avval IP (`ping`), keyin port (`ss`), keyin protokol (`curl -v`, `ssh -v`).
- Serverga faqat kalit bilan kiring; private key'ni hech kimga bermang va serverga ko'chirmang.
- "Host key changed" ogohlantirishini o'ylamasdan o'chirmang. Server qayta o'rnatilganini aniq bilsangizgina `ssh-keygen -R` qiling.
- Ko'p ulanish kutilayotgan serverda ochiq fayllar limitini (`ulimit -n`) oldindan tekshiring.
- Firewall'da faqat kerakli portlarni oching.

## Ko'p uchraydigan xatolar

- IP paket yetib borishini kafolatlaydi deb o'ylash — bu ishni TCP bajaradi.
- UDP'ni "buzilgan TCP" deb hisoblash. U tezlik uchun ataylab yetkazishni nazorat qilmaydi.
- `known_hosts` bilan `authorized_keys` ni adashtirish: birinchisi sizda (serverlar ro'yxati), ikkinchisi serverda (kirishga ruxsat berilgan kalitlar).
- Private key'ni (`id_ed25519`) serverga yoki `authorized_keys` ga qo'yish — u yerga faqat `.pub` fayl mazmuni boradi.
- Server ko'p mijozni ko'tarmasa, faqat kodni ayblash. `Too many open files` — fayl deskriptorlari limiti tugagan.

## Mashq

1. `ping -c 4 8.8.8.8` natijasidagi `ttl=` qiymatiga qarang. U nimani bildiradi?

   <details><summary>Yechim</summary>

   `ttl=` — sizga qaytgan paketda qolgan TTL. Paket har rauterdan o'tganda TTL 1 ga kamayadi, shuning uchun u boshlang'ich qiymatdan (odatda 64, 128 yoki 255) qancha kam bo'lsa, paket shuncha rauterdan o'tgan.
   </details>

2. `traceroute 42.uz` ni ishga tushiring. Paket nechta rauterdan o'tadi? Birinchi qator kim?

   <details><summary>Yechim</summary>

   Har qator — bitta rauter (hop). Birinchisi odatda uydagi rauteringiz (`192.168.x.1`). `* * *` — shu rauter javob bermadi (ICMP yopiq), bu xato emas. `traceroute` yo'q bo'lsa: `sudo apt install traceroute`.
   </details>

3. Hozir kompyuteringizda qancha ochiq TCP ulanish bor va bitta protsess nechta fayl ocha oladi?

   <details><summary>Yechim</summary>

   `ss -tn state established | tail -n +2 | wc -l` — ochiq ulanishlar soni. `ulimit -n` — bitta protsessning ochiq fayllar limiti (ko'pincha 1024). Har ulanish bitta fayl deskriptori.
   </details>

4. Yangi kalit yarating va uni serverga qo'shing. Keyin serverda kalit qaysi faylga yozilganini ko'ring.

   <details><summary>Yechim</summary>

   ```bash
   ssh-keygen -t ed25519
   ssh-copy-id user@SERVER_IP
   ssh user@SERVER_IP 'cat ~/.ssh/authorized_keys'
   ```

   Serverda `~/.ssh/authorized_keys` ichida sizning `id_ed25519.pub` mazmuningiz turadi.
   </details>

5. Server qayta o'rnatildi va `ssh` `REMOTE HOST IDENTIFICATION HAS CHANGED` deb ulanmayapti. Nima qilasiz?

   <details><summary>Yechim</summary>

   Server haqiqatan qayta o'rnatilganini aniqlang (cloud panel). Shundan keyin eski kalitni o'chiring: `ssh-keygen -R SERVER_IP`, so'ng qayta ulaning va yangi kalitga "yes" deng. Sababini bilmasangiz — ulanmang, bu boshqa server bo'lishi mumkin.
   </details>

## Recall

<details><summary>IP paket yetib borishini kafolatlaydimi?</summary>

Yo'q. IP faqat urinadi: paket yo'qolishi yoki tartibi almashishi mumkin. Yetkazishni TCP nazorat qiladi.
</details>

<details><summary>TTL nima va nega kerak?</summary>

Paketdagi hisoblagich (ko'pi bilan 255). Har rauter uni 1 ga kamaytiradi, 0 bo'lsa paket tashlanadi — adashgan paket abadiy aylanmaydi.
</details>

<details><summary>Nega IP manzil resurs?</summary>

Manzillar soni cheklangan: ular hududlar va tashkilotlarga taqsimlanadi, so'ng qurilmalarga tayinlanadi. O'zingizga istalgan IP'ni e'lon qila olmaysiz.
</details>

<details><summary>TCP nima qiladi va nega u sekinroq?</summary>

Ma'lumotni bo'laklarga bo'lib yuboradi, yetib borganini tekshiradi, yo'qolganini qayta yuboradi va tartibini tiklaydi. Shu nazorat vaqt oladi.
</details>

<details><summary>UDP TCP'dan qaysi 3 jihati bilan farq qiladi?</summary>

Oldindan ulanish o'rnatmaydi, yetib borganini tekshirmaydi va qayta yubormaydi, bo'laklar tartibini nazorat qilmaydi.
</details>

<details><summary>IP va port vazifasi qanday bo'linadi?</summary>

IP paketni kompyutergacha yetkazadi, port esa uni qaysi dasturga berishni belgilaydi.
</details>

<details><summary>Server nechta ulanishni ushlab tura olishi nimaga bog'liq?</summary>

Faqat kodga emas: har ulanish fayl deskriptori, shuning uchun ochiq fayllar limiti, portlar diapazoni va tarmoq sozlamalari ham belgilaydi.
</details>

<details><summary>Brauzer nega WebSocket ishlatadi?</summary>

Brauzerdagi sahifa to'g'ridan-to'g'ri TCP ocha olmaydi. Doimiy ikki tomonlama aloqa uchun HTTP'dan boshlanadigan WebSocket ishlatiladi.
</details>

<details><summary>HTTP/3 qaysi muammoni kamaytiradi?</summary>

Head-of-line blocking: TCP'da bitta yo'qolgan paket boshqa oqimlarni ham kutdirib qo'yadi. HTTP/3 UDP ustida ishlaydi va ulanishni tezroq o'rnatadi.
</details>

<details><summary>`known_hosts` va `authorized_keys` farqi?</summary>

`known_hosts` — sizning kompyuteringizda, siz tanigan serverlarning kalitlari. `authorized_keys` — serverda, shu hisobga kirishga ruxsat berilgan public key'lar.
</details>

<details><summary>Firewall nimani nazorat qiladi?</summary>

Kompyuterga kim va qaysi portdan ulana olishini.
</details>

## Manbalar

- [42.uz](http://42.uz): [Muloqot — IP, port va protokollar](https://42.uz/course/devops/muloqot-ip-port-va-protokollar/tarmoq-http-va-ssh-mavzular-rejasi) — tarmoq, HTTP va SSH mavzular rejasi.
- Notion draft: "Muloqot - IP, port va protokollar".
- `man ssh`, `man ssh-keygen`, `man ss`.
