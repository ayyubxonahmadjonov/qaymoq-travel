# QAYMOQ travel — admin panel qo'llanmasi

Admin panel: **https://ayyubxonahmadjonov.github.io/qaymoq-travel/admin/**

Panel orqali saytdagi turlarni va mijozlar fikrlarini qo'shasiz, tahrirlaysiz va o'chirasiz.
Har bir "Saqlash" saytni avtomatik yangilaydi, o'zgarish **1–2 daqiqada** saytda chiqadi.

---

## 1. Bir marta: kirish uchun token yaratish

Admin panelga parol o'rniga GitHub **token** bilan kiriladi. Token faqat shu bitta sayt
repozitoriysiga ruxsat beradi.

1. Repozitoriy egasining GitHub akkauntiga kiring (**ayyubxonahmadjonov**).
2. Ushbu sahifani oching: **https://github.com/settings/personal-access-tokens/new**
   (yoki: o'ng yuqoridagi rasm → **Settings** → eng pastda **Developer settings** →
   **Personal access tokens** → **Fine-grained tokens** → **Generate new token**).
3. Maydonlarni to'ldiring:
   - **Token name:** `qaymoq-admin`
   - **Expiration:** masalan, *1 yil* (muddati tugagach yangi token yaratasiz)
   - **Resource owner:** `ayyubxonahmadjonov`
   - **Repository access:** **Only select repositories** → `qaymoq-travel` ni tanlang
4. **Permissions** → **Repository permissions** bo'limida:
   - **Contents** → **Read and write** ni tanlang.
   - Boshqa hech narsani o'zgartirmang (Metadata avtomatik "Read-only" bo'ladi).
5. Pastdagi **Generate token** tugmasini bosing.
6. Chiqqan tokenni (`github_pat_...` bilan boshlanadi) **nusxalang**. U faqat bir marta ko'rsatiladi.
7. Admin panelni oching, tokenni joylashtiring va **Kirish** ni bosing.

> **Xavfsizlik:**
> - Tokenni hech kimga yubormang va hech qayerga yozib qo'ymang — u parol bilan teng.
> - Token faqat siz kirgan brauzerda saqlanadi. Begona telefon/kompyuterda kirgan bo'lsangiz,
>   ishni tugatgach **Chiqish** ni bosing.
> - Token yo'qolsa yoki birovga o'tib qolsa: o'sha sahifada (Fine-grained tokens) uni **Delete**
>   qiling va yangisini yarating.

---

## 2. Har hafta: yangi tur qo'shish

Eng tez yo'li — o'tgan turdan nusxa olish:

1. Admin panel → **Turlar** → **O'tgan / arxiv** yoki **Hammasi** filtridan o'xshash turni toping.
2. **Nusxa** tugmasini bosing — barcha ma'lumotlar (tavsif, narxga kiradi, rasmlar) ko'chiriladi.
3. O'zgartiring:
   - **Sana** (majburiy), kerak bo'lsa **Tugash sanasi** (ko'p kunlik tur uchun)
   - **Narx** (faqat raqam, masalan `169000`)
   - **Tur nomi**, **Qisqa tavsif**, **Qiyinlik**, **Qolgan joylar** (ixtiyoriy)
4. **Ko'rib chiqish** — saytda qanday ko'rinishini tekshiring.
5. **Saqlash** ni bosing. 1–2 daqiqadan so'ng panelda **"Saytda yangilandi ✓"** chiqadi.

Butunlay yangi tur uchun **+ Yangi tur** tugmasini bosing. Yig'ilish joyi (06:30, «O'zbekiston»
mehmonxonasi), qaytish vaqti va "Narxga kiradi" ro'yxati oldindan to'ldirilgan bo'ladi.

### Rasmlar
- **Muqova rasmi** — kartada ko'rinadigan asosiy rasm. Gorizontal (eniga) rasm yaxshi chiqadi.
  Rasm bo'lmasa, sayt o'zi chiroyli tog' rasmini chizadi.
- **Galereya** — "Batafsil" oynasida ko'rinadi. Bir nechta rasmni birdaniga tanlash mumkin.
  ★ — rasmni muqova qilish, ← → — tartibini o'zgartirish, ✕ — o'chirish.
- Rasmlar yuklashdan oldin avtomatik kichraytiriladi (1600px) va WebP formatiga o'tkaziladi.

### O'tgan turlar
- Sanasi o'tgan turlar saytdagi "Yaqin turlar" ro'yxatidan **avtomatik** yo'qoladi va
  bo'lim ostidagi **"O'tgan turlar"** arxiviga tushadi. Hech narsa qilish shart emas.
- Turni sanasidan oldin yashirish uchun: **Arxivga**. Qaytarish uchun: **Faollashtirish**.
- **O'chirish** turni va uning rasmlarini butunlay o'chiradi.

### Ruscha matn (ixtiyoriy)
Tahrirlash sahifasidagi **"Ruscha tarjima"** bo'limini to'ldirsangiz, saytda RU tili
tanlanganda shu matn chiqadi. Bo'sh qolsa — o'zbekcha matn ko'rsatiladi.

### Turni Telegramda ulashish
Saytda turni ochsangiz ("Batafsil"), brauzer manzili `.../#tur-...` bo'ladi. Shu havolani
nusxalab yuborsangiz, u to'g'ridan-to'g'ri o'sha tur oynasini ochadi.

---

## 3. Mijozlar fikri

**Fikrlar** bo'limi → **+ Yangi fikr**: ism, fikr matni, sana, (ixtiyoriy) qaysi sayohat va rasm.

- Faqat **haqiqiy** mijozlarning fikrini, ularning **roziligi** bilan qo'shing.
- Fikrlar ro'yxati bo'sh bo'lsa, saytda Instagram'dagi «Mijozlar» bo'limiga havola ko'rinadi.

---

## 4. Muammo bo'lsa

| Xabar | Nima qilish kerak |
|---|---|
| "Token noto'g'ri yoki muddati tugagan" | 1-bo'limdagi kabi yangi token yarating va qayta kiring. |
| "Ruxsat yo'q" | Tokenda **Contents: Read and write** tanlanganini tekshiring. |
| "Repozitoriy topilmadi" | Token yaratishda `qaymoq-travel` repozitoriysi tanlanganini tekshiring. |
| "Boshqa o'zgarish topildi — birlashtirilmoqda" | Hammasi joyida: ikki joydan bir vaqtda saqlangan, panel o'zgarishlarni birlashtirdi. |
| 5 daqiqadan keyin ham saytda chiqmadi | Sahifani yangilang (telefonda — pastga tortib). Baribir bo'lmasa, GitHub'da repozitoriyning **Actions** bo'limida qizil ❌ bor-yo'qligini ko'ring. |

Saytdagi kontaktlar (Telegram, telefon, Instagram) va doimiy matnlar kodda turadi — ularni
o'zgartirish uchun dasturchiga murojaat qiling.
