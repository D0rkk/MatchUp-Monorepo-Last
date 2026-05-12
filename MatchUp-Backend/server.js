// --- IMPORTLAR ---
require('dotenv').config(); 
const express = require('express');
const cors = require('cors');
const db = require('./config/db'); 
const bcrypt = require('bcrypt'); 
const jwt = require('jsonwebtoken'); 
const authenticateToken = require('./middleware/authMiddleware');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
    cors: { origin: "*", methods: ["GET", "POST"] }
});

app.use(cors());
app.use(express.json());

// ==========================================
// 1. SUNUCU TEST & AUTH (KİMLİK DOĞRULAMA)
// ==========================================
app.get('/', (req, res) => res.send('MatchUp Backend Sunucusu Çalışıyor! 🚀'));

app.get('/api/db-test', async (req, res) => {
    try {
        const result = await db.query('SELECT NOW()');
        res.json({ message: 'Veritabanı bağlantısı BAŞARILI! 🎉', serverTime: result.rows[0].now, status: 'success' });
    } catch (err) { res.status(500).json({ message: 'Veritabanı bağlantısı BAŞARISIZ! ❌', error: err.message }); }
});

app.post('/api/auth/register', async (req, res) => {
    const { fullName, email, password, isFacilityOwner } = req.body;
    if (!fullName || !email || !password) return res.status(400).json({ error: 'Lütfen tüm alanları doldurun.' });

    try {
        const userCheck = await db.query('SELECT * FROM users WHERE email = $1', [email]);
        if (userCheck.rows.length > 0) return res.status(400).json({ error: 'Bu email adresiyle zaten kayıtlı bir kullanıcı var.' });

        const passwordHash = await bcrypt.hash(password, 10);
        const newUser = await db.query('INSERT INTO users (full_name, email, password_hash, is_facility_owner) VALUES ($1, $2, $3, $4) RETURNING id, full_name, email, is_facility_owner, role', [fullName, email, passwordHash, isFacilityOwner || false]);
        
        const token = jwt.sign({ id: newUser.rows[0].id, role: newUser.rows[0].role || 'player', isFacilityOwner: newUser.rows[0].is_facility_owner }, process.env.JWT_SECRET, { expiresIn: '7d' });
        res.status(201).json({ message: 'Kullanıcı başarıyla oluşturuldu! 🎉', user: newUser.rows[0], token: token, status: 'success' });
    } catch (err) { res.status(500).json({ error: 'Sunucu hatası oluştu.' }); }
});

app.post('/api/auth/login', async (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Lütfen email ve şifrenizi girin.' });

    try {
        const userResult = await db.query('SELECT * FROM users WHERE email = $1', [email]);
        if (userResult.rows.length === 0) return res.status(401).json({ error: 'Geçersiz email veya şifre.' });

        const user = userResult.rows[0];
        const isPasswordValid = await bcrypt.compare(password, user.password_hash);
        if (!isPasswordValid) return res.status(401).json({ error: 'Geçersiz email veya şifre.' });

        const token = jwt.sign({ id: user.id, role: user.role, isFacilityOwner: user.is_facility_owner }, process.env.JWT_SECRET, { expiresIn: '7d' });
        res.json({ message: 'Giriş başarılı! 🎉', token: token, user: { id: user.id, fullName: user.full_name, email: user.email, avatarUrl: user.avatar_url, role: user.role, isFacilityOwner: user.is_facility_owner }, status: 'success' });
    } catch (err) { res.status(500).json({ error: 'Sunucu hatası oluştu: ' + err.message }); }
});

app.get('/api/auth/me', authenticateToken, async (req, res) => {
    try {
        const userResult = await db.query('SELECT id, full_name, email, avatar_url, role, is_facility_owner FROM users WHERE id = $1', [req.user.id]);
        if (userResult.rows.length === 0) return res.status(404).json({ error: 'Kullanıcı bulunamadı.' });
        res.json({ status: 'success', user: { id: userResult.rows[0].id, fullName: userResult.rows[0].full_name, email: userResult.rows[0].email, avatarUrl: userResult.rows[0].avatar_url, role: userResult.rows[0].role, isFacilityOwner: userResult.rows[0].is_facility_owner } });
    } catch (err) { res.status(500).json({ error: 'Sunucu hatası.' }); }
});

app.put('/api/auth/update', authenticateToken, async (req, res) => {
    const userId = req.user.id;
    const { fullName, email } = req.body;
    if (!fullName || !email) return res.status(400).json({ error: 'İsim ve Email alanları boş olamaz.' });

    try {
        const emailCheck = await db.query('SELECT id FROM users WHERE email = $1 AND id != $2', [email, userId]);
        if (emailCheck.rows.length > 0) return res.status(400).json({ error: 'Bu email adresi başka bir kullanıcı tarafından kullanılıyor.' });

        const updatedUser = await db.query('UPDATE users SET full_name = $1, email = $2 WHERE id = $3 RETURNING id, full_name, email, avatar_url, role', [fullName, email, userId]);
        res.json({ message: 'Profil güncellendi! ✅', user: updatedUser.rows[0], status: 'success' });
    } catch (err) { res.status(500).json({ error: 'Profil güncellenemedi.' }); }
});

// AVATAR UPLOAD ROTASI (Base64 Kabul)
app.post('/api/auth/avatar', authenticateToken, async (req, res) => {
    const userId = req.user.id;
    const { avatarBase64 } = req.body;
    
    if (!avatarBase64) return res.status(400).json({ error: 'Görsel verisi eksik.' });
    
    try {
        // Base64 string'i doğrudan avatar_url olarak sakla
        const updatedUser = await db.query(
            'UPDATE users SET avatar_url = $1 WHERE id = $2 RETURNING id, full_name, email, avatar_url, role',
            [avatarBase64, userId]
        );
        
        if (updatedUser.rows.length === 0) {
            return res.status(404).json({ error: 'Kullanıcı bulunamadı.' });
        }
        
        res.json({ 
            message: 'Profil fotoğrafı güncellendi! 📸', 
            user: updatedUser.rows[0], 
            status: 'success' 
        });
    } catch (err) { 
        res.status(500).json({ error: 'Fotoğraf yüklenemedi.' }); 
    }
});

// ==========================================
// 2. TAKIM YÖNETİMİ
// ==========================================
app.get('/api/teams', async (req, res) => {
    const { search } = req.query;
    try {
        let queryText = 'SELECT * FROM teams';
        let queryParams = [];
        if (search) { queryText += ' WHERE name ILIKE $1'; queryParams.push(`%${search}%`); }
        queryText += ' ORDER BY rank DESC';
        const result = await db.query(queryText, queryParams);
        res.json(result.rows);
    } catch (err) { res.status(500).json({ error: 'Takımlar getirilemedi.' }); }
});

app.post('/api/teams', authenticateToken, async (req, res) => {
    const { name, level } = req.body;
    if (!name) return res.status(400).json({ error: 'Takım adı zorunludur.' });
    try {
        const newTeam = await db.query('INSERT INTO teams (name, captain_id, level) VALUES ($1, $2, $3) RETURNING *', [name, req.user.id, level || 'Amatör']);
        res.status(201).json({ message: 'Takım başarıyla kuruldu! 🏆', team: newTeam.rows[0] });
    } catch (err) {
        if (err.code === '23505') return res.status(400).json({ error: 'Bu takım ismi zaten alınmış.' });
        res.status(500).json({ error: 'Takım oluşturulamadı.' });
    }
});

app.get('/api/user-team', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;
        let teamId = null;

        const captainCheck = await db.query('SELECT id, name FROM teams WHERE captain_id = $1 LIMIT 1', [userId]);
        if (captainCheck.rows.length > 0) {
            teamId = captainCheck.rows[0].id;
        } else {
            const memberCheck = await db.query("SELECT team_id FROM team_members WHERE user_id = $1 AND status = 'approved' LIMIT 1", [userId]);
            if (memberCheck.rows.length > 0) teamId = memberCheck.rows[0].team_id;
        }

        if (!teamId) return res.status(404).json({ error: 'Takım bulunamadı.' });

        const teamResult = await db.query('SELECT * FROM teams WHERE id = $1', [teamId]);
        const membersResult = await db.query(`SELECT u.id, u.full_name, u.avatar_url FROM team_members tm JOIN users u ON tm.user_id = u.id WHERE tm.team_id = $1 AND tm.status = 'approved'`, [teamId]);
        
        const members = membersResult.rows;
        const isCaptainInMembers = members.some(m => String(m.id) === String(teamResult.rows[0].captain_id));
        
        if (!isCaptainInMembers) {
            const captainInfo = await db.query('SELECT id, full_name, avatar_url FROM users WHERE id = $1', [teamResult.rows[0].captain_id]);
            if (captainInfo.rows.length > 0) {
                members.push({ id: captainInfo.rows[0].id, full_name: captainInfo.rows[0].full_name, avatar_url: captainInfo.rows[0].avatar_url, role: 'captain' });
            }
        }
        res.json({ team: teamResult.rows[0], members: members });
    } catch (err) { res.status(500).json({ error: 'Takım bilgileri alınamadı.' }); }
});

app.get('/api/teams/:id', async (req, res, next) => {
    const teamId = req.params.id;
    if (isNaN(teamId)) return next(); 

    try {
        const teamQuery = `SELECT t.*, u.full_name as captain_name, u.avatar_url as captain_avatar FROM teams t JOIN users u ON t.captain_id = u.id WHERE t.id = $1`;
        const teamResult = await db.query(teamQuery, [teamId]);
        if (teamResult.rows.length === 0) return res.status(404).json({ error: 'Takım bulunamadı.' });

        const historyQuery = `SELECT m.score_home, m.score_away, m.date, t1.name as home_team, t2.name as away_team FROM matches m JOIN teams t1 ON m.home_team_id = t1.id JOIN teams t2 ON m.away_team_id = t2.id WHERE (m.home_team_id = $1 OR m.away_team_id = $1) AND m.status = 'finished' ORDER BY m.date DESC`;
        const historyResult = await db.query(historyQuery, [teamId]);

        res.json({ team: teamResult.rows[0], history: historyResult.rows });
    } catch (err) { res.status(500).json({ error: 'Detaylar alınamadı.' }); }
});

// ==========================================
// 3. MAÇLAR VE FİKSTÜR
// ==========================================
app.post('/api/matches', authenticateToken, async (req, res) => {
    const { homeTeamId, date, location, latitude, longitude } = req.body;
    const userId = req.user.id;
    try {
        const teamCheck = await db.query('SELECT captain_id FROM teams WHERE id = $1', [homeTeamId]);
        if (teamCheck.rows.length === 0 || teamCheck.rows[0].captain_id !== userId) return res.status(403).json({ error: 'Sadece takım kaptanı maç planlayabilir.' });

        const lat = latitude || (39.6484 + (Math.random() * 0.05 - 0.025));
        const lng = longitude || (27.8826 + (Math.random() * 0.05 - 0.025));
        const newMatch = await db.query('INSERT INTO matches (home_team_id, date, location, latitude, longitude, created_by) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *', [homeTeamId, date, location, lat, lng, userId]);
        
        res.status(201).json(newMatch.rows[0]);
    } catch (err) { res.status(500).json({ error: 'Maç oluşturulamadı.' }); }
});

app.get('/api/matches', async (req, res) => {
    try {
        const query = `SELECT m.id, m.date, m.location, m.status, m.created_by, m.score_home, m.score_away, m.motm_user_id, t1.name as home_team_name, t1.captain_id as home_captain_id, t2.name as away_team_name, t2.captain_id as away_captain_id FROM matches m JOIN teams t1 ON m.home_team_id = t1.id LEFT JOIN teams t2 ON m.away_team_id = t2.id ORDER BY m.date DESC`;
        const result = await db.query(query);
        res.json(result.rows);
    } catch (err) { res.status(500).json({ error: 'Maçlar getirilemedi.' }); }
});

app.delete('/api/matches/:id', authenticateToken, async (req, res) => {
    const matchId = req.params.id;
    const userId = req.user.id;
    try {
        const matchCheck = await db.query('SELECT created_by FROM matches WHERE id = $1', [matchId]);
        if (matchCheck.rows.length === 0) return res.status(404).json({ error: 'Maç bulunamadı.' });
        if (matchCheck.rows[0].created_by !== userId) return res.status(403).json({ error: 'Bu maçı silme yetkiniz yok.' });

        await db.query('DELETE FROM matches WHERE id = $1', [matchId]);
        res.json({ message: 'Maç ilanı iptal edildi.', status: 'success' });
    } catch (err) { res.status(500).json({ error: 'Maç silinemedi.' }); }
});

app.put('/api/matches/:id/join', authenticateToken, async (req, res) => {
    const matchId = req.params.id;
    const userId = req.user.id;
    try {
        const teamCheck = await db.query('SELECT id FROM teams WHERE captain_id = $1', [userId]);
        if (teamCheck.rows.length === 0) return res.status(400).json({ error: 'Bir maça katılmak için önce kendi takımınızı kurmalısınız.' });
        
        const myTeamId = teamCheck.rows[0].id;
        const matchResult = await db.query('SELECT * FROM matches WHERE id = $1', [matchId]);
        if (matchResult.rows.length === 0) return res.status(404).json({ error: 'Maç bulunamadı.' });

        const match = matchResult.rows[0];
        if (match.created_by === userId) return res.status(400).json({ error: 'Kendi oluşturduğunuz maça rakip olamazsınız.' });
        if (match.status !== 'pending') return res.status(400).json({ error: 'Bu maç için zaten bir rakip bulundu.' });

        await db.query("UPDATE matches SET away_team_id = $1, status = 'scheduled' WHERE id = $2", [myTeamId, matchId]);
        res.json({ message: 'Eşleşme sağlandı! Maç takviminize eklendi. ⚔️', status: 'success' });
    } catch (err) { res.status(500).json({ error: 'İşlem başarısız.' }); }
});

app.put('/api/matches/:id/score', authenticateToken, async (req, res) => {
    const matchId = req.params.id;
    const userId = req.user.id;
    const { scoreHome, scoreAway } = req.body;
    if (scoreHome === undefined || scoreAway === undefined) return res.status(400).json({ error: 'Lütfen skorları girin.' });

    try {
        const matchQuery = `SELECT m.id, m.home_team_id, m.away_team_id, m.home_score_submit, m.away_score_submit, t1.captain_id as home_captain, t1.name as home_team_name, t2.captain_id as away_captain, t2.name as away_team_name FROM matches m JOIN teams t1 ON m.home_team_id = t1.id JOIN teams t2 ON m.away_team_id = t2.id WHERE m.id = $1`;
        const matchResult = await db.query(matchQuery, [matchId]);
        if (matchResult.rows.length === 0) return res.status(404).json({ error: 'Maç bulunamadı.' });

        const match = matchResult.rows[0];
        const submission = JSON.stringify({ home: parseInt(scoreHome), away: parseInt(scoreAway) });
        
        let role = '';
        if (userId === match.home_captain) {
            role = 'home';
            await db.query('UPDATE matches SET home_score_submit = $1 WHERE id = $2', [submission, matchId]);
        } else if (userId === match.away_captain) {
            role = 'away';
            await db.query('UPDATE matches SET away_score_submit = $1 WHERE id = $2', [submission, matchId]);
        } else return res.status(403).json({ error: 'Yetkisiz işlem.' });

        let homeSubmit = role === 'home' ? JSON.parse(submission) : match.home_score_submit;
        let awaySubmit = role === 'away' ? JSON.parse(submission) : match.away_score_submit;

        let message = 'Skor kaydedildi. Rakip onayı bekleniyor. ⏳';
        let matchStatus = 'scheduled';

        if (homeSubmit && awaySubmit) {
            if (homeSubmit.home === awaySubmit.home && homeSubmit.away === awaySubmit.away) {
                const sHome = homeSubmit.home; const sAway = homeSubmit.away;
                let hPoints = 0, hWin = 0, hDraw = 0, hLoss = 0;
                let aPoints = 0, aWin = 0, aDraw = 0, aLoss = 0;

                if (sHome > sAway) { hPoints = 3; hWin = 1; aPoints = 0; aLoss = 1; } 
                else if (sAway > sHome) { aPoints = 3; aWin = 1; hPoints = 0; hLoss = 1; } 
                else { hPoints = 1; hDraw = 1; aPoints = 1; aDraw = 1; }

                await db.query('BEGIN');
                try {
                    await db.query("UPDATE matches SET score_home = $1, score_away = $2, status = 'finished' WHERE id = $3", [sHome, sAway, matchId]);
                    await db.query(`UPDATE teams SET rank = rank + $1, played = played + 1, wins = wins + $2, draws = draws + $3, losses = losses + $4, goals_for = goals_for + $5, goals_against = goals_against + $6 WHERE id = $7`, [hPoints, hWin, hDraw, hLoss, sHome, sAway, match.home_team_id]);
                    await db.query(`UPDATE teams SET rank = rank + $1, played = played + 1, wins = wins + $2, draws = draws + $3, losses = losses + $4, goals_for = goals_for + $5, goals_against = goals_against + $6 WHERE id = $7`, [aPoints, aWin, aDraw, aLoss, sAway, sHome, match.away_team_id]);

                    let feedTitle = "", feedDesc = "";
                    if (sHome > sAway) { feedTitle = `${match.home_team_name} Galip!`; feedDesc = `${match.home_team_name}, rakibi ${match.away_team_name}'ı ${sHome}-${sAway} mağlup etti.`; } 
                    else if (sAway > sHome) { feedTitle = `${match.away_team_name} Deplasmanda Vurdu!`; feedDesc = `${match.away_team_name}, zorlu maçta ${match.home_team_name}'ni ${sAway}-${sHome} mağlup etti.`; } 
                    else { feedTitle = `Dostluk Kazandı!`; feedDesc = `${match.home_team_name} ile ${match.away_team_name} sahadan ${sHome}-${sAway} beraberlikle ayrıldı.`; }

                    await db.query('INSERT INTO feed_events (event_type, title, description, icon_type, reference_id) VALUES ($1, $2, $3, $4, $5)', ['match_result', feedTitle, feedDesc, 'trophy', matchId]);
                    await db.query('COMMIT'); 
                    
                    message = `Maç tescillendi! Puan durumu güncellendi. (Ev: ${sHome} - Dep: ${sAway}) 🏁`;
                    matchStatus = 'finished';
                } catch (updateError) { await db.query('ROLLBACK'); throw updateError; }
            } else message = 'UYUŞMAZLIK: Skorlar tutmuyor. Lütfen rakiple iletişime geçin.';
        }
        res.json({ message, status: 'success', matchStatus });
    } catch (err) { res.status(500).json({ error: 'İşlem başarısız.' }); }
});

// ==========================================
// 4. İSTEK, DAVET VE BİLDİRİMLER (KUSURSUZ)
// ==========================================

// Eski rotanın (joinTeamRequest) içi DÜZELTİLDİ: status='pending' atıyor, role sütunu sormuyor!
app.post('/api/teams/:id/join-request', authenticateToken, async (req, res) => {
    const teamId = req.params.id;
    const userId = req.user.id;

    try {
        const teamCheck = await db.query('SELECT name, captain_id FROM teams WHERE id = $1', [teamId]);
        if (teamCheck.rows.length === 0) return res.status(404).json({ error: 'Takım bulunamadı.' });
        
        const captainId = teamCheck.rows[0].captain_id;
        if (captainId === userId) return res.status(400).json({ error: 'Kendi kurduğunuz takıma katılım isteği gönderemezsiniz.' });

        const memberCheck = await db.query('SELECT * FROM team_members WHERE user_id = $1 AND team_id = $2', [userId, teamId]);
        if (memberCheck.rows.length > 0) return res.status(400).json({ error: 'Bu takıma zaten başvurdunuz veya üyesiniz.' });

        // KRİTİK DÜZELTME: role hatası bitti! status='pending' kaydedildi.
        await db.query("INSERT INTO team_members (team_id, user_id, status) VALUES ($1, $2, 'pending')", [teamId, userId]);

        const userCheck = await db.query('SELECT full_name FROM users WHERE id = $1', [userId]);
        await db.query(`INSERT INTO notifications (user_id, title, message, type) VALUES ($1, $2, $3, $4)`, 
            [captainId, 'Yeni Katılım İsteği 👤', `${userCheck.rows[0].full_name}, ${teamCheck.rows[0].name} takımına katılmak istiyor.`, 'team_request']);

        res.json({ message: 'Başvurunuz kaptana iletildi! ⏳', status: 'success' });
    } catch (err) { res.status(500).json({ error: 'İstek gönderilemedi.' }); }
});

// TAKIM KATILMA İSTEĞİ İÇİN ALTERNATİF ROTA (Frontend applyToTeam için)
app.post('/api/teams/:id/apply', authenticateToken, async (req, res) => {
    const teamId = req.params.id;
    const userId = req.user.id;

    try {
        const teamCheck = await db.query('SELECT name, captain_id FROM teams WHERE id = $1', [teamId]);
        if (teamCheck.rows.length === 0) return res.status(404).json({ error: 'Takım bulunamadı.' });
        
        const captainId = teamCheck.rows[0].captain_id;
        if (captainId === userId) return res.status(400).json({ error: 'Kendi kurduğunuz takıma katılım isteği gönderemezsiniz.' });

        const memberCheck = await db.query('SELECT * FROM team_members WHERE user_id = $1 AND team_id = $2', [userId, teamId]);
        if (memberCheck.rows.length > 0) return res.status(400).json({ error: 'Bu takıma zaten başvurdunuz veya üyesiniz.' });

        await db.query("INSERT INTO team_members (team_id, user_id, status) VALUES ($1, $2, 'pending')", [teamId, userId]);

        const userCheck = await db.query('SELECT full_name FROM users WHERE id = $1', [userId]);
        await db.query(`INSERT INTO notifications (user_id, title, message, type) VALUES ($1, $2, $3, $4)`, 
            [captainId, 'Yeni Katılım İsteği 👤', `${userCheck.rows[0].full_name}, ${teamCheck.rows[0].name} takımına katılmak istiyor.`, 'team_request']);

        res.json({ message: 'Başvurunuz kaptana iletildi! ⏳', status: 'success' });
    } catch (err) { res.status(500).json({ error: 'İstek gönderilemedi.' }); }
});

app.get('/api/my-team/roster', authenticateToken, async (req, res) => {
    const userId = req.user.id;
    try {
        const teamResult = await db.query(`SELECT t.id, t.captain_id, u.full_name as captain_name, u.avatar_url as captain_avatar FROM teams t JOIN users u ON t.captain_id = u.id WHERE t.captain_id = $1`, [userId]);
        if (teamResult.rows.length === 0) return res.status(404).json({ error: 'Kaptanı olduğunuz bir takım bulunamadı.' });

        const teamId = teamResult.rows[0].id;
        const captainData = { membership_id: -1, status: 'approved', user_id: teamResult.rows[0].captain_id, name: teamResult.rows[0].captain_name + " (Kaptan)", avatar_url: teamResult.rows[0].captain_avatar };

        const rosterResult = await db.query(`SELECT tm.id as membership_id, tm.status, u.id as user_id, u.full_name as name, u.avatar_url FROM team_members tm JOIN users u ON tm.user_id = u.id WHERE tm.team_id = $1 ORDER BY tm.status DESC`, [teamId]);
        res.json({ roster: [captainData, ...rosterResult.rows] });
    } catch (err) { res.status(500).json({ error: 'Kadro getirilemedi.' }); }
});

app.put('/api/teams/members/:membershipId', authenticateToken, async (req, res) => {
    const { membershipId } = req.params;
    const { action } = req.body; 
    try {
        if (action === 'approve') {
            await db.query("UPDATE team_members SET status = 'approved' WHERE id = $1", [membershipId]);
            res.json({ message: 'Oyuncu takıma kabul edildi! ✅' });
        } else if (action === 'reject') {
            await db.query("DELETE FROM team_members WHERE id = $1", [membershipId]);
            res.json({ message: 'İstek reddedildi/silindi. ❌' });
        } else res.status(400).json({ error: 'Geçersiz işlem.' });
    } catch (err) { res.status(500).json({ error: 'İşlem başarısız.' }); }
});

app.get('/api/notifications', authenticateToken, async (req, res) => {
    const userId = req.user.id;
    try {
        let notifications = [];
        
        // Kullanıcı kaptan ise: Takımına katılım isteği yapan oyuncuları göster
        const captainCheck = await db.query('SELECT id, name FROM teams WHERE captain_id = $1', [userId]);
        for (let team of captainCheck.rows) {
            const requests = await db.query(
                `SELECT u.id as target_user_id, u.full_name as user_name, u.avatar_url, tm.team_id as team_id, tm.id as membership_id, 'application' as type, $2 as team_name 
                 FROM team_members tm 
                 JOIN users u ON tm.user_id = u.id 
                 WHERE tm.team_id = $1 AND tm.status = 'pending'`,
                [team.id, team.name]
            );
            notifications = [...notifications, ...requests.rows];
        }
        
        // Kullanıcıya gelen takım davetlerini göster
        const invites = await db.query(
            `SELECT t.id as team_id, t.name as team_name, t.logo_url as avatar_url, u.full_name as user_name, tm.user_id as target_user_id, tm.id as membership_id, 'invite' as type 
             FROM team_members tm 
             JOIN teams t ON tm.team_id = t.id 
             JOIN users u ON t.captain_id = u.id 
             WHERE tm.user_id = $1 AND tm.status = 'invited'`,
            [userId]
        );
        notifications = [...notifications, ...invites.rows];
        
        res.json(notifications);
    } catch (err) { res.status(500).json({ error: 'Bildirimler alınamadı.' }); }
});

app.put('/api/notifications/respond', authenticateToken, async (req, res) => {
    const { teamId, targetUserId, type, action } = req.body;
    try {
        if (action === 'approve') {
            // Diğer takımlardan çıkar (sadece bu takımda kalmalı)
            await db.query("DELETE FROM team_members WHERE user_id = $1 AND team_id != $2", [targetUserId, teamId]);
            // Bu takımda approved yap
            await db.query("UPDATE team_members SET status = 'approved' WHERE user_id = $1 AND team_id = $2", [targetUserId, teamId]);
            res.json({ message: 'İşlem başarıyla onaylandı! ✅' });
        } else if (action === 'reject') {
            // İsteği sil
            await db.query("DELETE FROM team_members WHERE user_id = $1 AND team_id = $2", [targetUserId, teamId]);
            res.json({ message: 'İstek reddedildi. ❌' });
        }
    } catch (err) { res.status(500).json({ error: 'İşlem başarısız oldu.' }); }
});

app.put('/api/notifications/:id/read', authenticateToken, async (req, res) => {
    try {
        await db.query("UPDATE notifications SET is_read = true WHERE id = $1 AND user_id = $2", [req.params.id, req.user.id]);
        res.json({ success: true });
    } catch (err) { res.status(500).json({ error: 'İşlem başarısız.' }); }
});

// ==========================================
// 5. İSTATİSTİKLER, ROZET VE OYUNLAŞTIRMA
// ==========================================
app.get('/api/users/stats', authenticateToken, async (req, res) => {
    try {
        const result = await db.query('SELECT * FROM player_stats WHERE user_id = $1', [req.user.id]);
        if (result.rows.length === 0) {
            const insertResult = await db.query(`INSERT INTO player_stats (user_id, pace, shooting, passing, dribbling, defending, physical, position, alt_positions) VALUES ($1, 50, 50, 50, 50, 50, 50, 'MO', '{}') RETURNING *`, [req.user.id]);
            return res.json(insertResult.rows[0]);
        }
        res.json(result.rows[0]);
    } catch (err) { res.status(500).json({ error: 'İstatistikler alınamadı.' }); }
});

app.put('/api/users/stats', authenticateToken, async (req, res) => {
    const { pace, shooting, passing, dribbling, defending, physical, position, alt_positions } = req.body;
    try {
        const alts = Array.isArray(alt_positions) ? alt_positions : [];
        await db.query(`UPDATE player_stats SET pace = $1, shooting = $2, passing = $3, dribbling = $4, defending = $5, physical = $6, position = $7, alt_positions = $8 WHERE user_id = $9`, [pace, shooting, passing, dribbling, defending, physical, position, alts, req.user.id]);
        res.json({ message: 'Yetenekler güncellendi!' });
    } catch (err) { res.status(500).json({ error: 'Yetenekler güncellenemedi.' }); }
});

app.get('/api/users/badges', authenticateToken, async (req, res) => {
    try {
        const result = await db.query('SELECT badge_key FROM user_badges WHERE user_id = $1', [req.user.id]);
        res.json(result.rows.map(r => r.badge_key));
    } catch (err) { res.status(500).json({ error: 'Rozetler alınamadı.' }); }
});

app.post('/api/users/badges/check', authenticateToken, async (req, res) => {
    const userId = req.user.id;
    const earnedBadges = ['rookie'];
    try {
        const captainCheck = await db.query('SELECT id FROM teams WHERE captain_id = $1 LIMIT 1', [userId]);
        if (captainCheck.rows.length > 0) earnedBadges.push('captain');
        const statsCheck = await db.query('SELECT pace FROM player_stats WHERE user_id = $1', [userId]);
        if (statsCheck.rows.length > 0 && statsCheck.rows[0].pace !== 50) earnedBadges.push('star');

        for (const badge of earnedBadges) {
            await db.query(`INSERT INTO user_badges (user_id, badge_key) VALUES ($1, $2) ON CONFLICT (user_id, badge_key) DO NOTHING`, [userId, badge]);
        }
        res.json({ success: true, earned: earnedBadges });
    } catch (err) { res.status(500).json({ error: 'Rozet kontrolü başarısız.' }); }
});

app.post('/api/teams/:id/rate', authenticateToken, async (req, res) => {
    const { fairPlayRating, qualityRating } = req.body;
    try {
        const existing = await db.query('SELECT id FROM team_ratings WHERE team_id = $1 AND rater_user_id = $2', [req.params.id, req.user.id]);
        if (existing.rows.length > 0) return res.status(400).json({ error: 'Bu takımı zaten değerlendirdiniz.' });
        await db.query('INSERT INTO team_ratings (team_id, rater_user_id, fair_play_rating, quality_rating) VALUES ($1, $2, $3, $4)', [req.params.id, req.user.id, fairPlayRating, qualityRating]);
        const avgResult = await db.query(`SELECT AVG(fair_play_rating) as avg_fp, AVG(quality_rating) as avg_q, COUNT(id) as count FROM team_ratings WHERE team_id = $1`, [req.params.id]);
        await db.query('UPDATE teams SET fair_play_score = $1, quality_score = $2, rating_count = $3 WHERE id = $4', [avgResult.rows[0].avg_fp, avgResult.rows[0].avg_q, avgResult.rows[0].count, req.params.id]);
        res.json({ success: true, message: 'Değerlendirme başarıyla kaydedildi! ⭐' });
    } catch (err) { res.status(500).json({ error: 'Değerlendirme yapılamadı.' }); }
});

app.post('/api/matches/:id/motm', authenticateToken, async (req, res) => {
    const matchId = req.params.id;
    try {
        const matchCheck = await db.query('SELECT status, motm_user_id FROM matches WHERE id = $1', [matchId]);
        if (matchCheck.rows[0].status !== 'finished') return res.status(400).json({ error: 'Sadece bitmiş maçlar için yıldız seçilebilir.' });
        if (matchCheck.rows[0].motm_user_id) return res.status(400).json({ error: 'Bu maçın yıldızı zaten seçilmiş!' });
        
        await db.query('UPDATE matches SET motm_user_id = $1 WHERE id = $2', [req.body.motmUserId, matchId]);
        await db.query('UPDATE player_stats SET motm_count = motm_count + 1 WHERE user_id = $1', [req.body.motmUserId]);
        res.json({ success: true, message: 'Maçın Yıldızı başarıyla seçildi! 🌟' });
    } catch (err) { res.status(500).json({ error: 'Maçın yıldızı seçilemedi.' }); }
});

// ==========================================
// 6. DASHBOARD, FEED VE LİDERLİK
// ==========================================
app.get('/api/dashboard', authenticateToken, async (req, res) => {
    const userId = req.user.id;
    try {
        const userTeamResult = await db.query(`SELECT u.full_name, u.avatar_url, t.id as team_id, t.name as team_name, t.rank, t.played, t.wins, t.draws, t.losses FROM users u LEFT JOIN teams t ON t.captain_id = u.id WHERE u.id = $1`, [userId]);
        const userData = userTeamResult.rows[0];
        
        if (!userData.team_id) {
             const memberTeamResult = await db.query(`SELECT t.id as team_id, t.name as team_name, t.rank, t.played, t.wins, t.draws, t.losses FROM team_members tm JOIN teams t ON tm.team_id = t.id WHERE tm.user_id = $1 AND tm.status = 'approved'`, [userId]);
             if (memberTeamResult.rows.length > 0) Object.assign(userData, memberTeamResult.rows[0]);
        }
        
        let upcomingMatch = null;
        if (userData.team_id) {
            const matchResult = await db.query(`SELECT m.id, m.date, m.location, m.status, t1.name as home_team, t2.name as away_team FROM matches m JOIN teams t1 ON m.home_team_id = t1.id JOIN teams t2 ON m.away_team_id = t2.id WHERE (m.home_team_id = $1 OR m.away_team_id = $1) AND m.status = 'scheduled' ORDER BY m.date ASC LIMIT 1`, [userData.team_id]);
            if (matchResult.rows.length > 0) upcomingMatch = matchResult.rows[0];
        }
        
        res.json({ user: { name: userData.full_name, avatar: userData.avatar_url }, team: userData.team_id ? userData : null, upcomingMatch });
    } catch (err) { res.status(500).json({ error: 'Dashboard verisi alınamadı.' }); }
});

app.get('/api/leaderboard', authenticateToken, async (req, res) => {
    try {
        const qualityResult = await db.query(`SELECT id, name, logo_url, COALESCE(quality_score, 0) as quality_score, COALESCE(fair_play_score, 0) as fair_play_score, COALESCE(rating_count, 0) as rating_count FROM teams ORDER BY quality_score DESC, rating_count DESC LIMIT 50`);
        const fairPlayResult = await db.query(`SELECT id, name, logo_url, COALESCE(quality_score, 0) as quality_score, COALESCE(fair_play_score, 0) as fair_play_score, COALESCE(rating_count, 0) as rating_count FROM teams ORDER BY fair_play_score DESC, rating_count DESC LIMIT 50`);
        res.json({ quality: qualityResult.rows, fairPlay: fairPlayResult.rows });
    } catch (err) { res.status(500).json({ error: 'Liderlik tablosu alınamadı.' }); }
});

app.get('/api/feed', authenticateToken, async (req, res) => {
    try {
        const result = await db.query('SELECT * FROM feed_events ORDER BY created_at DESC LIMIT 30');
        res.json(result.rows);
    } catch (err) { res.status(500).json({ error: 'Haber akışı alınamadı.' }); }
});

app.get('/api/lineup/:teamId', authenticateToken, async (req, res) => {
    try {
        const teamResult = await db.query('SELECT * FROM teams WHERE id = $1', [req.params.teamId]);
        if (teamResult.rows.length === 0) return res.status(404).json({ error: 'Takım bulunamadı.' });
        const membersResult = await db.query(`SELECT u.id, u.full_name, u.avatar_url, COALESCE(tm.status, 'approved') as status, ps.position FROM users u LEFT JOIN team_members tm ON u.id = tm.user_id AND tm.team_id = $1 LEFT JOIN player_stats ps ON u.id = ps.user_id WHERE tm.team_id = $1 OR u.id = $2`, [req.params.teamId, teamResult.rows[0].captain_id]);
        res.json({ ...teamResult.rows[0], members: membersResult.rows });
    } catch (err) { res.status(500).json({ error: 'Taktik verileri alınamadı.' }); }
});

// ==========================================
// 7. TRANSFER PAZARI (SCOUTING)
// ==========================================
app.get('/api/free-agents', authenticateToken, async (req, res) => {
    try {
        const result = await db.query(`
            SELECT 
                u.id, u.full_name, u.avatar_url,
                ps.pace, ps.shooting, ps.passing, ps.dribbling, ps.defending, ps.physical,
                ps.position, ps.alt_positions
            FROM users u
            LEFT JOIN player_stats ps ON u.id = ps.user_id
            WHERE u.id NOT IN (SELECT captain_id FROM teams)
            AND u.id NOT IN (SELECT user_id FROM team_members WHERE status = 'approved')
            ORDER BY u.created_at DESC LIMIT 50
        `);
        
        const formattedRows = result.rows.map(row => {
            let parsedAlts = [];
            if (Array.isArray(row.alt_positions)) parsedAlts = row.alt_positions;
            else if (typeof row.alt_positions === 'string') parsedAlts = row.alt_positions.replace(/^{|}$/g, '').split(',').filter(Boolean);
            
            return {
                ...row, alt_positions: parsedAlts,
                pace: row.pace || 50, shooting: row.shooting || 50, passing: row.passing || 50,
                dribbling: row.dribbling || 50, defending: row.defending || 50, physical: row.physical || 50,
                position: row.position || 'MO'
            };
        });
        res.json(formattedRows);
    } catch (err) { res.status(500).json({ error: 'Oyuncular getirilemedi.' }); }
});

// KRİTİK DÜZELTME: role sütunu yok edildi, status='invited' atıldı.
app.post('/api/invite-player', authenticateToken, async (req, res) => {
    const { targetUserId } = req.body;
    const captainId = req.user.id;
    try {
        const teamCheck = await db.query('SELECT id, name FROM teams WHERE captain_id = $1', [captainId]);
        if (teamCheck.rows.length === 0) return res.status(400).json({ error: 'Sadece takım kaptanları oyuncu davet edebilir.' });
        const teamId = teamCheck.rows[0].id;
        
        const check = await db.query('SELECT status FROM team_members WHERE team_id = $1 AND user_id = $2', [teamId, targetUserId]);
        if (check.rows.length > 0) return res.status(400).json({ error: 'Bu oyuncuya zaten davet gönderilmiş.' });

        await db.query("INSERT INTO team_members (team_id, user_id, status) VALUES ($1, $2, 'invited')", [teamId, targetUserId]);
        
        await db.query(`INSERT INTO notifications (user_id, title, message, type) VALUES ($1, $2, $3, $4)`, 
            [targetUserId, 'Takım Daveti 🤝', `${teamCheck.rows[0].name} takımının kaptanı seni kadrosunda görmek istiyor!`, 'system']);

        res.json({ success: true, message: 'Davetiye oyuncuya iletildi!' });
    } catch (err) { res.status(500).json({ error: 'Davet gönderilemedi.' }); }
});

// ==========================================
// 8. SOHBET VE SOCKET.IO
// ==========================================
app.get('/api/teams/:id/messages', authenticateToken, async (req, res) => {
    try {
        const result = await db.query(`SELECT tm.id, tm.message, tm.created_at, u.id as user_id, u.full_name as user_name, u.avatar_url FROM team_messages tm JOIN users u ON tm.user_id = u.id WHERE tm.team_id = $1 ORDER BY tm.created_at ASC`, [req.params.id]);
        res.json(result.rows);
    } catch (err) { res.status(500).json({ error: 'Mesajlar getirilemedi.' }); }
});

app.get('/api/matches/:id/messages', authenticateToken, async (req, res) => {
    try {
        const result = await db.query(`SELECT mm.id, mm.message, mm.created_at, u.id as user_id, u.full_name as user_name, u.avatar_url FROM match_messages mm JOIN users u ON mm.user_id = u.id WHERE mm.match_id = $1 ORDER BY mm.created_at ASC`, [req.params.id]);
        res.json(result.rows);
    } catch (err) { res.status(500).json({ error: 'Maç mesajları getirilemedi.' }); }
});

io.on('connection', (socket) => {
    console.log('Bir kullanıcı bağlandı (Soket ID):', socket.id);
    socket.on('join_team_room', (teamId) => { socket.join(`team_${teamId}`); });
    socket.on('send_message', async (data) => {
        try {
            const result = await db.query('INSERT INTO team_messages (team_id, user_id, message) VALUES ($1, $2, $3) RETURNING id, created_at', [data.teamId, data.userId, data.message]);
            io.to(`team_${data.teamId}`).emit('receive_message', { id: result.rows[0].id, ...data, created_at: result.rows[0].created_at });
        } catch (error) { console.error('Mesaj kaydedilemedi'); }
    });
    socket.on('join_match_room', (matchId) => { socket.join(`match_${matchId}`); });
    socket.on('send_match_message', async (data) => {
        try {
            const result = await db.query('INSERT INTO match_messages (match_id, user_id, message) VALUES ($1, $2, $3) RETURNING id, created_at', [data.matchId, data.userId, data.message]);
            io.to(`match_${data.matchId}`).emit('receive_match_message', { id: result.rows[0].id, ...data, created_at: result.rows[0].created_at });
        } catch (error) { console.error('Mesaj kaydedilemedi'); }
    });
    socket.on('disconnect', () => { console.log('Kullanıcı ayrıldı:', socket.id); });
});

// ==========================================
// 9. TESİS YÖNETİMİ (HALI SAHA SAHIBI)
// ==========================================

// Tesis Kaydı (Tesis Sahibi)
app.post('/api/facilities', authenticateToken, async (req, res) => {
    const userId = req.user.id;
    const { name, address, phone, latitude, longitude } = req.body;
    
    if (!name) return res.status(400).json({ error: 'Tesis adı gereklidir.' });
    
    try {
        // Kullanıcıyı facility_owner olarak güncelle
        await db.query('UPDATE users SET role = $1 WHERE id = $2', ['facility_owner', userId]);
        
        // Tesis kaydı
        const facility = await db.query(
            'INSERT INTO facilities (owner_id, name, address, phone, latitude, longitude) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *',
            [userId, name, address, phone, latitude, longitude]
        );
        
        res.json({ message: 'Tesis başarıyla kaydedildi! 🏟️', facility: facility.rows[0], status: 'success' });
    } catch (err) { 
        res.status(500).json({ error: 'Tesis kaydı başarısız.' }); 
    }
});

// Kendi Tesisini Getir
app.get('/api/facilities/my-facility', authenticateToken, async (req, res) => {
    const userId = req.user.id;
    try {
        const facility = await db.query('SELECT * FROM facilities WHERE owner_id = $1', [userId]);
        if (facility.rows.length === 0) {
            return res.status(404).json({ error: 'Tesis bulunamadı.' });
        }
        res.json(facility.rows[0]);
    } catch (err) { 
        res.status(500).json({ error: 'Tesis getirilemedi.' }); 
    }
});

// Tesis Güncelle
app.put('/api/facilities/:id', authenticateToken, async (req, res) => {
    const facilityId = req.params.id;
    const userId = req.user.id;
    const { name, address, phone, latitude, longitude } = req.body;
    
    try {
        // Sahiplik kontrolü
        const ownerCheck = await db.query('SELECT owner_id FROM facilities WHERE id = $1', [facilityId]);
        if (ownerCheck.rows.length === 0 || ownerCheck.rows[0].owner_id !== userId) {
            return res.status(403).json({ error: 'Bu tesisi güncelleme yetkiniz yok.' });
        }
        
        const updated = await db.query(
            'UPDATE facilities SET name = $1, address = $2, phone = $3, latitude = $4, longitude = $5 WHERE id = $6 RETURNING *',
            [name, address, phone, latitude, longitude, facilityId]
        );
        
        res.json({ message: 'Tesis güncellendi! ✅', facility: updated.rows[0] });
    } catch (err) { 
        res.status(500).json({ error: 'Tesis güncellenemedi.' }); 
    }
});

// ==========================================
// 10. MÜSAİTLİK TAKVIMI (HAFTALIK SLOT'LAR)
// ==========================================

// Müsaitlik Slot'u Ekle
app.post('/api/availability-slots', authenticateToken, async (req, res) => {
    const userId = req.user.id;
    const { facilityId, dayOfWeek, startTime, endTime, slotDurationMinutes } = req.body;
    
    if (!facilityId || dayOfWeek === undefined || !startTime || !endTime) {
        return res.status(400).json({ error: 'Eksik veriler.' });
    }
    
    try {
        // Sahiplik kontrolü
        const ownerCheck = await db.query('SELECT owner_id FROM facilities WHERE id = $1', [facilityId]);
        if (ownerCheck.rows.length === 0 || ownerCheck.rows[0].owner_id !== userId) {
            return res.status(403).json({ error: 'Bu tesisi yönetme yetkiniz yok.' });
        }
        
        const slot = await db.query(
            'INSERT INTO availability_slots (facility_id, day_of_week, start_time, end_time, slot_duration_minutes) VALUES ($1, $2, $3, $4, $5) RETURNING *',
            [facilityId, dayOfWeek, startTime, endTime, slotDurationMinutes || 60]
        );
        
        res.json({ message: 'Slot başarıyla eklendi! ✅', slot: slot.rows[0] });
    } catch (err) { 
        res.status(500).json({ error: 'Slot eklenemedi.' }); 
    }
});

// Müsaitlik Slot'larını Getir (Tesis)
app.get('/api/availability-slots/:facilityId', authenticateToken, async (req, res) => {
    const facilityId = req.params.facilityId;
    
    try {
        const slots = await db.query(
            'SELECT * FROM availability_slots WHERE facility_id = $1 ORDER BY day_of_week, start_time',
            [facilityId]
        );
        res.json(slots.rows);
    } catch (err) { 
        res.status(500).json({ error: 'Slot\'lar getirilemedi.' }); 
    }
});

// Müsaitlik Slot'u Güncelle
app.put('/api/availability-slots/:id', authenticateToken, async (req, res) => {
    const slotId = req.params.id;
    const userId = req.user.id;
    const { isActive, startTime, endTime, slotDurationMinutes } = req.body;
    
    try {
        // Sahiplik kontrolü
        const slot = await db.query('SELECT facility_id FROM availability_slots WHERE id = $1', [slotId]);
        if (slot.rows.length === 0) return res.status(404).json({ error: 'Slot bulunamadı.' });
        
        const ownerCheck = await db.query('SELECT owner_id FROM facilities WHERE id = $1', [slot.rows[0].facility_id]);
        if (ownerCheck.rows[0].owner_id !== userId) {
            return res.status(403).json({ error: 'Yetkiniz yok.' });
        }
        
        const updated = await db.query(
            'UPDATE availability_slots SET is_active = $1, start_time = COALESCE($2, start_time), end_time = COALESCE($3, end_time), slot_duration_minutes = COALESCE($4, slot_duration_minutes) WHERE id = $5 RETURNING *',
            [isActive, startTime, endTime, slotDurationMinutes, slotId]
        );
        
        res.json({ message: 'Slot güncellendi! ✅', slot: updated.rows[0] });
    } catch (err) { 
        res.status(500).json({ error: 'Slot güncellenemedi.' }); 
    }
});

// Müsaitlik Slot'u Sil
app.delete('/api/availability-slots/:id', authenticateToken, async (req, res) => {
    const slotId = req.params.id;
    const userId = req.user.id;
    
    try {
        const slot = await db.query('SELECT facility_id FROM availability_slots WHERE id = $1', [slotId]);
        if (slot.rows.length === 0) return res.status(404).json({ error: 'Slot bulunamadı.' });
        
        const ownerCheck = await db.query('SELECT owner_id FROM facilities WHERE id = $1', [slot.rows[0].facility_id]);
        if (ownerCheck.rows[0].owner_id !== userId) {
            return res.status(403).json({ error: 'Yetkiniz yok.' });
        }
        
        await db.query('DELETE FROM availability_slots WHERE id = $1', [slotId]);
        res.json({ message: 'Slot silindi! ✅' });
    } catch (err) { 
        res.status(500).json({ error: 'Slot silinemedi.' }); 
    }
});

// ==========================================
// 11. TURNUVA YÖNETİMİ
// ==========================================

// Turnuva Oluştur
app.post('/api/tournaments', authenticateToken, async (req, res) => {
    const userId = req.user.id;
    const { facilityId, name, description, tournamentDate, startTime, maxTeams, entryFee, prizePool, bracketType } = req.body;
    
    if (!facilityId || !name || !tournamentDate) {
        return res.status(400).json({ error: 'Eksik veriler.' });
    }
    
    try {
        // Sahiplik kontrolü
        const ownerCheck = await db.query('SELECT owner_id FROM facilities WHERE id = $1', [facilityId]);
        if (ownerCheck.rows.length === 0 || ownerCheck.rows[0].owner_id !== userId) {
            return res.status(403).json({ error: 'Yetkiniz yok.' });
        }
        
        const tournament = await db.query(
            'INSERT INTO tournaments (facility_id, name, description, tournament_date, start_time, max_teams, entry_fee, prize_pool, bracket_type) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *',
            [facilityId, name, description, tournamentDate, startTime, maxTeams, entryFee, prizePool, bracketType || 'single_elimination']
        );
        
        // Turnuva için booked_slot oluştur (varsayılan olarak 5 saat tutma)
        const tournamentId = tournament.rows[0].id;
        const endTime = new Date(`2000-01-01 ${startTime}`);
        endTime.setHours(endTime.getHours() + 5);
        const endTimeStr = endTime.toTimeString().slice(0, 5);
        
        try {
            await db.query(
                'INSERT INTO booked_slots (facility_id, tournament_id, booked_date, start_time, end_time) VALUES ($1, $2, $3, $4, $5)',
                [facilityId, tournamentId, tournamentDate, startTime, endTimeStr]
            );
        } catch (slotErr) {
            console.error('Booked slot oluşturulamadı:', slotErr.message);
            // Hata olsa da tournament'u oluşturduk, devam edelim
        }
        
        res.json({ message: 'Turnuva oluşturuldu! 🏆', tournament: tournament.rows[0], status: 'success' });
    } catch (err) { 
        res.status(500).json({ error: 'Turnuva oluşturulamadı.' }); 
    }
});

// Tesisin Turnuvalarını Getir
app.get('/api/tournaments/facility/:facilityId', async (req, res) => {
    const facilityId = req.params.facilityId;
    
    try {
        const tournaments = await db.query(
            'SELECT * FROM tournaments WHERE facility_id = $1 ORDER BY tournament_date DESC',
            [facilityId]
        );
        res.json(tournaments.rows);
    } catch (err) { 
        res.status(500).json({ error: 'Turnuvalar getirilemedi.' }); 
    }
});

// Turnuva Detayı Getir
app.get('/api/tournaments/:id', async (req, res) => {
    const tournamentId = req.params.id;
    
    try {
        const tournament = await db.query('SELECT * FROM tournaments WHERE id = $1', [tournamentId]);
        if (tournament.rows.length === 0) return res.status(404).json({ error: 'Turnuva bulunamadı.' });
        
        const participants = await db.query('SELECT tt.*, t.name as team_name FROM tournament_teams tt JOIN teams t ON tt.team_id = t.id WHERE tt.tournament_id = $1', [tournamentId]);
        
        res.json({ tournament: tournament.rows[0], participants: participants.rows });
    } catch (err) { 
        res.status(500).json({ error: 'Turnuva getirilemedi.' }); 
    }
});

// Takımı Turnuvaya Kaydetti
app.post('/api/tournaments/:tournamentId/register-team', authenticateToken, async (req, res) => {
    const tournamentId = req.params.tournamentId;
    const userId = req.user.id;
    
    try {
        // Kullanıcının takımını bul
        const teamResult = await db.query('SELECT id FROM teams WHERE captain_id = $1', [userId]);
        if (teamResult.rows.length === 0) {
            return res.status(400).json({ error: 'Takım bulunamadı.' });
        }
        const teamId = teamResult.rows[0].id;
        
        // Turnuva kontrol
        const tournament = await db.query('SELECT max_teams FROM tournaments WHERE id = $1', [tournamentId]);
        if (tournament.rows.length === 0) return res.status(404).json({ error: 'Turnuva bulunamadı.' });
        
        // Katılımcı sayısı kontrol
        const countResult = await db.query('SELECT COUNT(*) FROM tournament_teams WHERE tournament_id = $1', [tournamentId]);
        const currentCount = parseInt(countResult.rows[0].count);
        if (currentCount >= tournament.rows[0].max_teams) {
            return res.status(400).json({ error: 'Turnuva dolu.' });
        }
        
        // Kaydı yap
        const registration = await db.query(
            'INSERT INTO tournament_teams (tournament_id, team_id) VALUES ($1, $2) RETURNING *',
            [tournamentId, teamId]
        );
        
        res.json({ message: 'Takım turnuvaya kaydedildi! ✅', registration: registration.rows[0] });
    } catch (err) { 
        res.status(500).json({ error: 'Kayıt yapılamadı.' }); 
    }
});

// Turnuva Feed'e Ekle (Herkese Görünsün)
app.get('/api/feed/tournaments', async (req, res) => {
    try {
        const tournaments = await db.query(
            `SELECT t.*, f.name as facility_name FROM tournaments t 
             JOIN facilities f ON t.facility_id = f.id 
             WHERE t.status = 'upcoming' 
             ORDER BY t.tournament_date ASC`,
            []
        );
        res.json(tournaments.rows);
    } catch (err) { 
        res.status(500).json({ error: 'Turnuvalar getirilemedi.' }); 
    }
});

// ==========================================
// 12. TURNUVA FİKSTÜR OTOMATIC JENERATÖRİ (Single Elimination)
// ==========================================

// Helper: Single Elimination Bracket Oluştur
function generateSingleEliminationBracket(teams) {
    // Takımları shuffle et (fair draw)
    const shuffledTeams = teams.sort(() => Math.random() - 0.5);
    
    const bracket = {
        rounds: [],
        pairings: []
    };
    
    // İlk tur maçları oluştur
    const firstRoundMatches = [];
    for (let i = 0; i < shuffledTeams.length; i += 2) {
        if (i + 1 < shuffledTeams.length) {
            firstRoundMatches.push({
                home_team_id: shuffledTeams[i].team_id,
                away_team_id: shuffledTeams[i + 1].team_id,
                round_number: 1
            });
        }
    }
    
    bracket.rounds.push(firstRoundMatches);
    
    // Sonraki turlar için placeholder'lar oluştur (home_team_id null olacak)
    let currentRoundSize = firstRoundMatches.length / 2;
    let round = 2;
    
    while (currentRoundSize >= 1) {
        const nextRound = [];
        for (let i = 0; i < currentRoundSize; i++) {
            nextRound.push({
                home_team_id: null, // Sonraki tur belli olmayacak
                away_team_id: null,
                round_number: round
            });
        }
        bracket.rounds.push(nextRound);
        currentRoundSize = currentRoundSize / 2;
        round++;
    }
    
    return bracket;
}

// Fikstürü Otomatik Oluştur
app.post('/api/tournaments/:tournamentId/generate-bracket', authenticateToken, async (req, res) => {
    const tournamentId = req.params.tournamentId;
    const userId = req.user.id;
    
    try {
        // Sahiplik kontrolü
        const tournament = await db.query('SELECT f.owner_id FROM tournaments t JOIN facilities f ON t.facility_id = f.id WHERE t.id = $1', [tournamentId]);
        if (tournament.rows.length === 0) return res.status(404).json({ error: 'Turnuva bulunamadı.' });
        if (tournament.rows[0].owner_id !== userId) {
            return res.status(403).json({ error: 'Yetkiniz yok.' });
        }
        
        // Kayıtlı takımları getir
        const teams = await db.query('SELECT team_id FROM tournament_teams WHERE tournament_id = $1', [tournamentId]);
        if (teams.rows.length < 2) {
            return res.status(400).json({ error: 'En az 2 takım gerekli.' });
        }
        
        // Bracket oluştur
        const bracket = generateSingleEliminationBracket(teams.rows);
        
        // Tüm maçları database'e ekle
        let matchCount = 0;
        for (const round of bracket.rounds) {
            for (const match of round) {
                await db.query(
                    'INSERT INTO tournament_matches (tournament_id, home_team_id, away_team_id, round_number, status) VALUES ($1, $2, $3, $4, $5)',
                    [tournamentId, match.home_team_id, match.away_team_id, match.round_number, 'scheduled']
                );
                matchCount++;
            }
        }
        
        // Turnuva statusunu 'ongoing' yap
        await db.query('UPDATE tournaments SET status = $1 WHERE id = $2', ['ongoing', tournamentId]);
        
        res.json({ 
            message: `Fikstür oluşturuldu! ${matchCount} maç planlandı. 📋`, 
            bracket: bracket,
            totalMatches: matchCount,
            status: 'success'
        });
    } catch (err) { 
        console.error(err);
        res.status(500).json({ error: 'Fikstür oluşturulamadı.' }); 
    }
});

// Turnuva Maçlarını Getir (Tur Bazında)
app.get('/api/tournaments/:tournamentId/matches', async (req, res) => {
    const tournamentId = req.params.tournamentId;
    
    try {
        const matches = await db.query(
            `SELECT tm.*, 
                    t1.name as home_team_name, t1.logo_url as home_team_logo,
                    t2.name as away_team_name, t2.logo_url as away_team_logo
             FROM tournament_matches tm
             LEFT JOIN teams t1 ON tm.home_team_id = t1.id
             LEFT JOIN teams t2 ON tm.away_team_id = t2.id
             WHERE tm.tournament_id = $1
             ORDER BY tm.round_number, tm.id`,
            [tournamentId]
        );
        
        res.json(matches.rows);
    } catch (err) { 
        res.status(500).json({ error: 'Maçlar getirilemedi.' }); 
    }
});

// Turnuva Maç Skorunu Gir (ve İleri Tur Rakibini Belirle)
app.put('/api/tournaments/:tournamentId/match/:matchId/score', authenticateToken, async (req, res) => {
    const { tournamentId, matchId } = req.params;
    const { scoreHome, scoreAway } = req.body;
    const userId = req.user.id;
    
    try {
        // Turnuva sahibi mi kontrol et
        const tournament = await db.query('SELECT f.owner_id FROM tournaments t JOIN facilities f ON t.facility_id = f.id WHERE t.id = $1', [tournamentId]);
        if (tournament.rows.length === 0 || tournament.rows[0].owner_id !== userId) {
            return res.status(403).json({ error: 'Yetkiniz yok.' });
        }
        
        // Maçı güncelle
        const match = await db.query('SELECT * FROM tournament_matches WHERE id = $1 AND tournament_id = $2', [matchId, tournamentId]);
        if (match.rows.length === 0) return res.status(404).json({ error: 'Maç bulunamadı.' });
        
        const m = match.rows[0];
        const winnerTeamId = scoreHome > scoreAway ? m.home_team_id : m.away_team_id;
        
        // Maçı güncelle
        await db.query(
            'UPDATE tournament_matches SET score_home = $1, score_away = $2, status = $3 WHERE id = $4',
            [scoreHome, scoreAway, 'finished', matchId]
        );
        
        // Sonraki tur var mı?
        const nextRound = m.round_number + 1;
        const nextMatches = await db.query(
            'SELECT * FROM tournament_matches WHERE tournament_id = $1 AND round_number = $2',
            [tournamentId, nextRound]
        );
        
        if (nextMatches.rows.length > 0) {
            // Sonraki tur maçını bul ve kazananı ata
            const matchIndex = Math.floor((m.id - 1) / 2); // Maçın sıra numarası
            
            // Kazananı sonraki tur maçına ata
            const nextMatchToUpdate = nextMatches.rows[Math.floor(matchIndex / 2)];
            if (nextMatchToUpdate) {
                if (matchIndex % 2 === 0) {
                    // Ev sahibi olarak ata
                    await db.query(
                        'UPDATE tournament_matches SET home_team_id = $1 WHERE id = $2',
                        [winnerTeamId, nextMatchToUpdate.id]
                    );
                } else {
                    // Deplasman olarak ata
                    await db.query(
                        'UPDATE tournament_matches SET away_team_id = $1 WHERE id = $2',
                        [winnerTeamId, nextMatchToUpdate.id]
                    );
                }
            }
        } else {
            // Final bitti, turnuvayı kapat
            await db.query('UPDATE tournaments SET status = $1 WHERE id = $2', ['finished', tournamentId]);
            
            // Kazananı işaretle
            await db.query(
                'UPDATE tournament_teams SET status = $1 WHERE tournament_id = $2 AND team_id = $3',
                ['winner', tournamentId, winnerTeamId]
            );
        }
        
        res.json({ message: 'Skor kaydedildi! ✅', winner: winnerTeamId });
    } catch (err) { 
        console.error(err);
        res.status(500).json({ error: 'Skor kaydedilemedi.' }); 
    }
});

// SUNUCUYU BAŞLAT
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => { console.log(`🚀 MatchUp Backend ${PORT} portunda çalışıyor...`); });