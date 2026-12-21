---
tags:
  - backup
  - postgres
  - storage
---
# 18 · Backup va snapshot

> **Nega kerak:** disk buziladi, odam xato buyruq beradi, server yo'qoladi. Qayta yaratib bo'lmaydigan narsani — baza, yuklangan fayllar, sozlamalar — faqat oldindan olingan va **tiklab ko'rilgan** nusxa qutqaradi.

## Tushunchalar

### 3-2-1 qoidasi

- **Backup** — zaxira nusxa. Odatda **3-2-1** qoidasi bo'yicha qilinadi: **3** nusxa, **2** xil joy, **1** tasi boshqa binoda.
- Nimani saqlaymiz? Qayta yaratib bo'lmaydigan narsani: baza, yuklangan fayllar, sozlamalar. Kodni git'dan, paketlarni `apt` dan qayta olish mumkin.

> Tiklab ko'rilmagan backup — backup emas.

### Backup olishdan oldin 2 ta savol

| Savol | Nomi | Nimani belgilaydi |
| --- | --- | --- |
| Qancha ma'lumotni yo'qotishga rozimiz? | **RPO** (Recovery Point Objective) | backup qanchalik tez-tez olinadi |
| Qancha vaqtda yana ishlab turishimiz kerak? | **RTO** (Recovery Time Objective) | qaysi usul: tez snapshot yoki sekinroq dump |

- Misol: har kecha 02:00 da backup olinsa, eng yomon holatda bir kunlik ma'lumot yo'qoladi.

### Backup asboblari

| Buyruq | Vazifasi |
| --- | --- |
| `tar -czf etc-$(date +%F).tar.gz /etc` | papkani sanali arxivga |
| `tar -tzf arxiv.tar.gz` | arxiv ichini ochmasdan tekshirish |
| `rsync -a /data/ backup:/data/` | faqat o'zgarganini ko'chirish |
| `pg_dump mydb > mydb.sql` | bazaning nusxasi |
| `0 2 * * * /opt/backup.sh` | cron: har kecha 02:00 da avtomatik |

- **`tar`** harflari: `-c` — create (arxiv yaratish), `-x` — extract (ochish), `-t` — ro'yxat, `-z` — gzip bilan siqish, `-f` — undan keyin fayl nomi.
- **`rsync`** `cp` dan shu bilan farq qiladi: keyingi safar faqat o'zgargan fayllarni ko'chiradi.
- **`pg_dump`** — PostgreSQL bazasini qayta quradigan SQL instruksiyalarini yozadi. Kichik loyihalar uchun yaxshi yechim.
- Crontab va arxiv buyruqlari: **100 ta eng ko'p ishlatiladigan buyruq**.

### Bazani tiklash

```bash
pg_dump mydb > mydb.sql                       # nusxa olish
createdb mydb_sinov                           # bo'sh sinov bazasi
psql -v ON_ERROR_STOP=1 mydb_sinov < mydb.sql # tiklash
psql mydb_sinov -c '\dt'                      # jadvallar joyidami
```

- Avval **alohida** bazaga tiklang, ishlayotgan bazaning ustiga emas.
- `ON_ERROR_STOP=1` bo'lmasa, `psql` xatodan keyin ham davom etadi va tiklash yarim holda qolganini sezmaysiz.

### Snapshot — diskdan nusxa

- **Snapshot** — butun diskning bir lahzadagi holati. `tar` ham, `pg_dump` ham qilinmaydi: nusxa diskning o'zidan olinadi. Katta loyihalar uchun qulay, chunki katta bazada dump uzoq davom etadi.
- Ishlab turgan diskdan snapshot olinadi → undan yangi disk yaratiladi → serverga ulanadi:

```txt
ishlayotgan disk ──snapshot──► nusxa ──► yangi disk
                                           │ 1. attach: diskni serverga ulash (cloud panel)
                                           │ 2. mount: qaysi papkada ko'rinishi (server ichida)
                                           ▼
                                        /mnt/tiklash
```

- **attach** — diskni **tashqaridan** ulash, xuddi fleshka tiqqandek.
- **mount** — diskni qaysi papka bilan ko'rishni aytish, server **ichida** qilinadi:

```bash
lsblk                                   # yangi disk paydo bo'ldimi, masalan /dev/sdb1
sudo mkdir -p /mnt/tiklash
sudo mount -o ro /dev/sdb1 /mnt/tiklash # ro: faqat o'qish, nusxani buzib qo'ymaslik uchun
ls /mnt/tiklash
```

### Snapshot va backup — ikkalasi ham kerak

| Snapshot | Backup |
| --- | --- |
| butun disk, bir lahzada | kerakli ma'lumot, alohida formatda |
| tez tiklanadi | boshqa joyga ko'chirish oson |
| odatda o'sha cloud va region ichida | bitta fayl yoki jadvalni tiklash mumkin |

- Cloud hisobi yoki region yo'qolsa, snapshot ham birga yo'qolishi mumkin — shuning uchun faqat snapshot 3-2-1 ni bajarmaydi.

### Disk: nima band, qancha qoldi?

- Backup'ning o'zi ham diskni to'ldiradi. Disk to'lsa, yangi backup yarim yoziladi va baza ham to'xtashi mumkin.

| Buyruq | Vazifasi |
| --- | --- |
| `df -h` | disklar: hajm, band, bo'sh |
| `du -sh /var/* \| sort -h` | qaysi papka katta |
| `lsblk` | disklar va bo'limlar ro'yxati |
| `df -i` | inode'lar tugamadimi |
| `journalctl --vacuum-size=200M` | eski tizim loglarini tozalash |

## Cheat-sheet

| Buyruq | Nima qiladi | Misol |
| --- | --- | --- |
| `tar -czf` | siqilgan arxiv yaratish | `sudo tar -czf etc-$(date +%F).tar.gz /etc` |
| `tar -tzf` | ichini ko'rish | `tar -tzf etc-2026-12-21.tar.gz \| head` |
| `tar -xzf ... -C` | boshqa papkaga ochish | `tar -xzf etc.tar.gz -C /tmp/tekshir` |
| `rsync -a` | o'zgarganini ko'chirish | `rsync -a /data/ backup:/data/` |
| `rsync -an` | nima ko'chishini ko'rish (dry run) | `rsync -anv /data/ backup:/data/` |
| `pg_dump` | bazani SQL faylga | `pg_dump mydb \| gzip > mydb-$(date +%F).sql.gz` |
| `psql DB < FAYL` | SQL fayldan tiklash | `psql mydb_sinov < mydb.sql` |
| `lsblk -f` | disklar, fayl tizimi, qayerga ulangan | `lsblk -f` |
| `mount` / `umount` | diskni papkaga ulash / ajratish | `sudo umount /mnt/tiklash` |

## Best practices

- Tiklashni muntazam mashq qiling (masalan, oyda bir marta) va qancha vaqt ketganini yozib qo'ying — bu sizning haqiqiy RTO'ingiz.
- Kamida bitta nusxa boshqa serverda va boshqa provayderda bo'lsin.
- Backup skripti xato bersa, sizga xabar kelsin: jim to'xtagan backup eng xavflisi.
- Eski nusxalarni avtomatik o'chiring, lekin bir nechta avlodini saqlang: xato kech sezilsa, oxirgi nusxada ham xato bo'ladi.
- Dump faylida hamma ma'lumot ochiq: ruxsatini `600` qiling, tashqi joyga shifrlab yuboring.

## Ko'p uchraydigan xatolar

- Backup'ni hech qachon tiklab ko'rmaslik.
- Nusxani o'sha diskning o'zida saqlash — disk buzilsa, ikkalasi ham ketadi.
- `rsync --delete` ni backup deb o'ylash: asl fayl o'chsa, keyingi safar nusxa ham o'chadi. Eski holatlar uchun sanali nusxa kerak.
- Crontab qatorida `%` ni ekranlamaslik: cron uni yangi qator deb tushunadi. `date +\%F` yozing yoki buyruqni skriptga oling.
- Snapshot'dan yaratilgan diskka `mkfs` qilish — ichidagi hamma narsa o'chadi. Unda fayl tizimi allaqachon bor, faqat `mount` kerak.
- Snapshot olinayotganda baza yozib turgan bo'lsa, nusxa "tok o'chgandagi" holatda bo'ladi. PostgreSQL odatda o'zini tiklaydi, lekin buni ham sinab ko'ring.

## Mashq

1. `/etc` ni sanali arxivga oling, ichini tekshiring va bitta faylni alohida papkaga tiklang.

   <details><summary>Yechim</summary>

   ```bash
   sudo tar -czf /tmp/etc-$(date +%F).tar.gz /etc
   sudo tar -tzf /tmp/etc-$(date +%F).tar.gz | grep hostname
   mkdir -p /tmp/tekshir
   sudo tar -xzf /tmp/etc-$(date +%F).tar.gz -C /tmp/tekshir etc/hostname
   diff /etc/hostname /tmp/tekshir/etc/hostname && echo "bir xil"
   ```

   `tar` yo'l boshidagi `/` ni olib tashlaydi, shuning uchun arxiv ichida `etc/hostname`.
   </details>

2. `rsync` faqat o'zgarganini ko'chirishini ko'ring.

   <details><summary>Yechim</summary>

   ```bash
   mkdir -p /tmp/a && echo 1 > /tmp/a/bir && echo 2 > /tmp/a/ikki
   rsync -av /tmp/a/ /tmp/b/      # ikkala fayl ham ko'chadi
   echo yangi >> /tmp/a/ikki
   rsync -av /tmp/a/ /tmp/b/      # faqat "ikki"
   ```
   </details>

3. Test bazasidan dump olib, boshqa nom bilan tiklang va qatorlar sonini solishtiring.

   <details><summary>Yechim</summary>

   ```bash
   pg_dump mydb > /tmp/mydb.sql
   createdb mydb_sinov
   psql -v ON_ERROR_STOP=1 mydb_sinov < /tmp/mydb.sql
   psql mydb -tc 'SELECT count(*) FROM users'
   psql mydb_sinov -tc 'SELECT count(*) FROM users'
   dropdb mydb_sinov
   ```

   `users` o'rniga o'z jadvalingiz nomini yozing.
   </details>

4. Har kecha 02:00 da `/opt/backup.sh` ni ishga tushiradigan va logga yozadigan cron qatorini yozing.

   <details><summary>Yechim</summary>

   ```txt
   0 2 * * * /opt/backup.sh >> /var/log/backup.log 2>&1
   ```

   `sudo crontab -e` ga qo'shiladi. Skript ichida mutlaq yo'llar bo'lsin.
   </details>

## Recall

<details><summary>3-2-1 qoidasi nima?</summary>

3 ta nusxa, 2 xil joyda, 1 tasi boshqa binoda.
</details>

<details><summary>Backup rejasidan oldin qaysi 2 savol beriladi?</summary>

Qancha ma'lumotni yo'qotishga rozimiz (RPO) va qancha vaqtda yana ishlab turishimiz kerak (RTO).
</details>

<details><summary>`tar` dagi `-c`, `-x`, `-t`, `-z`, `-f` nima?</summary>

Yaratish, ochish, ro'yxat, gzip bilan siqish, arxiv fayl nomi.
</details>

<details><summary>`rsync` `cp` dan nimasi bilan farq qiladi?</summary>

Faqat o'zgargan fayllarni ko'chiradi.
</details>

<details><summary>`pg_dump` natijasi nima?</summary>

Bazani qayta quradigan SQL instruksiyalari. `psql` bilan tiklanadi.
</details>

<details><summary>Snapshot va backup farqi?</summary>

Snapshot — butun disk bir lahzada, tez tiklanadi, odatda o'sha cloud va region ichida. Backup — kerakli ma'lumot alohida formatda: boshqa joyga ko'chirish va bitta fayl yoki jadvalni tiklash oson.
</details>

<details><summary>attach va mount farqi?</summary>

attach — diskni serverga tashqaridan ulash (fleshka tiqqandek). mount — server ichida diskni papkaga bog'lash.
</details>

<details><summary>Nega faqat snapshot yetarli emas?</summary>

U odatda o'sha cloud va regionda turadi: hisob yoki region yo'qolsa, u ham yo'qoladi.
</details>

## Manbalar

- YouTube, 42uz: [3 Postgres restore](https://www.youtube.com/watch?v=0kJO-wAl92o) — "Dars 3 · Backup" va "Dars 4 · Disk nusxasi" slaydlari.
- Notion draft: "3 Postgres restore".
- `man tar`, `man rsync`, `man pg_dump`, `man mount`, `man 5 crontab`.
