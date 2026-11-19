# دليل النشر والتهيئة للإنتاج – نظام يونس لإدارة نقاط البيع (Younes POS)

هذا الدليل يوضح بالتفصيل خطوات تهيئة ونشر النظام على منصة الاستضافة السحابية (**RunASP.NET**) لكلا التطبيقين (الواجهة الأمامية والخلفية المستقلتين).

---

## 1. الروابط الرسمية لبيئة الإنتاج (Production URLs)

| التطبيق | الرابط الرسمي (Production Domain) | طبيعة الاستضافة |
| :--- | :--- | :--- |
| **الواجهة الأمامية (Frontend)** | `https://younespos.runasp.net/` | Angular 19 SPA (مستضافة على IIS) |
| **الواجهة الخلفية (Backend API)** | `https://nabilbackend.runasp.net/` | ASP.NET Core 10 LTS Web API (مستضافة على IIS) |

---

## 2. هيكل الحزم الجاهزة للرفع اليدوي (Ready Artifacts)

تم تجهيز وتجميع كلا المشروعين بنجاح بدون أي أخطاء أو تحذيرات:

1. **ملفات الخادم الخلفي (Backend)**:
   - **المسار**: `Backend/publish/`
   - **المحتويات**: ملفات التجميع التابعة لـ .NET 10، مكتبات النظام، ملف `PosSystem.Api.dll`، ملف `web.config`، وملف `appsettings.Production.json`.
   - **ملف ترقية قاعدة البيانات**: `Backend/publish/migrations.sql` (سكربت SQL كامل وآمن لتجهيز الجداول).
2. **ملفات الواجهة الأمامية (Frontend)**:
   - **المسار**: `Frontend/dist/frontend/browser/`
   - **المحتويات**: ملفات JavaScript و CSS المجمعة والمضغوطة للإنتاج، أيقونات PWA، الصور، الخطوط، وملف `web.config` لقواعد إعادة توجيه الروابط (URL Rewrite).

---

## 3. متغيرات البيئة وإعدادات الأمان المطلوبة (Hosting Environment Variables)

يتم ضبط هذه المتغيرات في لوحة تحكم استضافة **RunASP.NET** الخاصة بالباك إند (Configuration / Environment Variables):

| اسم المتغير في الاستضافة | الوصف | مثال لقيمة الإنتاج |
| :--- | :--- | :--- |
| `ASPNETCORE_ENVIRONMENT` | بيئة التشغيل | `Production` |
| `ConnectionStrings__DefaultConnection` | نص الاتصال بقاعدة بيانات SQL Server على RunASP | `Server=sql.runasp.net;Database=younes_pos_db;User Id=...;Password=...;TrustServerCertificate=True;` |
| `Jwt__SecretKey` | مفتاح التشفير السري لرموز JWT (32 حرفاً على الأقل) | `YounesPerfumes_SecretKey_Production_2026_SecureKey!` |
| `SYSTEM_PIN` | رقم الـ PIN الرئيسي المشترك لتسجيل دخول نقطة البيع | `123456` (أو الرقم المختار للمتجر) |
| `Swagger__Enabled` | تفعيل صفحة توثيق Swagger للإنتاج (اختياري) | `false` (أو `true` عند الفحص الأولي) |
| `Database__ApplyMigrationsOnStartup` | تطبيق الترقيات تلقائياً عند إقلاع الخادم | `true` |
| `PRINTING__CERTIFICATEPASSWORD` | كلمة مرور شهادة التوقيع الرقمي المعتمدة لـ QZ Tray (مطلوب) | كلمة المرور السرية لملف `qz-signing.pfx` |
| `PRINTING__CERTIFICATEBASE64PFX` | بديل سحابي كامل: محتوى شهادة PFX بصيغة Base64 (اختياري عند غياب الملف على القرص) | `MIIKPQIBAzCCCgcGCSqGSIb3...` (اختياري) |

> [!NOTE]
> لا يتم كتابة كلمات المرور أو مفاتيح JWT في كود المستودع. يقوم الخادم بقراءتها تلقائياً وبأمان من متغيرات بيئة الاستضافة عبر `builder.Configuration` أو المتغيرات البيئية.

---

## 4. إعداد وتحديث قاعدة البيانات (Database Setup)

يمكن إعداد قاعدة البيانات على RunASP.NET بإحدى الطريقتين:

### الطريقة الأولى (تلقائية - الموصى بها):
ملف `appsettings.Production.json` مضبوط تلقائياً على `"ApplyMigrationsOnStartup": true`. بمجرد اتصال الخادم بقاعدة البيانات لأول مرة، سيقوم Entity Framework Core بتطبيق كافة الترقيات تلقائياً وإنشاء حساب المشرف الأساسي ورقم الـ PIN.

### الطريقة الثانية (يدوية عبر SQL Server):
تم إنشاء ملف `Backend/publish/migrations.sql` بصيغة **Idempotent** (قابلة للتنفيذ عدة مرات بأمان دون تكرار أو حذف بيانات).
1. افتح أداة إدارة قواعد البيانات (SSMS أو لوحة قاعدة بيانات RunASP).
2. قم بتنفيذ محتوى `Backend/publish/migrations.sql` على قاعدة البيانات المستهدفة.

---

## 5. خطوات نشر الخادم الخلفي (Backend Deployment)

1. افتح لوحة تحكم RunASP.NET للموقع `https://nabilbackend.runasp.net/`.
2. تأكد من ضبط إصدار .NET في الموقع على `.NET 10.0` أو تفعيل وضع `No Managed Code` ليعمل عبر `AspNetCoreModuleV2`.
3. **تحديد جذر النشر الصحيح (Deployment Root)**:
   - عند النشر عبر **Web Deploy** (`site105187-WebDeploy.pubxml`): يتم النشر تلقائياً إلى جذر موقع IIS (`site105187`).
   - عند النشر اليدوي عبر **FTP أو File Manager**: في RunASP.NET، المجلد الجذر لتطبيق IIS هو مجلد `wwwroot` التابع للموقع (`site105187/wwwroot`). قم برفع **محتويات** مجلد `Backend/publish/` مباشرة داخل `wwwroot` (بحيث يكون ملف `PosSystem.Api.dll` وملف `web.config` ومجلد `App_Data` مباشرة داخل `wwwroot`).
   - ⚠️ **تحذير هام**: لا ترفع مجلد `publish` كاملاً كحاوية، ولا تنشئ مجلد `wwwroot` مكرر داخله، حتى لا تتداخل مسارات التطبيق.
4. تأكد من وجود ملف `web.config` وملف `appsettings.Production.json` ومجلد `App_Data/certs/` في المجلد الجذر للموقع.
5. تأكد من ضبط متغيرات البيئة في لوحة التحكم (خاصة `PRINTING__CERTIFICATEPASSWORD`).
6. **التحقق من عمل الخادم وخدمة التوقيع**:
   - افتح الرابط الرئيسي: `https://nabilbackend.runasp.net/`
   - افحص نقطة فحص الصحة: `https://nabilbackend.runasp.net/api/health`
   - افحص شهادة الطباعة العامة: `https://nabilbackend.runasp.net/api/v1/printing/certificate` (يجب أن ترجع HTTP 200 وشهادة X.509 PEM تبدأ بـ `-----BEGIN CERTIFICATE-----`).

---

## 6. خطوات نشر الواجهة الأمامية (Frontend Deployment)

1. افتح لوحة تحكم RunASP.NET للموقع `https://younespos.runasp.net/`.
2. قم برفع كافة محتويات المجلد `Frontend/dist/frontend/browser/` مباشرة إلى المجلد الجذر للموقع (`site/wwwroot/`).
3. **أهمية ملف `web.config` للواجهة الأمامية**:
   - تم تزويد الواجهة بملف `web.config` يحتوي على قواعد IIS URL Rewrite.
   - هذا الملف يضمن أن أي تحديث للصفحة (Refresh) أو الدخول المباشر لرابط داخلي مثل `https://younespos.runasp.net/pos` أو `https://younespos.runasp.net/sales` لا يُظهر خطأ 404، بل يعيد توجيه الطلب إلى Angular Router للتعامل معه بسلاسة.
   - كما يقوم بضبط الـ MIME Types الصحيحة لملفات `.webmanifest`، `.json`، والخطوط (`.woff2`).

---

## 7. الاتصال عبر النطاقات (CORS & HTTPS)

- تم تقييد الـ CORS في بيئة الإنتاج حصرياً للرابط الرسمي للواجهة:
  `https://younespos.runasp.net`
- تم دعم طلبات التمهيد (Preflight `OPTIONS`) مع كافة الترويسات المطلوبة (`Content-Type`, `Authorization`, `Accept`, `Origin`).
- لا توجد أي روابط `localhost` في حزم الإنتاج المجمعة نهائياً.
- كلا الموقعين يعتمدان تشفير **HTTPS** بالكامل لمنع أخطاء Mixed-Content.

---

## 8. أمر البناء الموحد للمستقبل (Quick Automation Command)

لتحديث وبناء كلا المشروعين وفحص حزم الإنتاج بضغطة واحدة مستقبلاً، قم بتشغيل الأمر التالي في PowerShell من جذر المشروع:

```powershell
powershell -ExecutionPolicy Bypass -File ./publish-production.ps1
```

يقوم هذا السكربت تلقائياً بـ:
1. بناء وتجهيز الخادم الخلفي بصيغة Release إلى `Backend/publish/`.
2. إنشاء سكربت الترحيل SQL لقاعدة البيانات `Backend/publish/migrations.sql`.
3. بناء وتصغير الواجهة الأمامية Angular 19 إلى `Frontend/dist/frontend/browser/`.
4. التحقق من وجود ملفات `web.config` وصحة عناوين CORS وخلو الحزم المجمعة من روابط `localhost`.
