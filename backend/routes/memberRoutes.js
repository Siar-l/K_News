const express = require('express');
const pool = require('../config/db');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

// Alle Mitglieder abrufen (öffentlich)
router.get('/', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        u.id, 
        u.username, 
        u.profile_image,
        u.created_at,
        COUNT(DISTINCT e.id) as event_count,
        COUNT(DISTINCT p.id) as post_count
      FROM users u
      LEFT JOIN events e ON u.id = e.created_by
      LEFT JOIN posts p ON u.id = p.created_by
      GROUP BY u.id, u.username, u.profile_image, u.created_at
      ORDER BY u.created_at DESC
    `);

    res.json(result.rows);
  } catch (error) {
    console.error('Fehler beim Laden der Mitglieder:', error);
    res.status(500).json({ message: 'Fehler beim Laden der Mitglieder', error: error.message });
  }
});

// Einzelnes Mitglied abrufen
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const userResult = await pool.query(
      'SELECT id, username, profile_image, created_at FROM users WHERE id = $1',
      [id]
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json({ message: 'Mitglied nicht gefunden' });
    }

    // Events des Mitglieds
    const eventsResult = await pool.query(
      'SELECT COUNT(*) as count FROM events WHERE created_by = $1',
      [id]
    );

    // Posts des Mitglieds
    const postsResult = await pool.query(
      'SELECT COUNT(*) as count FROM posts WHERE created_by = $1',
      [id]
    );

    res.json({
      ...userResult.rows[0],
      event_count: parseInt(eventsResult.rows[0].count),
      post_count: parseInt(postsResult.rows[0].count)
    });

  } catch (error) {
    console.error('Fehler beim Laden des Mitglieds:', error);
    res.status(500).json({ message: 'Fehler beim Laden des Mitglieds', error: error.message });
  }
});

module.exports = router;
