APEX MANAGEMENT SOLUTIONS — CONSOLIDATED PROJECT
=================================================

یہ ایک consolidated PWA / Supabase starter ہے۔ اس ZIP میں ویب ایپ، اردو/English UI، ممبرز، روزانہ اور ماہانہ ایڈوانس وصولیاں، کمیٹی باری، رپورٹس/CSV، Backup/Restore، Reset/Undo، Supabase SQL، اور Admin user بنانے والی Edge Function شامل ہیں۔

اہم: ZIP یا GitHub Pages پر اپلوڈ کرنے سے Supabase خودکار طور پر configure نہیں ہوتا۔ نیچے دیے گئے ایک مرتبہ کے مراحل مکمل کرنا ضروری ہے۔ کسی کو بھی اپنا Supabase password، Secret key، service_role key یا Access Token نہ دیں۔

1) GitHub پر فائلیں اپلوڈ کرنا
-----------------------------
1. ZIP اپنے فون/کمپیوٹر پر Extract کریں۔
2. GitHub repository welcomehotbites-ux/Apex-Management-Solutions- کھولیں۔
3. main branch میں project کی اندرونی تمام files/folders اپلوڈ کریں؛ ZIP کو اکیلا GitHub Pages پر رکھنے سے ویب ایپ نہیں چلے گی۔
4. Settings → Pages میں main branch اور root folder منتخب ہو۔
5. Actions میں deploy workflow کی کامیابی دیکھیں۔

2) Supabase Database
--------------------
1. اپنے Supabase project میں SQL Editor → New query کھولیں۔
2. supabase/schema.sql کی پوری عبارت paste کرکے Run کریں۔
3. کامیابی کے بعد Authentication → Providers میں Email فعال رکھیں۔ Phone login/OTP صرف تب چلے گا جب Phone provider اور SMS provider configure ہوں۔
4. Email confirmation اور password recovery کے لیے Supabase Auth کی Site URL / Redirect URLs اور email delivery (SMTP) درست configure کریں۔ Default email limits production کے لیے کافی نہ بھی ہوں۔

3) Admin user بنانے والی Function
---------------------------------
1. GitHub repository → Settings → Secrets and variables → Actions → New repository secret۔
2. نام SUPABASE_ACCESS_TOKEN رکھیں اور value اپنے Supabase account سے خود بنائیں۔ یہ token کسی کے ساتھ share نہ کریں۔
3. ZIP کی files main branch میں commit/upload کرنے کے بعد Actions میں Deploy APEX Supabase Function workflow چلنے دیں۔
4. Function deploy ہونے کے بعد Admin panel سے ہر ممبر کے لیے اس کے اپنے ممبر ریکارڈ سے منسلک Member اکاؤنٹ بنایا جا سکتا ہے۔

4) پہلا Admin اور Login
----------------------
1. ویب ایپ کھول کر پہلا Admin اکاؤنٹ بنائیں۔ فی الحال ابتدائی Admin کے لیے email اور password درکار ہیں۔
2. اگر email verification آئے تو email verify کرکے دوبارہ login کریں اور Admin profile مکمل کریں۔
3. Login identifier میں username، email یا verified phone استعمال کیا جا سکتا ہے۔ Username login کے لیے SQL helper username کو Auth email/phone میں resolve کرتی ہے۔
4. Forgot Username OTP اور phone password recovery کے لیے SMS/Email provider اور Supabase Auth configuration ضروری ہے۔ Email password recovery کے لیے SMTP/redirect URL درست ہونا چاہیے۔

5) موجودہ فیچرز
---------------
- موبائل کے لیے PWA اور اردو/English زبان۔
- ممبرز الگ Members tab میں؛ ممبر حذف کرتے وقت پرانی ادائیگیاں محفوظ رکھنے یا حذف کرنے کا انتخاب۔
- روزانہ ایک ممبر کی ایک تاریخ پر duplicate روکنے کی client-side جانچ؛ 1 سے 10 دن کی batch قسطیں الگ الگ تاریخوں پر۔
- پورے مہینے کی ایڈوانس ہر تاریخ پر موجودہ روزانہ رقم کے حساب سے تقسیم ہوتی ہے اور پہلے سے موجود تاریخوں پر محفوظ نہیں ہوتی۔
- روزانہ رقم effective date کے ساتھ تبدیل؛ پرانی محفوظ وصولیوں کی رقم نہیں بدلتی۔
- کمیٹی fixed order یا draw، payout history، روزانہ/ماہانہ/ممبر وائز رپورٹس، CSV، Backup/Restore۔
- WhatsApp پر pre-filled پیغام کھلتا ہے؛ Send صارف خود کرتا ہے۔
- Reset پہلے ادائیگیاں صاف کرکے Undo snapshot رکھتا ہے؛ دوسرا Reset snapshot مستقل ختم کرتا ہے۔ Reset/Undo کے لیے انٹرنیٹ اور Admin ضروری ہیں۔
- Admin مکمل مشترکہ ریکارڈ دیکھ اور تبدیل کر سکتا ہے۔ عام Member اکاؤنٹ صرف اپنے منسلک ممبر کا ریکارڈ اور اپنی ادائیگیاں دیکھتا ہے؛ Staff/Viewer کے پرانے اکاؤنٹس اس privacy flow میں خودکار طور پر ممبر نہیں بنتے۔

6) اہم حدود — اسے ابھی Production-certified نہ سمجھیں
----------------------------------------------------
- Cloud data ایک مشترکہ JSON record میں محفوظ ہے اور last-write-wins sync استعمال ہوتی ہے۔ دو ڈیوائسز پر بیک وقت تبدیلیوں میں ایک تبدیلی دوسری پر غالب آ سکتی ہے۔
- ایک ہی ممبر/تاریخ کی duplicate روکنے کی جانچ ایپ میں ہے، مگر دو الگ ڈیوائسز سے عین ایک وقت میں ادائیگی محفوظ کرنے کے لیے database-level atomic payment table/unique constraint ابھی درکار ہے۔ مالی استعمال سے پہلے اس کو مکمل اور test کرنا ضروری ہے۔
- Offline mode پہلے سے login شدہ ڈیوائس کے cached session/local data کے لیے ہے؛ نیا اکاؤنٹ پہلی بار offline login نہیں کر سکتا۔ Offline changes اگلی بار internet ملنے پر sync ہوں گی، مگر simultaneous edits کے لیے conflict resolution مکمل نہیں۔
- Admin user creation کے لیے GitHub Action سے Edge Function deploy کرنا لازمی ہے۔
- Phone OTP، email delivery، SMTP، domain/redirect URLs اور GitHub Action secret کی ترتیب صارف کے اپنے Supabase/GitHub account میں کرنا ہوگی۔ SMS یا custom SMTP پر اضافی لاگت ہو سکتی ہے۔
- username helper login کے لیے Auth email/phone resolve کرتی ہے؛ production سے پہلے rate limiting اور anti-enumeration protection لگانا بہتر ہے۔
- حقیقی اکاؤنٹس اور رقم استعمال کرنے سے پہلے دو الگ test accounts اور دو موبائلز پر login, permissions, duplicate payments, offline sync, reset/undo, backup/restore اور reports کی مکمل جانچ کریں۔

سکیورٹی
-------
- Browser میں صرف Publishable key رکھی گئی ہے؛ یہ secret نہیں ہے۔
- Secret/service_role key صرف Supabase server-side environment میں رہنی چاہیے؛ اسے HTML/JS/GitHub Pages/ZIP میں کبھی شامل نہ کریں۔
- ہر اکاؤنٹ کا منفرد password رکھیں۔


اہم نئی سکیورٹی اپڈیٹ (2026-12-25):
1) موجودہ Supabase پروجیکٹ میں SQL Editor کھولیں اور supabase/migrations/202612250002_member_privacy.sql چلائیں۔
2) اس اپڈیٹ کے بعد Admin ہی مشترکہ مکمل ڈیٹا پڑھ/لکھ سکتا ہے۔ عام ممبر کو صرف اس کے اپنے ممبر ریکارڈ اور ادائیگیاں RPC کے ذریعے ملیں گی۔
3) GitHub پر نئی Edge Function admin-create-user deploy کریں۔ اس کے لیے پہلے سے configure کیے ہوئے Supabase secrets برقرار رہیں۔
4) Admin اکاؤنٹ سے ممبر کا اکاؤنٹ بناتے وقت اب لازمی طور پر ممبر منتخب کریں۔
5) پہلے سے بنے ہوئے staff/viewer اکاؤنٹس اس وقت تک ممبر ڈیٹا نہیں دیکھ سکیں گے جب تک ان کے پروفائل میں member_id درست طور پر منسلک نہ ہو اور role کو member نہ بنایا جائے۔
6) کسی بھی عام ممبر اکاؤنٹ کو ایپ کا مکمل ڈیٹا کبھی نہ دیں۔ Secret/Service Role key کو ویب فائل میں شامل نہ کریں۔

7) سائن آؤٹ اور مقامی ڈیٹا
-----------------------
سائن آؤٹ پر موجودہ ڈیوائس کا apexData اور profile cache صاف کیا جاتا ہے تاکہ اگلے لاگ اِن اکاؤنٹ کو پچھلے اکاؤنٹ کا مقامی ریکارڈ نہ ملے۔ ممبر اکاؤنٹ کے لیے محفوظ ریکارڈ ہر لاگ اِن پر محفوظ RPC سے دوبارہ حاصل ہوتا ہے۔

اہم سکیورٹی اپڈیٹ:
- عام ممبر کے لیے apex_app_state کی مکمل مشترکہ JSON فائل پڑھنے کی اجازت بند ہے۔
- ممبر صرف apex_get_my_member_data() کے ذریعے اپنے منسلک ممبر اور اپنی ادائیگیاں حاصل کرتا ہے۔
- Admin تمام ریکارڈ دیکھ سکتا ہے؛ عام ممبر دوسرے ممبرز کے پروفائل یا ادائیگیاں نہیں پڑھ سکتا۔
- یوزر نیم لاگ اِن اب login-with-username Edge Function کے ذریعے ہوتا ہے تاکہ عوامی RPC سے ای میل/فون ظاہر نہ ہوں۔
- ڈپلائے کرنے کے لیے دونوں Edge Functions (admin-create-user اور login-with-username) تعینات کریں۔
- Supabase SQL Editor میں پہلے 202612250001_apex_schema.sql اور پھر 202612250002_member_privacy.sql چلائیں۔
- یہ پیکج خودکار طور پر Supabase پر تبدیلیاں لاگو نہیں کرتا۔ حقیقی ممبر اکاؤنٹس سے ٹیسٹ کیے بغیر اسے production-ready نہ سمجھیں۔
