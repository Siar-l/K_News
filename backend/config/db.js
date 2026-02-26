require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
    user: process.env.DB_USER,
    host: process.env.DB_HOST,
    database: process.env.DB_DATABASE,
    password: process.env.DB_PASSWORD,
    Email: process.env.DB_EMAIL,
    port: process.env.DB_PORT,
    client_encoding: 'UTF8'
});

module.exports = pool;