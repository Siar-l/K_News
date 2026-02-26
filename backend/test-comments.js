require('dotenv').config();
const pool = require('./config/db');

async function testComments() {
  try {
    const postId = 6;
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

    console.log('Erfolg!', result.rows);
  } catch (error) {
    console.error('FEHLER:', error.message);
    console.error('Details:', error);
  } finally {
    process.exit(0);
  }
}

testComments();
