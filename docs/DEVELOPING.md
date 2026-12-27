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
| رسم القلم وسرعته | `src/app.js` | `put` و`tween` |
| قوالب السبورة | `src/app.js` | `lay` |
| التجهيز المسبق للسلايد التالي | `src/app.js` | `ahead` |
| البومودورو والإنجاز | `src/app.js` | `phase` و`stat` |
| قراءة PDF وPPTX والتخزين | `src/files.js` | `Files` و`Store` |
| نماذج المعلّم المدمج وفلتره | `src/local.js` | `MODELS` و`BAD` |
| أسلوب المعلّم المدمج وصيغة رده | `src/local.js` | `RULE` و`boards` و`questions` |

## كيف يشتغل الشرح

1. `material` يجهّز نص السلايد وصورته، والجزء المحدد إن وجد.
2. `teach` يرسلها إلى المعلّم ويستقبل الرد سطراً سطراً.
3. كل سطر JSON هو سبورة أو خطوة أو سؤال، و`start` يرسمها.

```json
{"board":"عنوان","kind":"steps","n":3}
{"say":"كلام يُقال","label":"كلمات تُكتب","note":"توضيح اختياري"}
{"quiz":{"q":"سؤال","options":["أ","ب","ج"],"answer":0,"why":"السبب"}}
```

القوالب الجاهزة: `steps` و`points` و`hub` و`formula` و`solve` و`compare`. الدالة `lay` في `src/app.js` ترتب مكان كل شيء، فيبدأ الشرح أسرع ولا تتراكب الكلمات. للرسم الحر استخدم `"kind":"free"` مع `draw`:

```json
{"say":"كلام","draw":[{"type":"text","x":400,"y":200,"text":"F = m × a","color":"red"}]}
```

مقاس السبورة 800 × 600. الأشكال: `text` و`line` و`arrow` و`circle` و`rect` و`path`.

## كيف يشتغل المعلّم المدمج

المحرّك هو [wllama](https://github.com/ngxson/wllama) (‏llama.cpp داخل المتصفح)، مضغوط داخل `dist/shater.html`. النموذج ملف GGUF ينزل على دفعات 16 ميقا وينحفظ في IndexedDB.

النموذج الصغير ما يكتب JSON، لأنه يبطّئه ويخليه يغلط. يكتب نصاً خفيفاً و`boards` و`questions` يحوّلونه للصيغة فوق:

```text
# عنوان السبورة
- اسم الفكرة: جملة تشرحها
؟ سؤال
+ الجواب الصحيح
= جواب خطأ
= جواب خطأ
! السبب
```

`RULE` ثابت في كل الطلبات حتى ينحفظ في ذاكرة المحرّك وما ينقرأ من جديد. لو غيّرته خله ثابتاً، وحط المتغير في رسالة الطالب.

كروم يرفض `module worker` من صفحة مفتوحة كملف، فـ`build.mjs` يحوّله لنوع عادي. إذا حدّثت wllama وتغيّر هذا السطر يوقف البناء برسالة.

لتجربة التنزيل من خادم ثاني عرّف `window.SHATER_MODELS` قبل الكود.

## تركيب معلّم ثاني

نادِ `window.setTeacher(fn)` بدالة ترجع `{text}` بنفس صيغة الأسطر فوق، ولها `fn.json` للاختبارات والبطاقات. `src/local.js` مثال كامل.

لا تحط مفتاح API خاص فيك داخل الكود، لأن أي أحد يفتح الصفحة يقدر ياخذه.

## نشر نسختك في Claude

ابنِ المشروع، وارفع `dist/shater-artifact.html` في محادثة مع Claude، واطلب نشره كـ artifact مع القدرات `sample` (مع images) و`tts` و`downloads`. بعدها غيّر الرابط في `src/index.html` و`src/local.js` و`README.md`.
