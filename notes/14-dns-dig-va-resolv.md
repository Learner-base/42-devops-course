---
tags:
  - networking
  - dns
  - dig
---
# 14 · DNS: dig va resolv

> **Nega kerak:** deyarli har ulanish nomni IP'ga aylantirishdan boshlanadi. DNS noto'g'ri javob bersa, server sog'lom bo'lsa ham sayt "ishlamaydi". `dig` DNS'ning o'zi nima deyotganini, `getent` esa ilova nimani ko'rayotganini ko'rsatadi.

## Tushunchalar

### DNS'da kim nima qiladi

- **DNS** (Domain Name System) — nomlarni IP manzillarga va boshqa ma'lumotlarga ulab beruvchi tizim.

| Rol | Vazifasi |
| --- | --- |
| **Stub resolver** | tizimingizdagi kichik mijoz; `/etc/resolv.conf` dagi `nameserver` ga so'rov yuboradi |
| **Rekursiv resolver** | mijoz uchun butun zanjirni yurib chiqadi va natijani **TTL** davomida keshlaydi |
| **Avtoritativ server** | zonaning haqiqiy egasi; uning javobi yakuniy |

```txt
ilova -> stub resolver -> rekursiv resolver -> root (.) -> .uz -> 42.uz avtoritativ serveri
         (resolv.conf)    (kesh, TTL)
```

- **TTL** — javob necha soniya keshda turishi. Yozuvni o'zgartirsangiz, eski javob TTL tugaguncha ko'rinib turishi mumkin.
- Mavjud bo'lmagan nom haqidagi "yo'q" javobi ham keshlanadi (**negativ TTL**, SOA'dan olinadi).

### Yozuv turlari

| Tur | Ma'nosi | Misol |
| --- | --- | --- |
| `A` / `AAAA` | IPv4 / IPv6 manzil | `shop.internal. A 10.42.0.10` |
| `CNAME` | taxallus — boshqa nomga ishora | `www -> shop.internal.` |
| `MX` | pochta serveri (ustuvorlik bilan, kichik raqam — birinchi) | `10 mail.shop.internal.` |
| `TXT` | ixtiyoriy matn: SPF, domen egaligini tasdiqlash | `"v=spf1 ..."` |
| `NS` | zonaning avtoritativ serverlari | `ns1.shop.internal.` |
| `SRV` | xizmat: host va port | `_postgres._tcp` |
| `PTR` | teskari: IP → nom | `15.0.20.10.in-addr.arpa.` = `10.20.0.15` |
| `SOA` | zona haqida asosiy ma'lumot: seriya, negativ TTL | — |

- `PTR` da IP teskari tartibda yoziladi. Qulay yo'li: `dig -x 10.20.0.15`.
- Domenni serverga ulash va Cloudflare: **10 · Server va nginx**.

### `dig` javobini o'qish

```txt
$ dig shop.internal
;; ->>HEADER<<- opcode: QUERY, status: NOERROR, id: 4242
;; ANSWER SECTION:
shop.internal.   300   IN   A   10.42.0.10
;; SERVER: 127.0.0.53#53(127.0.0.53)
```

- `status`: `NOERROR` — so'rov muvaffaqiyatli; `NXDOMAIN` — bunday nom yo'q; `SERVFAIL` — resolver javobni ololmadi.
- `NOERROR`, lekin `ANSWER` bo'sh — nom bor, ammo so'ralgan **turdagi** yozuv yo'q.
- `ANSWER SECTION`: nom, qolgan TTL (300), tur (`A`), qiymat.
- `SERVER` — kim javob bergani.

| Opsiya | Vazifasi |
| --- | --- |
| `+short` | faqat qiymat |
| `@SERVER` | so'rovni aynan shu DNS serverga yuboradi |
| `+trace` | root serverlardan boshlab zanjirni qadam-baqadam o'zi yurib chiqadi |
| `+noall` | hamma bo'limlarni o'chiradi; keyin keraklisi yoqiladi |
| `+answer` | `ANSWER SECTION` ni yoqadi: `dig +noall +answer 42.uz` |
| `+ttlid` | TTL ustunini ko'rsatadi (odatda yoqilgan) |
| `-x IP` | teskari so'rov (`PTR`) |

### `/etc/resolv.conf`, `/etc/hosts` va `getent`

- `/etc/resolv.conf` — qaysi DNS serverdan so'rash. Ubuntu'da ko'pincha `nameserver 127.0.0.53`: bu `systemd-resolved` ning lokal keshi, haqiqiy serverlarni `resolvectl status` ko'rsatadi. Fayl avtomatik yaratiladi, qo'lda yozilgani yo'qolishi mumkin.
- `/etc/hosts` — nom va IP mosligining lokal ro'yxati, DNS'dan oldin tekshiriladi.
- Tartibni `/etc/nsswitch.conf` dagi `hosts:` qatori belgilaydi (odatda `files dns`: avval `/etc/hosts`, keyin DNS).
- **`getent hosts NOM`** shu tartib bo'yicha tekshiradi — nom **ilova nuqtai nazaridan** qanday yechilishini ko'rsatadi. `dig` esa `/etc/hosts` ga qaramaydi, faqat DNS'dan so'raydi.

> `dig` bilan `getent` javobi har xil bo'lsa, birinchi navbatda `/etc/hosts` ni tekshiring.

## Cheat-sheet

| Buyruq | Nima qiladi | Misol |
| --- | --- | --- |
| `dig +short NOM` | faqat IP | `dig +short 42.uz` |
| `dig TUR NOM` | aniq turdagi yozuv | `dig +short MX shop.internal` |
| `dig @SERVER NOM` | boshqa DNS serverdan so'rash | `dig +short 42.uz @1.1.1.1` |
| `dig +noall +answer` | faqat javob, TTL bilan | `dig +noall +answer 42.uz` |
| `dig +trace` | root'dan boshlab butun zanjir | `dig +trace 42.uz` |
| `dig -x IP` | IP → nom | `dig +short -x 8.8.8.8` |
| `getent hosts NOM` | ilova ko'radigan javob | `getent hosts 42.uz` |
| `resolvectl status` | haqiqiy DNS serverlar (systemd-resolved) | `resolvectl status` |
| `resolvectl flush-caches` | lokal DNS keshini tozalash | `sudo resolvectl flush-caches` |

Kim javob berganini ajratib olish:

```bash
dig MX shop.internal | grep SERVER | awk '{print $3}'
```

## Best practices

- DNS'dan shubhalansangiz, ikki joydan so'rang: o'z resolver'ingiz va `@1.1.1.1` (yoki avtoritativ server). Farq bo'lsa — kesh yoki ichki DNS.
- IP ko'chirishdan bir kun oldin yozuv TTL'ini kamaytiring (masalan, 300), ko'chgach qaytaring.
- O'zgarishni avtoritativ serverning o'zidan tekshiring: `dig +short NS 42.uz`, keyin `dig @NS_SERVER 42.uz`.
- "Ilova ulanmayapti" holatida `dig` bilan cheklanmang, `getent hosts` ni ham ko'ring.

## Ko'p uchraydigan xatolar

- Yozuvni o'zgartirib, darhol hamma joyda yangilanishini kutish — eski javob TTL tugaguncha keshda turadi.
- `/etc/hosts` ga sinov uchun yozilgan qatorni unutib qoldirish: `dig` to'g'ri, ilova esa eski IP'ga boradi.
- `/etc/resolv.conf` ni qo'lda o'zgartirib, u saqlanib qoladi deb o'ylash.
- `NXDOMAIN` va bo'sh `NOERROR` ni bir xil deb hisoblash.
- `CNAME` ni HTTP redirect deb tushunish — u faqat DNS darajasidagi taxallus.

## Mashq

1. `42.uz` ning IP'sini o'z resolver'ingizdan va `1.1.1.1` dan so'rab, solishtiring.

   <details><summary>Yechim</summary>

   ```bash
   dig +short 42.uz
   dig +short 42.uz @1.1.1.1
   ```

   Bir xil bo'lsa — yaxshi. Farq bo'lsa: kesh eskirgan, ichki DNS yoki CDN har joyda har xil IP beryapti.
   </details>

2. Bir domenning TTL qiymati keshda kamayishini kuzating.

   <details><summary>Yechim</summary>

   `dig +noall +answer 42.uz` ni bir necha soniya oralatib ikki marta yurgizing: 2-ustundagi TTL kamayadi — javob keshdan kelyapti. Avtoritativ serverdan so'ralganda u doim to'liq qiymatda turadi.
   </details>

3. Pochta serverlari va avtoritativ serverlarni toping.

   <details><summary>Yechim</summary>

   `dig +short MX gmail.com` — raqam ustuvorlik, kichigi birinchi. `dig +short NS gmail.com` — avtoritativ serverlar.
   </details>

4. `/etc/hosts` ga `127.0.0.1 sinov.test` qo'shing. `dig` va `getent` nima ko'rsatadi?

   <details><summary>Yechim</summary>

   ```bash
   echo "127.0.0.1 sinov.test" | sudo tee -a /etc/hosts
   getent hosts sinov.test         # 127.0.0.1  sinov.test
   dig +short sinov.test @1.1.1.1  # bo'sh: DNS'da bunday nom yo'q
   sudo sed -i '/sinov.test/d' /etc/hosts
   ```

   `getent` `/etc/hosts` ni ham o'qiydi, `dig` faqat DNS'dan so'raydi.
   </details>

## Recall

<details><summary>Rekursiv resolver va avtoritativ server farqi?</summary>

Avtoritativ server — zonaning egasi, javobi yakuniy. Rekursiv resolver — mijoz uchun zanjirni yurib, natijani TTL davomida keshlaydigan vositachi.
</details>

<details><summary>TTL DNS'da nimani bildiradi?</summary>

Javob necha soniya keshda turishini. O'zgarish eski TTL tugagandan keyin hamma joyda ko'rinadi.
</details>

<details><summary>`A`, `AAAA`, `CNAME`, `MX`, `PTR` nima?</summary>

IPv4, IPv6, taxallus (boshqa nom), pochta serveri, IP → nom.
</details>

<details><summary>`dig +trace` nima qiladi?</summary>

Resolver keshiga tayanmay, root serverlardan boshlab avtoritativ servergacha zanjirni qadam-baqadam yurib chiqadi.
</details>

<details><summary>`dig` va `getent hosts` farqi?</summary>

`dig` faqat DNS'dan so'raydi. `getent` `nsswitch.conf` tartibida (`/etc/hosts`, keyin DNS) tekshiradi — ilova aynan shuni ko'radi.
</details>

<details><summary>`NXDOMAIN` va bo'sh `NOERROR` farqi?</summary>

`NXDOMAIN` — nomning o'zi yo'q. Bo'sh `NOERROR` — nom bor, lekin so'ralgan turdagi yozuv yo'q.
</details>

<details><summary>`/etc/resolv.conf` da `127.0.0.53` turibdi. Bu nima?</summary>

`systemd-resolved` ning lokal resolver'i. Haqiqiy DNS serverlarni `resolvectl status` ko'rsatadi.
</details>

## Manbalar

- [lab.42.uz](http://lab.42.uz): [DNS: dig va resolv](https://lab.42.uz/darslar/net/2).
- Notion draft: "DNS: dig va resolv".
- `man dig`, `man resolv.conf`, `man nsswitch.conf`, `man getent`.
