const express = require('express');
const pool = require('../config/db');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

// Kommentar erstellen (geschützt)
router.post('/:postId', authMiddleware, async (req, res) => {
  try {
    const { content } = req.body;
    const postId = req.params.postId;

    if (!content) {
      return res.status(400).json({ message: 'Kommentar darf nicht leer sein' });
    }

    const result = await pool.query(
      `INSERT INTO comments (content, user_id, post_id)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [content, req.user.userId, postId]
    );

    res.status(201).json({
      message: 'Kommentar erstellt',
      comment: result.rows[0]
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Fehler beim Erstellen des Kommentars' });
  }
});

// Kommentare zu einem Post anzeigen (öffentlich)
router.get('/:postId', async (req, res) => {
  try {
    const postId = req.params.postId;
    console.log('GET /api/comments/:postId - postId:', postId);

    const result = await pool.query(
      `SELECT c.id,
              c.content,
              c.created_at,
              u.username AS author
       FROM comments c
       JOIN users u ON c.user_id = u.id
       WHERE c.post_id = $1
       ORDER BY c.created_at ASC`,
      [postId]
    );

    console.log('Kommentare gefunden:', result.rows.length);
    res.json(result.rows);

  } catch (error) {
    console.log('FEHLER beim Laden der Kommentare:', error.message);
    console.error(error);
    res.status(500).json({ message: 'Fehler beim Laden der Kommentare' });
  }
});

module.exports = router;
