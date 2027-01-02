-- Delivery orders get a step between ready and delivered.
-- AlterEnum
ALTER TYPE "OrderStatus" ADD VALUE 'OUT_FOR_DELIVERY';
