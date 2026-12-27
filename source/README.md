# روشان — الكود المصدري

البرنامج المنشور (`../index.html` و `../demo/`) ينبني من هذا المجلد.

## البناء
```
cd source
python3 scripts/build2.py      # → out/index.html (نسخة Claude) و out/fb/index.html (الموقع)
python3 scripts/build_demo.py  # → out/demo.html (التجريبي ببيانات وهمية)
sh deploy.sh "رسالة"           # بناء + نسخ للموقع + رفع GitHub
```

## الملفات
- `src/` كود البرنامج مقسم ملفات، وترتيب دمجها في `scripts/build2.py`.
- `base/` أساس قديم يندمج مع البناء: `mid2.js`، و `css.css` (كل CSS جديد يضاف هنا)، والأيقونات.
- `push/` عامل الإشعارات في Cloudflare. **المفتاح الخاص محذوف** (`PUT_PRIVATE_KEY_D_HERE`)، وعند المالك في ملف keys.json.
- `backup/` سكربت النسخة الأسبوعية لـ Google Apps Script.
- `tests/` اختبارات Playwright. تحتاج ملف بيانات محلي `tests/data.json` (ما ينرفع).
