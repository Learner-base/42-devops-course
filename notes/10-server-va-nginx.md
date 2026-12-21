---
tags:
  - server
  - nginx
  - ssh
  - security
---
# 10 · Server va nginx

> **Nega kerak:** yangi VM'ning birinchi 10 daqiqasi uning xavfsizligini belgilaydi. nginx esa bitta serverda ko'p saytni, HTTPS'ni va ilovani internetga chiqarishni ta'minlaydi — deyarli har bir deploy shu ikkisidan o'tadi.

## Tushunchalar

### Server va VM

- Server — oddiy kompyuter, faqat monitor va klaviatura o'rniga tarmoq (SSH) orqali boshqariladi. GUI yo'q, terminal dasturlari.
- VM — data-markazdagi katta serverning ijaraga berilgan bo'lagi. Shared CPU = CPU'ni qo'shnilar bilan bo'lishasiz (arzon).
- SSH uchun 3 narsa: user (yangi VM'da odatda `root`; berilmasa ssh lokal username'ingizni oladi), IP, kalit. Public key serverda (`~/.ssh/authorized_keys`), private key faqat sizda — hech kimga bermang.
- Yangi VM IP'siga botlar ~30 soniyada parol taxmin qilib kira boshlaydi. Eng kuchli parol ham eshik — faqat kalit bilan kiring.
- Ikki qavat firewall: VM ichida `ufw` + cloud firewall (odatda inbound DROP, outbound ACCEPT). Port ikkalasida ochilmasa, tashqaridan yopiq.
- `apt update` — faqat paketlar indeksini (qaysi versiyalar borligini) yangilaydi. `apt upgrade` — paketlarning o'zini yangilaydi.
- IP, port, `ss -tlnp`, `curl -v` va "sayt ochilmayapti" zinapoyasi: **09 · Tarmoq asoslari**

### Yangi VM: birinchi 10 daqiqa

```bash
# 0. O'z kompyuteringizda (bir marta): kalit juftligi
ssh-keygen -t ed25519                 # ~/.ssh/id_ed25519 (private) + id_ed25519.pub (public)

# 1. Serverga kalit bilan kirish
ssh -i ~/.ssh/id_ed25519 root@SERVER_IP

# 2. Tizimni yangilash
sudo apt update && sudo apt upgrade -y

# 3. Ishchi user (root emas) va unga sudo
sudo adduser deploy
sudo usermod -aG sudo deploy

# 4. O'z kompyuteringizda: kalitni yangi userga qo'yish
ssh-copy-id deploy@SERVER_IP

# 5. Parol bilan kirishni o'chirish
sudo vim /etc/ssh/sshd_config         # PasswordAuthentication no
sudo sshd -T | grep -i passwordauthentication   # haqiqiy qiymatni tekshirish
sudo systemctl reload ssh             # boshqa distrolarda: sshd

# 6. Firewall: avval SSH, keyin yoqish
sudo ufw allow 22,80,443/tcp
sudo ufw enable
sudo ufw status
```

- Nega root emas: root bilan qilingan xato qaytarib bo'lmas bo'lishi mumkin. `sudo` haqida: **04 · Permissions va chmod**
- `ssh-copy-id` parol bilan kiradi — shuning uchun parolni o'chirishdan **oldin** bajariladi.
- sshd'ni reload qilgach, joriy sessiyani yopmang: yangi terminalda `ssh deploy@SERVER_IP` ishlashini tekshiring.
- `ufw`: `allow` — ochish, `deny` — rad etish. Qolgan hamma port yopiq (5432, 6379 tashqariga hech qachon ochilmaydi).
- `apt install nginx -y` — `-y` "ha" deb javob beradi (setup skriptlar uchun).

### DNS: domenni serverga ulash

| Rekord | Ma'nosi |
| --- | --- |
| `A` | domen → IPv4 |
| `AAAA` | domen → IPv6 (A bilan aralashtirmang) |
| `CNAME` | boshqa domen nomiga alias (redirect emas) |
| `MX` | pochta serveri |
| `TXT` | tekshiruv/sozlama, masalan domen egaligini isbotlash |
| `TTL` | rekord turi emas, har rekord maydoni: javob necha soniya keshlanadi |

- Cloudflare'da `@` — domenning o'zi, nom yozsangiz subdomen (`api`, `lab`). O'zgarganini `dig cs50.uz` bilan tekshiring.
- Ish tugagach VM bilan birga DNS rekordni ham o'chiring: IP boshqaga o'tadi va sizning domeningizda uning sayti chiqadi.
- DNS'ni o'zgartirishdan **oldin** yangi serverni sinash: `curl --resolve cs50.uz:443:SERVER_IP https://cs50.uz/` — sertifikat ham haqiqiy nom bilan tekshiriladi. Batafsil: **16 · curl bilan HTTP**.
- Boshqa yozuv turlari (`NS`, `SRV`, `PTR`, `SOA`) va `dig` opsiyalari: **14 · DNS: dig va resolv**.

### nginx: reverse proxy

- nginx — web server va reverse proxy. So'rov qaysi domenga (`Host`) kelganiga qarab mos `server` blokini tanlaydi va so'rovni ichki portdagi ilovaga uzatadi.
- Port egasi faqat bitta protsess. nginx bo'lmasa 80/443'da bitta ilova ishlay olardi — nginx bilan bitta VM'da o'nlab sayt.
- nginx ilovani ishga tushirmaydi, faqat so'rovni uzatadi. Ilovani systemd yuritadi: **08 · Systemd va service fayllar**
- Nega nginx: asinxron, non-blocking — 10 000 ulanishga 10 000 thread ochmaydi. Apache klassik rejimda har ulanishga protsess/thread ajratadi (PHP loyihalarida ko'p uchraydi).

```txt
brauzer ──HTTPS:443──► nginx  (server_name cs50.uz)
                          │  proxy_pass
                          ▼
                 127.0.0.1:8080  ilova (systemd yuritadi)
                          │
          javob ◄─────────┘  nginx orqali foydalanuvchiga
```

| Yo'l | Nima |
| --- | --- |
| `/etc/nginx/nginx.conf` | asosiy config |
| `/etc/nginx/sites-available/` | barcha sayt configlari (yozilgan, lekin yoqilmagan bo'lishi mumkin) |
| `/etc/nginx/sites-enabled/` | faol saytlar — `sites-available`'dagi faylga symlink |
| `/var/log/nginx/error.log` | xatolar — birinchi qaraladigan joy |
| `/var/log/nginx/access.log` | har bir so'rov |
| `/var/www/SAYT/` | statik fayllar. `root` ichidagi hamma narsa internetga ochiq |

- `sites-available` → `sites-enabled` symlink — systemd'dagi "yozdik, lekin enable qilmadik" bilan bir xil g'oya. Config nomi `.conf` bilan tugashi shart emas.
- Sozlama `server` darajasida yozilsa butun saytga, `location` ichida — faqat o'sha yo'lga ta'sir qiladi.

Statik sayt:

```txt
server {
    listen 80;
    server_name cs50.uz;
    root /var/www/cs50;
    index index.html;

    location / {
        try_files $uri $uri/ =404;
    }
}
```

- `listen` — qaysi portda ishlashi; berilmasa nginx standart portni oladi.
- `server_name` — qaysi domenga kelgan so'rovda shu config ishlashi.
- `root` — sayt papkasi qayerdaligi.
- `index` — kirganda birinchi nima yuklanishi; berilmasa ham nginx o'zi qidiradi.
- `location` — `root` ichidan qidirish, topilmasa 404 qaytarish. Majburiy emas.

Ilovaga proxy (darsdagi [mindful.so](http://mindful.so)):

```txt
server {
    server_name mindful.so;

    location = /favicon.ico { access_log off; log_not_found off; }

    location / {
        include proxy_params;
        proxy_pass http://127.0.0.1:8082;
        proxy_buffering off;
        proxy_cache off;
    }
}
```

- `include proxy_params` — Ubuntu'dagi tayyor header'lar (`Host`, `X-Real-IP`, `X-Forwarded-For`, `X-Forwarded-Proto`).
- Bitta domenda `/` → frontend, `/api` → backend: CORS muammosi bo'lmaydi.

### 502 / 503 / 504: kim aybdor?

| Kod | Ma'nosi | Birinchi tekshiruv |
| --- | --- | --- |
| `502 Bad Gateway` | nginx ilovaga ulana olmadi: ilova o'chiq yoki port noto'g'ri | ilova ishlayaptimi (`systemctl status`), `proxy_pass` porti to'g'rimi |
| `503 Service Unavailable` | ilova bor, lekin hozir xizmat qila olmaydi (band, yuklama) | ilova loglari, resurslar |
| `504 Gateway Timeout` | ilova juda sekin javob berdi | `proxy_read_timeout`, sekin so'rov |
| hammasi | — | `sudo tail -f /var/log/nginx/error.log` |

4xx — klient xatosi, 5xx — server tomoni, ya'ni DevOps'niki.

### nginx: tez-tez kerak bo'ladigan 4 sozlama

| Muammo | Sozlama | Izoh |
| --- | --- | --- |
| `413` | `client_max_body_size 20m;` | yuklash limiti, standart 1 MB |
| `504` | `proxy_read_timeout 120s;` | ilova javobini kutish, standart 60 s |
| haqiqiy IP | `proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;` | ilova foydalanuvchi IP'sini ko'rsin (aks holda hamma so'rov 127.0.0.1 dan) |
| trafik | `gzip on;` | matnli javoblarni siqadi — kamroq trafik, lekin CPU sarfi |

- Limitlarni past ushlang va kerak bo'lsa faqat kerakli `location`'da oshiring: katta limit/timeout Slowloris kabi hujumlarga (sekin yuborib ulanishlarni band qilish) yo'l ochadi.

### HTTPS: certbot

- HTTPS — aslida o'sha HTTP, faqat S = Secure (shifrlangan).
- Let's Encrypt — bepul sertifikat, faqat domen egaligini tekshiradi. 90 kunlik, certbot uni timer orqali o'zi yangilaydi.
- `certbot --nginx -d DOMEN` config'ni o'zi yozadi: `listen 443 ssl`, sertifikat yo'llari, HTTP → HTTPS redirect ("managed by Certbot").
- Cloudflare proxy ham HTTPS beradi, lekin u o'rtakash — butun trafikni ko'radi. Avval proxy'siz ishlating, keyin qo'shing: "make it work, make it right, make it fast".

<details><summary>WebSocket proxy</summary>

Belgi: brauzer Network'da WS ulanmaydi, `Upgrade Required`. Sababi — nginx `Upgrade` header'ini uzatmayapti.

```txt
location /ws {
    proxy_pass http://127.0.0.1:8080;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_read_timeout 3600s;
}
```

WS ulanishi uzoq yashaydi — `proxy_read_timeout`'ni uzoqroq qo'ying. `proxy_http_version 1.1` darsda aytilmagan, lekin WebSocket uchun kerak.
</details>

<details><summary>Ilovani serverga olib kelish: Go vs Python</summary>

- Go — compiled: `go build` bitta binar beradi, serverda Go shart emas. Boshqa OS uchun: `GOOS=linux GOARCH=amd64 go build -o quiz50 .` (GOOS'siz Mac'da build qilingan binar Linux'da `exec format error` beradi).
- Nusxalash: `scp quiz50 deploy@cs50.uz:~/` (papka uchun `-r`).
- Python — interpreted: interpretator + venv + `requirements.txt` + app server (Gunicorn — sinxron, Uvicorn — asinxron). Django dev server production uchun emas.
- Nechta protsessda yuritish kerak? Python (Gunicorn) worker soni CPU'ga qarab: `(2 × CPU) + 1`. 16 CPU'li server olib, 1 ta protsess ishlatsangiz CPU'lar bo'sh yotadi.
- Go esa CPU'larga qarab o'zi ishlaydi: bo'sh CPU bo'lsa, undan foydalanadi.
- So'ng: systemd unit → nginx `proxy_pass` → ilova portini ufw'da yopish.
</details>

## Cheat-sheet

| Buyruq | Nima qiladi | Misol |
| --- | --- | --- |
| `ssh-keygen -t ed25519` | kalit juftligi yaratish | `ssh-keygen -t ed25519` |
| `ssh -i KALIT user@IP` | serverga kalit bilan kirish | `ssh -i ~/.ssh/id_ed25519 root@1.2.3.4` |
| `ssh-copy-id user@IP` | public key'ni serverga qo'yish | `ssh-copy-id deploy@1.2.3.4` |
| `scp FAYL user@host:YO'L` | SSH ustidan nusxalash (`-r` papka) | `scp quiz50 deploy@cs50.uz:~/` |
| `apt update && apt upgrade` | indeks + paketlarni yangilash | `sudo apt update && sudo apt upgrade -y` |
| `adduser` / `usermod -aG sudo` | user yaratish / sudo berish | `sudo usermod -aG sudo deploy` |
| `ufw allow / deny PORT` | portni ochish / yopish | `sudo ufw deny 8080` |
| `ufw enable` / `ufw status` | yoqish / holat | `sudo ufw status` |
| `nginx -t` | config sintaksisini tekshirish | `sudo nginx -t` |
| `nginx -t && reload` | faqat test o'tsa reload | `sudo nginx -t && sudo systemctl reload nginx` |
| `ln -s` | saytni yoqish | `sudo ln -s /etc/nginx/sites-available/cs50 /etc/nginx/sites-enabled/` |
| `tail -f error.log` | nginx xatolarini jonli kuzatish | `sudo tail -f /var/log/nginx/error.log` |
| `curl -H "Host: ..."` | VM ichidan aniq server blokini sinash | `curl -H "Host: cs50.uz" http://127.0.0.1` |
| `certbot --nginx -d` | HTTPS sertifikat olish va o'rnatish | `sudo certbot --nginx -d cs50.uz` |
| `certbot renew --dry-run` | avtoyangilanishni sinash | `sudo certbot renew --dry-run` |
| `dig DOMEN` | DNS rekord qayerga qarayapti | `dig cs50.uz` |

## Best practices

- Root'da ishlamang, parol bilan kirishni o'chiring, faqat kalit. Har kontekst (kompaniya) uchun alohida kalit, private key'ga passphrase.
- Faqat 22/80/443 ochiq. DB/Redis portlari hech qachon tashqariga ochiq emas; ilova porti (8080) ham yopiq — foydalanuvchi faqat nginx orqali kirsin.
- Har config o'zgarishida: `sudo nginx -t && sudo systemctl reload nginx`. Restart emas — restart ulangan foydalanuvchilarni uzadi, buzilgan config bilan esa sayt butunlay o'chadi. Farqi: **08 · Systemd va service fayllar**
- `nginx -t` faqat sintaksisni tekshiradi, backend ishlayotganini emas. Keyin `curl` bilan: avval VM ichida, keyin tashqaridan. Ichida ishlab, tashqarida ishlamasa — firewall yoki DNS.
- Statik IP (reserved) oling — reboot/rebuild'da IP o'zgarmaydi, DNS'ni qayta o'zgartirmaysiz.
- SSH kaliti yo'qolsa — cloud'ning web konsoli orqali kiriladi. Shuni oldindan biling.

## Ko'p uchraydigan xatolar

- `ufw enable` ni 22-port ochilmasdan bajarish — o'zingizni serverdan qulflaysiz (faqat cloud web konsol qutqaradi).
- Portni faqat `ufw`'da ochib, cloud firewall'ni unutish (yoki aksincha).
- "Welcome to nginx" chiqyapti — so'rov sizning server blokingizga tushmayapti: `server_name` noto'g'ri, `sites-enabled`'da symlink yo'q yoki Cloudflare proxy to'g'ri `Host` yetkazmayapti. nginx default saytni beradi.
- 502 da config'ni qidirish. Darsdagi holat: nginx 8080'ga yuboradi, Django esa 8000'da. `nginx -t` port xatosini ushlamaydi.
- `PasswordAuthentication no` yozildi, lekin `/etc/ssh/sshd_config.d/` dagi fayl uni bekor qilgan. `sudo sshd -T` bilan haqiqiy qiymatni tekshiring.

## Mashq

**1.** Yangi VM'da birinchi 10 daqiqani bajaring: `deploy` user, kalit bilan kirish, parol login o'chiq, faqat 22/80/443 ochiq.

<details><summary>Yechim</summary>

```bash
ssh root@SERVER_IP
apt update && apt upgrade -y
adduser deploy && usermod -aG sudo deploy
# o'z kompyuteringizda:
ssh-copy-id deploy@SERVER_IP
ssh deploy@SERVER_IP            # kalit bilan kirdimi?
# serverda:
sudo vim /etc/ssh/sshd_config   # PasswordAuthentication no
sudo sshd -T | grep -i passwordauthentication
sudo systemctl reload ssh
sudo ufw allow 22,80,443/tcp && sudo ufw enable && sudo ufw status
```
</details>

**2.** nginx o'rnatib, `/var/www/mysite/index.html` statik saytini `mysite` config bilan yoqing va VM ichidan tekshiring.

<details><summary>Yechim</summary>

```bash
sudo apt install nginx -y
sudo mkdir -p /var/www/mysite
echo "salom" | sudo tee /var/www/mysite/index.html
sudo vim /etc/nginx/sites-available/mysite      # statik server bloki, server_name mysite.local
sudo ln -s /etc/nginx/sites-available/mysite /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
curl -H "Host: mysite.local" http://127.0.0.1    # salom
```
</details>

**3.** 502 ni o'z ko'zingiz bilan ko'ring: oddiy backend'ni 8080'da ishga tushiring, nginx'dan `proxy_pass` qiling, keyin backend'ni to'xtatib natijani va error.log'ni ko'ring.

<details><summary>Yechim</summary>

```bash
python3 -m http.server 8080 --bind 127.0.0.1 &   # vaqtinchalik backend
# mysite config'da location / ichiga:  proxy_pass http://127.0.0.1:8080;
sudo nginx -t && sudo systemctl reload nginx
curl -H "Host: mysite.local" http://127.0.0.1    # fayllar ro'yxati
kill %1                                          # backend'ni to'xtatish
curl -I -H "Host: mysite.local" http://127.0.0.1 # 502 Bad Gateway
sudo tail -n 5 /var/log/nginx/error.log          # connect() failed (111: Connection refused)
```
</details>

**4.** Mashq 3 config'iga 4 ta muhim sozlamani qo'shing va xatosiz reload qiling.

<details><summary>Yechim</summary>

```txt
server {
    server_name mysite.local;
    client_max_body_size 20m;
    gzip on;

    location / {
        proxy_pass http://127.0.0.1:8080;
        proxy_read_timeout 120s;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}
```

```bash
sudo nginx -t && sudo systemctl reload nginx
```
</details>

**5.** Domeningiz bo'lsa: A rekordni VM IP'siga qarating, tarqalganini tekshiring va certbot bilan HTTPS oling.

<details><summary>Yechim</summary>

```bash
dig +short cs50.uz                 # VM IP chiqishi kerak
sudo snap install --classic certbot
sudo ln -s /snap/bin/certbot /usr/bin/certbot
sudo certbot --nginx -d cs50.uz
curl -I https://cs50.uz
sudo certbot renew --dry-run
```
</details>

**6.** Ilova `0.0.0.0:8080`'da tinglayapti va tashqaridan `http://IP:8080` bilan ochilyapti. Foydalanuvchi faqat nginx orqali kirishi uchun ikki xil yechim bering.

<details><summary>Yechim</summary>

Birinchi yo'l: ilovani `127.0.0.1:8080`'da ishga tushiring — tashqaridan umuman ko'rinmaydi (farqi: **09 · Tarmoq asoslari**). Ikkinchi yo'l: firewall'da yoping: `sudo ufw deny 8080` (yoki umuman allow qilmang). Eng yaxshisi — ikkalasi.
</details>

## Recall

<details><summary>`apt update` va `apt upgrade` farqi?</summary>

`update` — faqat indeks (qaysi versiyalar bor), `upgrade` — paketlarni haqiqatda yangilaydi.
</details>

<details><summary>Nega root bilan ishlamaymiz va parol bilan kirishni o'chiramiz?</summary>

Root xatosi qaytarib bo'lmas. Botlar yangi IP'ga ~30 soniyada parol tera boshlaydi — faqat kalit xavfsiz.
</details>

<details><summary>`ssh-copy-id` nima qiladi va nega `PasswordAuthentication no` dan oldin?</summary>

Public key'ni serverdagi `~/.ssh/authorized_keys`'ga qo'yadi. U parol bilan kiradi — parol o'chirilsa ishlamaydi.
</details>

<details><summary>22-portni ochmay `ufw enable` qilsangiz nima bo'ladi?</summary>

SSH ulanishi yopiladi — serverdan qulflanasiz, faqat cloud web konsol orqali kirasiz.
</details>

<details><summary>Reverse proxy nima va nginx qanday qilib bitta VM'da ko'p sayt beradi?</summary>

Foydalanuvchi va ilova o'rtasidagi o'rtakash. nginx 80/443'ning egasi, `Host`'ga qarab mos `server` blokini tanlab, so'rovni ichki portdagi ilovaga uzatadi.
</details>

<details><summary>`sites-available` va `sites-enabled` farqi?</summary>

available — barcha configlar, enabled — faollari, available'dagi faylga symlink (`ln -s`).
</details>

<details><summary>`nginx -t` nimani tekshiradi va nimani tekshirmaydi?</summary>

Config sintaksisini tekshiradi. Backend ishlayotgani yoki `proxy_pass` porti to'g'riligini tekshirmaydi — buni `curl` bilan ko'rasiz.
</details>

<details><summary>nginx'da config o'zgargach nega `restart` emas, `reload`?</summary>

reload ulanishlarni uzmaydi va buzilgan config'ni qabul qilmay eskisi bilan ishlayveradi. restart ulanishlarni uzadi, buzilgan config bilan nginx umuman ko'tarilmaydi.
</details>

<details><summary>502, 503, 504 farqi?</summary>

502 — ilovaga ulana olmadi (o'chiq/port xato), 503 — ilova bor, lekin hozir xizmat qila olmaydi, 504 — ilova juda sekin javob berdi.
</details>

<details><summary>413 va 504 ni qaysi sozlamalar hal qiladi, standart qiymatlari qancha?</summary>

`client_max_body_size` (standart 1 MB) va `proxy_read_timeout` (standart 60 s).
</details>

<details><summary>`X-Forwarded-For` nima uchun kerak?</summary>

Proxy ortidagi ilova foydalanuvchining haqiqiy IP'sini ko'rishi uchun — aks holda hamma so'rov nginx'dan (127.0.0.1) keladi.
</details>

<details><summary>WebSocket proxy'da qaysi header'lar shart?</summary>

`Upgrade $http_upgrade` va `Connection "upgrade"` (va `proxy_http_version 1.1`), timeout uzoqroq.
</details>

## Manbalar

- Notion eski note: [2-jonli dars](arxiv-2-jonli-dars.md) — yangi VM, 502/503/504, 4 nginx sozlama slaydlari
- Notion eski note: [Systemd: PID 1 va demonlar](arxiv-systemd-pid-1-va-demonlar.md) — `nginx -t` keyin reload
- Notion eski note: [Hafta 1](arxiv-hafta-1.md) — `ufw allow 22/tcp`
- [42.uz](http://42.uz): [2.18 SSH orqali serverda dastur, curl](https://42.uz/course/devops/protsesslar-bash-skript-va-systemd/ssh-orqali-serverda-dasturni-ishga-tushirish-curl-va-tmux) — ssh, curl bilan tekshirish
- [42.uz](http://42.uz): [2.24 Laboratoriya: status, reload, restart](https://42.uz/course/devops/protsesslar-bash-skript-va-systemd/laboratoriya-status-reload-va-restart) — [mindful.so](http://mindful.so) proxy config
- [42.uz](http://42.uz): [2.25 Apache va nginx; nginx -t](https://42.uz/course/devops/protsesslar-bash-skript-va-systemd/nginx-t-konfiguratsiyani-tekshirish) — nginx -t, reload qoidasi
- [42.uz](http://42.uz): [2.26 sites-available / sites-enabled](https://42.uz/course/devops/protsesslar-bash-skript-va-systemd/enable-va-simvolik-link-sites-available-va-sites-enabled) — symlink bilan saytni yoqish
- YouTube: [Hafta 2, 0:10:05 — nginx: proxy, bitta VM'da ko'p sayt](https://www.youtube.com/watch?v=35cfPugay84&t=605s)
- YouTube: [Hafta 2, 0:12:05 — yangi VM: birinchi qadamlar](https://www.youtube.com/watch?v=35cfPugay84&t=725s)
- YouTube: [Hafta 2, 0:17:24 — DNS rekordlar](https://www.youtube.com/watch?v=35cfPugay84&t=1044s)
- YouTube: [Hafta 2, 0:21:14 — nginx config, nginx -t, reload](https://www.youtube.com/watch?v=35cfPugay84&t=1274s)
- YouTube: [Hafta 2, 0:26:52 — HTTPS: certbot, Cloudflare](https://www.youtube.com/watch?v=35cfPugay84&t=1612s)
- YouTube: [Hafta 2, 0:41:36 — 5xx kodlar: 502/503/504](https://www.youtube.com/watch?v=35cfPugay84&t=2496s)
- YouTube: [Hafta 2, 0:44:38 — 4 ta muhim nginx sozlama](https://www.youtube.com/watch?v=35cfPugay84&t=2678s)
- YouTube: [Hafta 2, 2:28:07 — proxy\_pass va ufw bilan portni yopish](https://www.youtube.com/watch?v=35cfPugay84&t=8887s)
- YouTube: [Hafta 2, 2:34:23 — WebSocket proxy](https://www.youtube.com/watch?v=35cfPugay84&t=9263s)
