
const express = require('express');
console.log('express loaded, type:', typeof express);

const bcrypt = require('bcrypt');
console.log('bcrypt loaded, type:', typeof bcrypt);

const pool = require('../config/db');
console.log('pool loaded, type:', typeof pool);

const router = express.Router();
console.log('router created, type:', typeof router);

// Registrierung
router.post('/register', async (req, res) => {
    try {
        const { username, password } = req.body;


        // Überprüfen, ob der Benutzername bereits existiert
        if (!username || !password) {
            return res.status(400).json({ message: 'Benutzername und Passwort sind erforderlich' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const result = await pool.query(
            'INSERT INTO users (username, password) VALUES ($1, $2) RETURNING id', [username, hashedPassword]);
            
        res.status(201).json({ message: 'Benutzer erfolgreich registriert', userId: result.rows[0] });
    } catch (error) {
        console.error('Fehler bei der Registrierung:', error);
        res.status(500).json({ message: 'Fehler bei der Registrierung' });
    }
});

console.log('Before export, router type:', typeof router);
module.exports = router;
console.log('After export, module.exports type:', typeof module.exports);
