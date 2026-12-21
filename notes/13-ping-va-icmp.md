---
tags:
  - networking
  - icmp
  - diagnostics
---
# 13 · ping va ICMP

> **Nega kerak:** "host tirikmi va yo'l qanchalik sifatli?" degan savolga birinchi javobni `ping` beradi. `traceroute` va `mtr` esa sekinlik yoki yo'qotish yo'lning qaysi joyida boshlanishini ko'rsatadi.

## Tushunchalar

### ICMP

- **ICMP** (Internet Control Message Protocol) — IP tarmog'ining xizmat kanali. `ping` undan foydalanadi: **echo request** yuboradi va **echo reply** kutadi.
- Tarmoq xatolari ham shu kanal orqali xabar qilinadi:
  - manzilga yetib bo'lmaydi (destination unreachable);
  - TTL tugadi (time exceeded);
  - paket juda katta (fragmentation needed).
- ICMP'da port yo'q: u TCP ham, UDP ham emas. Protokollar joylashuvi: **11 · Muloqot: IP, port va protokollar**.

### `ping` natijasini o'qish

```txt
$ ping -c 3 172.17.0.1
64 bytes from 172.17.0.1: icmp_seq=1 ttl=64 time=0.071 ms
64 bytes from 172.17.0.1: icmp_seq=2 ttl=64 time=0.065 ms
64 bytes from 172.17.0.1: icmp_seq=3 ttl=64 time=0.069 ms

3 packets transmitted, 3 received, 0% packet loss, time 2041ms
rtt min/avg/max/mdev = 0.065/0.068/0.071/0.002 ms
```

| Maydon | Ma'nosi |
| --- | --- |
| `icmp_seq` | tartib raqami; tushib qolgan paket raqamlar orasidagi bo'shliq bo'lib ko'rinadi |
| `ttl` | javob paketining qolgan "umri" |
| `time` | borib-qaytish vaqti (**RTT**) |
| `packet loss` | javobsiz qolgan paketlar foizi |
| `min/avg/max/mdev` | eng kichik / o'rtacha / eng katta RTT va tebranish |

- **Jitter** — RTT'ning tebranishi. `ping` da uni `mdev` ko'rsatadi. `mdev` katta bo'lsa, kechikish barqaror emas: navbatlar to'lyapti, Wi-Fi yomon yoki yuk ortiqcha.

### TTL

- Har router (har **hop**) TTL'ni 1 ga kamaytiradi, 0 ga yetsa paketni tashlab, "TTL tugadi" xabarini qaytaradi.
- Boshlang'ich qiymat OS'ga bog'liq: Linux — odatda `64`, Windows — `128`. Shuning uchun `ttl=57` ko'rsangiz, ehtimol u tomonda Linux va yo'lda 7 ta router bor (64 − 57).

### `traceroute` va `mtr`

- **`traceroute`** yo'lni TTL yordamida topadi: `TTL=1` bilan yuboradi va birinchi routerdan "TTL tugadi" javobini oladi, keyin `TTL=2` va hokazo. Har qator — yo'ldagi bitta router va uchta o'lchov.

```txt
 1  172.17.0.1  0.05 ms  0.03 ms  0.03 ms
 2  * * *
 3  10.10.0.1  4.1 ms ...
```

- `* * *` — router javob bermadi (ICMP cheklangan bo'lishi mumkin). Keyingi hop'lar ko'rinsa, bu muammo emas.
- **`mtr`** — `traceroute` va `ping` birga: har hop bo'yicha kechikish va yo'qotishni uzluksiz o'lchaydi. "Qaysi hop'da sekinlashadi?" savoliga eng yaxshi vosita.
- `mtr` da yo'qotish faqat bitta oraliq hop'da ko'rinib, keyingilarida yo'q bo'lsa — o'sha router ICMP'ni cheklayapti. Yo'qotish shu hop'dan **oxirigacha** davom etsa — muammo haqiqiy.

### MTU

- **MTU** (Maximum Transmission Unit) — bitta paketning eng katta hajmi, odatda `1500` bayt. VPN tunnellarida kichikroq bo'ladi.
- Yo'lda MTU kichik bo'lib, "paket juda katta" xabari bloklansa, g'alati holat yuz beradi: kichik so'rovlar ishlaydi, katta javoblar osilib qoladi.
- `ping -M` fragmentatsiyani (paketni bo'lishni) boshqaradi: `do` — bo'lish taqiqlanadi, `dont` — ruxsat, `want` — lokal bo'lishga ruxsat. MTU'ni tekshirish:

```bash
ping -c 2 -M do -s 1472 8.8.8.8     # 1472 + 28 bayt sarlavha = 1500
```

- `message too long` chiqsa, yo'ldagi MTU 1500 dan kichik — `-s` ni kamaytirib, o'tadigan qiymatni toping.

## Cheat-sheet

| Buyruq | Nima qiladi | Misol |
| --- | --- | --- |
| `ping -c N` | N ta paket yuborib to'xtaydi | `ping -c 5 8.8.8.8` |
| `ping -s N` | ma'lumot hajmi, bayt (default 56) | `ping -c 1 -s 1400 172.17.0.1` |
| `ping -q` | faqat yakuniy statistika | `ping -q -c 10 42.uz` |
| `ping -i S` | paketlar oralig'i, soniya (default 1) | `ping -i 0.3 -c 10 42.uz` |
| `ping -M do` | bo'lishni taqiqlash (MTU tekshiruvi) | `ping -M do -s 1472 8.8.8.8` |
| `traceroute` | yo'ldagi routerlar | `traceroute 42.uz` |
| `traceroute -n` | IP'larni nomga aylantirmaydi — tezroq | `traceroute -n 8.8.8.8` |
| `mtr -rwc N` | N marta o'lchab, hisobot chiqaradi | `mtr -rwc 20 42.uz` |
| `nc -zv HOST PORT` | TCP port ochiqmi (ma'lumot yubormaydi) | `nc -zv 42.uz 443` |

## Best practices

- Bitta paketga ishonmang: yo'qotishlar tasodifiy, kamida 5–10 ta yuboring.
- `ping` o'tsa ham servisning o'zini tekshiring (`nc -zv`, `curl`): `ping` faqat IP qatlami ishlayotganini bildiradi.
- `ping` o'tmasa, TCP port bilan ham sinang — ko'p firewall'lar ICMP'ni bloklaydi.
- Provayderga murojaat qilsangiz, `mtr -rwc 100` hisobotini ilova qiling.

## Ko'p uchraydigan xatolar

- "`ping` javob bermadi — server o'lgan" deb xulosa qilish.
- "`ping` ishlayapti — demak sayt ham ishlayapti" deb o'ylash.
- `traceroute` dagi `* * *` ni darrov uzilish deb hisoblash.
- `-s 1500 -M do` bilan MTU'ni tekshirish: 28 bayt sarlavha qo'shiladi, 1500 MTU uchun `-s 1472` kerak.
- `ping` ni `-c` siz skriptga yozish — Linux'da u to'xtamaydi.

## Mashq

1. Gateway'ga va `8.8.8.8` ga 10 tadan paket yuborib, `avg` va `mdev` ni solishtiring.

   <details><summary>Yechim</summary>

   ```bash
   ip route | grep default           # gateway IP
   ping -q -c 10 GATEWAY_IP
   ping -q -c 10 8.8.8.8
   ```

   Gateway'gacha RTT juda kichik bo'lishi kerak. U yerning o'zida `mdev` katta yoki yo'qotish bo'lsa, muammo lokal tarmoqda (Wi-Fi, kabel).
   </details>

2. `ping` natijasida `ttl=53` chiqdi. U tomondagi OS va routerlar soni haqida nima deya olasiz?

   <details><summary>Yechim</summary>

   Eng yaqin boshlang'ich qiymat 64 — ehtimol Linux, qaytish yo'lida 64 − 53 = 11 ta router. Bu taxmin: boshlang'ich TTL'ni o'zgartirish mumkin.
   </details>

3. `42.uz` gacha yo'lni ko'ring. Vaqt qaysi hop'da keskin oshadi?

   <details><summary>Yechim</summary>

   `traceroute -n 42.uz` yoki `mtr -rwc 20 42.uz`. Vaqt bir hop'da oshib, keyingilarida ham yuqori qolsa — uzoq masofa yoki sekin bo'lak shu yerda. Faqat bitta hop'da oshsa — o'sha router ICMP'ga sekin javob beryapti.
   </details>

4. Server `ping` ga javob bermayapti. 443-port orqali tirikligini tekshiring.

   <details><summary>Yechim</summary>

   `nc -zv HOST 443` → `succeeded` / `open` chiqsa, host ishlayapti, faqat ICMP bloklangan.
   </details>

## Recall

<details><summary>`ping` qanday xabar yuboradi va nimani kutadi?</summary>

ICMP echo request yuboradi, echo reply kutadi.
</details>

<details><summary>ICMP `ping` dan tashqari yana nima uchun kerak?</summary>

Tarmoq xatolarini xabar qilish uchun: manzilga yetib bo'lmaydi, TTL tugadi, paket juda katta.
</details>

<details><summary>Jitter nima va `ping` da qayerda ko'rinadi?</summary>

RTT'ning tebranishi. Yakuniy qatordagi `mdev`.
</details>

<details><summary>Linux va Windows'ning boshlang'ich TTL qiymati?</summary>

Linux — 64, Windows — 128.
</details>

<details><summary>`traceroute` yo'ldagi routerlarni qanday topadi?</summary>

TTL'ni 1 dan boshlab bittadan oshiradi. TTL tugagan router "TTL tugadi" javobini qaytaradi va shu bilan o'zini ko'rsatadi.
</details>

<details><summary>`mtr` `traceroute` dan nimasi bilan yaxshi?</summary>

Har hop'ni uzluksiz o'lchab, kechikish va yo'qotish statistikasini beradi.
</details>

<details><summary>`ping` o'tdi, sayt ochilmayapti. Bu mumkinmi?</summary>

Ha. `ping` faqat IP qatlamini tekshiradi; port yopiq yoki ilova ishlamayotgan bo'lishi mumkin.
</details>

<details><summary>Nega MTU 1500 ni tekshirishda `-s 1472` yoziladi?</summary>

20 bayt IP va 8 bayt ICMP sarlavhasi qo'shiladi: 1472 + 28 = 1500.
</details>

## Manbalar

- [lab.42.uz](http://lab.42.uz): [ping va ICMP](https://lab.42.uz/darslar/net/1).
- Notion draft: "ping va ICMP".
- `man ping`, `man traceroute`, `man mtr`.
