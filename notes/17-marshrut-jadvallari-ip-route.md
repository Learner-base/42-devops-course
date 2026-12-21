---
tags:
  - networking
  - routing
  - ip
---
# 17 · Marshrut jadvallari: ip route

> **Nega kerak:** har chiquvchi paket uchun yadro "qaysi interfeysdan va qaysi gateway orqali?" degan savolga marshrut jadvalidan javob oladi. VPN, Docker yoki ikki tarmoq kartali serverda "ulanmayapti" muammosining javobi ko'pincha shu jadvalda.

## Tushunchalar

### Subnet, prefiks va gateway

- **Subnet** (quyi tarmoq) — katta tarmoqning ajratilgan bo'lagi: `172.20.0.0/16`, `10.8.0.0/24`. Bir subnetdagi qurilmalar to'g'ridan-to'g'ri (ARP orqali) gaplashadi, boshqa subnetga chiqish uchun gateway kerak.
- **Prefiks uzunligi**: IPv4 manzil — 32 bit. `/24` — birinchi 24 bit tarmoq qismi, qolgan 8 bit hostlar uchun: 256 ta manzil, shundan 254 tasi ishlatiladi (birinchisi — tarmoqning o'zi, oxirgisi — broadcast).
- Prefiks soni qancha katta bo'lsa, tarmoq shuncha kichik va marshrut shuncha **aniq**: `/26` `/24` dan ustun.
- **Gateway** (shlyuz) — boshqa tarmoqlarga chiqaradigan router. U **bevosita ulangan** (`scope link`) tarmoqda bo'lishi shart.
- Paket gateway'ga yuborilganda nishon IP o'zgarmaydi — faqat Ethernet kadri gateway'ning MAC manziliga yo'naltiriladi.
- Interfeys turlari va ARP: **12 · Interfeyslar va ip addr**.

### Jadvalni o'qish

```txt
$ ip route
default via 172.17.0.1 dev eth0
10.8.0.0/24 dev wg0 proto kernel scope link src 10.8.0.2
172.17.0.0/16 dev eth0 proto kernel scope link src 172.17.0.3
```

| Bo'lak | Ma'nosi |
| --- | --- |
| `default via 172.17.0.1` | boshqa qatorga mos kelmagan hamma trafik shu gateway'ga (`0.0.0.0/0`) |
| `172.17.0.0/16 dev eth0 ... scope link` | bevosita ulangan tarmoq: gateway'siz |
| `10.8.0.0/24 dev wg0` | VPN tunnel orqali boradigan tarmoq |
| `proto kernel` | interfeysga manzil qo'yilganda yadro o'zi qo'shgan marshrut |
| `src IP` | shu marshrutdan chiqadigan paketlarning standart manba IP'si |

### Qaysi qator g'olib: eng uzun prefiks

```txt
10.0.0.0/8      via 10.1.1.1      <- 10.8.0.5 ga mos (8 bit)
10.8.0.0/24     dev wg0           <- 10.8.0.5 ga mos (24 bit) - G'OLIB
default (0/0)                     <- hammaga mos (0 bit) - oxirgi chora
```

- Qatorlar tartibi muhim emas: bir nechtasi mos kelsa, **eng uzun prefiksli** (eng aniq) yo'l tanlanadi.
- Prefikslar teng bo'lsa (masalan, Wi-Fi va kabel bir vaqtda ulangan, ikkita `default`), **kichikroq `metric`** g'olib.
- `metric` ni DHCP, NetworkManager, netplan yoki `systemd-networkd` qo'yadi, yoki qo'lda: `sudo ip route add default via 172.17.0.1 metric 100`.
- Metrika berilmagan bo'lsa, u `0` va `ip route` uni ko'rsatmaydi. `0` ni ham ko'rish uchun: `cat /proc/net/route` yoki `route -n`.

### `ip route get`: yadrodan so'rash

- Jadvalga qarab taxmin qilmang — aniq bir IP uchun qarorni yadroning o'zi aytadi:

```txt
$ ip route get 10.8.0.5
10.8.0.5 dev vpn0 src 10.8.0.2 uid 1001
    cache
```

- `dev vpn0` — chiqish interfeysi; `via` yo'q, ya'ni gateway kerak emas; `src` — manba IP; `uid` — buyruqni bergan user.
- `ip route get` metrikani ko'rsatmaydi va `metric` parametrini qabul qilmaydi.

### Statik marshrut

```bash
# sintaksis: avval NISHON tarmoq, via dan keyin GATEWAY
sudo ip route add 192.168.100.0/24 via 172.17.0.254
ip route | grep 192.168.100
sudo ip route del 192.168.100.0/24
```

- Bu **vaqtinchalik**: qayta yuklashda yo'qoladi. Doimiy sozlama joyi:

| Tizim | Joyi |
| --- | --- |
| Ubuntu (`netplan`) | `/etc/netplan/*.yaml` → `routes:` |
| `systemd-networkd` | `.network` fayl, `[Route]` bo'limi |
| `NetworkManager` | `nmcli connection modify ... +ipv4.routes` |
| RHEL (eski) | `/etc/sysconfig/network-scripts/route-eth0` |

### Policy routing va namespace'lar

- Ikki provayderli server yoki VPN'da yo'l faqat nishonga emas, **manbaga** ham bog'liq bo'lishi mumkin. Buning uchun bir nechta jadval va `ip rule` qoidalari ishlatiladi:

```txt
$ ip rule list
0:      from all lookup local       <- mashinaning o'z manzillari
32766:  from all lookup main        <- `ip route` ko'rsatadigan jadval
32767:  from all lookup default     <- zaxira, odatda bo'sh
```

- Format: `tartib: shart lookup jadval`. Yadro kichik raqamdan boshlab qidiradi.
- Har konteyner o'z **network namespace**'ida ishlaydi: o'z interfeyslari, o'z marshrutlari, o'z `iptables` qoidalari. Konteyner ichidagi `ip route` host'nikidan butunlay alohida.

### Asimmetrik marshrut

- Ko'p "ulanmayapti" holatida so'rov yetib boradi, lekin javob **boshqa yo'ldan** qaytadi va yo'qoladi (yoki firewall "bu ulanishni ko'rmaganman" deb tashlaydi). Ikki tarmoq kartali serverlar va VPN'da ko'p uchraydi.
- Tekshirish: ikkala tomonda `tcpdump` — so'rov keldimi, javob qaysi interfeysdan ketdi?

## Cheat-sheet

| Buyruq | Nima qiladi | Misol |
| --- | --- | --- |
| `ip route` (`ip r`) | asosiy marshrut jadvali | `ip r` |
| `ip route get IP` | shu IP uchun yadro qarori | `ip route get 8.8.8.8` |
| `ip route add` | vaqtinchalik marshrut qo'shish | `sudo ip route add 10.5.0.0/16 via 172.17.0.254` |
| `ip route del` | marshrutni o'chirish | `sudo ip route del 10.5.0.0/16` |
| `ip rule list` | jadvallar tartibi (policy routing) | `ip rule list` |
| `ip route show table all` | hamma jadvallar | `ip route show table all` |
| `ip -6 route` | IPv6 marshrutlari | `ip -6 route` |
| `tcpdump -ni IFACE host IP` | paket shu interfeysdan o'tyaptimi | `sudo tcpdump -ni eth0 host 10.8.0.5` |

## Best practices

- Avval `ip route get IP`, keyin xulosa: ayniqsa VPN, Docker va ko'p marshrutli serverlarda.
- Marshrutni avval `ip route add` bilan sinang, ishlasa doimiy sozlamaga yozing.
- Masofadagi serverda `default` marshrutga tegishdan oldin veb-konsol kirishini tayyorlang yoki **avval** avtomatik qaytarishni rejalang:

```bash
sudo systemd-run --on-active=60 ip route del 192.168.100.0/24   # 60 soniyadan keyin o'zi o'chiradi
sudo ip route add 192.168.100.0/24 via 172.17.0.254             # SSH uzilsa ham taymer ishlaydi
```

- `ip route add ... && sleep 60 && ip route del ...` ham shu g'oya, lekin SSH uzilsa, shell bilan birga `sleep` ham o'lishi mumkin. Uni faqat `tmux` ichida ishlating.

## Ko'p uchraydigan xatolar

- `RTNETLINK answers: Operation not permitted` — `sudo` kerak.
- `Error: Nexthop has invalid gateway` — gateway bevosita ulangan subnetda emas. Masalan, `eth0` `172.20.0.0/16` da bo'lsa, `172.17.0.254` gateway bo'la olmaydi. Ko'pincha gateway IP'si xato yozilgan.
  - Istisno uchun `dev IFACE onlink` bor: `sudo ip route add 192.168.100.0/24 via 172.17.0.254 dev eth0 onlink`. `onlink` faqat tekshiruvni chetlab o'tadi: gateway haqiqatan shu segmentda bo'lmasa, ARP javob bermaydi va paket yetib bormaydi.
- Nishon bilan gateway o'rnini almashtirish: avval nishon tarmoq, `via` dan keyin gateway.
- Butun subnet o'rniga bitta host IP'ni yozish.
- `ip route add` ni doimiy deb o'ylash.
- SSH orqali turib `default` marshrutni o'chirish — ulanish darhol uziladi.

## Mashq

1. Internetga qaysi gateway va interfeys orqali chiqasiz?

   <details><summary>Yechim</summary>

   `ip route get 8.8.8.8` → `8.8.8.8 via 172.17.0.1 dev eth0 src 172.17.0.3`. `via` — gateway, `dev` — interfeys, `src` — sizning IP'ingiz.
   </details>

2. Jadvalda `10.0.0.0/8 via 10.1.1.1`, `10.8.0.0/24 dev wg0` va `default` bor. `10.8.0.77` va `10.9.0.1` qayerdan ketadi?

   <details><summary>Yechim</summary>

   `10.8.0.77` — `wg0` dan (`/24` eng aniq). `10.9.0.1` — `10.1.1.1` orqali: u `/24` ga mos emas, `/8` esa `default` dan aniqroq.
   </details>

3. `/26` da nechta ishlatiladigan host bor?

   <details><summary>Yechim</summary>

   32 − 26 = 6 bit → 2⁶ = 64 manzil, 2 tasi band (tarmoq va broadcast) → 62 ta host.
   </details>

4. VM yoki konteynerda statik marshrut qo'shing, `ip route get` bilan tekshiring va o'chiring.

   <details><summary>Yechim</summary>

   ```bash
   GW=$(ip route | awk '/^default/ {print $3; exit}')
   sudo ip route add 192.168.100.0/24 via "$GW"
   ip route get 192.168.100.5       # via GW
   sudo ip route del 192.168.100.0/24
   ```

   Konteynerda `NET_ADMIN` huquqi kerak: `docker run -it --rm --cap-add=NET_ADMIN ubuntu bash`.
   </details>

## Recall

<details><summary>Bir IP'ga bir nechta marshrut mos kelsa, qaysi biri tanlanadi?</summary>

Eng uzun prefiksli (eng aniq). Prefikslar teng bo'lsa — kichikroq `metric`.
</details>

<details><summary>`default` marshrut nima?</summary>

`0.0.0.0/0`: boshqa hech bir qatorga mos kelmagan trafik uchun oxirgi chora.
</details>

<details><summary>`scope link` nimani bildiradi?</summary>

Tarmoq bevosita ulangan: gateway'siz, ARP orqali yetib boriladi.
</details>

<details><summary>Paket gateway orqali ketganda nishon IP o'zgaradimi?</summary>

Yo'q. Faqat Ethernet kadri gateway'ning MAC manziliga yuboriladi.
</details>

<details><summary>Yadro aniq bir IP uchun qaysi yo'lni tanlashini qanday bilasiz?</summary>

`ip route get IP`.
</details>

<details><summary>`Nexthop has invalid gateway` nega chiqadi?</summary>

Gateway bevosita ulangan subnetda emas.
</details>

<details><summary>Asimmetrik marshrut nima va qanday topiladi?</summary>

Javob so'rov kelgan yo'ldan emas, boshqasidan qaytadi va yo'qoladi. Ikkala tomonda `tcpdump` bilan topiladi.
</details>

<details><summary>Konteyner ichidagi `ip route` host jadvalini ko'rsatadimi?</summary>

Yo'q, konteynerning o'z network namespace'i va o'z jadvali bor.
</details>

## Manbalar

- [lab.42.uz](http://lab.42.uz): [Marshrut jadvallari (ip route)](https://lab.42.uz/darslar/net/5).
- Notion draft: "Marshrut jadvallari (ip route)".
- `man ip-route`, `man ip-rule`, `man systemd-run`.
