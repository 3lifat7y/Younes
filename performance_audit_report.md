# تقرير التدقيق الشامل لأداء نظام يونس للبرمجيات ونقاط البيع
# Project-Wide Comprehensive Performance Audit Report — Younes POS

**تاريخ التدقيق:** 17 نوفمبر 2026  
**البيئة والتقنيات:** Angular 19.2 (Standalone, Signals, Tailwind v4) | ASP.NET Core .NET 10 (Clean Architecture, EF Core 10) | SQL Server  
**الهدف الأساسي:** تحويل النظام إلى تطبيق فائق السرعة، خفيف الوزن، عالي الاستجابة، ومثالي للأجهزة ذات الموارد المحدودة (Low-End Windows Hardware / 4GB-8GB RAM / Dual-Core CPUs / Integrated Graphics).

---

## 1. ملخص القياسات المرجعية الأولية (Baseline Measurements)

قبل إجراء أي تعديل على الشيفرة المصدرية، تم إجراء مسح وتدقيق تقني شامل لجميع طبقات النظام:

| المقياس | القيمة المرجعية الحالية (Baseline) | الحالة والملاحظات |
| :--- | :--- | :--- |
| **حجم حزمة البناء الأولية (Main JS Bundle)** | **1.56 MB** خام (1.68 MB مع Styles) | ⚠️ يتجاوز حد ميزانية أنجولار المحددة (1.50 MB) بـ 176 kB بسبب التحميل المسبق لكافة المسارات |
| **حجم ملف التنسيقات (Styles CSS Bundle)** | **114.43 kB** | يحتوي على تنسيقات انتقالية وتأثيرات ظلال وحركات متعددة |
| **استراتيجية فحص التغييرات (Change Detection)** | **49 من أصل 63 مكوناً (77.8%)** على `Default` | ⚠️ إجهاد لمعالج الجهاز (CPU Churn) حيث يفحص Zone.js كامل الشجرة عند كل ضغطة زر أو مدخل باركود |
| **حركات ورسوم متحركة (CSS Animations & Keyframes)** | **120 موضعاً** لـ `animate-*` + حركة نباتية لا نهائية | ⚠️ حركة `@keyframes botanical-sway` تدور إلى ما لا نهاية مع `will-change: transform` مما يمنع بطاقة الشاشة من الخمول |
| **تأثيرات الانتقال البصرية (Transitions)** | **397 موضعاً** لـ `transition-*` | تأخيرات بصرية بنحو 150ms-300ms تؤدي إلى شعور بالبطء وتكرار إعادة الرسم (Repaint) |
| **فلاتر التعتيم الرسومية (Backdrop Blur)** | **17 موضعاً** لـ `backdrop-blur-*` | إجهاد كبير لكروت الشاشة المدمجة (Integrated Intel HD Graphics) بسبب عمليات Gaussian blur المتكررة |
| **الظلال الثقيلة متعددة الطبقات (Heavy Box Shadows)** | **118 موضعاً** (`shadow-2xl`, `shadow-xl`, `shadow-lg`) | تكلفة عالية في معالجة الإطارات على الأجهزة الضعيفة |
| **ضغط استجابات الخادم (HTTP Response Compression)** | **غير مفعل** في `Program.cs` | ⚠️ البيانات (مثل قوائم 1000 صنف) تُرسل بصيغة JSON خام غير مضغوطة |
| **فهارس قاعدة البيانات (Missing Foreign Key Indexes)** | **6 فهارس مفقودة** في العلاقات والاستعلامات الحرجة | تتسبب في Table Scans على جداول الفواتير والمرتجعات والمشتريات |
| **نتائج اختبارات الوحدة (Automated Test Suite)** | **684 اختباراً ناجحاً (684/684 SUCCESS)** | وقت التنفيذ: ~7.2 ثوانٍ بدون أي أعطال |
| **بناء الواجهة الخلفية (.NET 10 Build)** | **ناجح بنسبة 100% (0 Warnings, 0 Errors)** | وقت البناء: ~4.6 ثوانٍ |

---

## 2. تفصيل الاختناقات المكتشفة (Identified Performance Bottlenecks)

### أولاً: اختناقات الواجهة الأمامية والرسوميات (Frontend Rendering & CSS Bottlenecks)

1. **حركة الخلفية المتكررة إلى ما لا نهاية (`botanical-sway`):**
   * في `Frontend/src/assets/styles/animations.scss`، تم تعريف `@keyframes botanical-sway` تعمل بشكل دائم (`infinite`) مع خاصية `will-change: transform`.
   * **الأثر:** تجبر محرك الرسوميات (Compositor Thread) في المتصفح على إعادة الحساب والرسم بمعدل 60 إطاراً في الثانية باستمرار حتى أثناء خمول المستخدم، مما يرفع استهلاك الذاكرة وحرارة المعالج ويستنزف البطارية والأجهزة المتواضعة.
2. **الاستخدام المفرط لتأثيرات الانتقال (`transition-*`):**
   * تم رصد **397 موضعاً** لخاصية `transition` و `transition-colors` و `transition-all`.
   * الأزرار تتضمن تأثيراً حركياً عند النقر `:active { transform: scale(0.97); }` وتأخير 0.15 ثانية، مما يعطي شعوراً بالتأخير والتردد لدى الكاشير عند مسح الباركود أو الضغط على أزرار الدفع.
3. **فئات الحركة التزينية (`animate-fade-in`, `animate-scale-up`, `animate-pulse`):**
   * رصد **120 موضعاً** لفئات الحركة مثل وميض البطاقات (`animate-pulse`)، والدخول التدريجي للنوافذ (`animate-fade-in`, `animate-scale-up`).
   * هذه الحركات غير ضرورية إطلاقاً في أنظمة نقاط البيع الواقعية، وتتسبب في إبطاء ظهور النوافذ والقوائم.
4. **فلاتر التعتيم الزجاجي (`backdrop-blur`):**
   * النوافذ المنبثقة (Modals) تستخدم `backdrop-blur-xs` و `backdrop-blur-sm`.
   * يتطلب فلتر التعتيم على كروت الشاشة القديمة أو المدمجة نسخ Framebuffer وتطبيق Gaussian blur المعقد، وهو أحد أكبر أسباب هبوط الإطارات (FPS drops) وتجمد المتصفح لحظياً.
5. **غياب سياسة مركزية شاملة لتقليل الحركة (`prefers-reduced-motion`):**
   * لا توجد قاعدة عامة موحدة في ملف التنسيق الرئيسي تعطل كافة الانتقالات والأنيميشن عالمياً عند تفعيل خيار خفض الحركة في نظام التشغيل Windows.

---

### ثانياً: اختناقات شجرة المكونات وتتبع التغييرات (Angular Change Detection & Memory)

1. **هيمنة استراتيجية الفحص الافتراضية (`ChangeDetectionStrategy.Default`):**
   * **49 مكوناً** من أصل 63 لا تحدد استراتيجية `OnPush`.
   * تشمل هذه المكونات الشاشات الأكثر استخداماً:
     * `PosCashierRegisterComponent` (شاشة الكاشير)
     * `ProductsListComponent` (شاشة المنتجات)
     * `PurchasesListComponent` (شاشة المشتريات)
     * `InventoryListComponent` (شاشة المخزون)
     * `SalesHistoryListComponent` (شاشة المبيعات)
     * `SystemPinLoginComponent` (شاشة تسجيل الدخول)
     * `ProductSearchComponent` (مكون البحث التلقائي)
   * **الأثر:** بوجود `zone.js`، فإن كل نقرة ماوس، أو حركة مؤشر، أو ضغطة زر، أو استجابة HTTP تُجبر أنجولار على المرور عبر شجرة المكونات بالكامل من المكون الجذري `<app-root>` إلى أسفل الشجرة وإعادة حساب جميع الدوال والمصفوفات المرتبطة بالـ Template.
2. **استدعاء دوال الحساب المتكررة داخل القوالب (Template Method Invocations):**
   * في `PosCashierRegisterComponent` يتم استدعاء:
     * `getExpectedStock(item)`
     * `getShortageQuantity(item)`
     * `getQuantityColorClass(qty)`
   * وفي شاشات أخرى يتم استدعاء دوال مماثلة لكل سطر في الجدول. في ظل `Default` Change Detection، تُستدعى هذه الدوال مئات المرات في الدقيقة بدون أي تغيير في البيانات الفعلية.
3. **حجم الحزمة وتفادي التحميل الكسول (Monolithic Eager Routing Bundle):**
   * في `Frontend/src/app/app.routes.ts`، تم استيراد جميع المكونات مسبقاً (`import { ... } from ...`) بدلاً من استخدام `loadComponent: () => import(...)`.
   * **الأثر:** إجبار المتصفح على تحميل 1.56 MB من كود الجافاسكربت دفعة واحدة (يشمل شاشات إدارة المستخدمين، الصلاحيات، الإعدادات، المرتجعات، تقارير الأرباح، طباعة الباركود) حتى لو كان المستخدم مجرد كاشير يحتاج شاشة البيع فقط!
4. **مستمعات الأحداث العامة (`@HostListener('document:click')`):**
   * وجود مستمعات أحداث عامة على مستوى الـ Document في مكونات البحث تعمل باستمرار حتى أثناء إغلاق القائمة المنسدلة.

---

### ثالثاً: اختناقات الواجهة الخلفية وشبكة الاتصال (Backend & API Bottlenecks)

1. **غياب ضغط استجابات HTTP (Missing Gzip/Brotli Response Compression):**
   * لم يتم تسجيل `services.AddResponseCompression()` أو استخدام `app.UseResponseCompression()` في `Program.cs`.
   * نقل مصفوفات استجابة كبيرة (مثل قائمة الأصناف، والبحث في كتالوج المنتجات، وفواتير المبيعات) كـ JSON خام غير مضغوط، مما يستهلك سعة الشبكة ويزيد وقت النقل بنسبة 70% إلى 85%.
2. **استدعاءات الربط الزائدة في استعلامات الإسقاط (`Redundant .Include() with Projections`):**
   * في `GetInventoryListQuery.cs`:
     ```csharp
     var query = _context.InventoryItems
         .AsNoTracking()
         .Include(i => i.Product).ThenInclude(p => p!.Category)
         .Include(i => i.Product).ThenInclude(p => p!.Supplier)
         .Include(i => i.Product).ThenInclude(p => p!.Barcode)
     ```
     ثم ينتهي الاستعلام بـ `.Select(i => new InventoryItemDto(...))`!
   * في `GetPurchaseInvoicesQuery.cs`:
     ```csharp
     _context.PurchaseInvoices.AsNoTracking().Include(p => p.Supplier).Include(p => p.Items)...Select(...)
     ```
   * **الأثر:** عندما يتم استخدام التعبير الإسقاطي (`.Select()`)، يقوم محرك EF Core ببناء استعلام الـ SQL بناءً على الحقول المحددة في الإسقاط مباشرة. وجود استدعاءات `.Include()` هنا زائد تماماً ويتسبب في زيادة وقت تجميع الاستعلام (Query Compilation Overhead) في ذاكرة الـ Backend.

---

### رابعاً: اختناقات قاعدة البيانات والفهارس (SQL Server Database Bottlenecks)

1. **غياب فهرس العميل في فواتير المبيعات (`SalesInvoices.CustomerId`):**
   * جدول `SalesInvoices` يحتوي على مفتاح خارجي `CustomerId`، لكن لا يوجد فهرس `IX_SalesInvoices_CustomerId`.
   * **الأثر:** كشف حساب العميل، وسجل فواتير العميل الآجلة، واستعلامات رصيد العميل تتطلب فحصاً كاملاً للجدول (Table Scan) مع نمو عدد فواتير المبيعات.
2. **غياب فهرس الكاشير في فواتير المبيعات (`SalesInvoices.CashierUserId`):**
   * لا يوجد فهرس على `CashierUserId` لتصفية مبيعات وردية كاشير معين.
3. **غياب فهرس حالة السداد في فواتير المبيعات (`SalesInvoices.PaymentStatus`):**
   * شاشة الفواتير الآجلة غير المسددة (`OutstandingInvoicesListComponent`) تفلتر الفواتير بحسب `PaymentStatus == PartPaid || Unpaid`.
   * غياب الفهرس يجبر قاعدة البيانات على مسح الجدول عند جلب المبالغ المتبقية للتحصيل.
4. **غياب فهرس الحالة في فواتير المشتريات (`PurchaseInvoices.Status`):**
   * درج استئناف مسودات المشتريات (`ActiveDraftsDrawer`) يستعلم باستمرار عن الفواتير ذات الحالة `Draft`.
   * غياب الفهرس عن عمود `Status` يجبر SQL Server على فحص الجدول بالكامل في كل مرة يُفتح فيها الدرج.
5. **غياب فهرس المنتج في بنود فواتير المشتريات (`PurchaseInvoiceItems.ProductId`):**
   * جدول بنود فواتير المشتريات يحتوي على فهرس لـ `PurchaseInvoiceId` فقط، بينما يفتقر إلى فهرس على `ProductId`.
   * الاستعلام عن تاريخ شراء صنف معين أو التحقق من وجود توريد سابق له يتطلب Table Scan.
6. **غياب فهرس الفاتورة في جدول المرتجعات (`Returns.SalesInvoiceId`):**
   * التحقق من المرتجعات السابقة على فاتورة مبيعات معينة يتطلب فحص جدول المرتجعات بالكامل.

---

## 3. تصنيف وتحديد أولويات التحسينات (Prioritization Matrix)

| الأولوية | نطاق التحسين | الإجراء المقترح | العائد المتوقع | مستوى المخاطرة |
| :--- | :--- | :--- | :--- | :---: |
| **حرجة (Critical)** | CSS & Animations | حذف كافة حركات `@keyframes` اللا نهائية وفئات `animate-*` والانتقالات `transition-*` | استجابة فورية للواجهة، انخفاض استهلاك الـ CPU بنسبة 40-60% أثناء الخمول | منخفض جداً (آمن) |
| **حرجة (Critical)** | Rendering | استبدال `backdrop-blur` والظلال الثقيلة بخلفيات صريحة عالية التباين وظلال خفيفة | إنهاء مشكلة هبوط الإطارات وتجمد كروت الشاشة المدمجة | منخفض جداً (آمن) |
| **عالية (High)** | Angular Change Detection | تحويل المكونات الرئيسية إلى `ChangeDetectionStrategy.OnPush` | خفض زمن دورة الـ Tick من مئات الملي ثوانٍ إلى الصفر تقريباً | منخفض (مع مراعاة الـ Signals) |
| **عالية (High)** | Routing & Bundles | تطبيق التحميل الكسول المباشر `loadComponent` لجميع المسارات في `app.routes.ts` | انخفاض حجم الحزمة الأولية من 1.56 MB إلى ~400 kB وتسريع التحميل الأول | منخفض |
| **عالية (High)** | ASP.NET Core Compression | تفعيل ضغط استجابات HTTP (Gzip/Brotli) للـ JSON | تقليص حجم التبادل الشبكي بنسبة تصل إلى 80% وتسريع استجابات الـ API | منخفض جداً (آمن) |
| **عالية (High)** | Database Indexing | إضافة الفهارس الستة المفقودة على المفاتيح الخارجية وأعمدة التصفية | تسريع استعلامات الفواتير الآجلة، ومسودات المشتريات، وحركات الأصناف | منخفض جداً |
| **متوسطة (Medium)** | EF Core Queries | إزالة استدعاءات `.Include()` الزائدة عند وجود `.Select()` | تقليل زمن بناء استعلامات SQL واستهلاك الذاكرة في السيرفر | منخفض |
| **متوسطة (Medium)** | POS Performance | تحسين سرعة إدخال ومسح الباركود وضمان تجريد الحسابات من أي إعاقة للـ UI | استجابة فورية لجهاز المسح الضوئي دون أي تأخير | منخفض |

---

## 4. قائمة الملفات المحددة للتعديل (Files to be Modified)

### الملفات في الواجهة الأمامية (Frontend):
1. `Frontend/src/assets/styles/animations.scss` (حذف الحركات اللا نهائية، إضافة سياسة `prefers-reduced-motion` الشاملة).
2. `Frontend/src/styles.scss` (إلغاء التدرجات والانتقالات الحركية، تبسيط الظلال والفلاتر).
3. `Frontend/src/app/app.routes.ts` (التحويل إلى `loadComponent` الكسول لتقليص حزمة البناء الأولية).
4. `Frontend/src/app/features/pos/pos-cashier-register.component.ts` (تطبيق `OnPush`، إزالة فئات الحركة، تحسين إدخال الباركود).
5. `Frontend/src/app/features/pos/pos-cashier-register.component.html` (إن وجد أو داخل القالب المضمن).
6. `Frontend/src/app/features/inventory/inventory-list.component.ts` (تطبيق `OnPush`، إزالة فئات الحركة `animate-pulse`).
7. `Frontend/src/app/features/products/products-list.component.ts` (تطبيق `OnPush`، إزالة الفئات الحركية).
8. `Frontend/src/app/features/purchases/purchases-list.component.ts` (تطبيق `OnPush`، إزالة الفئات الحركية).
9. `Frontend/src/app/features/purchases/purchase-create-edit-draft.component.ts` (تطبيق `OnPush`، إزالة الفئات الحركية).
10. `Frontend/src/app/features/sales/sales-history-list.component.ts` (تطبيق `OnPush`، إزالة الفئات الحركية).
11. `Frontend/src/app/features/dashboard/dashboard-overview.component.ts` (تطبيق `OnPush`، إزالة الفئات الحركية).
12. `Frontend/src/app/features/auth/system-pin-login.component.ts` (تطبيق `OnPush`، إزالة الفئات الحركية).
13. `Frontend/src/app/shared/components/product-search/product-search.component.ts` (تطبيق `OnPush`، تحسين مستمع النقر).
14. النوافذ المنبثقة: `customer-create-edit-modal`, `customer-balance-adjustment-modal`, `category-create-edit-modal`, `simple-receipt-modal` (إزالة `backdrop-blur`, `animate-scale-up`, `animate-fade-in`).

### الملفات في الواجهة الخلفية (Backend & Database):
1. `Backend/src/PosSystem.Api/Program.cs` (إضافة `AddResponseCompression` و `UseResponseCompression`).
2. `Backend/src/PosSystem.Infrastructure/Persistence/Configurations/SalesInvoiceConfiguration.cs` (إضافة فهارس `CustomerId`, `CashierUserId`, `PaymentStatus`).
3. `Backend/src/PosSystem.Infrastructure/Persistence/Configurations/PurchaseInvoiceConfiguration.cs` (إضافة فهرس `Status`).
4. `Backend/src/PosSystem.Infrastructure/Persistence/Configurations/PurchaseInvoiceItemConfiguration.cs` (إضافة فهرس `ProductId`).
5. `Backend/src/PosSystem.Infrastructure/Persistence/Configurations/ReturnConfiguration.cs` (إضافة فهرس `SalesInvoiceId`).
6. `Backend/src/PosSystem.Application/Features/Inventory/Queries/GetInventoryList/GetInventoryListQuery.cs` (تنظيف `.Include()` الزائدة مع الإسقاط).
7. `Backend/src/PosSystem.Application/Features/Purchases/Queries/GetPurchaseInvoices/GetPurchaseInvoicesQuery.cs` (تنظيف `.Include()` الزائدة مع الإسقاط).

---

## 5. خطة التنفيذ خطوة بخطوة (Implementation Roadmap)

1. **المرحلة 2 (Phase 2):** إزالة كافة الحركات والانتقالات غير الضرورية وتطبيق سياسة خفض الحركة عالمياً.
2. **المرحلة 3 (Phase 3):** تحسينات Angular: تفعيل `OnPush` للمكونات، تفعيل التحميل الكسول للمسارات لتقليص حزمة الـ JS، تحسين مستمعات الأحداث.
3. **المرحلة 4 (Phase 4):** تحسين التنسيقات: إزالة فلاتر `backdrop-blur` والظلال الثقيلة واعتماد أسلوب عرض فوري عالي التباين.
4. **المرحلة 5 (Phase 5):** تحسينات الـ .NET 10 Backend: تفعيل ضغط الاستجابات HTTP Response Compression، وتنظيف استعلامات EF Core.
5. **المرحلة 6 (Phase 6):** تحسينات SQL Server: إضافة الفهارس الستة لقاعدة البيانات.
6. **المرحلة 7 (Phase 7):** تدقيق شاشة الـ POS وعمليات مسح الباركود وضمان استقرار الطباعة الحرارية QZ Tray ومسودات المشتريات.
7. **المرحلة 8 و 9 (Phases 8 & 9):** اختبارات التراجع والقياسات البعدية، وإنشاء تقرير الإنجاز النهائي `performance_optimization_report.md`.

---
*تم إعداد هذا التقرير كمرجع دقيق للبدء الفوري في تطبيق خطة التحسين الشاملة للنظام.*
