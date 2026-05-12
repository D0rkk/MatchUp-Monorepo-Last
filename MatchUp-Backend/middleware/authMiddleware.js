const jwt = require('jsonwebtoken');
require('dotenv').config();

function authenticateToken(req, res, next) {
    // Token genellikle "Bearer <token>" formatında gelir
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ error: 'Erişim reddedildi. Token yok.' });
    }

    jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
        if (err) {
            return res.status(403).json({ error: 'Geçersiz token.' });
        }
        // Token geçerliyse, içindeki kullanıcı bilgisini isteğe ekle
        req.user = user;
        next(); // Bir sonraki işleme geç
    });
}

module.exports = authenticateToken;