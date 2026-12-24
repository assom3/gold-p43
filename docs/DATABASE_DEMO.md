# SQLite وقاعدة العرض أمام اللجنة

يحفظ المشروع البيانات في ملف SQLite. يتعامل خادم Express مع الملف عن طريق Prisma، وتصل الواجهة إلى البيانات عبر `/api`. يوجد تعريف النماذج في `apps/api/prisma/schema.prisma`، وتعريف الجداول والفهارس والقيود الفعلية في `apps/api/prisma/migrations/20261214000000_sqlite/migration.sql`. ملف `apps/api/prisma/sample.sql` هو مصدر البيانات التجريبية.

## تشغيل العينة

1. ثبّت Node.js 24 ونفّذ `npm ci` من جذر المشروع. للتثبيت لأول مرة انسخ `apps/api/.env.example` إلى `apps/api/.env` ثم نفّذ `npm run db:generate`.
2. انسخ `demo.db` إلى `apps/api/prisma/demo-local.sqlite`. لو سبق وشغلت العرض، اختر اسماً جديداً للنسخة.
3. في `apps/api/.env` اضبط `DATABASE_URL="file:./demo-local.sqlite"` و`NODE_ENV=development`. اختر قيمة محلية لـ `SESSION_SECRET` لا تقل عن 16 حرفاً. اترك مزوّد الأونصة على `manual` ومفتاح الصرف فارغاً للعرض بالأسعار المحفوظة.
4. شغّل `npm run dev` وافتح `http://localhost:5173`. بيانات دخول العرض مذكورة في [README](../README.md). الأسعار التجريبية مسجّلة في تاريخ سابق، وقد يعرض التطبيق تنبيه تقادم السعر. يمكنك تسجيل أسعار عرض يدوية جديدة من الشاشة.
5. للعرض المباشر للجداول، افتح DB Browser for SQLite، واختر **Open Database Read Only** لفتح `demo.db`. من **Browse Data** اختر الجدول. من **Execute SQL** نفّذ الاستعلامات أدناه. للعرض أثناء إجراء البيع، افتح نسخة العمل `demo-local.sqlite` للقراءة وحدّث عرض الجدول بعد تنفيذ العملية.

الملف يضم 10 أصناف، منها طقم واحد بمكوّنين وقطعة مباعة، و4 فواتير، وجرداً مفتوحاً فيه 9 سطور. سجلات الجلسات والتدقيق والنسخ فارغة في العينة، وحقول أسماء الزبائن وأرقامهم فارغة. حسابا المالك والبائع مخصصان للعرض المحلي.

## قاموس الحقول

المفتاح الأساسي يميّز الصف. المفتاح الأجنبي يربط عموداً بصف من جدول آخر. علامة `?` هنا تعني أن الحقل يقبل `NULL`. حقول العلاقات التي يسردها Prisma مثل `Item.components` تساعد في جلب الصفوف المرتبطة، والأعمدة الفعلية التي تخزن الربط موضحة أدناه.

الأوزان بالغرام. يحفظ التطبيق الأوزان بثلاث خانات عشرية، والمبالغ بخانتين، وسعر غرام الشراء بأربع خانات، وأسعار الصرف والأونصة بست خانات. بعض حقول المبالغ والأوزان من نوع `TEXT` في SQLite حتى تُخزّن القيم العشرية بصيغتها الدقيقة. الحسابات المالية في TypeScript تستخدم `Decimal`. أعداد القطع والعيارات تُحفظ كأعداد صحيحة.

| الجدول | الأعمدة ووظيفتها |
|---|---|
| `User` | `id` أساسي، `name` اسم العرض، `username` اسم دخول فريد، `passwordHash` تجزئة كلمة المرور، `role` مالك أو بائع، `active` تفعيل الحساب، `createdAt` تاريخ الإنشاء و`updatedAt` آخر تعديل. |
| `Session` | `id` مفتاح أساسي يمثل بصمة رمز الجلسة، `userId` صاحب الجلسة، `expiresAt` انتهاء الصلاحية، `createdAt` الإنشاء، `lastUsedAt` آخر استعمال، `ip?` عنوان الاتصال و`userAgent?` وصف المتصفح. |
| `Item` | `id` أساسي، `type` قطعة أو طقم، `code` رمز فريد، `name` الاسم، `karat` العيار، `categoryId?` التصنيف، `size?` المقاس. `totalWeight` وزن الوحدة الإجمالي، `stoneWeight` وزن الحجر، `stonePrice?` سعر الحجر الخاص، `inlaysWeight` وزن الفصوص، `netGoldWeight` الذهب الصافي، `quantity` عدد الوحدات المتاحة. `purchaseGramPrice?` سعر الغرام بعملة الشراء، `purchasePrice` تكلفة الوحدة بعملة الشراء، `purchaseCurrency` عملة الشراء، `purchaseFxRate` الصرف عند الشراء، `purchaseCostDinar` التكلفة بالدينار. `status` متاح أو مباع، `purchaseStatus` جديد أو مستعمل أو كسر، `weightBasis?` أساس الوزن الخاص بالصنف. `supplierId?` المورّد، `countryId?` البلد، `manufacturerId?` المصنّع، `manufacturer?` اسمه النصي للتوافق، `description?` الوصف، `notes?` الملاحظات، `addedAt` تاريخ الإضافة المسجّل للصنف، `createdAt` الإنشاء و`updatedAt` التعديل. |
| `SetComponent` | `id` أساسي، `setItemId` الصنف الذي يمثل الطقم، `kind` نوع المكوّن، `name?` الاسم، `karat` العيار، `weight` الوزن الإجمالي، `stoneWeight` وزن الحجر، `stonePrice?` سعره الخاص، `inlaysWeight` وزن الفصوص، `netGoldWeight` الذهب الصافي، `notes?` الملاحظات، `sortOrder` ترتيب العرض. |
| `PriceUpdate` | `id` أساسي، `type` أونصة أو صرف، `value` السعر، `source` يدوي أو API، `userId` المستخدم المسجّل على التحديث، `createdAt` وقت حفظه. |
| `Sale` | `id` أساسي، `invoiceNo` رقم الفاتورة الفريد، `clientRequestId?` معرّف فريد للطلب عند وجوده، `sellerId` المستخدم الذي باع، `paymentMethodId?` طريقة الدفع، `total` الإجمالي، `status` مكتملة أو ملغاة. `profitMode?` طريقة الربح، `profitValue?` قيمته، `fixedBasis?` أساس الربح الثابت، `roundingStep?` خطوة التقريب، `fxMode?` نقدي أو صك و`fxRate?` الصرف المستعمل. `customerName?` اسم الزبون، `customerPhone?` هاتفه، `cancelReason?` سبب الإلغاء، `cancelledAt?` وقته، `cancelledById?` من ألغى الفاتورة، `createdAt` وقت البيع. |
| `SaleItem` | `id` أساسي، `saleId` الفاتورة، `itemId` الصنف، `quantity` العدد المباع، `unitPrice` سعر بيع الوحدة، `lineTotal` إجمالي السطر، `unitCostDinar?` لقطة تكلفة شراء الوحدة وقت البيع، وقد تكون فارغة في فاتورة قديمة. |
| `Stocktake` | `id` أساسي، `type` ربع سنوي أو نصف سنوي أو سنوي، `status` مفتوح أو مغلق، `openedAt` وقت الفتح، `openedById` من فتحه، `closedAt?` وقت الإغلاق، `closedById?` من أغلقه، `notes?` ملاحظات. |
| `StocktakeLine` | `id` أساسي، `stocktakeId` الجرد، `itemId?` الصنف، `itemCode` رمز الصنف المحفوظ وقت الفتح، `expectedWeight` الوزن الإجمالي المتوقع لكل وحدات الصنف عند فتح الجرد، `countedWeight?` الوزن المقاس، `weightDiff?` المقاس ناقص المتوقع، `valueAtOpen` التقييم المالي وقت الفتح، `present` علامة وجود الصنف. |
| `Setting` | `id` أساسي وصفّه المعتاد 1، `shopName` اسم المحل، `currency` العملة المحلية، `codeMode` الرمز يدوي أو تلقائي، `deductStone` و`deductInlays` خيارات الخصم، `weightBasis` أساس الوزن الافتراضي. `profitMode` و`profitValue` و`fixedBasis` إعدادات الربح، `fxSource` حقل إعداد محفوظ، `roundingStep` خطوة التقريب، `priceStaleHours` حد تقادم السعر، `showCostToSeller` سماح إظهار التكلفة و`sellerCanAddItems` سماح الإضافة، `defaultKarat` العيار الافتراضي، `updatedAt` آخر تعديل. وضع سعر الصرف التشغيلي في `FxRate.mode`. |
| `Lookup` | `id` أساسي، `kind` نوع القائمة، `value` النص أو قيمة العيار، `sortOrder` الترتيب، `active` التفعيل، `createdAt` وقت الإضافة. الزوج `kind, value` فريد. |
| `AuditLog` | `id` أساسي، `userId?` من نفّذ الفعل، `action` العملية، `entity` نوع السجل المعني، `entityId?` معرّفه، `oldValue?` و`newValue?` بيانات JSON قبل وبعد، `createdAt` وقت الحدث. |
| `Sequence` | `name` اسم العدّاد وهو المفتاح الأساسي، `value` رقمه الحالي. يُستعمل لترقيم الأصناف والفواتير ومرجع الجرد. |
| `BackupSetting` | `id` أساسي وصفّه المعتاد 1، `enabled` تفعيل الجدولة، `intervalHours` الفاصل بالساعات، `timeOfDay` وقت النسخ اليومي بتوقيت الخادم، `retentionCount` عدد النسخ الناجحة المحتفظ بها، `updatedAt` تاريخ تغيّر الإعدادات. |
| `BackupRun` | `id` أساسي، `trigger` يدوي أو مجدول، `status` قيد التشغيل أو ناجح أو فاشل، `startedAt` البداية، `finishedAt?` النهاية، `fileName?` اسم الملف، `sizeBytes?` حجمه، `error?` الخطأ، `userId?` من طلب النسخ إن وُجد. |
| `FxRate` | `id` أساسي، `key` رمز سعر فريد مثل `USD:CASH`، `currency` العملة، `category` كاش أو مصرف أو صك، `bank?` رمز المصرف و`bankNameEn?` و`bankNameAr?` اسماه. `mode` تلقائي أو يدوي، `autoValue?` آخر قيمة تلقائية صالحة، `autoSourceAt?` تاريخها عند المزود و`autoFetchedAt?` وقت جلبها، `manualValue?` القيمة اليدوية، `manualAt?` وقت إدخالها، `manualById?` معرّف المدخِل، `unavailable?` سبب عدم التوفر، `createdAt` و`updatedAt` تاريخا الإنشاء والتعديل. |
| `FxRateHistory` | `id` أساسي، `key` رمز السعر، `value` قيمته التاريخية، `source` Fulus أو إدخال يدوي، `sourceAt?` وقت النشر عند المصدر، `fetchedAt` وقت الجلب أو التسجيل، `userId?` معرّف المستخدم إن وجد. |
| `FxSync` | `id` أساسي وصف الخدمة 1، `lastAttemptAt?` آخر محاولة، `lastSuccessAt?` آخر نجاح، `lastError?` و`lastErrorKind?` وصف الخطأ ونوعه، `failures` عدد الإخفاقات، `nextAttemptAt?` موعد المحاولة التالية، `usageDay?` يوم الحصة و`usageCount` عدد الطلبات المستهلكة فيه، `plan?` الباقة، `currencies?` العملات المتاحة، `eurBlockedDay?` و`banksBlockedDay?` يوما حجب طلبي اليورو والمصارف، `updatedAt` آخر تحديث. |

بالإضافة إلى جداول التطبيق الثمانية عشر، يدير Prisma جدول `_prisma_migrations`، وتدير SQLite جدول `sqlite_sequence` للحقول التي تستخدم الترقيم التلقائي. جدول `Sequence` منفصل ويخص ترقيم العمل.

## العلاقات والقيود

| السجل الأب | المفاتيح الأجنبية في الجداول الأخرى |
|---|---|
| `User.id` | `Session.userId`، `PriceUpdate.userId`، `Sale.sellerId`، `Sale.cancelledById`، `Stocktake.openedById`، `Stocktake.closedById`، `AuditLog.userId`، `BackupRun.userId` |
| `Lookup.id` | `Item.categoryId`، `Item.supplierId`، `Item.countryId`، `Item.manufacturerId`، `Sale.paymentMethodId` |
| `Item.id` | `SetComponent.setItemId`، `SaleItem.itemId`، `StocktakeLine.itemId` |
| `Sale.id` | `SaleItem.saleId` |
| `Stocktake.id` | `StocktakeLine.stocktakeId` |

- العلاقة المعتادة من الأب إلى عدة صفوف. مثلاً، فاتورة واحدة لها عدة سطور، وكل سطر يشير لصنف واحد. حذف صنف مرتبط بفاتورة مقيّد، وقد يبقى رمز الصنف في الجرد عند تفريغ `StocktakeLine.itemId`.
- `FxRateHistory.key` يوافق `FxRate.key` في منطق التطبيق. `FxRate.manualById` و`FxRateHistory.userId` مراجع منطقية كذلك. هذه الأعمدة ما عليهاش قيود مفاتيح أجنبية في المخطط. العيار عدد مخزّن في الصنف أو المكوّن، وقائمة العيارات تستخدم `Lookup`.
- فهرس `Item.code` يمنع تكرار الرمز، وفهارس `Sale.invoiceNo` و`Sale.clientRequestId` تحمي رقم الفاتورة ومعرّف الطلب. الفهرس الجزئي `Stocktake_open` يسمح بجرد مفتوح واحد. فهرس `PriceUpdate(type, createdAt)` يخدم جلب الأحدث لكل نوع.

## استعلامات العرض

### 1. ابحث عن قطعة بالرمز

```sql
SELECT code, name, karat, totalWeight, stoneWeight, inlaysWeight,
       netGoldWeight, quantity, status
FROM Item WHERE code = 'P-0001';
```

تُظهر العينة وزناً إجمالياً 10 غ، وحجراً 0.5 غ، وذهباً صافياً 9.5 غ. مسار البحث في `apps/api/src/routes/items.ts` يستعمل `findUnique` على الرمز.

### 2. اعرض مكوّنات الطقم وعيار كل مكوّن

```sql
SELECT i.code, c.kind, c.name, c.karat, c.netGoldWeight
FROM Item AS i
JOIN SetComponent AS c ON c.setItemId = i.id
WHERE i.code = 'S-0001'
ORDER BY c.sortOrder, c.id;
```

### 3. اربط فاتورة بسطرها والصنف المباع

```sql
SELECT s.invoiceNo, s.total, s.fxRate, i.code,
       l.quantity, l.unitPrice, l.lineTotal
FROM Sale AS s
JOIN SaleItem AS l ON l.saleId = s.id
JOIN Item AS i ON i.id = l.itemId
WHERE s.invoiceNo = 'INV-00001'
ORDER BY l.id;
```

في `apps/api/src/routes/sales.ts` يجري الخادم تخفيض الكمية بتحديث مشروط بما تبقى في المخزون، ويحفظ الفاتورة وسطورها في نفس المعاملة. عند تكرار الطلب بنفس المعرّف، يعيد الفاتورة المسجّلة.

### 4. اعرض لقطة الجرد المفتوح

```sql
SELECT g.id, g.status, l.itemCode, l.expectedWeight,
       l.countedWeight, l.weightDiff, l.present
FROM Stocktake AS g
JOIN StocktakeLine AS l ON l.stocktakeId = g.id
WHERE g.status = 'OPEN'
ORDER BY l.itemCode;
```

قبل العدّ يظهر الوزن المقاس والفرق فارغين. من شاشة الجرد، سجّل وزناً مقاساً لقطعة وأعد الاستعلام على نسخة العمل. يخزّن `apps/api/src/routes/stocktakes.ts` الوزن المتوقع وقت الفتح، ثم يحفظ الفرق عند إدخال القياس.

### 5. اعرض أحدث تحديث مسجّل للأونصة وطريقة صرف الدولار

```sql
SELECT value, source, createdAt
FROM PriceUpdate WHERE type = 'OUNCE'
ORDER BY createdAt DESC LIMIT 1;

SELECT key, mode, manualValue, autoValue
FROM FxRate WHERE key = 'USD:CASH';
```

في العينة الأونصة 2650 دولاراً والصرف اليدوي 7.20 د.ل للدولار. `apps/api/src/lib/fx.ts` يحتفظ بالقيمتين اليدوية والتلقائية ويختار حسب الوضع. هذه أسعار ثابتة للعرض.

### 6. اعرض فحص سلامة الملف

```sql
PRAGMA integrity_check;
PRAGMA foreign_key_check;
```

النتيجة المتوقعة `ok` في الأول ولا صفوف في الثاني.
