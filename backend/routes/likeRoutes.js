const express = require('express');
const pool = require('../config/db');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

// Like setzen (Post oder Event)
router.post('/', authMiddleware, async (req, res) => {
  try {
    const { target_id, target_type } = req.body;

    if (!target_id || !target_type) {
      return res.status(400).json({ message: 'target_id und target_type erforderlich' });
    }

    if (!['post', 'event'].includes(target_type)) {
      return res.status(400).json({ message: 'Ungültiger target_type' });
    }

    await pool.query(
      `INSERT INTO likes (user_id, target_id, target_type)
       VALUES ($1, $2, $3)
       ON CONFLICT (user_id, target_id, target_type) DO NOTHING`,
      [req.user.userId, target_id, target_type]
    );

    res.json({ message: 'Like gesetzt' });

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Fehler beim Liken' });
  }
});

// Unlike
router.delete('/', authMiddleware, async (req, res) => {
  try {
    const { target_id, target_type } = req.body;

    await pool.query(
      `DELETE FROM likes
       WHERE user_id = $1 AND target_id = $2 AND target_type = $3`,
      [req.user.userId, target_id, target_type]
    );

    res.json({ message: 'Like entfernt' });

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Fehler beim Entfernen des Likes' });
  }
});

module.exports = router;
