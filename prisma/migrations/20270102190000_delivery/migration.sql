-- Delivery: neighbourhood zones with fees, the address on the order and which
-- ways of ordering the shop offers.
-- AlterEnum
ALTER TYPE "ConsumptionMethod" ADD VALUE 'DELIVERY';

-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "deliveryAddress" TEXT,
ADD COLUMN     "deliveryCity" TEXT,
ADD COLUMN     "deliveryComplement" TEXT,
ADD COLUMN     "deliveryFee" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "deliveryReference" TEXT,
ADD COLUMN     "deliveryZone" TEXT;

-- AlterTable
ALTER TABLE "Restaurant" ADD COLUMN     "deliveryMinimum" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "offersDelivery" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "offersDineIn" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "offersTakeaway" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "whatsapp" TEXT;

-- CreateTable
CREATE TABLE "DeliveryZone" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "fee" INTEGER NOT NULL,
    "restaurantId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DeliveryZone_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "DeliveryZone_restaurantId_city_name_key" ON "DeliveryZone"("restaurantId", "city", "name");

-- AddForeignKey
ALTER TABLE "DeliveryZone" ADD CONSTRAINT "DeliveryZone_restaurantId_fkey" FOREIGN KEY ("restaurantId") REFERENCES "Restaurant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
