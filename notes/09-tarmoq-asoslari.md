---
tags:
  - networking
  - dns
  - ports
---
# 09 · Tarmoq asoslari

> **Nega kerak:** dasturlar bir-biri bilan tarmoq orqali gaplashadi. "Sayt ochilmayapti" — DevOps'ning kundalik savoli, va javob har doim pastdan yuqoriga tekshirishdan boshlanadi: IP, host, DNS, port, ilova.

## Tushunchalar

**IP, port, protocol**

- Bitta mashina ichida protsesslar fayl va signal orqali gaplashadi; mashinalar orasida — tarmoq orqali.
- **IP** — mashinaning manzili (bino raqami). IPv4: 0–255 oralig'idagi 4 ta son (`192.168.1.10`), jami ~4,3 mlrd — dunyoga yetmaydi. IPv6: 16-lik, `:` bilan ajratilgan uzun manzil (`2001:db8::1`).
- **Port** — mashina ichidagi aniq dastur (xona/eshik). `IP:port` = qaysi mashinaning qaysi dasturi. Raqamlar 0–65535; 1024 dan kichik portni ochish uchun root huquqi kerak.
- Bitta portni bir vaqtda faqat **bitta protsess** tinglay oladi. Band bo'lsa ikkinchi dastur `address already in use` bilan yiqiladi. (Istisno: bitta dasturning worker'lari bitta socket'ni bo'lishadi — masalan, `ss`da nginx bir nechta PID bilan chiqadi.)
- **Protocol** — dasturlar gaplashadigan til. TCP (ulanishli, ishonchli) va UDP (ulanishsiz, tez) — transport; HTTP, SSH TCP ustida ishlaydi; DNS asosan UDP 53; `ping` — ICMP (portsiz).
- Firewall'da port **TCP/UDP** bilan ochiladi (`22/tcp`), "HTTP" bilan emas.

**Asosiy portlar** (bular default — dastur boshqa portda ham ishlashi mumkin, portga qarab dasturni aniq bilib bo'lmaydi)

| Port | Dastur | Port | Dastur |
| --- | --- | --- | --- |
| 22 | SSH | 443 | HTTPS |
| 53 | DNS | 5432 | PostgreSQL |
| 80 | HTTP | 6379 | Redis |

**Private va public IP**

- Private (ichki) diapazonlar: `10.x.x.x`, `172.16–31.x.x`, `192.168.x.x`. Wi-Fi router ortidagi har qanday qurilma shunday IP oladi.
- `ip addr` sizga ichki IP'ni ko'rsatadi. Tashqi (public) IP'ni bilish uchun tashqi serverdan so'raysiz: `curl ifconfig.me`.

**DNS — nomlar xaritasi**

- DNS domen nomini IP'ga aylantiradi — IP'larni yodlab yurmaymiz.
- So'rov zanjiri: kompyuterning o'zi (kesh, `/etc/hosts`) → router → internet provayder → keyingi DNS serverlar.
- Domen registrar'dan olinadi, egasi subdomen qo'sha oladi (`lab.42.uz`, `chat.42.uz`). `dig` javobni ko'rsatadi.
- DNS rekordlar (A, AAAA, CNAME...) va domenni serverga ulash: **10 · Server va nginx**.

**127.0.0.1 va 0.0.0.0**

```txt
 dastur 127.0.0.1:8082 da tinglaydi  ->  faqat shu mashinadan:  curl localhost:8082
 dastur 0.0.0.0:8085 da tinglaydi    ->  hamma interfeys, tashqaridan ham:  http://SERVER_IP:8085

 internet --> :443 nginx (0.0.0.0) --proxy_pass--> 127.0.0.1:8082 app   (tashqaridan yopiq)
```

- `127.0.0.1` — loopback: so'rov mashinadan chiqmaydi, o'ziga qaytadi. `localhost` — shu IP'ning nomi.
- `0.0.0.0` (tinglash manzili sifatida) — "barcha interfeyslar": tashqaridan so'rov qabul qilish uchun.
- `--addr=:8085` kabi host'siz manzil ham odatda hamma interfeysni bildiradi.
- Brauzeringizdagi `localhost` — sizning kompyuteringiz, server emas. Serverdagi dasturni brauzerda `http://SERVER_IP:port` bilan ochasiz.

**HTTP javob kodlari (curl'da ko'rasiz)**

- `2xx` — OK (200, 201). `3xx` — boshqa joyda (301/302 + `Location` header). `4xx` — klient xatosi (401, 403, 404). `5xx` — server xatosi, ya'ni DevOps'niki. 502/503/504 tahlili: **10 · Server va nginx**.

**"Sayt ochilmayapti" — pastdan yuqoriga diagnostika**

| # | Savol | Buyruq | Yomon belgi |
| --- | --- | --- | --- |
| 1 | IP bormi, to'g'ri IP'ga murojaat qilyapmanmi? | `ip addr` | interfeysda `inet` yo'q, boshqa IP |
| 2 | Host javob beradimi? | `ping -c 4 HOST` | `100% packet loss` |
| 3 | Nom to'g'ri IP'ni beradimi? | `dig +short DOMEN` | bo'sh javob yoki eski/boshqa IP |
| 4 | Port ochiqmi, kim tinglayapti? | `sudo ss -tlnp` (serverda) | port ro'yxatda yo'q yoki `127.0.0.1` da |
| 5 | Ilova javob beradimi? | `curl -v URL` | `Connection refused`, timeout, `5xx` |

- 4-qadam o'tsa-yu, tashqaridan baribir ulanmasa — firewall (ufw va cloud firewall): **10 · Server va nginx**.
- `Could not resolve host` — DNS muammosi. `Connection refused` — host'ga yetdi, lekin portda hech kim tinglamayapti. Timeout — paket yetib bormayapti yoki firewall tashlab yuboryapti.
- Muammo kimda ekanini bilish uchun **boshqa nuqtadan** tekshiring. Darsdagi misol: SSH ulanmadi → `ping` 100% loss → boshqa serverdan 0% loss → demak muammo o'z tarmog'imizda (provayder IP'ni bloklagan edi).
- 1- va 2-qadam orasida marshrutni ham tekshiring: `ip route get IP` paket qaysi interfeys va gateway orqali chiqishini aytadi (VPN va Docker'da ayniqsa kerak).

**Har qadam batafsil**

- IP va interfeys: **12 · Interfeyslar va ip addr**, marshrut: **17 · Marshrut jadvallari: ip route**.
- Host: **13 · ping va ICMP**. DNS: **14 · DNS: dig va resolv**.
- Port: **15 · Portlar va soketlar: ss**. Ilova: **16 · curl bilan HTTP**.

## Cheat-sheet

| Buyruq | Nima qiladi | Misol |
| --- | --- | --- |
| `ip addr` (`ip a`) | Interfeyslar va ularning IP'lari | `ip -4 addr` — faqat IPv4 |
| `ip -br a` | Qisqa ko'rinish: interfeys, holat, IP | `ip -br a` |
| `ip route get` | Shu IP'ga qaysi yo'l bilan boriladi | `ip route get 8.8.8.8` |
| `curl ifconfig.me` | Public IP'ni tashqi serverdan so'rash | |
| `ping` | ICMP: host javob beradimi, necha ms | `ping -c 4 8.8.8.8` |
| `dig` | DNS so'rov: nom qaysi IP'ga | `dig +short 42.uz` |
| `ss -tlnp` | TCP (`t`), listening (`l`), raqam bilan (`n`), protsess (`p`) | `sudo ss -tlnp \| grep :80` |
| `ss -ulnp` | Xuddi shu, UDP uchun | `sudo ss -ulnp \| grep :53` |
| `curl URL` | HTTP so'rov, javob tanasini chiqaradi | `curl localhost:8085` |
| `curl -v` | Verbose: request, response, header'lar | `curl -v http://github.com` |
| `curl -I` | Faqat header'lar (HEAD so'rov) | `curl -I https://42.uz` |
| `curl -L` | Redirect (`3xx`) ortidan boradi | `curl -L http://github.com` |
| `curl -X` / `-d` | Metod / so'rov tanasi (POST data) | `curl -X POST -d 'a=1' URL` |
| `wget` | Faylni yuklab olish | `wget URL` |

`dig` yo'q bo'lsa: `sudo apt install dnsutils`. Brauzer DevTools → Network → "Copy as cURL" — brauzerdagi so'rovni terminalda takrorlash.

`ss -tlnp` natijasini o'qish:

```txt
State  Local Address:Port   Process
LISTEN 0.0.0.0:22           users:(("sshd",pid=812,fd=3))     <- tashqaridan ochiq
LISTEN 127.0.0.1:8082       users:(("app",pid=1430,fd=7))     <- faqat ichkaridan
```

## Best practices

- Taxmin qilmang — zinapoya bo'yicha pastdan yuqoriga boring, har qadamni buyruq bilan tasdiqlang.
- Ichki servislarni (DB, Redis, nginx ortidagi app) `127.0.0.1` ga bog'lang. Ochiq qolgan 5432/6379 — butun tizimga yo'l.
- Tashqariga faqat kerakli portlarni oching (odatda 22, 80, 443).
- `ss -tlnp` ni `sudo` bilan ishlating — aks holda boshqa user protsesslari nomi ko'rinmaydi.
- `ping` javob bermasa darrov "server o'chgan" demang — ICMP bloklangan bo'lishi mumkin; `curl`/`ssh` bilan ham tekshiring.
- Brauzer kesh va redirect'larni yashiradi; aniq javob uchun `curl -v`.

## Ko'p uchraydigan xatolar

- Serverda ishlayotgan dasturni o'z brauzeringizda `localhost:8085` bilan ochishga urinish — `SERVER_IP:8085` kerak.
- Dastur `127.0.0.1` da tinglaydi-yu, tashqaridan kirishni kutish (yoki teskarisi: DB `0.0.0.0` da ochiq qolib ketadi).
- `ip addr` dagi `192.168.x.x` ni public IP deb boshqalarga berish.
- Port band bo'lsa yangi dastur ishga tushmaydi — `sudo ss -tlnp | grep :PORT` bilan egasini toping.
- `ufw` da port ochib, cloud firewall'ni unutish — ikkalasi ham ruxsat berishi kerak.

## Mashq

1. O'z IP'ingizni toping. U private'mi? Public IP bilan solishtiring.

   <details><summary>Yechim</summary>

   `ip addr` → `inet 192.168...` yoki `10...` bo'lsa private. `curl ifconfig.me` — public IP; ular farq qiladi (router NAT qiladi).
   </details>

2. `ping -c 4 8.8.8.8` va `ping -c 4 google.com` ni ishga tushiring. Ikkinchisi qo'shimcha nimani tekshiradi?

   <details><summary>Yechim</summary>

   Ikkinchisi avval DNS orqali nomni IP'ga aylantiradi. Birinchisi ishlab, ikkinchisi `Name or service not known` bersa — internet bor, DNS buzilgan. Natijada `time=` (ms) va `packet loss` ga qarang.
   </details>

3. `42.uz` qaysi IP'ga ishora qiladi? To'liq javobda qaysi bo'limni o'qiysiz?

   <details><summary>Yechim</summary>

   `dig +short 42.uz` — faqat IP. `dig 42.uz` — `ANSWER SECTION` da domen, TTL, rekord turi (`A`) va IP.
   </details>

4. Ikki xil manzilda server ishga tushirib, `ss` da farqni ko'ring.

   <details><summary>Yechim</summary>

   `python3 -m http.server 8000 --bind 127.0.0.1` → boshqa terminalda (yoki tmux pane'da) `sudo ss -tlnp | grep 8000` → `127.0.0.1:8000`. `curl -I localhost:8000` → `200 OK`. `Ctrl+C`, so'ng `--bind 0.0.0.0` bilan qayta yurgizing → `ss` da `0.0.0.0:8000`; endi boshqa qurilmadan `http://IP:8000` ochiladi (firewall ruxsat bersa).
   </details>

5. `curl -v http://github.com` ni ishga tushiring. Qaysi status kod va qaysi header redirect manzilini ko'rsatadi?

   <details><summary>Yechim</summary>

   `< HTTP/1.1 301 Moved Permanently` va `< Location: https://github.com/`. `curl -L` bilan redirect ortidan boradi. `>` — siz yuborgan, `<` — server qaytargan qatorlar.
   </details>

6. Do'stingiz: "`http://SERVER_IP:8085` ochilmayapti". Qadamlarni ayting.

   <details><summary>Yechim</summary>

   IP to'g'rimi (serverda `ip addr`, cloud panel) → `ping SERVER_IP` → domen bo'lsa `dig +short` → serverda `sudo ss -tlnp | grep 8085` — dastur tinglayaptimi va `127.0.0.1` da emasmi → serverning o'zida `curl -v localhost:8085`; ishlasa — tashqaridan `curl -v http://SERVER_IP:8085`. Ichkarida ishlab, tashqarida ishlamasa — firewall (sahifa 10).
   </details>

## Recall

<details><summary>IP va port farqi nima?</summary>

IP — mashinaning manzili, port — shu mashina ichidagi aniq dastur. Birgalikda: `IP:port`.
</details>

<details><summary>22, 53, 80, 443, 5432, 6379 portlari qaysi dasturlarniki?</summary>

SSH, DNS, HTTP, HTTPS, PostgreSQL, Redis.
</details>

<details><summary>`127.0.0.1` va `0.0.0.0` da tinglayotgan dastur farqi?</summary>

`127.0.0.1` — faqat shu mashinadan kirish mumkin. `0.0.0.0` — barcha interfeyslarda, tashqaridan ham.
</details>

<details><summary>`ss -tlnp` dagi har bir harf nimani bildiradi?</summary>

`t` — TCP, `l` — listening, `n` — numeric (nomga aylantirmaydi), `p` — process (PID va nom).
</details>

<details><summary>`ping` qaysi protocol'da ishlaydi va nimani o'lchaydi?</summary>

ICMP. Paket borib-qaytishini va qancha millisekund olishini; `packet loss` — yo'qolgan paketlar.
</details>

<details><summary>`dig` nima uchun kerak?</summary>

DNS so'rov yuboradi: domen qaysi IP'ga ishora qilayotganini ko'rsatadi.
</details>

<details><summary>`curl -v` oddiy `curl` dan nimasi bilan farq qiladi?</summary>

Yuborilgan request va qaytgan response header'larini, status kodni ham ko'rsatadi.
</details>

<details><summary>"Sayt ochilmayapti" zinapoyasining 5 qadami?</summary>

`ip addr` (IP) → `ping` (host) → `dig` (DNS) → `ss -tlnp` (port) → `curl -v` (ilova).
</details>

<details><summary>`Connection refused` va timeout farqi?</summary>

Refused — host'ga yetdi, lekin portda hech kim tinglamayapti. Timeout — paket yetib bormayapti yoki firewall tashlab yuboryapti.
</details>

<details><summary>`ip addr` `192.168.1.5` ko'rsatdi. Bu internetdagi manzilingizmi?</summary>

Yo'q, bu private IP (router ortida). Public IP'ni `curl ifconfig.me` bilan bilasiz.
</details>

<details><summary>Bitta portda ikkita dastur ishlay oladimi?</summary>

Yo'q. Portni bitta protsess egallaydi; ikkinchisi `address already in use` bilan yiqiladi.
</details>

## Manbalar

- Notion eski note: [Hafta 1](arxiv-hafta-1.md) — IP/port/protocol, portlar, tarmoq asboblari, diagnostika slaydi.
- [42.uz](http://42.uz): [SSH orqali dastur, curl va tmux](https://42.uz/course/devops/protsesslar-bash-skript-va-systemd/ssh-orqali-serverda-dasturni-ishga-tushirish-curl-va-tmux) — `--addr=:8085`, `curl localhost`.
- [42.uz](http://42.uz): [Ctrl+R va tmux](https://42.uz/course/devops/protsesslar-bash-skript-va-systemd/ctrlr-bilan-tarixdan-qidirish-va-tmux) — brauzerda `localhost` emas, `SERVER_IP`.
- [42.uz](http://42.uz): [nginx -t](https://42.uz/course/devops/protsesslar-bash-skript-va-systemd/nginx-t-konfiguratsiyani-tekshirish) — `proxy_pass http://127.0.0.1:8082` misoli.
- YouTube, Hafta 1: [IP va port](https://www.youtube.com/watch?v=sHhTKILZo_w&t=2407s), [ip addr, private IP](https://www.youtube.com/watch?v=sHhTKILZo_w&t=2664s), [ping, ss](https://www.youtube.com/watch?v=sHhTKILZo_w&t=2698s), [curl -v](https://www.youtube.com/watch?v=sHhTKILZo_w&t=2748s), [5 qadamli diagnostika](https://www.youtube.com/watch?v=sHhTKILZo_w&t=2824s), [127.0.0.1 va 0.0.0.0](https://www.youtube.com/watch?v=sHhTKILZo_w&t=2903s), [curl 301 demo](https://www.youtube.com/watch?v=sHhTKILZo_w&t=5739s).
- YouTube, Hafta 2: [HTTP status kodlar](https://www.youtube.com/watch?v=35cfPugay84&t=2496s), [jonli debug: SSH ulanmayapti](https://www.youtube.com/watch?v=35cfPugay84&t=4826s).
