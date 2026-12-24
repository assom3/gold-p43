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

CREATE TABLE "PriceUpdate" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "type" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "source" TEXT NOT NULL DEFAULT 'MANUAL',
    "userId" INTEGER NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT (CAST((julianday('now') - 2440587.5) * 86400000 + 0.5 AS INTEGER)),
    CONSTRAINT "PriceUpdate_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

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

CREATE TABLE "Lookup" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "kind" TEXT NOT NULL,
    "value" TEXT COLLATE NOCASE NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT (CAST((julianday('now') - 2440587.5) * 86400000 + 0.5 AS INTEGER))
);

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

CREATE TABLE "Sequence" (
    "name" TEXT NOT NULL PRIMARY KEY,
    "value" INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE "BackupSetting" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT DEFAULT 1,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "intervalHours" INTEGER NOT NULL DEFAULT 24,
    "timeOfDay" TEXT NOT NULL DEFAULT '02:00',
    "retentionCount" INTEGER NOT NULL DEFAULT 14,
    "updatedAt" DATETIME NOT NULL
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

CREATE TABLE "FxRateHistory" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "key" TEXT COLLATE NOCASE NOT NULL,
    "value" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "sourceAt" DATETIME,
    "fetchedAt" DATETIME NOT NULL DEFAULT (CAST((julianday('now') - 2440587.5) * 86400000 + 0.5 AS INTEGER)),
    "userId" INTEGER
);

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


-- جرد واحد مفتوح حتى عند وصول طلبين معًا.
CREATE UNIQUE INDEX "Stocktake_open" ON "Stocktake"("status") WHERE "status" = 'OPEN';
