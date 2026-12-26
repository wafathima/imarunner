ALTER TABLE "price_history" ADD COLUMN "previousPrice" DECIMAL(10,2),
ADD COLUMN "dropPct" DECIMAL(5,2),
ADD COLUMN "genuineDrop" BOOLEAN NOT NULL DEFAULT false;
CREATE INDEX "price_history_genuineDrop_recordedAt_idx" ON "price_history"("genuineDrop", "recordedAt");
