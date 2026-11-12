-- New columns, nullable while we copy the old data across
ALTER TABLE "Order" ADD COLUMN "paymentId" UUID;
ALTER TABLE "Payment" ADD COLUMN "buyerId" UUID;

-- Each existing order keeps pointing at its own payment
UPDATE "Order" o SET "paymentId" = p."id" FROM "Payment" p WHERE p."orderId" = o."id";
UPDATE "Payment" p SET "buyerId" = o."buyerId" FROM "Order" o WHERE o."id" = p."orderId";

ALTER TABLE "Payment" ALTER COLUMN "buyerId" SET NOT NULL;

-- Remove the old one-payment-per-order link
ALTER TABLE "Payment" DROP CONSTRAINT "Payment_orderId_fkey";
DROP INDEX "Payment_orderId_key";
ALTER TABLE "Payment" DROP COLUMN "orderId";

-- Indexes and foreign keys for the new links
CREATE INDEX "Payment_buyerId_createdAt_idx" ON "Payment"("buyerId", "createdAt");
CREATE INDEX "Order_paymentId_idx" ON "Order"("paymentId");
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_buyerId_fkey" FOREIGN KEY ("buyerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Order" ADD CONSTRAINT "Order_paymentId_fkey" FOREIGN KEY ("paymentId") REFERENCES "Payment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;