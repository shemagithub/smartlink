-- Add storefront social links (WhatsApp + Instagram) for Admin → Settings.
-- Run on HDEV once if prisma db push is unavailable:
--   mysql -u backend_2_smartlink -p backend_2_smartlink < scripts/fix-social-links.sql

ALTER TABLE StoreSetting
  ADD COLUMN IF NOT EXISTS whatsappUrl VARCHAR(500) NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS instagramUrl VARCHAR(500) NOT NULL DEFAULT '';

-- MySQL versions without IF NOT EXISTS on ADD COLUMN: run these instead if the above fails.
-- ALTER TABLE StoreSetting ADD COLUMN whatsappUrl VARCHAR(500) NOT NULL DEFAULT '';
-- ALTER TABLE StoreSetting ADD COLUMN instagramUrl VARCHAR(500) NOT NULL DEFAULT '';
