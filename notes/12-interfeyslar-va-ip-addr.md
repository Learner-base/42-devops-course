---
tags:
  - networking
  - ip
  - interfaces
---
# 12 · Interfeyslar va ip addr

> **Nega kerak:** tarmoq tekshiruvi eng pastdan boshlanadi: interfeys yoqilganmi va unda IP manzil bormi? Bu yerda javob "yo'q" bo'lsa, DNS yoki HTTP'ni tekshirish befoyda.

## Tushunchalar

### Tarmoq qatlamlari va diagnostika

- Tarmoq bir-birining ustiga qurilgan qatlamlardan iborat. Har qatlam pastdagisiga tayanadi va o'z savoliga javob beradi.

| Qatlam | Savol | Vositalar |
| --- | --- | --- |
| Fizik / kanal (L1–L2) | kabel ulanganmi, interfeys yoqilganmi, qo'shnining MAC manzili ko'rinyaptimi? | `ip link`, `ip neigh` |
| Tarmoq (L3, IP) | manzilim bormi, paket qaysi yo'l bilan ketadi? | `ip addr`, `ip route`, `ping` |
| Transport (L4, TCP/UDP) | port ochiqmi, ulanish o'rnatiladimi? | `ss`, `nc`, `tcpdump` |
| Ilova (L7) | DNS, HTTP, TLS to'g'ri javob beryaptimi? | `dig`, `curl`, `openssl` |

- Diagnostikaning oltin qoidasi: **pastdan yuqoriga**. 5 qadamli zinapoya: **09 · Tarmoq asoslari**.

### Interfeyslar

- **Interfeys** — tizimning tarmoqqa "eshigi". U fizik (tarmoq kartasi) yoki virtual (dasturiy) bo'lishi mumkin.

| Interfeys | Nima |
| --- | --- |
| `lo` | loopback — mashinaning o'zi bilan gaplashishi (`127.0.0.1`), tashqariga chiqmaydi |
| `eth0`, `ens3`, `enp0s3` | fizik yoki virtual tarmoq kartasi |
| `wlan0`, `wlp...` | simsiz tarmoq (Wi-Fi) |
| `veth...` | virtual juftlik — konteynerni host bilan bog'laydigan "kabel" |
| `docker0`, `br0` | ko'prik (bridge) — virtual kommutator |
| `wg0`, `tun0` | VPN tunnellari |

### `ip addr` natijasini o'qish

```bash
ip -brief addr        # qisqasi: ip -br a
```

```txt
lo        UNKNOWN  127.0.0.1/8 ::1/128
eth0@if12 UP       172.17.0.3/16
│    │    │        └── IP manzil / prefiks uzunligi (CIDR)
│    │    └─────────── holat: interfeys yoqilgan
│    └──────────────── veth juftligining narigi tomonidagi (host'dagi) interfeys raqami
└───────────────────── interfeys nomi
```

- `lo` uchun `UNKNOWN` — normal holat, xato emas.
- To'liq tafsilot (MAC, MTU, holat): `ip addr show eth0`.

### CIDR va ARP

- **CIDR** (Classless Inter-Domain Routing) — IP manzil va prefiks uzunligi yozuvi: `172.17.0.3/16`. `/16` — birinchi 16 bit tarmoq qismi, qolgani shu tarmoq ichidagi qurilmalar uchun. Prefiks haqida batafsil: **17 · Marshrut jadvallari: ip route**.
- **ARP** (Address Resolution Protocol) — bir tarmoq ichida IP manzil bo'yicha qurilmaning **MAC manzilini** topadi. Paket qo'shniga aynan MAC bo'yicha yetkaziladi. Topilgan juftliklar jadvali: `ip neigh`. Docker'da bitta bridge'dagi konteynerlar ham bir-birini shunday topadi.

### `ip` va `ifconfig`

- `ifconfig`, `route`, `arp` va `netstat` eski `net-tools` paketidan; zamonaviy tizimlarda ko'pincha o'rnatilmagan.
- `iproute2` (`ip`, `ss`, `tc`) — hozirgi standart. U yangi imkoniyatlarni ham biladi: namespace'lar, bitta interfeysda bir nechta manzil, policy routing.

| Eski | Yangi |
| --- | --- |
| `ifconfig` | `ip addr`, `ip link` |
| `route -n` | `ip route` |
| `arp -n` | `ip neigh` |
| `netstat -tlnp` | `ss -tlnp` |

### Vaqtinchalik va doimiy manzil

- `ip addr add` bilan qo'shilgan manzil **vaqtinchalik**: qayta yuklashda yo'qoladi.
- Doimiy sozlama distributivning tarmoq vositasida yoziladi: `netplan` (Ubuntu), `NetworkManager` yoki `systemd-networkd`.

## Cheat-sheet

| Buyruq | Nima qiladi | Misol |
| --- | --- | --- |
| `ip a` | interfeyslar va manzillar (`ip addr`) | `ip -4 a` — faqat IPv4 |
| `ip -br a` | qisqa ko'rinish: nom, holat, IP | `ip -br a` |
| `ip addr show IFACE` | bitta interfeys tafsiloti | `ip addr show eth0` |
| `ip link` | L2 holati: UP/DOWN, MAC, MTU | `ip -br link` |
| `ip -s link` | statistika: baytlar, xatolar, tashlangan paketlar | `ip -s link show eth0` |
| `ip neigh` | qo'shnilar: IP ↔ MAC (ARP jadvali) | `ip neigh` |
| `ip r` | marshrutlar (`ip route`) | `ip r` |
| `ip -j` | JSON formatda, skriptlar uchun | `ip -j addr \| jq '.[].ifname'` |
| `ip -c` | rangli chiqarish | `ip -c a` |
| `ip addr add` / `del` | vaqtinchalik manzil qo'shish / olib tashlash | `sudo ip addr add 10.0.0.5/24 dev eth0` |

## Best practices

- Tekshiruvni `ip -br a` dan boshlang: bitta qarashda qaysi interfeys `UP` va qaysi IP borligi ko'rinadi.
- Yangi skript va hujjatlarda `ifconfig`/`netstat` o'rniga `ip` va `ss` yozing.
- Skriptda matnni `grep`/`awk` bilan kesmasdan, `ip -j` va `jq` dan foydalaning.
- Manzilni avval `ip addr add` bilan sinang, ishlasa doimiy sozlamaga (`netplan` va h.k.) yozing.

## Ko'p uchraydigan xatolar

- Interfeysda manzil yo'q turib, DNS yoki HTTP'dan xato qidirish.
- `ip addr add` ni doimiy deb o'ylash — reboot'dan keyin manzil yo'qoladi.
- `lo` ning `UNKNOWN` holatini nosozlik deb hisoblash.
- Qo'shimcha manzilni prefikssiz yozish: `10.0.0.5` = `/32`, ya'ni faqat shu bitta manzil, tarmoq emas.
- ARP'ni DNS bilan adashtirish: DNS nomni IP'ga, ARP esa IP'ni MAC'ga aylantiradi.

## Mashq

1. Mashinangizdagi interfeyslarni qisqa ko'rinishda chiqaring. Qaysi biri loopback, qaysi biri tashqi tarmoqqa chiqadi?

   <details><summary>Yechim</summary>

   `ip -br a`. `lo` — loopback (`127.0.0.1`). `UP` holatidagi va `inet` manzili bor `eth0`/`ens3`/`wlp...` — tarmoqqa chiqadigan interfeys. Aniq qaysi biri internetga chiqishini `ip route` dagi `default ... dev IFACE` aytadi.
   </details>

2. Asosiy interfeysning MAC manzili va MTU qiymatini toping.

   <details><summary>Yechim</summary>

   `ip addr show eth0` (o'z interfeysingiz nomini yozing): `link/ether 02:42:ac:11:00:03` — MAC, `mtu 1500` — MTU.
   </details>

3. Interfeysga ikkinchi, vaqtinchalik manzil qo'shing, tekshiring va olib tashlang.

   <details><summary>Yechim</summary>

   ```bash
   sudo ip addr add 10.99.0.1/24 dev eth0
   ip -br a show eth0          # ikkala manzil ham ko'rinadi
   sudo ip addr del 10.99.0.1/24 dev eth0
   ```

   Masofadagi serverda **o'zingiz ulangan** manzilni o'chirmang — SSH uziladi.
   </details>

4. Gateway'ga `ping` yuboring, keyin uning MAC manzilini ARP jadvalidan toping.

   <details><summary>Yechim</summary>

   ```bash
   ip route | grep default     # default via 172.17.0.1 dev eth0
   ping -c 1 172.17.0.1
   ip neigh                    # 172.17.0.1 dev eth0 lladdr 02:42:... REACHABLE
   ```
   </details>

## Recall

<details><summary>Tarmoq diagnostikasi qaysi yo'nalishda boradi va nega?</summary>

Pastdan yuqoriga: L1–L2 → IP → TCP/UDP → ilova. Har qatlam pastdagisiga tayanadi: interfeysda manzil bo'lmasa, DNS yoki HTTP baribir ishlamaydi.
</details>

<details><summary>`lo` interfeysi nima uchun kerak?</summary>

Loopback: mashina o'zi bilan gaplashadi (`127.0.0.1`), paket tashqariga chiqmaydi.
</details>

<details><summary>`eth0@if12` dagi `@if12` nimani bildiradi?</summary>

Bu `veth` juftligining bir uchi; 12 — narigi uchidagi (host tomonidagi) interfeys raqami.
</details>

<details><summary>ARP nima qiladi?</summary>

Bir tarmoq ichida IP manzil bo'yicha MAC manzilni topadi. Jadvali: `ip neigh`.
</details>

<details><summary>`ifconfig`, `route -n`, `arp -n`, `netstat -tlnp` o'rniga nima ishlatiladi?</summary>

`ip addr` / `ip link`, `ip route`, `ip neigh`, `ss -tlnp`.
</details>

<details><summary>`ip addr add` bilan qo'shilgan manzil reboot'dan keyin qoladimi?</summary>

Yo'q. Doimiy sozlama `netplan`, `NetworkManager` yoki `systemd-networkd` orqali yoziladi.
</details>

<details><summary>`ip` dagi `-br`, `-s`, `-j` nima qiladi?</summary>

`-br` — qisqa ko'rinish, `-s` — statistika, `-j` — JSON.
</details>

## Manbalar

- [lab.42.uz](http://lab.42.uz): [Interfeyslar va ip addr](https://lab.42.uz/darslar/net/0).
- Notion draft: "Interfeyslar va ip addr".
- `man ip`, `man ip-address`, `man ip-neighbour`.
