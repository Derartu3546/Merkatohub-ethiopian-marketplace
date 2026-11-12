-- AlterTable
ALTER TABLE "Payment" ADD COLUMN     "chapaReference" TEXT,
ADD COLUMN     "failureReason" TEXT,
ADD COLUMN     "verifiedAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "ChapaWebhookReceipt" (
    "id" UUID NOT NULL,
    "bodyHash" VARCHAR(64) NOT NULL,
    "processedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ChapaWebhookReceipt_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ChapaWebhookReceipt_bodyHash_key" ON "ChapaWebhookReceipt"("bodyHash");

-- CreateIndex
CREATE INDEX "ChapaWebhookReceipt_createdAt_idx" ON "ChapaWebhookReceipt"("createdAt");
