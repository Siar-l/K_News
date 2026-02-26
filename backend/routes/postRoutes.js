const express = require('express');
const pool = require('../config/db');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

// Alle Posts anzeigen (öffentlich)
router.get('/', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

    const result = await pool.query(
      `SELECT 
          p.id,
          p.content,
          p.image_url,
          p.created_at,
          u.name AS author,
          COUNT(DISTINCT l.id) AS like_count,
          COUNT(DISTINCT c.id) AS comment_count
          COUNT(l.id) AS like_count
       FROM posts p
       JOIN users u ON p.created_by = u.id
       LEFT JOIN likes l 
          ON l.target_id = p.id 
          AND l.target_type = 'post'
       GROUP BY p.id, u.name
       ORDER BY p.created_at DESC
       LIMIT $1 OFFSET $2`,
      [limit, offset]
    );
    

    res.json(result.rows);
  } catch (error) {
    console.error('Fehler beim Laden der Posts:', error);
    res.status(500).json({ message: 'Fehler beim Laden der Posts', error: error.message });
  }
});

// Eigene Posts anzeigen (geschützt)
router.get('/me', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, content, image_url, created_at FROM posts WHERE created_by = $1 ORDER BY created_at DESC',
      [req.user.userId]
    );

    res.json(result.rows);
  } catch (error) {
    console.error('Fehler beim Laden der eigenen Posts:', error);
    res.status(500).json({ message: 'Fehler beim Laden der eigenen Posts', error: error.message });
  }
});

// Post erstellen
router.post('/', authMiddleware, async (req, res) => {
  try {
    const { content, image_url } = req.body;

    if (!content && !image_url) {
      return res.status(400).json({ message: 'Content oder Bild erforderlich' });
    }

    const result = await pool.query(
      'INSERT INTO posts (content, image_url, created_by) VALUES ($1, $2, $3) RETURNING *',
      [content, image_url, req.user.userId]
    );

    res.status(201).json({
      message: 'Post erstellt',
      post: result.rows[0]
    });

  } catch (error) {
    console.error('Fehler beim Erstellen des Posts:', error);
    res.status(500).json({ message: 'Fehler beim Erstellen des Posts', error: error.message });
  }
});

// Post bearbeiten (nur eigener)
router.put('/:id', authMiddleware, async (req, res) => {
  try {
    const postId = req.params.id;
    const { content, image_url } = req.body;

    // Prüfen ob Post dem User gehört
    const check = await pool.query(
      'SELECT * FROM posts WHERE id = $1 AND created_by = $2',
      [postId, req.user.userId]
    );

    if (check.rows.length === 0) {
      return res.status(403).json({ message: 'Nicht erlaubt oder Post nicht gefunden' });
    }

    const result = await pool.query(
      'UPDATE posts SET content = $1, image_url = $2 WHERE id = $3 RETURNING *',
      [content, image_url, postId]
    );

    res.json({
      message: 'Post aktualisiert',
      post: result.rows[0]
    });

  } catch (error) {
    console.error('Fehler beim Aktualisieren des Posts:', error);
    res.status(500).json({ message: 'Fehler beim Aktualisieren', error: error.message });
  }
});

// Post löschen (nur eigener)
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const postId = req.params.id;

    // Prüfen ob Post dem User gehört
    const check = await pool.query(
      'SELECT * FROM posts WHERE id = $1 AND created_by = $2',
      [postId, req.user.userId]
    );

    if (check.rows.length === 0) {
      return res.status(403).json({ message: 'Nicht erlaubt oder Post nicht gefunden' });
    }

    await pool.query('DELETE FROM posts WHERE id = $1', [postId]);

    res.json({ message: 'Post gelöscht' });

  } catch (error) {
    console.error('Fehler beim Löschen des Posts:', error);
    res.status(500).json({ message: 'Fehler beim Löschen', error: error.message });
  }
});

module.exports = router;
