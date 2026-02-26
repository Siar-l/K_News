require('dotenv').config();
const pool = require('./config/db');

async function checkTables() {
  try {
    const result = await pool.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name;
    `);

    console.log('Tabellen in der Datenbank:');
    result.rows.forEach(row => {
      console.log('  -', row.table_name);
    });

    // Prüfe die Struktur der comments Tabelle
    const commentsStructure = await pool.query(`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns
      WHERE table_name = 'comments'
      ORDER BY ordinal_position;
    `);

    console.log('\nStruktur der comments Tabelle:');
    commentsStructure.rows.forEach(col => {
      console.log(`  - ${col.column_name}: ${col.data_type} (nullable: ${col.is_nullable})`);
    });

  } catch (error) {
    console.error('Fehler:', error.message);
  } finally {
    process.exit(0);
  }
}

checkTables();
