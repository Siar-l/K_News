const express = require('express');
const multer = require('multer');
const path = require('path');
const pool = require('../config/db');
const authMiddleware = require('../middleware/authMiddleware');
const fs = require('fs');

const router = express.Router();

// Uploads-Verzeichnis erstellen falls nicht vorhanden
const uploadsDir = path.join(__dirname, '../uploads/profiles');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
}

// Multer Konfiguration
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, uploadsDir);
    },
    filename: function (req, file, cb) {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, 'profile-' + uniqueSuffix + path.extname(file.originalname));
    }
});

const fileFilter = (req, file, cb) => {
    // Nur Bilder erlauben
    if (file.mimetype.startsWith('image/')) {
        cb(null, true);
    } else {
        cb(new Error('Nur Bilddateien sind erlaubt!'), false);
    }
};

const upload = multer({
    storage: storage,
    limits: {
        fileSize: 5 * 1024 * 1024 // Max 5MB
    },
    fileFilter: fileFilter
});

// Profilbild hochladen (geschützt)
router.post('/upload', authMiddleware, upload.single('profileImage'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ message: 'Keine Datei hochgeladen' });
        }

        const userId = req.user.userId;
        const imageUrl = `/uploads/profiles/${req.file.filename}`;

        // Altes Bild löschen falls vorhanden
        const oldImage = await pool.query(
            'SELECT profile_image FROM users WHERE id = $1',
            [userId]
        );

        if (oldImage.rows[0]?.profile_image) {
            const oldImagePath = path.join(__dirname, '..', oldImage.rows[0].profile_image);
            if (fs.existsSync(oldImagePath)) {
                fs.unlinkSync(oldImagePath);
            }
        }

        // Neues Bild in DB speichern
        await pool.query(
            'UPDATE users SET profile_image = $1 WHERE id = $2',
            [imageUrl, userId]
        );

        res.json({
            message: 'Profilbild erfolgreich hochgeladen',
            imageUrl: imageUrl
        });

    } catch (error) {
        console.error('Fehler beim Upload:', error);
        res.status(500).json({ message: 'Fehler beim Upload', error: error.message });
    }
});

// Profilbild löschen (geschützt)
router.delete('/delete', authMiddleware, async (req, res) => {
    try {
        const userId = req.user.userId;

        const result = await pool.query(
            'SELECT profile_image FROM users WHERE id = $1',
            [userId]
        );

        if (result.rows[0]?.profile_image) {
            const imagePath = path.join(__dirname, '..', result.rows[0].profile_image);
            if (fs.existsSync(imagePath)) {
                fs.unlinkSync(imagePath);
            }

            await pool.query(
                'UPDATE users SET profile_image = NULL WHERE id = $1',
                [userId]
            );

            res.json({ message: 'Profilbild gelöscht' });
        } else {
            res.status(404).json({ message: 'Kein Profilbild vorhanden' });
        }

    } catch (error) {
        console.error('Fehler beim Löschen:', error);
        res.status(500).json({ message: 'Fehler beim Löschen', error: error.message });
    }
});

module.exports = router;
