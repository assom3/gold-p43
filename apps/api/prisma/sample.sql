-- P43 SQLite demo data. Development accounts only.
PRAGMA foreign_keys=OFF;
BEGIN TRANSACTION;
CREATE TABLE "AuditLog" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "userId" INTEGER,
    "action" TEXT NOT NULL,
    "entity" TEXT NOT NULL,
    "entityId" TEXT,
    "oldValue" JSONB,
    "newValue" JSONB,
    "createdAt" DATETIME NOT NULL DEFAULT (CAST((julianday('now') - 2440587.5) * 86400000 + 0.5 AS INTEGER)),
    CONSTRAINT "AuditLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE TABLE "BackupRun" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "trigger" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'RUNNING',
    "startedAt" DATETIME NOT NULL DEFAULT (CAST((julianday('now') - 2440587.5) * 86400000 + 0.5 AS INTEGER)),
    "finishedAt" DATETIME,
    "fileName" TEXT,
    "sizeBytes" BIGINT,
    "error" TEXT,
    "userId" INTEGER,
    CONSTRAINT "BackupRun_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE TABLE "BackupSetting" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT DEFAULT 1,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "intervalHours" INTEGER NOT NULL DEFAULT 24,
    "timeOfDay" TEXT NOT NULL DEFAULT '02:00',
    "retentionCount" INTEGER NOT NULL DEFAULT 14,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "BackupSetting" VALUES(1,1,24,'02:00',14,1797243939810);
CREATE TABLE "FxRate" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "key" TEXT COLLATE NOCASE NOT NULL,
    "currency" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "bank" TEXT,
    "bankNameEn" TEXT,
    "bankNameAr" TEXT,
    "mode" TEXT NOT NULL DEFAULT 'AUTO',
    "autoValue" TEXT,
    "autoSourceAt" DATETIME,
    "autoFetchedAt" DATETIME,
    "manualValue" TEXT,
    "manualAt" DATETIME,
    "manualById" INTEGER,
    "unavailable" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT (CAST((julianday('now') - 2440587.5) * 86400000 + 0.5 AS INTEGER)),
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "FxRate" VALUES(1,'USD:CASH','USD','CASH',NULL,NULL,NULL,'MANUAL',NULL,NULL,NULL,'7.200000',1797243991260,1,NULL,1797243991248,1797243991260);
INSERT INTO "FxRate" VALUES(2,'EUR:CASH','EUR','CASH',NULL,NULL,NULL,'AUTO',NULL,NULL,NULL,NULL,NULL,NULL,NULL,1797243991251,1797243991251);
INSERT INTO "FxRate" VALUES(3,'USD:CHEQUE','USD','CHEQUE',NULL,NULL,NULL,'AUTO',NULL,NULL,NULL,NULL,NULL,NULL,NULL,1797243991254,1797243991254);
CREATE TABLE "FxRateHistory" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "key" TEXT COLLATE NOCASE NOT NULL,
    "value" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "sourceAt" DATETIME,
    "fetchedAt" DATETIME NOT NULL DEFAULT (CAST((julianday('now') - 2440587.5) * 86400000 + 0.5 AS INTEGER)),
    "userId" INTEGER
);
INSERT INTO "FxRateHistory" VALUES(1,'USD:CASH','7.200000','MANUAL',NULL,1797243991260,1);
CREATE TABLE "FxSync" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "lastAttemptAt" DATETIME,
    "lastSuccessAt" DATETIME,
    "lastError" TEXT,
    "lastErrorKind" TEXT,
    "failures" INTEGER NOT NULL DEFAULT 0,
    "nextAttemptAt" DATETIME,
    "usageDay" TEXT,
    "usageCount" INTEGER NOT NULL DEFAULT 0,
    "plan" TEXT,
    "currencies" TEXT,
    "eurBlockedDay" TEXT,
    "banksBlockedDay" TEXT,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "FxSync" VALUES(1,NULL,NULL,NULL,NULL,0,NULL,NULL,0,NULL,NULL,NULL,NULL,1797244189406);
CREATE TABLE "Item" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "type" TEXT NOT NULL,
    "code" TEXT COLLATE NOCASE NOT NULL,
    "name" TEXT NOT NULL,
    "karat" INTEGER NOT NULL,
    "categoryId" INTEGER,
    "size" TEXT,
    "totalWeight" TEXT NOT NULL,
    "stoneWeight" TEXT NOT NULL DEFAULT '0',
    "stonePrice" TEXT,
    "inlaysWeight" TEXT NOT NULL DEFAULT '0',
    "netGoldWeight" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "purchaseGramPrice" TEXT,
    "purchasePrice" TEXT NOT NULL,
    "purchaseCurrency" TEXT NOT NULL DEFAULT 'USD',
    "purchaseFxRate" TEXT NOT NULL,
    "purchaseCostDinar" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'AVAILABLE',
    "purchaseStatus" TEXT NOT NULL DEFAULT 'NEW',
    "weightBasis" TEXT,
    "supplierId" INTEGER,
    "countryId" INTEGER,
    "manufacturerId" INTEGER,
    "manufacturer" TEXT,
    "description" TEXT,
    "notes" TEXT,
    "addedAt" DATETIME NOT NULL DEFAULT (CAST((julianday('now') - 2440587.5) * 86400000 + 0.5 AS INTEGER)),
    "createdAt" DATETIME NOT NULL DEFAULT (CAST((julianday('now') - 2440587.5) * 86400000 + 0.5 AS INTEGER)),
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Item_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Lookup" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Item_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Lookup" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Item_countryId_fkey" FOREIGN KEY ("countryId") REFERENCES "Lookup" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Item_manufacturerId_fkey" FOREIGN KEY ("manufacturerId") REFERENCES "Lookup" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "Item" VALUES(1,'PIECE','P-0001','خاتم بحجر أزرق',21,2,NULL,'10.000','0.500','50.00','0.000','9.500',1,'70.0000','665.00','USD','7.200000','4788.00','AVAILABLE','NEW',NULL,NULL,NULL,NULL,NULL,NULL,NULL,1797243991284,1797243991284,1797243991284);
INSERT INTO "Item" VALUES(2,'PIECE','P-0002','سلسلة ناعمة',18,3,NULL,'6.200','0.000',NULL,'0.000','6.200',3,'60.0000','372.00','USD','7.200000','2678.40','AVAILABLE','NEW',NULL,NULL,NULL,NULL,NULL,NULL,NULL,1797243991302,1797243991303,1797243991532);
INSERT INTO "Item" VALUES(3,'PIECE','P-0003','سوار ذهب',21,NULL,NULL,'14.300','0.000',NULL,'0.000','14.300',2,'70.0000','1001.00','USD','7.200000','7207.20','AVAILABLE','NEW',NULL,NULL,NULL,NULL,NULL,NULL,NULL,1797243991318,1797243991319,1797243991549);
INSERT INTO "Item" VALUES(4,'PIECE','P-0004','حلق دائري',18,5,NULL,'3.650','0.000',NULL,'0.000','3.650',4,'60.0000','219.00','USD','7.200000','1576.80','AVAILABLE','NEW',NULL,NULL,NULL,NULL,NULL,NULL,NULL,1797243991338,1797243991339,1797243991512);
INSERT INTO "Item" VALUES(5,'PIECE','P-0005','تعليقة هلال',21,6,NULL,'4.260','0.000',NULL,'0.000','4.260',2,'70.0000','298.20','USD','7.200000','2147.04','AVAILABLE','NEW',NULL,NULL,NULL,NULL,NULL,NULL,NULL,1797243991355,1797243991356,1797243991356);
INSERT INTO "Item" VALUES(6,'PIECE','P-0006','خاتم سادة',24,2,NULL,'4.850','0.000',NULL,'0.000','4.850',2,'70.0000','339.50','USD','7.200000','2444.40','AVAILABLE','NEW',NULL,NULL,NULL,NULL,NULL,NULL,NULL,1797243991371,1797243991373,1797243991373);
INSERT INTO "Item" VALUES(7,'SET','S-0001','طقم عروس',21,1,NULL,'20.000','0.000',NULL,'0.000','20.000',1,'70.0000','1400.00','USD','7.200000','10080.00','AVAILABLE','NEW',NULL,NULL,NULL,NULL,NULL,NULL,NULL,1797243991388,1797243991389,1797243991389);
INSERT INTO "Item" VALUES(8,'PIECE','P-0007','سلسلة مجدولة',21,3,NULL,'8.500','0.000',NULL,'0.000','8.500',2,'70.0000','595.00','USD','7.200000','4284.00','AVAILABLE','NEW',NULL,NULL,NULL,NULL,NULL,NULL,NULL,1797243991406,1797243991407,1797243991407);
INSERT INTO "Item" VALUES(9,'PIECE','P-0008','سوار خفيف',18,NULL,NULL,'5.350','0.000',NULL,'0.000','5.350',2,'60.0000','321.00','USD','7.200000','2311.20','AVAILABLE','NEW',NULL,NULL,NULL,NULL,NULL,NULL,NULL,1797243991425,1797243991425,1797243991425);
INSERT INTO "Item" VALUES(10,'PIECE','P-0009','خاتم وردة',18,2,NULL,'3.600','0.000',NULL,'0.000','3.600',0,'60.0000','216.00','USD','7.200000','1555.20','SOLD','NEW',NULL,NULL,NULL,NULL,NULL,NULL,NULL,1797243991440,1797243991441,1797243991492);
CREATE TABLE "Lookup" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "kind" TEXT NOT NULL,
    "value" TEXT COLLATE NOCASE NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT (CAST((julianday('now') - 2440587.5) * 86400000 + 0.5 AS INTEGER))
);
INSERT INTO "Lookup" VALUES(1,'CATEGORY','طقم',0,1,1797243921960);
INSERT INTO "Lookup" VALUES(2,'CATEGORY','خاتم',1,1,1797243921967);
INSERT INTO "Lookup" VALUES(3,'CATEGORY','سلسلة',2,1,1797243921971);
INSERT INTO "Lookup" VALUES(4,'CATEGORY','أسورة',3,1,1797243921974);
INSERT INTO "Lookup" VALUES(5,'CATEGORY','حلق',4,1,1797243921977);
INSERT INTO "Lookup" VALUES(6,'CATEGORY','تعليقة',5,1,1797243921979);
INSERT INTO "Lookup" VALUES(7,'CATEGORY','خراصات',6,1,1797243921982);
INSERT INTO "Lookup" VALUES(8,'COUNTRY','ليبيا',0,1,1797243921984);
INSERT INTO "Lookup" VALUES(9,'COUNTRY','الإمارات',1,1,1797243921986);
INSERT INTO "Lookup" VALUES(10,'COUNTRY','تركيا',2,1,1797243921988);
INSERT INTO "Lookup" VALUES(11,'COUNTRY','إيطاليا',3,1,1797243921990);
INSERT INTO "Lookup" VALUES(12,'COUNTRY','الهند',4,1,1797243921992);
INSERT INTO "Lookup" VALUES(13,'PAYMENT_METHOD','نقدي',0,1,1797243921995);
INSERT INTO "Lookup" VALUES(14,'PAYMENT_METHOD','بطاقة مصرفية',1,1,1797243921998);
INSERT INTO "Lookup" VALUES(15,'PAYMENT_METHOD','تحويل مصرفي',2,1,1797243922001);
INSERT INTO "Lookup" VALUES(16,'PAYMENT_METHOD','صك',3,1,1797243922003);
INSERT INTO "Lookup" VALUES(17,'KARAT','18',0,1,1797243922005);
INSERT INTO "Lookup" VALUES(18,'KARAT','21',1,1,1797243922008);
INSERT INTO "Lookup" VALUES(19,'KARAT','24',2,1,1797243922011);
CREATE TABLE "PriceUpdate" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "type" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "source" TEXT NOT NULL DEFAULT 'MANUAL',
    "userId" INTEGER NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT (CAST((julianday('now') - 2440587.5) * 86400000 + 0.5 AS INTEGER)),
    CONSTRAINT "PriceUpdate_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "PriceUpdate" VALUES(1,'OUNCE','2650.000000','MANUAL',1,1797243991233);
INSERT INTO "PriceUpdate" VALUES(2,'FX','7.200000','MANUAL',1,1797243991245);
CREATE TABLE "Sale" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "invoiceNo" TEXT COLLATE NOCASE NOT NULL,
    "clientRequestId" TEXT COLLATE NOCASE,
    "sellerId" INTEGER NOT NULL,
    "paymentMethodId" INTEGER,
    "total" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'COMPLETED',
    "profitMode" TEXT,
    "profitValue" TEXT,
    "fixedBasis" TEXT,
    "roundingStep" INTEGER,
    "fxMode" TEXT,
    "fxRate" TEXT,
    "customerName" TEXT,
    "customerPhone" TEXT,
    "cancelReason" TEXT,
    "cancelledAt" DATETIME,
    "cancelledById" INTEGER,
    "createdAt" DATETIME NOT NULL DEFAULT (CAST((julianday('now') - 2440587.5) * 86400000 + 0.5 AS INTEGER)),
    CONSTRAINT "Sale_sellerId_fkey" FOREIGN KEY ("sellerId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Sale_paymentMethodId_fkey" FOREIGN KEY ("paymentMethodId") REFERENCES "Lookup" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Sale_cancelledById_fkey" FOREIGN KEY ("cancelledById") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "Sale" VALUES(1,'INV-00001',NULL,1,13,'1750.00','COMPLETED','PERCENT','5.00',NULL,0,'CASH','7.200000',NULL,NULL,NULL,NULL,NULL,1797243991490);
INSERT INTO "Sale" VALUES(2,'INV-00002',NULL,1,13,'1780.00','COMPLETED','PERCENT','5.00',NULL,0,'CASH','7.200000',NULL,NULL,NULL,NULL,NULL,1797243991512);
INSERT INTO "Sale" VALUES(3,'INV-00003',NULL,1,13,'2995.00','COMPLETED','PERCENT','5.00',NULL,0,'CASH','7.200000',NULL,NULL,NULL,NULL,NULL,1797243991531);
INSERT INTO "Sale" VALUES(4,'INV-00004',NULL,1,13,'8070.00','COMPLETED','PERCENT','5.00',NULL,0,'CASH','7.200000',NULL,NULL,NULL,NULL,NULL,1797243991548);
CREATE TABLE "SaleItem" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "saleId" INTEGER NOT NULL,
    "itemId" INTEGER NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "unitPrice" TEXT NOT NULL,
    "lineTotal" TEXT NOT NULL,
    "unitCostDinar" TEXT,
    CONSTRAINT "SaleItem_saleId_fkey" FOREIGN KEY ("saleId") REFERENCES "Sale" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "SaleItem_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "Item" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "SaleItem" VALUES(1,1,10,1,'1750.00','1750.00','1555.20');
INSERT INTO "SaleItem" VALUES(2,2,4,1,'1780.00','1780.00','1576.80');
INSERT INTO "SaleItem" VALUES(3,3,2,1,'2995.00','2995.00','2678.40');
INSERT INTO "SaleItem" VALUES(4,4,3,1,'8070.00','8070.00','7207.20');
CREATE TABLE "Sequence" (
    "name" TEXT NOT NULL PRIMARY KEY,
    "value" INTEGER NOT NULL DEFAULT 0
);
INSERT INTO "Sequence" VALUES('INVOICE',4);
INSERT INTO "Sequence" VALUES('ITEM_CODE',0);
INSERT INTO "Sequence" VALUES('ITEM_CODE_PIECE',9);
INSERT INTO "Sequence" VALUES('ITEM_CODE_SET',1);
INSERT INTO "Sequence" VALUES('STOCKTAKE',0);
INSERT INTO "Sequence" VALUES('STOCKTAKE_REF',1);
CREATE TABLE "Session" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" INTEGER NOT NULL,
    "expiresAt" DATETIME NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT (CAST((julianday('now') - 2440587.5) * 86400000 + 0.5 AS INTEGER)),
    "lastUsedAt" DATETIME NOT NULL DEFAULT (CAST((julianday('now') - 2440587.5) * 86400000 + 0.5 AS INTEGER)),
    "ip" TEXT,
    "userAgent" TEXT,
    CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE TABLE "SetComponent" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "setItemId" INTEGER NOT NULL,
    "kind" TEXT NOT NULL,
    "name" TEXT,
    "karat" INTEGER NOT NULL,
    "weight" TEXT NOT NULL,
    "stoneWeight" TEXT NOT NULL DEFAULT '0',
    "stonePrice" TEXT,
    "inlaysWeight" TEXT NOT NULL DEFAULT '0',
    "netGoldWeight" TEXT NOT NULL,
    "notes" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "SetComponent_setItemId_fkey" FOREIGN KEY ("setItemId") REFERENCES "Item" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "SetComponent" VALUES(1,7,'RING',NULL,18,'5.000','0.000',NULL,'0.000','5.000',NULL,0);
INSERT INTO "SetComponent" VALUES(2,7,'NECKLACE',NULL,21,'15.000','0.000',NULL,'0.000','15.000',NULL,1);
CREATE TABLE "Setting" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT DEFAULT 1,
    "shopName" TEXT NOT NULL DEFAULT 'محل الذهب',
    "currency" TEXT NOT NULL DEFAULT 'LYD',
    "codeMode" TEXT NOT NULL DEFAULT 'AUTO',
    "deductStone" BOOLEAN NOT NULL DEFAULT true,
    "deductInlays" BOOLEAN NOT NULL DEFAULT true,
    "weightBasis" TEXT NOT NULL DEFAULT 'NET_GOLD',
    "profitMode" TEXT NOT NULL DEFAULT 'PERCENT',
    "profitValue" TEXT NOT NULL DEFAULT '5',
    "fixedBasis" TEXT NOT NULL DEFAULT 'PIECE',
    "fxSource" TEXT NOT NULL DEFAULT 'MANUAL',
    "roundingStep" INTEGER NOT NULL DEFAULT 0,
    "priceStaleHours" INTEGER NOT NULL DEFAULT 2,
    "showCostToSeller" BOOLEAN NOT NULL DEFAULT false,
    "sellerCanAddItems" BOOLEAN NOT NULL DEFAULT true,
    "defaultKarat" INTEGER NOT NULL DEFAULT 21,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "Setting" VALUES(1,'ذهب · نسخة تجريبية','LYD','AUTO',1,1,'NET_GOLD','PERCENT','5.00','PIECE','MANUAL',0,2,0,1,21,1797243990825);
CREATE TABLE "Stocktake" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "type" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "openedAt" DATETIME NOT NULL DEFAULT (CAST((julianday('now') - 2440587.5) * 86400000 + 0.5 AS INTEGER)),
    "openedById" INTEGER NOT NULL,
    "closedAt" DATETIME,
    "closedById" INTEGER,
    "notes" TEXT,
    CONSTRAINT "Stocktake_openedById_fkey" FOREIGN KEY ("openedById") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Stocktake_closedById_fkey" FOREIGN KEY ("closedById") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "Stocktake" VALUES(1,'QUARTERLY','OPEN',1797244244997,1,NULL,NULL,'جرد تجريبي');
CREATE TABLE "StocktakeLine" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "stocktakeId" INTEGER NOT NULL,
    "itemId" INTEGER,
    "itemCode" TEXT NOT NULL,
    "expectedWeight" TEXT NOT NULL,
    "countedWeight" TEXT,
    "weightDiff" TEXT,
    "valueAtOpen" TEXT NOT NULL,
    "present" BOOLEAN NOT NULL DEFAULT true,
    CONSTRAINT "StocktakeLine_stocktakeId_fkey" FOREIGN KEY ("stocktakeId") REFERENCES "Stocktake" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "StocktakeLine_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "Item" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "StocktakeLine" VALUES(1,1,1,'P-0001','10.000',NULL,NULL,'5149.18',1);
INSERT INTO "StocktakeLine" VALUES(2,1,2,'P-0002','18.600',NULL,NULL,'8557.44',1);
INSERT INTO "StocktakeLine" VALUES(3,1,3,'P-0003','28.600',NULL,NULL,'15351.24',1);
INSERT INTO "StocktakeLine" VALUES(4,1,4,'P-0004','14.600',NULL,NULL,'6717.12',1);
INSERT INTO "StocktakeLine" VALUES(5,1,5,'P-0005','8.520',NULL,NULL,'4573.16',1);
INSERT INTO "StocktakeLine" VALUES(6,1,6,'P-0006','9.700',NULL,NULL,'5950.32',1);
INSERT INTO "StocktakeLine" VALUES(7,1,7,'S-0001','20.000',NULL,NULL,'10351.73',1);
INSERT INTO "StocktakeLine" VALUES(8,1,8,'P-0007','17.000',NULL,NULL,'9124.86',1);
INSERT INTO "StocktakeLine" VALUES(9,1,9,'P-0008','10.700',NULL,NULL,'4922.82',1);
CREATE TABLE "User" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "username" TEXT COLLATE NOCASE NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT (CAST((julianday('now') - 2440587.5) * 86400000 + 0.5 AS INTEGER)),
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "User" VALUES(1,'المالك','admin','$2b$12$0v2Y0GmEviqfJHoSmBDjNey06MhATTn6uFTnUrfPGXk7ZZtvvMlh2','OWNER',1,1797243922749,1797243990437);
INSERT INTO "User" VALUES(2,'البائع','seller','$2b$12$DpqhjjPpfuL4itfw218Lyu0geB0U2O6A5fXe5nO815EWExMwZieuK','SELLER',1,1797243922755,1797243990820);
CREATE TABLE "_prisma_migrations" (
    "id"                    TEXT PRIMARY KEY NOT NULL,
    "checksum"              TEXT NOT NULL,
    "finished_at"           DATETIME,
    "migration_name"        TEXT NOT NULL,
    "logs"                  TEXT,
    "rolled_back_at"        DATETIME,
    "started_at"            DATETIME NOT NULL DEFAULT current_timestamp,
    "applied_steps_count"   INTEGER UNSIGNED NOT NULL DEFAULT 0
);
INSERT INTO "_prisma_migrations" VALUES('924590f4-4b14-4a74-acc9-4624648a9b20','44df1bf58fe56baa1b1a7eedc0c24371b71d32986bbefd67b82cca6bfaaf8277',1797246229076,'20261214000000_sqlite',NULL,NULL,1797246228999,1);
CREATE UNIQUE INDEX "User_username_key" ON "User"("username");
CREATE INDEX "User_role_active_idx" ON "User"("role", "active");
CREATE INDEX "Session_userId_idx" ON "Session"("userId");
CREATE INDEX "Session_expiresAt_idx" ON "Session"("expiresAt");
CREATE UNIQUE INDEX "Item_code_key" ON "Item"("code");
CREATE INDEX "Item_type_status_idx" ON "Item"("type", "status");
CREATE INDEX "Item_karat_idx" ON "Item"("karat");
CREATE INDEX "Item_addedAt_idx" ON "Item"("addedAt");
CREATE INDEX "SetComponent_setItemId_idx" ON "SetComponent"("setItemId");
CREATE INDEX "PriceUpdate_type_createdAt_idx" ON "PriceUpdate"("type", "createdAt");
CREATE UNIQUE INDEX "Sale_invoiceNo_key" ON "Sale"("invoiceNo");
CREATE UNIQUE INDEX "Sale_clientRequestId_key" ON "Sale"("clientRequestId");
CREATE INDEX "Sale_createdAt_idx" ON "Sale"("createdAt");
CREATE INDEX "Sale_status_idx" ON "Sale"("status");
CREATE INDEX "SaleItem_saleId_idx" ON "SaleItem"("saleId");
CREATE INDEX "SaleItem_itemId_idx" ON "SaleItem"("itemId");
CREATE INDEX "Stocktake_status_idx" ON "Stocktake"("status");
CREATE INDEX "Stocktake_openedAt_idx" ON "Stocktake"("openedAt");
CREATE INDEX "StocktakeLine_stocktakeId_idx" ON "StocktakeLine"("stocktakeId");
CREATE INDEX "Lookup_kind_active_idx" ON "Lookup"("kind", "active");
CREATE UNIQUE INDEX "Lookup_kind_value_key" ON "Lookup"("kind", "value");
CREATE INDEX "AuditLog_entity_entityId_idx" ON "AuditLog"("entity", "entityId");
CREATE INDEX "AuditLog_createdAt_idx" ON "AuditLog"("createdAt");
CREATE INDEX "BackupRun_startedAt_idx" ON "BackupRun"("startedAt");
CREATE INDEX "BackupRun_status_idx" ON "BackupRun"("status");
CREATE UNIQUE INDEX "FxRate_key_key" ON "FxRate"("key");
CREATE INDEX "FxRate_category_idx" ON "FxRate"("category");
CREATE INDEX "FxRateHistory_key_fetchedAt_idx" ON "FxRateHistory"("key", "fetchedAt");
CREATE UNIQUE INDEX "Stocktake_open" ON "Stocktake"("status") WHERE "status" = 'OPEN';
DELETE FROM "sqlite_sequence";
INSERT INTO "sqlite_sequence" VALUES('Setting',1);
INSERT INTO "sqlite_sequence" VALUES('BackupSetting',1);
INSERT INTO "sqlite_sequence" VALUES('FxSync',1);
INSERT INTO "sqlite_sequence" VALUES('FxRate',3.0);
INSERT INTO "sqlite_sequence" VALUES('FxRateHistory',1.0);
INSERT INTO "sqlite_sequence" VALUES('Item',10.0);
INSERT INTO "sqlite_sequence" VALUES('Lookup',19.0);
INSERT INTO "sqlite_sequence" VALUES('PriceUpdate',2.0);
INSERT INTO "sqlite_sequence" VALUES('Sale',4.0);
INSERT INTO "sqlite_sequence" VALUES('SaleItem',4.0);
INSERT INTO "sqlite_sequence" VALUES('SetComponent',2.0);
INSERT INTO "sqlite_sequence" VALUES('Stocktake',1.0);
INSERT INTO "sqlite_sequence" VALUES('StocktakeLine',9.0);
INSERT INTO "sqlite_sequence" VALUES('User',2.0);
COMMIT;
PRAGMA foreign_keys=ON;
