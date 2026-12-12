-- Reset logo/favicon that point at missing /uploads files (404 on HDEV).
-- Bundled asset: /smartlink-logo.png (ships in every release).
-- Run on HDEV:
--   mysql -u backend_2_smartlink -p backend_2_smartlink < scripts/fix-missing-uploads.sql

UPDATE `StoreSetting`
SET
  `logoUrl` = '/smartlink-logo.png',
  `faviconUrl` = '/smartlink-logo.png'
WHERE `id` = 'main'
  AND (
    `logoUrl` LIKE '/uploads/%'
    OR `faviconUrl` LIKE '/uploads/%'
  );

-- Optional: clear avatars that also 404 until re-uploaded
UPDATE `Customer`
SET `avatarUrl` = NULL
WHERE `avatarUrl` LIKE '/uploads/%';
