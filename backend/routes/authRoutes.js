const express = require('express');
const bcrypt = require('bcrypt');
const pool = require('../config/db');
const jwt = require('jsonwebtoken');
const router = express.Router();

// Registrierung
router.post('/register', async (req, res) => {
    console.log('📝 Registrierung gestartet:', req.body);
    try {
        const { username, email, password } = req.body;

        // Überprüfen, ob alle erforderlichen Felder vorhanden sind
        if (!username || !email || !password) {
            console.log('❌ Fehlende Daten:', { username, email, password });
            return res.status(400).json({ message: 'Benutzername, Email und Passwort sind erforderlich' });
        }

        // Passwort-Validierung
        if (password.length < 8) {
            return res.status(400).json({ message: 'Passwort muss mindestens 8 Zeichen lang sein' });
        }

        // Passwort muss mindestens einen Buchstaben und eine Zahl enthalten
        const hasLetter = /[a-zA-Z]/.test(password);
        const hasNumber = /[0-9]/.test(password);
        
        if (!hasLetter || !hasNumber) {
            return res.status(400).json({ message: 'Passwort muss mindestens einen Buchstaben und eine Zahl enthalten' });
        }

        // Email-Validierung
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            console.log('❌ Ungültige Email:', email);
            return res.status(400).json({ message: 'Ungültige Email-Adresse' });
        }

        console.log('🔒 Passwort wird gehasht...');
        const hashedPassword = await bcrypt.hash(password, 10);
        console.log('✅ Passwort gehasht');

        console.log('💾 Speichere in Datenbank...');
        const result = await pool.query(
            'INSERT INTO users (username, email, password) VALUES ($1, $2, $3) RETURNING id, username, email', 
            [username, email, hashedPassword]
        );
        console.log('✅ Benutzer gespeichert mit ID:', result.rows[0].id);
            
        res.status(201).json({ 
            message: 'Benutzer erfolgreich registriert', 
            user: {
                id: result.rows[0].id,
                username: result.rows[0].username,
                email: result.rows[0].email
            }
        });
    } catch (error) {
        console.error('❌ FEHLER bei der Registrierung:', error.message);
        console.error('Vollständiger Fehler:', error);
        if (error.code === '23505') {
            // Unique constraint violation
            if (error.constraint === 'users_username_key') {
                return res.status(400).json({ message: 'Benutzername bereits vergeben' });
            }
            if (error.constraint === 'users_email_key') {
                return res.status(400).json({ message: 'Email bereits registriert' });
            }
        }
        res.status(500).json({ message: 'Fehler bei der Registrierung', error: error.message });
    }
});

// Login
router.post('/login', async (req, res) => {
    console.log('🔑 Login-Versuch:', req.body.email || req.body.username);
    try {
        const { username, email, password } = req.body;
        const loginIdentifier = email || username;

        // Überprüfen, ob Login-Daten vorhanden sind
        if (!loginIdentifier || !password) {
            console.log('❌ Fehlende Login-Daten');
            return res.status(400).json({ message: 'Benutzername/Email und Passwort sind erforderlich' });
        }

        console.log('🔍 Suche Benutzer in Datenbank...');
        // Benutzer in Datenbank suchen (username ODER email)
        const result = await pool.query(
            'SELECT * FROM users WHERE email = $1 OR username = $1',
            [loginIdentifier]
        );

        if (result.rows.length === 0) {
            console.log('❌ Benutzer nicht gefunden');
            return res.status(401).json({ message: 'Email oder Passwort falsch' });
        }

        const user = result.rows[0];
        console.log('✅ Benutzer gefunden:', user.email);

        console.log('🔒 Überprüfe Passwort...');
        // Passwort überprüfen
        const isPasswordValid = await bcrypt.compare(password, user.password);

        if (!isPasswordValid) {
            console.log('❌ Passwort falsch');
            return res.status(401).json({ message: 'Email oder Passwort falsch' });
        }

        console.log('✅ Passwort korrekt');
        console.log('🎫 Erstelle JWT Token...');

        // JWT Token erstellen
        const token = jwt.sign(
            { userId: user.id, email: user.email },
            process.env.JWT_SECRET,
            { expiresIn: '24h' }
        );

        console.log('✅ Login erfolgreich!');
        res.json({
            message: 'Login erfolgreich',
            token: token,
            user: {
                id: user.id,
                username: user.username,
                email: user.email
            }
        });
    } catch (error) {
        console.error('❌ FEHLER beim Login:', error.message);
        console.error('Vollständiger Fehler:', error);
        res.status(500).json({ message: 'Fehler beim Login', error: error.message });
    }
});

module.exports = router;