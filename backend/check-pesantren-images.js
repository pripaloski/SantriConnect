const db = require('./src/config/db');

async function main() {
  try {
    const [rows] = await db.getPool().query('SELECT id, nama, foto_utama, foto_galeri FROM pesantren LIMIT 10');
    console.log(JSON.stringify(rows, null, 2));
  } catch (err) {
    console.error(err);
  } finally {
    process.exit();
  }
}

main();
