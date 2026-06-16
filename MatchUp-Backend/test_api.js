require('dotenv').config();

async function test() {
    try {
        const jwt = require('jsonwebtoken');
        const token = jwt.sign({ id: 10, email: 'captain@example.com', role: 'player' }, process.env.JWT_SECRET || 'gizli_anahtar', { expiresIn: '7d' });
        
        const response = await fetch('http://127.0.0.1:5000/api/notifications', {
            headers: { Authorization: `Bearer ${token}` }
        });
        const data = await response.json();
        console.log("API Response:", data);
    } catch (e) {
        console.log("Error:", e.message);
    }
}
test();
