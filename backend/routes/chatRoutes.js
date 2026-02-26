const express = require('express');
const pool = require('../config/db');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

// Chat-Historie abrufen (öffentlich)
router.get('/history', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 50;
    const offset = parseInt(req.query.offset) || 0;

    const result = await pool.query(
      `SELECT id, message, username, created_at
       FROM chat_messages
       ORDER BY created_at DESC
       LIMIT $1 OFFSET $2`,
      [limit, offset]
    );

    res.json(result.rows.reverse()); // Älteste zuerst
  } catch (error) {
    console.error('Fehler beim Laden der Chat-Historie:', error);
    res.status(500).json({ message: 'Fehler beim Laden der Chat-Historie' });
  }
});

// Nachricht löschen (geschützt - nur eigene Nachrichten)
router.delete('/:messageId', authMiddleware, async (req, res) => {
  try {
    const { messageId } = req.params;

    const result = await pool.query(
      'DELETE FROM chat_messages WHERE id = $1 AND user_id = $2 RETURNING *',
      [messageId, req.user.userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Nachricht nicht gefunden oder keine Berechtigung' });
    }

    res.json({ message: 'Nachricht gelöscht' });
  } catch (error) {
    console.error('Fehler beim Löschen der Nachricht:', error);
    res.status(500).json({ message: 'Fehler beim Löschen der Nachricht' });
  }
});

module.exports = router;
