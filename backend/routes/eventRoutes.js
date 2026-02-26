
const express = require('express');
const pool = require('../config/db');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();
// Alle Events öffentlich anzeigen
router.get('/', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, title, description, city, evnt_date, created_at FROM events ORDER BY evnt_date ASC'
    );

    res.json(result.rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Fehler beim Laden der Events' });
  }
});
// Eigene Events anzeigen (geschützt)
router.get('/me', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, title, description, city, evnt_date, created_at FROM events WHERE created_by = $1 ORDER BY evnt_date ASC',
      [req.user.userId]
    );

    res.json(result.rows);
  } catch (error) {
    console.error('Fehler beim Laden der eigenen Events:', error);
    res.status(500).json({ message: 'Fehler beim Laden der eigenen Events', error: error.message });
  }
});

// Event löschen (nur eigenes)
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    console.log('🗑️ DELETE-Route aufgerufen für ID:', req.params.id);
    console.log('User:', req.user);
    const eventId = req.params.id;

    // Prüfen, ob Event existiert und dem User gehört
    const check = await pool.query(
      'SELECT * FROM events WHERE id = $1 AND created_by = $2',
      [eventId, req.user.userId]
    );

    console.log('Check result:', check.rows);

    if (check.rows.length === 0) {
      console.log('❌ Event nicht gefunden oder nicht berechtigt');
      return res.status(403).json({ message: 'Nicht erlaubt oder Event nicht gefunden' });
    }

    await pool.query(
      'DELETE FROM events WHERE id = $1',
      [eventId]
    );

    console.log('✅ Event gelöscht');
    res.json({ message: 'Event gelöscht' });

  } catch (error) {
    console.error('❌ Fehler beim Löschen:', error);
    res.status(500).json({ message: 'Fehler beim Löschen', error: error.message });
  }
});



// Event erstellen
router.post('/', authMiddleware, async (req, res) => {
    try {
        const { title, description, city, evnt_date } = req.body;

        if (!title || !description || !city || !evnt_date) {
            return res.status(400).json({ message: 'Alle Felder sind erforderlich' });
        }

        const result = await pool.query(
            'INSERT INTO events (title, description, city, evnt_date, created_by) VALUES ($1, $2, $3, $4, $5) RETURNING *',
            [title, description, city, evnt_date, req.user.userId]
        );
        res.status(201).json({ message: 'Event erfolgreich erstellt', event: result.rows[0] });
    } catch (error) {
        console.error('Fehler beim Erstellen des Events:', error);
        res.status(500).json({ message: 'Fehler beim Erstellen des Events', error: error.message });
    }
});

// Event bearbeiten (nur eigenes)
router.put('/:id', authMiddleware, async (req, res) => {
  try {
    const eventId = req.params.id;
    const { title, description, city, evnt_date } = req.body;

    // Prüfen ob Event dem User gehört
    const check = await pool.query(
      'SELECT * FROM events WHERE id = $1 AND created_by = $2',
      [eventId, req.user.userId]
    );

    if (check.rows.length === 0) {
      return res.status(403).json({ message: 'Nicht erlaubt oder Event nicht gefunden' });
    }

    const result = await pool.query(
      `UPDATE events
       SET title = $1,
           description = $2,
           city = $3,
           evnt_date = $4
       WHERE id = $5
       RETURNING *`,
      [title, description, city, evnt_date, eventId]
    );

    res.json({
      message: 'Event aktualisiert',
      event: result.rows[0]
    });

  } catch (error) {
    console.error('Fehler beim Aktualisieren:', error);
    res.status(500).json({ message: 'Fehler beim Aktualisieren', error: error.message });
  }
});



module.exports = router;