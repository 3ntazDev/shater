# دليل المطوّر

## التشغيل

تحتاج Node.js 18 أو أحدث.

```bash
npm install
npm run build   # يطلع dist/shater.html و dist/shater-artifact.html
npm run dev     # يفتح src على http://localhost:8080 (يحتاج Python 3)
npm run check   # يفحص صياغة الكود
```

`npm run dev` يعرض الواجهة بدون معلّم. لتجربة المعلّم المدمج، ابنِ المشروع وافتح `dist/shater.html` في Chrome أو Edge.

## وين تعدّل

| تبي تغيّر | الملف | ابحث عن |
|---|---|---|
| الألوان والتصميم | `src/index.html` | `:root` |
| أسلوب الدكتور في الشرح | `src/app.js` | `RULES` |
| الضوابط والمحتوى الممنوع | `src/app.js` | `GUARD` و`secret` |
| رسم اليد والسبورة | `src/app.js` | `put` و`tween` |
| البومودورو والإنجاز | `src/app.js` | `phase` و`stat` |
| قراءة PDF وPPTX والتخزين | `src/files.js` | `Files` و`Store` |
| نماذج المعلّم المدمج وفلتره | `src/local.js` | `SIZES` و`BAD` |
| تخطيط سبورات المعلّم المدمج | `src/local.js` | `lay` |

## كيف يشتغل الشرح

1. `material` يجهّز نص السلايد وصورته، والجزء المحدد إن وجد.
2. `teach` يرسلها إلى المعلّم ويستقبل الرد سطراً سطراً.
3. كل سطر JSON هو سبورة أو خطوة أو سؤال، و`start` يرسمها.

```json
{"board":"عنوان"}
{"say":"كلام يُقال","draw":[{"type":"text","x":400,"y":200,"text":"F = m × a","color":"red"}]}
{"quiz":{"q":"سؤال","options":["أ","ب","ج"],"answer":0,"why":"السبب"}}
```

مقاس السبورة 800 × 600. الأشكال: `text` و`line` و`arrow` و`circle` و`rect` و`path`.

## تركيب معلّم ثاني

نادِ `window.setTeacher(fn)` بدالة ترجع `{text}` بنفس صيغة الأسطر فوق، ولها `fn.json` للاختبارات والبطاقات. `src/local.js` مثال كامل.

لا تحط مفتاح API خاص فيك داخل الكود، لأن أي أحد يفتح الصفحة يقدر ياخذه.

## نشر نسختك في Claude

ابنِ المشروع، وارفع `dist/shater-artifact.html` في محادثة مع Claude، واطلب نشره كـ artifact مع القدرات `sample` (مع images) و`tts` و`downloads`. بعدها غيّر الرابط في `src/index.html` و`src/local.js` و`README.md`.
