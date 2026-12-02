const { Pool } = require('pg');
require('dotenv').config();

console.log('=== ПОДКЛЮЧЕНИЕ К БД ===');
console.log('DB_NAME:', process.env.DB_NAME);
console.log('DB_HOST:', process.env.DB_HOST);
console.log('DB_USER:', process.env.DB_USER);

const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});

pool.on('connect', () => {
  console.log('✅ Подключено к PostgreSQL, база:', process.env.DB_NAME);
});

pool.on('error', (err) => {
  console.error('❌ Ошибка подключения к БД:', err);
});

module.exports = pool;