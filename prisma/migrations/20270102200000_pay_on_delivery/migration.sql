-- Paying on delivery: cash in reais or pesos (with change) or the card machine.
-- CreateEnum
CREATE TYPE "PaymentMethod" AS ENUM ('ONLINE', 'CASH', 'CARD_ON_DELIVERY');

-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "cashCurrency" TEXT,
ADD COLUMN     "changeFor" INTEGER,
ADD COLUMN     "paymentMethod" "PaymentMethod" NOT NULL DEFAULT 'ONLINE',
ADD COLUMN     "totalInPesos" INTEGER;

-- AlterTable
ALTER TABLE "Restaurant" ADD COLUMN     "acceptsCardOnDelivery" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "acceptsCashOnDelivery" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "pesoRate" INTEGER;
