const db = require('./src/config/db')

async function migrateRole() {
  try {
    console.log('🔄 Memulai migrasi database...')
    const pool = db.getPool()
    const conn = await pool.getConnection()
    
    await conn.query(`
      ALTER TABLE users
      MODIFY COLUMN role ENUM('superadmin', 'admin', 'pemilik', 'pendaftar') NOT NULL DEFAULT 'pendaftar';
    `)
    
    conn.release()
    console.log('✅ Migrasi berhasil: Enum role telah diupdate.')
  } catch (err) {
    console.error('❌ Gagal migrasi:', err.message)
  } finally {
    process.exit(0)
  }
}

migrateRole()
