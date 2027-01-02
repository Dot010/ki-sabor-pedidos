-- Customers are identified by their WhatsApp number (Brazil or Uruguay)
-- instead of a CPF, so people from Rivera can order too.
ALTER TABLE "Order" RENAME COLUMN "customerCpf" TO "customerPhone";
