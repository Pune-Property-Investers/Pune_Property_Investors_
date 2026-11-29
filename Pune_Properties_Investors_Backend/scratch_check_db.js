import mysql from './node_modules/mysql2/promise.js';
import dotenv from './node_modules/dotenv/lib/main.js';
dotenv.config({ path: './.env' });

async function check() {
  try {
    console.log('Connecting with config:', {
      host: process.env.MYSQL_HOST,
      port: process.env.MYSQL_PORT,
      user: process.env.MYSQL_USER,
      db: process.env.MYSQL_DATABASE
    });
    const conn = await mysql.createConnection({
      host: process.env.MYSQL_HOST || 'localhost',
      port: Number(process.env.MYSQL_PORT) || 3306,
      user: process.env.MYSQL_USER || 'root',
      password: process.env.MYSQL_PASSWORD || '',
      database: process.env.MYSQL_DATABASE || 'ppi_development'
    });
    console.log('Connected to MySQL successfully!');
    const [tables] = await conn.query('SHOW TABLES');
    console.log('Tables in ppi_development:');
    for (const t of tables) {
      const tableName = Object.values(t)[0];
      const [[res]] = await conn.query(`SELECT COUNT(*) as cnt FROM \`${tableName}\``);
      console.log(` - ${tableName}: ${res.cnt} records`);
    }
    await conn.end();
  } catch (err) {
    console.error('MySQL connection error code:', err.code);
    console.error('MySQL connection error message:', err.message);
    console.error(err);
  }
}
check();
