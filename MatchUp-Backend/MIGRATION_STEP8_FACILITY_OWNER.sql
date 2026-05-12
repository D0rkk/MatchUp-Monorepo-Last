-- ==========================================
-- STEP 8: USERS TABLOSUNA FACILITY OWNER ALANINI EKLE
-- ==========================================
-- Neon.tech PostgreSQL veritabanında çalıştırın
-- ÖNEMLI: Bu SQL'i tamamen çalıştırın!
-- ==========================================

-- 1. USERS TABLOSUNA is_facility_owner COLUMN EKLE
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS is_facility_owner BOOLEAN DEFAULT FALSE;

-- 2. İndeks ekle (daha hızlı sorgulama)
CREATE INDEX IF NOT EXISTS idx_users_is_facility_owner ON users(is_facility_owner);

-- TAMAMLANDI ✅
-- Sorgulama için: SELECT * FROM users WHERE is_facility_owner = TRUE;
