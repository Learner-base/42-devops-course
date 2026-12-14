---
tags:
  - archive
  - linux
  - files
---
# 02 - File yaratish va kochirish

link: https://lab.42.uz/darslar/linux/1

## Fayl nimadan iborat: nom, inode va ma'lumot

Linux'da fayl uch qismdan iborat:

```txt
katalog yozuvi            inode #1048601                  ma'lumot bloklari
"reja.txt" ──────────────> egasi, ruxsatlar, hajm, ──────> [ ... baytlar ... ]
                           vaqtlar, link soni, bloklar
```

- **Inode** - faylning "pasporti": egasi, ruxsatlari, hajmi, vaqtlari va ma'lumot qayerda yotgani. Nomi inode'da **yo'q**.
- **Katalog** - shunchaki "nom -> inode raqami" jadvali.
- Nom - katalogdagi yozuv xolos.

Bu tuzilma `cp`, `mv` va `rm` qanday ishlashini tushuntiradi.

## mv, cp, rm aslida nima qiladi

| Buyruq | Bir fayl tizimi ichida | Ta'siri |
| --- | --- | --- |
| `mv eski yangi` | Katalog yozuvini qayta nomlaydi, ma'lumotga tegmaydi | Bir zumda, hatto 50 GB faylda ham |
| `mv` boshqa diskka | Nusxalaydi, keyin aslini o'chiradi | Hajmga bog'liq, sekin |
| `cp a b` | Yangi inode, ma'lumot nusxalanadi | Ikki mustaqil fayl |
| `rm fayl` | Katalog yozuvini o'chiradi, link sonini kamaytiradi | Link soni 0 bo'lsa va hech kim ochmagan bo'lsa - joy bo'shaydi |

`rm` faylni "savatga" tashlamaydi - **qaytarib bo'lmaydi**. Shuning uchun xavfli buyruqlarda ehtiyot choralari:

- `rm -i` - har faylda so'raydi; `cp -i`, `mv -i` - ustiga yozishdan oldin so'raydi.
- `rm -r katalog` - rekursiv; `rm -rf` - so'ramaydi, xato bermaydi. `rm -rf $DIR/` da `$DIR` bo'sh bo'lsa nima bo'lishini o'ylab ko'ring (Bash darslarida bunga qaytamiz).
- O'chirishdan oldin `ls` bilan aynan nima o'chishini ko'ring - ayniqsa `*` bilan.

## Glob: shell nomlarni o'zi kengaytiradi

`rm *.log` da `*.log` ni `rm` emas, **shell** kengaytiradi: buyruq ishga tushishidan oldin mos keladigan barcha nomlar ro'yxatiga aylanadi.

| Naqsh | Mos keladi |
| --- | --- |
| `*` | istalgan belgilar (bo'sh ham), lekin nuqta bilan boshlanmagan |
| `?` | aynan bitta belgi |
| `[abc]`, `[0-9]` | ro'yxatdagi bitta belgi |
| `{a,b}` | `a` yoki `b` (bu glob emas - brace expansion, mos fayl bo'lmasa ham yaratiladi) |

`echo rm *.log` - xavfsiz "quruq yugurish": nima o'chishini ko'rsatadi.

## Fayl yaratish usullari

- `touch fayl` - bo'sh fayl yaratadi yoki mavjud faylning vaqtini yangilaydi (asl maqsadi shu).
- `mkdir -p a/b/c` - oraliq kataloglar bilan birga; mavjud bo'lsa xato bermaydi - skriptlarda qulay.
- `> fayl` - bo'sh fayl (yoki mavjudini bo'shatadi!), `echo matn > fayl` - mazmun bilan.

## Nusxalashning nozik tomonlari

- `cp -r katalog/ nusxa/` - kataloglar uchun `-r` shart.
- `cp -a` (archive) - ruxsatlar, egasi, vaqtlar va symlink'lar saqlanadi. Zaxira nusxa uchun aynan shu kerak; oddiy `cp` vaqt va egasini o'zgartiradi.
- `cp` mavjud faylning ustiga **so'ramasdan** yozadi. `cp -n` - mavjudini o'zgartirmaydi.
- Katta nusxalar va masofaviy serverlar uchun `rsync` (SSH kursida) yaxshiroq: faqat o'zgarganini ko'chiradi va uzilsa davom etadi.

## Havolalar (link)

- **Hardlink** (`ln a b`) - bir inode'ga ikkinchi nom. Ikkalasi teng huquqli; biri o'chsa, ikkinchisi orqali ma'lumot qoladi. Faqat bir fayl tizimi ichida, kataloglarga emas.
- **Symlink** (`ln -s a b`) - nomga ishora qiluvchi kichik fayl, yorliqqa o'xshaydi. Nishon o'chsa - "osilib qolgan" havola. Kataloglarga va boshqa disklarga ham mumkin.

Disk tergovi darsida hardlink'lar `du` va `ls` ning turli raqamlar ko'rsatishiga qanday sabab bo'lishini ko'rasiz.

## Boshlang'ich holat

```txt
ls
hujjatlar
```

## Bosqichma-bosqich

### 1. Yaratish

reja.txt nomli bo'sh fayl va loyihalar nomli katalog yarating.

```txt
touch reja.txt && mkdir loyihalar
```

> **Nega?** touch bo'sh fayl, mkdir katalog yaratadi.

### 2. Nusxalash va ko'chirish

reja.txt dan zaxira.txt nomli nusxa oling, so'ng aslini loyihalar ichiga ko'chiring.

```txt
cp reja.txt zaxira.txt && mv reja.txt loyihalar/
```

> **Nega?** cp - nusxa, mv - ko'chirish (va nomini o'zgartirish).

### 3. O'chirish

zaxira.txt faylini o'chiring va natijani ls bilan tekshiring.

```txt
rm zaxira.txt && ls
hujjatlar  loyihalar
```

> **Nega?** rm qaytarib bo'lmaydi - ehtiyot bo'ling!

### 4. Mustaqil topshiriq: yuklamalarni tartiblash

`~/yuklamalar` - aralash-quralash. Tartibga keltiring: barcha rasmlar (.jpg - katta-kichik harfdan qat'i nazar) `~/tartib/rasmlar` ga, hujjatlar (.pdf va .txt) `~/tartib/hujjatlar` ga ko'chirilsin, vaqtinchalik .tmp fayllar o'chirilsin. Oxirida bo'shab qolgan `~/yuklamalar` katalogi ham olib tashlansin. Fayl nomlari (bo'sh joylilari ham) o'zgarmasin.

Bu qadamni labda o'zingiz yechasiz - yechim bu yerda ko'rsatilmaydi. Qiynalsangiz, labdagi maslahatdan foydalaning.

## Yana sinab ko'ring

- `mkdir -p` ichma-ich kataloglarni bir yo'la yaratadi, `{a,b,c}` esa brace expansion - uchta katalog bitta buyruqda.

```txt
mkdir -p loyiha/{src,tests,docs}
```

- `cp -a` ruxsat, egasi va vaqt belgilarini saqlaydi (archive), `-v` har bir faylni ko'rsatadi.

```txt
cp -av hujjatlar/ zaxira-hujjatlar/
```

- `rm -i` har bir o'chirishdan oldin so'raydi - joker belgilar bilan ishlaganda xavfsizlik kamari.

```txt
rm -i *.tmp
```

## Ko'p uchraydigan xatolar

- `mv` bilan mavjud faylni bilmasdan ustidan yozish - `mv -n` (no-clobber) yoki `mv -i` ishlating.
- Skriptda `rm -rf "$DIR/"` - o'zgaruvchi bo'sh bo'lsa ildizdan o'chira boshlaydi. `${DIR:?}` bilan himoyalaning.
