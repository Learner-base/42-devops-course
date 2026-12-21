---
tags:
  - networking
  - protocols
  - tcp
  - http
  - ssh
---
# 11 · Muloqot: IP, port va protokollar

> **Nega kerak:** har bir ulanish — SSH, sayt, DB — bir nechta qatlam ustida turadi: IP paketni kompyutergacha, port dasturgacha yetkazadi, TCP yoki UDP esa yetkazish qoidasini belgilaydi. Biror narsa ishlamasa, muammo qaysi qatlamda ekanini topish kerak.

## Tushunchalar

### Protokol va qatlamlar

- **Protokol** — ikki tomon ma'lumotni qanday tuzilishda almashishi haqidagi kelishuv. U brauzer bilan server yoki telefon bilan kompyuter qanday "gaplashishini" belgilaydi.
- Kompyuterda hamma narsa bayt. Protokol shu baytlarni qanday o'qishni aytadi: HTTP/1.1 sarlavhalari oddiy matn, ko'p boshqa protokollar esa ikkilik (binary) format.
- Protokollar bir-birining ustiga quriladi:

```txt
 HTTP/1.1, HTTP/2, SSH, WebSocket, gRPC   <- dasturlar tili
 TCP          |  UDP (+ QUIC -> HTTP/3)   <- yetkazish qoidasi, port
 IP           (ping: ICMP)                <- manzil, paketni kompyutergacha yetkazadi
```

- Oddiy dastur IP paketni o'zi yubormaydi: operatsion tizim unga tayyor transport beradi — TCP yoki UDP.

### IP — Internet Protokoli

- IP — protokol, IP manzil esa shu protokoldagi raqam. Internetdagi deyarli hamma narsa IP ustiga qurilgan.
- Butun dunyo bo'ylab **rauterlar** o'rnatilgan va ular bir-biriga ulangan. Sizning kompyuteringiz uydagi rauterga ulanadi.
- Ma'lumot **paket** bo'lib yuboriladi, xuddi pochtadek: har rauter butun yo'lni bilmaydi, paketdagi manzilga qarab uni faqat keyingi rauterga uzatadi (routing — "marshrut").
- Internetdagi yirik rauterlarning ishi uydagi rauternikiga o'xshaydi: paketni qabul qilib, keyingisiga jo'natish.
- **IP — resurs**, xuddi PID yoki fayl deskriptori kabi. O'zingizga istalgan manzilni e'lon qila olmaysiz: manzillar hududlar va tashkilotlarga taqsimlanadi, so'ng qurilmalarga **tayinlanadi**. Masalan, noutbuk uydagi Wi-Fi'ga ulanganda rauter unga mahalliy tarmoqdagi IP beradi.
- Uy rauteri internetdan kelgan javobni qaysi qurilmaga berishni portga qarab biladi: ulanishni qaysi qurilma boshlaganini eslab qoladi. Bu **NAT**.
- IPv4 — 0–255 oralig'idagi 4 ta son, jami ~4,3 mlrd manzil: yetmaydi, yechim — IPv6. Private va public IP: **09 · Tarmoq asoslari**.
- IP yetkazishni **kafolatlamaydi** ("best effort"): paket yo'qolishi mumkin va IP uni qayta yubormaydi. Aks holda tarmoq qayta yuborilgan paketlarga to'lib ketardi. Yetkazishni yuqoridagi protokol (TCP) nazorat qiladi.
- Paket bir necha rauterdan o'tadi, har o'tish — **hop**. Yo'lni `traceroute` ko'rsatadi (Ubuntu'da: `sudo apt install traceroute`).
  - birinchi hop — uy rauteri, keyingilari — provayder va boshqa tarmoqlar;
  - `ms` — shu rauterga borib-qaytish vaqti; vaqt keskin sakrasa (6 → 36 ms), paket uzoq masofani bosib o'tgan;
  - `* * *` — javob kelmadi. Ko'p rauterlar ataylab javob bermaydi, bu har doim ham nosozlik emas;
  - bir tarmoqdagi kompyuterga yo'l bitta hop bo'ladi.
- Har paketda **TTL** (time to live) bor: uni yuboruvchi belgilaydi, ko'pi bilan 255. Har rauter uni 1 ga kamaytiradi; 0 ga yetsa paket tashlab yuboriladi — adashgan paket tarmoqda abadiy aylanmaydi. Linux'dagi `traceroute` odatda 30 hopgacha tekshiradi. Odatiy boshlang'ich qiymat: Linux — 64, Windows — 128.
- `mtr` — `traceroute` va `ping` birga: har hop bo'yicha kechikish va yo'qotish. Batafsil: **13 · ping va ICMP**. Paketning keyingi manzili qanday tanlanadi: **17 · Marshrut jadvallari: ip route**.

### TCP — ishonchli yetkazish

- **TCP** (Transmission Control Protocol, uzatishni boshqarish protokoli) IP ustiga qurilgan va ma'lumot yetib borishini nazorat qiladi.
- Ma'lumotdan oldin **handshake** — 3 qadamli kelishuv: "bormisan, qabul qilishga tayyormisan?"

```txt
mijoz ──► SYN ──────► server
mijoz ◄── SYN-ACK ◄── server
mijoz ──► ACK ──────► server
```

- Qabul qiluvchi kelgan qismlarni **ACK** (tasdiq) bilan tasdiqlaydi. Tasdiq kelmasa, TCP o'sha qismni qayta yuboradi.
- Rasm kabi katta ma'lumot bitta paketga sig'maydi: TCP uni bo'laklarga bo'lib, har biriga **tartib raqami** (sequence number) beradi. Qabul qiluvchi bo'laklarni shu raqamlar bo'yicha to'g'ri tartibda yig'adi, yo'qolgani qayta yuboriladi. Shu nazorat uchun TCP sekinroq.
- TCP ulanishga asoslangan (connection-based): handshake'dan keyin ulanish mavjud, undan o'qiysiz va unga yozasiz.
- Brauzer bilan veb-server, SSH, server bilan noutbuk, DB — hammasi TCP ustida ishlaydi.

### UDP va ping

- **UDP** (User Datagram Protocol) — IP ustidagi yupqa qatlam. U asosan port qo'shadi va ma'lumot buzilmaganini tekshiradi.
- TCP'dan farqli o'laroq, UDP:
  - oldindan ulanish o'rnatmaydi;
  - yetib borganini tekshirmaydi va qayta yubormaydi;
  - bo'laklarning tartibini nazorat qilmaydi.
- UDP jo'natadi-yu, davomini kuzatmaydi — suv sepgandek. Yo'qolganini tiklash kerak bo'lsa, buni dasturning o'zi qiladi. Qo'shimcha yuki juda kam, shuning uchun tez; bir vaqtda ko'pchilikka jo'natishda (broadcast) ham ishlatiladi.

| | TCP | UDP |
| --- | --- | --- |
| Ulanish o'rnatish | bor (handshake) | yo'q |
| Yetib borishini nazorat qilish | bor | yo'q |
| Tartibni saqlash | bor | yo'q |
| Qo'shimcha yuk | ko'proq | juda kam |

- Biror narsa ishlamasa, muammo qaysi qatlamda ekanini topish kerak. Birinchi tekshiruv — "internet ishlayaptimi?": `ping`.
- `ping` TCP ham, UDP ham emas: u to'g'ridan-to'g'ri IP ustidagi **ICMP** protokolidan foydalanadi. `Ctrl+C` dan keyingi hisobot: `transmitted` (yuborildi), `received` (javob keldi), `packet loss` (yo'qolgan %), `round-trip` (borib-qaytish vaqti).
- `100% packet loss` har doim ham "server o'chgan" emas: ko'p server va firewall'lar ICMP'ga javob bermaydi. Sinov uchun javob bermaydigan manzil: `ping 192.0.2.1` (hujjatlar uchun ajratilgan).

### Port va netcat

- IP manzil paketni **kompyutergacha** yetkazadi. Kompyuter esa paketni qaysi **dasturga** berishni bilishi kerak — buni **port** raqami hal qiladi. IP — bino manzili, port — xonadon raqami. Asosiy portlar: **09 · Tarmoq asoslari**.
- Port faqat serverda emas: har ulanishda **mijozning ham** IP va porti bor (portni odatda OS o'zi tanlaydi), javob aynan shu joyga qaytadi. Har ulanish 4 ta qiymat bilan ajratiladi:

```txt
mijoz IP : mijoz porti  ◄──►  server IP : server porti
```

- Port — 16 bitli son: eng kattasi **65535**. `nc -l 65567` xato beradi.
- Dastur portni OS'dan so'raydi: **1024 dan past** portlar imtiyozli (Linux'da odatda faqat root), undan yuqorisi bo'sh bo'lsa oddiy user'ga ham beriladi, band port berilmaydi.
- **netcat** (`nc`, `netcat` yoki `ncat`) — ulanishlarni sinash uchun kichik vosita. Bir qator bilan server:

```bash
nc -l 8001              # 1-kompyuter: 8001-portni eshitadi (-l = listen)
nc SERVER_IP 8001       # 2-kompyuter: ulanadi; yozilgan qator narigi tomonda chiqadi
```

- `nc -l` bitta ulanishni qabul qiladi; bir tomon `Ctrl+C` qilsa, ulanish yopiladi va qayta eshitish uchun buyruqni qayta yurgizasiz.
- netcat shifrlamaydi va kim ulanayotganini tekshirmaydi — u orqali parol yoki maxfiy ma'lumot yubormang.

### netstat va ulanishlar

- `ps` protsesslarni, **`netstat`** tarmoq holatini ko'rsatadi: kim kimga, qaysi IP, port va protokol bilan ulangan. Ubuntu'da: `sudo apt install net-tools`. Zamonaviy o'rinbosari — `ss` (**15 · Portlar va soketlar: ss**).

| Ustun | Ma'nosi |
| --- | --- |
| `Proto` | protokol (`tcp`, `tcp6`, `udp`) |
| `Local Address` | shu kompyuterdagi manzil va port |
| `Foreign Address` | narigi tomonning manzili va porti |
| `State` | TCP ulanish holati |

- `ESTABLISHED` — ulanish o'rnatilgan. `TIME_WAIT` — ulanish yopilgan, tizim kechikkan paketlar uchun biroz kutyapti. UDP'da ulanish tushunchasi yo'q.
- `CLOSE_WAIT` ko'payib borsa — ilova xatosi: qarshi tomon ulanishni yopgan, ilova esa soketni yopmayapti.
- `unix` bilan boshlangan qatorlar tarmoqqa chiqmaydi — bitta kompyuter ichidagi dasturlar aloqasi (Unix socket).
- Kalitlar: `-a` barchasi, `-l` faqat eshitayotganlar, `-n` raqamlar, `-p` PID va dastur, `-c` uzluksiz yangilash, `-W` keng (manzillar qirqilmaydi).
- Portni taxmin qilmang: servis qaysi portda ishlashini uning unit faylidagi `ExecStart` qatori aytadi (masalan, `jprq http 8081` → 8081), keyin `netstat | grep 8081`. Unit fayllar: **08 · Systemd va service fayllar**.

### Bitta serverga nechta ulanish

- "Port 65 mingta, demak 65 ming mijoz" — **xato**. Hamma mijoz serverning bitta portiga (masalan, 443) ulanadi; ulanishlar mijozning IP va porti bilan farqlanadi.
- Haqiqiy chegara — **ochiq fayllar soni**. Unix'da hamma narsa fayl: har ulanish protsess uchun ochiq fayl (fayl deskriptori). Joriy limit: `ulimit -n` (ko'pincha 1024). Xotira va CPU ham yetishi kerak.
- Tajriba: Python'da 10 000 ta faylni ochib, ro'yxatda **ochiq saqlasangiz**, `OSError: [Errno 24] Too many open files: 'file_1021'` chiqadi — 1021 ta fayl + boshidan band 0, 1, 2 = 1024. Ro'yxatsiz siklda Python eski faylni o'zi yopadi, shuning uchun xato chiqmaydi.
- Joriy shell uchun limitni oshirish: `ulimit -n 4096`. Ko'r-ko'rona oshirmang: oddiy dastur minglab fayl ochsa, ko'pincha bu xato (fayllar yopilmayapti). Server dasturida esa har ulanish — ochiq fayl, limitni ongli ravishda oshirish kerak.
- WhatsApp (2011): bitta serverda 1 milliondan ortiq TCP ulanish — `netstat -an | grep -c EST` (FreeBSD + Erlang, 24 CPU, ~100 GB RAM, OS sozlamalari o'zgartirilgan). Ulanish ochiq bo'lishi hammasi bir lahzada so'rov yuborayotganini bildirmaydi — ko'pi kutib turadi.
- "Dastur nechta mijozga xizmat qilishi faqat kodga bog'liq" deb o'ylash xato. DevOps muhandisi tizimni ham sozlaydi: ochiq fayllar limiti, portlar diapazoni va tarmoq parametrlari. To'g'ri sozlangan bitta server juda ko'p ulanishni ushlab turishi mumkin.
- Til ham muhim: million og'ir protsess/thread ochib bo'lmaydi (context switching). Erlang protsesslari va Go goroutine'lari yengil; Node.js asosan bitta thread'da, ko'p yadro uchun bir nechta protsess yuritiladi.
- Qaysi ulanishga ma'lumot kelganini tez topish — **I/O multiplexing**: dastur yadrodan "qaysi birida ma'lumot bor, ayt" deb so'raydi (Linux'da `epoll`, FreeBSD/macOS'da `kqueue`).

### HTTP: so'rov va javobni qo'lda yozish

- **HTTP** — brauzer va server gaplashadigan til. HTTP/1.1 matnga asoslangan: so'rov va javobni o'qish ham, qo'lda yozish ham mumkin.
- `nc -l 8001` ni ishga tushirib, brauzerda `http://localhost:8001` ni oching — terminalda brauzer so'rovi chiqadi:

```txt
GET / HTTP/1.1
Host: localhost:8001
Connection: keep-alive
Accept: text/html,...
User-Agent: ...
```

- Birinchi qator: **metod** (`GET` — nima qilmoqchimiz), **yo'l** (`/` — qaysi resurs), **versiya** (`HTTP/1.1`). Keyingilari — headerlar, `Nom: qiymat`.
- `Host` header muhim: bitta serverda bir nechta domen bo'lsa, nginx yoki tunnel (jprq) shu header bo'yicha so'rovni kerakli saytga yuboradi.
- So'rovda `Cookie` qatori ham bo'lishi mumkin (sessiya kalitlari) — uni skrinshot qilib ko'rsatmang, sinovni brauzerning yashirin oynasida qiling.
- Javob tuzilishi (RFC 9110/9112; videodagi RFC 2616 — eski):

```txt
HTTP/1.1 200 OK               <- versiya, status kod, izoh (so'rovdan farqli, versiya boshida)
Content-Type: text/html
Content-Length: 29
                              <- bo'sh qator: headerlar tugadi
<h1>Salom, Devopschilar!</h1>
```

- Status kodlar: `1xx` ma'lumot, `2xx` muvaffaqiyat, `3xx` yo'naltirish, `4xx` mijoz xatosi, `5xx` server xatosi.
- Har header qatori **CR LF** (`\r\n`) bilan tugaydi. vim yoki terminalga `\r\n` deb yozish — oddiy matn; haqiqiy belgilarni `printf` hosil qiladi.
- Brauzer javob qayerda tugashini bilishi kerak: `Content-Length` (body baytlari, `wc -c body.html`) yoki javobdan keyin ulanishni yopish.
- Faylni netcat'ga berish: `nc -l 8001 < response.http` (`<` faylni stdin'ga ulaydi).

### WebSocket, gRPC va HTTP/3

- Mobil va desktop ilovalar o'zi TCP ulanish ochib, uning ustiga o'z protokolini qura oladi. Brauzerdagi sahifa esa xom TCP ocha olmaydi — ikki tomonlama doimiy aloqa (chat) uchun **WebSocket** ishlatadi: u HTTP so'rovi bilan boshlanib, doimiy ulanishga aylanadi. nginx'da WebSocket proxy: **10 · Server va nginx**.
- **gRPC** — asosan serverlar o'rtasida; HTTP/2 ustida, ya'ni **TCP** orqali ishlaydi (UDP emas). Brauzer uchun — gRPC-Web.
- HTTP/1.1 va HTTP/2 — TCP ustida. **HTTP/3** — **QUIC** ustida, QUIC esa **UDP** ustida (Google'da boshlangan); yetkazishni QUIC o'zi nazorat qiladi.
- HTTP/3 ulanishni tezroq o'rnatadi va TCP'dagi bir muammoni kamaytiradi: bitta yo'qolgan paket boshqa oqimlarni ham kutdirib qo'yishi (**head-of-line blocking**). Lekin har doim ham tezroq emas — tarmoq sharoitiga bog'liq.

### Papkani veb-server qilish: python http.server

- Joriy papkani brauzerda ochish: `python3 -m http.server` (8000-port, hamma interfeysda — tarmoqdagilar ham ko'radi). Faqat o'zingiz uchun: `python3 -m http.server 8000 --bind 127.0.0.1`.
- Maxfiy fayllar bor papkada ishga tushirmang: server papkadagi hamma faylni beradi.
- So'rovda fayl nomi bo'lmasa, server `index.html` ni qidiradi. Topilmasa, `http.server` fayllar ro'yxatini (directory listing) ko'rsatadi; nginx'da bu odatda o'chirilgan.

### Firewall: ufw

- **Firewall** (tarmoq to'sig'i) kompyuterga kim va qaysi portdan ulana olishini nazorat qiladi. Yoqilgan firewall'da odatiy qoida: kiruvchi ulanishlar yopiq (faqat ruxsat berilgan portlar ochiq), chiquvchilar ochiq.
- Ubuntu'da **ufw** odatda boshida o'chiq. `allow` — ruxsat, `deny` — taqiq; protokol bilan: `8000/tcp`, `8000/udp`. Holat: `sudo ufw status`.
- Masofadagi serverda **avval SSH portiga ruxsat**, keyin `enable` — aks holda o'zingiz ham kira olmaysiz.
- Portlar bor-yo'g'i 65535 ta: `nmap` kabi vosita ularni tez tekshirib chiqadi. "Portimni hech kim topolmaydi" — himoya emas, keraksiz portlarni yoping. `nmap` ni faqat o'zingizning (yoki ruxsat berilgan) serveringizga ishlating.
- Cloud firewall va VM'ni birinchi sozlash: **10 · Server va nginx**.

### SSH — xavfsiz shell

- **SSH** (Secure SHell) — eng muhim protokollardan biri. U ikki kompyuterni **shifrlangan** ulanish bilan bog'laydi: masofadagi kompyuterning shell'ida xavfsiz ishlaysiz. SSH orqali fayl ham yuborish va olish mumkin (`scp`, `rsync`).
- Serverda **sshd** demoni ishlashi kerak, odatda 22-portda. Ikki dastur — ikki sozlama: `/etc/ssh/ssh_config` — **mijoz** (siz boshqa joyga ulanganda), `/etc/ssh/sshd_config` — **server** (sizga ulanishganda). Farqi bitta `d` harfi.
- `passwd` — VM'ga kirgandan keyin shu user parolini o'zgartiradi. Parol ochiq saqlanmaydi: uning **xeshi** `/etc/shadow` da (faqat root o'qiydi; qo'lda tahrirlamang). Parolni oddiy faylda emas, parol menejerida saqlang; ekranda ko'rinib qolsa — darhol almashtiring.
- `~/.ssh` papkasi:
  - **`known_hosts`** (sizda) — siz tanigan **serverlar**ning kalitlari. Birinchi ulanishda SSH fingerprint ko'rsatib so'raydi; "yes" desangiz saqlaydi. Keyin server kaliti kutilmaganda o'zgarsa — katta ogohlantirish: kimdir o'zini server qilib ko'rsatayotgan bo'lishi mumkin.
  - **`authorized_keys`** (serverda) — shu hisobga **kirishga ruxsat berilgan** public key'lar, har qatorda bitta. Fayl har ulanishda o'qiladi — sshd'ni reload qilish shart emas. Ishlatilmaydigan kalitlarni o'chiring (o'zingiz kirayotganini emas).
- `ssh-keygen` — yangi kalit juftligi: `id_ed25519` (private, ruxsati **600**) va `id_ed25519.pub` (public, 644). Shu nomli kalit bor bo'lsa, `Overwrite (y/n)?` ga `y` desangiz eski kalit yo'qoladi. Boshqalar o'qiy oladigan private key'ni SSH rad etadi (`UNPROTECTED PRIVATE KEY FILE`).
- **Passphrase** — private key faylini shifrlaydigan parol: kalit o'g'irlansa ham u bilan kirib bo'lmaydi. Haqiqiy ishda qo'ying.
- Private key — sizning shaxsingiz: uni olgan odam serverlaringizga kiradi va GitHub'ga sizning nomingizdan push qiladi. Public key — "ochiq pasport", bemalol ulashiladi.
- Kalitni serverga qo'yish: `cat ~/.ssh/id_ed25519.pub` → serverda `~/.ssh/authorized_keys` ning yangi qatoriga; yoki bitta buyruq `ssh-copy-id user@SERVER_IP`.
- Boshqa nomli kalit: `ssh -i ~/.ssh/kalit user@IP` (doimiy — `~/.ssh/config` da `IdentityFile`). Boshqa port: `ssh -p PORT user@HOST`. Oraliq server orqali: `ssh -J`.

| `sshd_config` parametri | Vazifasi |
| --- | --- |
| `ListenAddress` | qaysi IP'da eshitish (`0.0.0.0` — barcha IPv4) |
| `PermitRootLogin` | root bilan kirish |
| `PasswordAuthentication` | parol bilan kirish |
| `PubkeyAuthentication` | kalit bilan kirish |
| `PermitEmptyPasswords` | bo'sh parol (`no` bo'lishi kerak) |

- `#` bilan izohga olingan qator "yo'q" degani emas — parametr **odatiy qiymatiga** qaytadi. `PasswordAuthentication` ning odatiy qiymati `yes`, shuning uchun uni o'chirish uchun `no` deb aniq yozish kerak.
- Ubuntu'da servis nomi `ssh` (`sshd.service not found`). O'zgartirishdan keyin: `sudo sshd -t && sudo systemctl restart ssh`, haqiqiy qiymat — `sudo sshd -T | grep -i passwordauthentication`. Joriy SSH oynasini yopmang, yangisida tekshiring. To'liq tartib: **10 · Server va nginx**.
- Parol o'chirilganini tekshirish: `ssh -o PubkeyAuthentication=no -o PreferredAuthentications=password user@IP` → `Permission denied (publickey)`. Kalit ishlashini tekshirish: `ssh -o BatchMode=yes user@IP hostname` (parol so'ramaydi, kalit ishlamasa xato beradi).
- Faqat kalit bilan kirishning teskari tomoni: kalitli kompyuter yo'qolsa, serverga kira olmaysiz. Ikkinchi qurilma kalitini ham qo'shing yoki provayderning veb-konsolini biling.
- SSH ichidan yana SSH qilish mumkin; har `exit` bitta bo'g'in orqaga qaytaradi. Buyruq berishdan oldin promptdagi user va server nomiga qarang.
- Yaxshi tizimlarda production serverga qo'lda kirilmaydi: yangi versiyani CI/CD o'rnatadi.

## Cheat-sheet

| Buyruq | Nima qiladi | Misol |
| --- | --- | --- |
| `ping` | host javob beradimi (ICMP), borib-qaytish vaqti | `ping -c 4 8.8.8.8` |
| `traceroute` | paket qaysi rauterlardan (hop) o'tishini ko'rsatadi | `traceroute 42.uz` |
| `nc -l PORT` | portni eshitadigan oddiy server | `nc -l 8001` |
| `nc HOST PORT` | shu portga ulanish | `nc SERVER_IP 8001` |
| `nc -l PORT < fayl` | ulangan mijozga fayl mazmunini yuborish | `nc -l 8001 < response.http` |
| `netstat` | ulanishlar: protokol, manzillar, holat | `netstat -W` |
| `netstat -an \| grep -c EST` | o'rnatilgan ulanishlar soni | `netstat -an \| grep -c EST` |
| `ss -tn` | ochiq (established) TCP ulanishlar | `ss -tn state established` |
| `ulimit -n` | ochiq fayllar limiti / oshirish | `ulimit -n 4096` |
| `printf` | haqiqiy `\r\n` bilan matn | `printf 'HTTP/1.1 200 OK\r\n\r\n'` |
| `python3 -m http.server` | joriy papkani veb-server qiladi | `python3 -m http.server 8000 --bind 127.0.0.1` |
| `ufw allow` / `deny` | portni ochish / yopish | `sudo ufw allow 8000/tcp` |
| `ufw status` | firewall holati va qoidalar | `sudo ufw status` |
| `ssh-keygen -t ed25519` | yangi kalit juftligi | `ssh-keygen -t ed25519` |
| `ssh-copy-id` | public key'ni serverdagi `authorized_keys` ga qo'shadi | `ssh-copy-id user@SERVER_IP` |
| `ssh-keygen -R` | serverning eski kalitini `known_hosts` dan o'chiradi | `ssh-keygen -R SERVER_IP` |
| `ssh -i` / `-p` / `-J` | boshqa kalit / port / oraliq server | `ssh -p 2222 user@HOST` |
| `sshd -t` / `sshd -T` | config sintaksisi / haqiqiy qiymatlar | `sudo sshd -t && sudo systemctl restart ssh` |
| `scp` | SSH orqali fayl yuborish yoki olish | `scp app.tar.gz user@SERVER_IP:~/` |
| `passwd` | joriy user parolini o'zgartirish | `passwd` |

## Best practices

- Muammoni qatlam bo'yicha qidiring: avval IP (`ping`), keyin port (`ss`, `netstat`), keyin protokol (`curl -v`, `ssh -v`).
- Portni taxmin qilmang — servis sozlamasidan (`ExecStart`) bilib oling.
- Ko'p ulanish kutilayotgan serverda ochiq fayllar limitini (`ulimit -n`) oldindan tekshiring; limitni ko'r-ko'rona emas, ongli ravishda oshiring.
- Firewall'da faqat kerakli portlarni oching; masofadagi serverda `ufw enable` dan oldin SSH portiga ruxsat bering.
- Serverga faqat kalit bilan kiring; private key'ga passphrase qo'ying, ruxsati 600 bo'lsin, uni hech kimga bermang.
- `sshd_config` ni o'zgartirgach, `sshd -t` bilan tekshiring va joriy SSH oynasini yopmasdan yangisida ulanib ko'ring.
- "Host key changed" ogohlantirishini o'ylamasdan o'chirmang. Server qayta o'rnatilganini aniq bilsangizgina `ssh-keygen -R` qiling.

## Ko'p uchraydigan xatolar

- IP paket yetib borishini kafolatlaydi deb o'ylash — bu ishni TCP bajaradi.
- UDP'ni "buzilgan TCP" deb hisoblash. U tezlik uchun ataylab yetkazishni nazorat qilmaydi.
- `ping` TCP yoki UDP ishlatadi deb o'ylash — u ICMP.
- "Port 65 ming, demak 65 ming mijoz" — hamma mijoz bitta server portiga ulanadi; chegara — ochiq fayllar, xotira, CPU.
- HTTP javobida versiyani oxiriga yozish (`200 OK HTTP/1.1`), bo'sh qatorni yoki `Content-Length` ni unutish.
- `known_hosts` bilan `authorized_keys` ni, `ssh_config` bilan `sshd_config` ni adashtirish.
- Private key'ni (`id_ed25519`) serverga yoki `authorized_keys` ga qo'yish — u yerga faqat `.pub` fayl mazmuni boradi.
- `# PasswordAuthentication yes` deb izohga olib, parol o'chdi deb o'ylash — odatiy qiymat `yes`.
- `ufw enable` ni SSH portiga ruxsat bermasdan bajarish.
- Server ko'p mijozni ko'tarmasa, faqat kodni ayblash. `Too many open files` — fayl deskriptorlari limiti tugagan.

## Mashq

1. `traceroute 42.uz` ni ishga tushiring. Paket nechta rauterdan o'tadi? Birinchi qator kim?

   <details><summary>Yechim</summary>

   Har qator — bitta rauter (hop). Birinchisi odatda uydagi rauteringiz (`192.168.x.1`). `* * *` — shu rauter javob bermadi (ICMP yopiq), bu xato emas. `traceroute` yo'q bo'lsa: `sudo apt install traceroute`.
   </details>

2. `ping -c 4 8.8.8.8` va `ping -c 4 192.0.2.1` ni solishtiring. Hisobotdagi qaysi qatorga qaraysiz?

   <details><summary>Yechim</summary>

   Oxirgi qismdagi `packet loss` va `rtt`/`round-trip`. 8.8.8.8 da odatda 0% loss, 192.0.2.1 da 100% — bu manzil hujjatlar uchun ajratilgan va javob bermaydi. 100% har doim "server o'chgan" degani emas: ICMP bloklangan bo'lishi mumkin.
   </details>

3. netcat bilan ikki terminal (yoki ikki kompyuter) orasida chat qiling.

   <details><summary>Yechim</summary>

   ```bash
   nc -l 8001              # 1-terminal
   nc localhost 8001       # 2-terminal (boshqa kompyuterdan: nc SERVER_IP 8001)
   ```

   Bir tomonda yozib Enter bosilgan qator ikkinchisida chiqadi. Bir tomon `Ctrl+C` qilsa, ikkalasi ham tugaydi. `nc` yo'q bo'lsa: `sudo apt install netcat-openbsd`.
   </details>

4. Uyga vazifa: netcat bilan HTTP javobini o'zingiz tuzing, brauzerda `http://localhost:8001` ochilganda "Salom, Devopschilar!" sarlavhasi chiqsin.

   <details><summary>Yechim</summary>

   ```bash
   printf 'HTTP/1.1 200 OK\r\nContent-Type: text/html\r\nContent-Length: 29\r\n\r\n<h1>Salom, Devopschilar!</h1>' > response.http
   nc -l 8001 < response.http
   ```

   Tekshiruv: birinchi qator `versiya kod izoh`; `Content-Type`; `Content-Length` = body baytlari (`printf '<h1>Salom, Devopschilar!</h1>' | wc -c` → 29); headerlardan keyin bo'sh qator; qatorlar oxirida haqiqiy `\r\n` (uni `printf` hosil qiladi).
   </details>

5. Bitta papkani veb-server qilib oching va unga sahifa qo'shing.

   <details><summary>Yechim</summary>

   ```bash
   mkdir -p /tmp/sayt && cd /tmp/sayt
   python3 -m http.server 8000 --bind 127.0.0.1
   # boshqa terminalda, o'sha papkada:
   echo "<h1>Salom DevOps-chilar</h1>" > /tmp/sayt/index.html
   curl localhost:8000
   ```

   `index.html` bo'lmasa, fayllar ro'yxati chiqadi. `--bind 127.0.0.1` siz server tarmoqdagilarga ham ochiq.
   </details>

6. Hozir qancha ochiq TCP ulanish bor va bitta protsess nechta fayl ocha oladi? Limitni oshirib ko'ring.

   <details><summary>Yechim</summary>

   `netstat -an | grep -c EST` (yoki `ss -tn state established | tail -n +2 | wc -l`) — ochiq ulanishlar. `ulimit -n` — limit (ko'pincha 1024). `ulimit -n 4096` — faqat joriy shell uchun oshiradi (tizim ruxsat bergan chegaragacha).
   </details>

7. Mashq serverida ufw bilan 8000-portni oching, holatini ko'ring, keyin yoping.

   <details><summary>Yechim</summary>

   ```bash
   sudo ufw allow 22/tcp      # masofadagi serverda avval SSH
   sudo ufw enable
   sudo ufw allow 8000/tcp
   sudo ufw status
   sudo ufw deny 8000
   ```
   </details>

8. Kalitingizni serverga qo'shing va parolsiz kirish ishlashini parol so'ramaydigan rejimda tekshiring.

   <details><summary>Yechim</summary>

   ```bash
   ssh-keygen -t ed25519
   ssh-copy-id user@SERVER_IP
   ssh -o BatchMode=yes user@SERVER_IP hostname
   ```

   Kalit ishlasa, server nomi chiqadi; ishlamasa — parol so'ramasdan xato beradi. Serverda kalit `~/.ssh/authorized_keys` da turadi.
   </details>

9. Server qayta o'rnatildi va `ssh` `REMOTE HOST IDENTIFICATION HAS CHANGED` deb ulanmayapti. Nima qilasiz?

   <details><summary>Yechim</summary>

   Server haqiqatan qayta o'rnatilganini aniqlang (cloud panel). Shundan keyin eski kalitni o'chiring: `ssh-keygen -R SERVER_IP`, so'ng qayta ulaning va yangi fingerprint'ni panel bergan qiymat bilan solishtirib "yes" deng. Sababini bilmasangiz — ulanmang, bu boshqa server bo'lishi mumkin.
   </details>

## Recall

<details><summary>IP paket yetib borishini kafolatlaydimi?</summary>

Yo'q. IP "best effort": paket yo'qolishi mumkin va IP uni qayta yubormaydi. Yetkazishni TCP nazorat qiladi.
</details>

<details><summary>TTL nima va nega kerak?</summary>

Paketdagi hisoblagich (yuboruvchi belgilaydi, ko'pi bilan 255). Har rauter uni 1 ga kamaytiradi, 0 bo'lsa paket tashlanadi — adashgan paket abadiy aylanmaydi.
</details>

<details><summary>Nega IP manzil resurs?</summary>

Manzillar soni cheklangan: ular hududlar va tashkilotlarga taqsimlanadi, so'ng qurilmalarga tayinlanadi. O'zingizga istalgan IP'ni e'lon qila olmaysiz.
</details>

<details><summary>Uy rauteri internetdan kelgan javobni qaysi qurilmaga berishni qayerdan biladi?</summary>

Portga qarab: ulanishni qaysi qurilma boshlaganini eslab qoladi va javobni o'shanga qaytaradi. Bu NAT.
</details>

<details><summary>TCP handshake'ning 3 qadami?</summary>

SYN (mijoz) → SYN-ACK (server) → ACK (mijoz). Shundan keyingina ma'lumot yuboriladi.
</details>

<details><summary>TCP bo'laklarni qanday to'g'ri tartibda yig'adi?</summary>

Har bo'lakka tartib raqami (sequence number) beradi; qabul qiluvchi ACK bilan tasdiqlaydi, tasdiqlanmagan bo'lak qayta yuboriladi.
</details>

<details><summary>UDP TCP'dan qaysi 3 jihati bilan farq qiladi?</summary>

Oldindan ulanish o'rnatmaydi, yetib borganini tekshirmaydi va qayta yubormaydi, bo'laklar tartibini nazorat qilmaydi.
</details>

<details><summary>`ping` qaysi protokolda ishlaydi?</summary>

ICMP — to'g'ridan-to'g'ri IP ustida, TCP ham UDP ham emas.
</details>

<details><summary>Ulanish qaysi 4 ta qiymat bilan ajratiladi?</summary>

Mijoz IP, mijoz porti, server IP, server porti.
</details>

<details><summary>Qaysi portlar imtiyozli va eng katta port raqami qancha?</summary>

1024 dan pastlari (Linux'da odatda faqat root). Eng kattasi 65535 (16 bit).
</details>

<details><summary>Server nechta ulanishni ushlab tura olishi nimaga bog'liq?</summary>

Port soniga emas: hamma mijoz bitta server portiga ulanadi. Har ulanish — ochiq fayl, shuning uchun ochiq fayllar limiti (`ulimit -n`), xotira, CPU va tarmoq sozlamalari belgilaydi.
</details>

<details><summary>`netstat` dagi `ESTABLISHED` va `TIME_WAIT` farqi?</summary>

`ESTABLISHED` — ulanish ishlayapti. `TIME_WAIT` — ulanish yopilgan, tizim kechikkan paketlar uchun biroz kutyapti.
</details>

<details><summary>HTTP javobining birinchi qatori qanday tuziladi?</summary>

`HTTP/1.1 200 OK` — versiya, status kod, izoh. So'rovda esa versiya oxirida: `GET / HTTP/1.1`.
</details>

<details><summary>Brauzer HTTP javob tugaganini qanday biladi?</summary>

`Content-Length` headeridagi baytlar soni bo'yicha yoki server ulanishni yopganda. Headerlar tugaganini bo'sh qator bildiradi.
</details>

<details><summary>`Host` header nega kerak?</summary>

Bitta serverda bir nechta domen bo'lsa, nginx yoki tunnel so'rovni shu header bo'yicha kerakli saytga yo'naltiradi.
</details>

<details><summary>Brauzer nega WebSocket ishlatadi?</summary>

Brauzerdagi sahifa xom TCP ocha olmaydi. Doimiy ikki tomonlama aloqa uchun HTTP'dan boshlanadigan WebSocket ishlatiladi.
</details>

<details><summary>gRPC va HTTP/3 qaysi transport ustida ishlaydi?</summary>

gRPC — HTTP/2, ya'ni TCP. HTTP/3 — QUIC, ya'ni UDP.
</details>

<details><summary>Firewall'ning odatiy qoidasi qanday?</summary>

Kiruvchi ulanishlar yopiq (faqat ruxsat berilgan portlar ochiq), chiquvchilar ochiq.
</details>

<details><summary>`known_hosts` va `authorized_keys` farqi?</summary>

`known_hosts` — sizning kompyuteringizda, siz tanigan serverlarning kalitlari. `authorized_keys` — serverda, shu hisobga kirishga ruxsat berilgan public key'lar.
</details>

<details><summary>`ssh_config` va `sshd_config` farqi?</summary>

`ssh_config` — mijoz sozlamasi (siz ulanganda), `sshd_config` — server sozlamasi (sizga ulanishganda).
</details>

<details><summary>`# PasswordAuthentication yes` qilsangiz parol bilan kirish o'chadimi?</summary>

Yo'q: izohdagi parametr odatiy qiymatga qaytadi, u esa `yes`. `PasswordAuthentication no` deb aniq yozish kerak.
</details>

<details><summary>Private key ruxsati qanday bo'lishi kerak va passphrase nima beradi?</summary>

600 (faqat egasi o'qiydi). Passphrase kalit faylini shifrlaydi: kalit o'g'irlansa ham u bilan kirib bo'lmaydi.
</details>

## Manbalar

- [42.uz](http://42.uz) — "Muloqot: IP, port va protokollar" darsi: [mavzular rejasi](https://42.uz/course/devops/muloqot-ip-port-va-protokollar/tarmoq-http-va-ssh-mavzular-rejasi), [IP, rauterlar va traceroute](https://42.uz/course/devops/muloqot-ip-port-va-protokollar/ip-rauterlar-va-traceroute), [TCP](https://42.uz/course/devops/muloqot-ip-port-va-protokollar/tcp-ishonchli-yetkazish), [UDP va ping](https://42.uz/course/devops/muloqot-ip-port-va-protokollar/udp-va-ping), [Port va netcat](https://42.uz/course/devops/muloqot-ip-port-va-protokollar/portlar-va-netcat), [netstat](https://42.uz/course/devops/muloqot-ip-port-va-protokollar/netstat-ulanishlarni-korish), [Bir serverga nechta ulanish](https://42.uz/course/devops/muloqot-ip-port-va-protokollar/bitta-serverga-nechta-ulanish-portlar-va-ochiq-fayllar-limiti), [HTTP javobini qo'lda yozish](https://42.uz/course/devops/muloqot-ip-port-va-protokollar/http-sorov-va-javobni-qolda-yozish), [WebSocket, gRPC, HTTP/3](https://42.uz/course/devops/muloqot-ip-port-va-protokollar/websocket-grpc-http3-va-python-httpserver), [Firewall (ufw)](https://42.uz/course/devops/muloqot-ip-port-va-protokollar/firewall-ufw-bilan-portlarni-boshqarish), [SSH: kalitlar va sozlamalar](https://42.uz/course/devops/muloqot-ip-port-va-protokollar/ssh-kalitlar-parolsiz-kirish-va-sozlamalar).
- [lab.42.uz](http://lab.42.uz): "Tarmoq asoslari" (10 dars), "HTTP asoslari" (7 dars), "SSH asoslari" (7 dars) laboratoriyalari.
- WhatsApp blog, 2011: "One million!" — bitta serverda 1 million TCP ulanish.
- `man ssh`, `man sshd_config`, `man nc`, `man netstat`, `man ufw`.
