-- ==========================================
-- STEP 7: HALı SAHA VE TURNUVA BOOKING SISTEMI
-- ==========================================
-- Neon.tech PostgreSQL veritabanında çalıştırın
-- ÖNEMLI: Bu SQL'i tamamen çalıştırın, parça parça değil!
-- ==========================================

-- 1. MATCHES TABLOSUNU GÜNCELLE: facility_id, start_time, end_time ekle
ALTER TABLE matches 
ADD COLUMN IF NOT EXISTS facility_id INTEGER,
ADD COLUMN IF NOT EXISTS start_time TIME,
ADD COLUMN IF NOT EXISTS end_time TIME,
ADD COLUMN IF NOT EXISTS bracket_type VARCHAR(50) DEFAULT 'friendly';

-- Foreign key ekle (VARSA HATALI OLUR - CHECK CONSTRAINT SONRA)
DO $$
BEGIN
    ALTER TABLE matches 
    ADD CONSTRAINT fk_matches_facility 
    FOREIGN KEY (facility_id) REFERENCES facilities(id) ON DELETE SET NULL;
EXCEPTION WHEN duplicate_object THEN
    NULL;
END $$;

-- İndeks ekle
CREATE INDEX IF NOT EXISTS idx_matches_facility_id ON matches(facility_id);

-- 2. FAKÜLTESİ TABLOSU (HALı SAHA)
CREATE TABLE IF NOT EXISTS facilities (
    id SERIAL PRIMARY KEY,
    owner_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    location VARCHAR(100),
    address VARCHAR(200),
    latitude DECIMAL(10, 8),
    longitude DECIMAL(11, 8),
    capacity INTEGER,
    price_per_hour DECIMAL(8, 2),
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. HAFTALIK AÇIKLIK SLOTLARI (Tesisler ne zaman müsait)
CREATE TABLE IF NOT EXISTS availability_slots (
    id SERIAL PRIMARY KEY,
    facility_id INTEGER NOT NULL REFERENCES facilities(id) ON DELETE CASCADE,
    day_of_week INTEGER NOT NULL CHECK (day_of_week >= 0 AND day_of_week <= 6),
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 4. TURNUVALAR TABLOSU
CREATE TABLE IF NOT EXISTS tournaments (
    id SERIAL PRIMARY KEY,
    facility_id INTEGER NOT NULL REFERENCES facilities(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    tournament_date DATE NOT NULL,
    start_time TIME,
    max_teams INTEGER DEFAULT 8,
    entry_fee DECIMAL(8, 2) DEFAULT 0,
    prize_pool DECIMAL(10, 2) DEFAULT 0,
    bracket_type VARCHAR(50) DEFAULT 'single_elimination',
    status VARCHAR(50) DEFAULT 'draft',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 5. TURNUVA TAKIMLAR TABLOSU (Takımlar turnuvaya katılır)
CREATE TABLE IF NOT EXISTS tournament_teams (
    id SERIAL PRIMARY KEY,
    tournament_id INTEGER NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
    team_id INTEGER NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
    registration_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    status VARCHAR(50) DEFAULT 'registered',
    UNIQUE(tournament_id, team_id)
);

-- 6. TURNUVA MAÇLARI TABLOSU (Bracket maçları)
CREATE TABLE IF NOT EXISTS tournament_matches (
    id SERIAL PRIMARY KEY,
    tournament_id INTEGER NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
    round INTEGER NOT NULL,
    match_number INTEGER NOT NULL,
    home_team_id INTEGER REFERENCES teams(id) ON DELETE SET NULL,
    away_team_id INTEGER REFERENCES teams(id) ON DELETE SET NULL,
    score_home INTEGER,
    score_away INTEGER,
    status VARCHAR(50) DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 7. REZERVE EDİLEN SLOTLAR TABLOSU (Turnuvalar ve maçlar için)
CREATE TABLE IF NOT EXISTS booked_slots (
    id SERIAL PRIMARY KEY,
    facility_id INTEGER NOT NULL REFERENCES facilities(id) ON DELETE CASCADE,
    tournament_id INTEGER REFERENCES tournaments(id) ON DELETE CASCADE,
    match_id INTEGER REFERENCES matches(id) ON DELETE CASCADE,
    booked_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    status VARCHAR(50) DEFAULT 'booked',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- UNIQUE CONSTRAINT (CONFLICT ÖNLEMELİ)
DO $$
BEGIN
    ALTER TABLE booked_slots
    ADD CONSTRAINT unique_facility_slot 
    UNIQUE(facility_id, booked_date, start_time, end_time);
EXCEPTION WHEN duplicate_object THEN
    NULL;
END $$;

-- ==========================================
-- İNDEKSLER (PERFORMANS OPTİMİZASYONU)
-- ==========================================
CREATE INDEX IF NOT EXISTS idx_facilities_owner_id ON facilities(owner_id);
CREATE INDEX IF NOT EXISTS idx_availability_slots_facility_id ON availability_slots(facility_id);
CREATE INDEX IF NOT EXISTS idx_tournaments_facility_id ON tournaments(facility_id);
CREATE INDEX IF NOT EXISTS idx_tournaments_date ON tournaments(tournament_date);
CREATE INDEX IF NOT EXISTS idx_tournament_teams_tournament_id ON tournament_teams(tournament_id);
CREATE INDEX IF NOT EXISTS idx_tournament_teams_team_id ON tournament_teams(team_id);
CREATE INDEX IF NOT EXISTS idx_tournament_matches_tournament_id ON tournament_matches(tournament_id);
CREATE INDEX IF NOT EXISTS idx_tournament_matches_round ON tournament_matches(tournament_id, round);
CREATE INDEX IF NOT EXISTS idx_booked_slots_facility_date ON booked_slots(facility_id, booked_date);
CREATE INDEX IF NOT EXISTS idx_booked_slots_tournament_id ON booked_slots(tournament_id);
CREATE INDEX IF NOT EXISTS idx_booked_slots_match_id ON booked_slots(match_id);

-- ==========================================
-- VERİ SADELİĞİ KONTROL KOMUTLARI
-- ==========================================
-- Aşağıdaki komutları Neon.tech'te çalıştırarak kontrol edin:
--
-- 1. Tüm yeni tabloları kontrol et:
-- SELECT table_name FROM information_schema.tables 
-- WHERE table_name IN ('facilities', 'availability_slots', 'tournaments', 'tournament_teams', 'tournament_matches', 'booked_slots')
-- ORDER BY table_name;
--
-- 2. matches tablosunun yeni sütunlarını kontrol et:
-- SELECT column_name, data_type 
-- FROM information_schema.columns 
-- WHERE table_name = 'matches' 
-- ORDER BY ordinal_position;
--
-- 3. booked_slots constraints'ini kontrol et:
-- SELECT constraint_name 
-- FROM information_schema.table_constraints 
-- WHERE table_name = 'booked_slots';
