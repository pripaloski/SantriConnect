const fs = require('fs');
const path = require('path');
const db = require('./src/config/db');

const SOURCE_DIR = path.join(__dirname, '../data 100 pesantren');
const UPLOAD_DIR = path.join(__dirname, 'uploads/pesantrenImages');

async function main() {
  try {
    // Ensure upload directory exists
    if (!fs.existsSync(UPLOAD_DIR)) {
      fs.mkdirSync(UPLOAD_DIR, { recursive: true });
    }

    // 1. Read source images
    console.log('Membaca direktori sumber:', SOURCE_DIR);
    const files = fs.readdirSync(SOURCE_DIR).filter(file => {
      const ext = path.extname(file).toLowerCase();
      return ['.png', '.jpg', '.jpeg', '.webp'].includes(ext);
    });

    if (files.length === 0) {
      console.log('Tidak ada file gambar di folder sumber.');
      process.exit(1);
    }

    console.log(`Ditemukan ${files.length} gambar.`);

    // 2. Fetch pesantren from DB
    const [rows] = await db.getPool().query('SELECT id, nama, foto_utama, foto_galeri FROM pesantren');
    console.log(`Ditemukan ${rows.length} record pesantren.`);

    let fileIndex = 0;
    let updatedCount = 0;

    for (const p of rows) {
      let updated = false;
      let newFotoUtama = p.foto_utama;
      let newFotoGaleri = p.foto_galeri;

      try {
        if (typeof newFotoGaleri === 'string') {
          newFotoGaleri = JSON.parse(newFotoGaleri);
        }
      } catch (e) {
        newFotoGaleri = [];
      }
      if (!Array.isArray(newFotoGaleri)) newFotoGaleri = [];

      // Check if foto_utama needs replacement
      if (!newFotoUtama || newFotoUtama.startsWith('http')) {
        const srcFile = files[fileIndex % files.length];
        const destFilename = `offline_${Date.now()}_utama_${p.id}${path.extname(srcFile)}`;
        fs.copyFileSync(path.join(SOURCE_DIR, srcFile), path.join(UPLOAD_DIR, destFilename));
        newFotoUtama = destFilename;
        fileIndex++;
        updated = true;
      }

      // Check if foto_galeri needs replacement (if any of the array elements are online)
      let needsGaleriUpdate = false;
      let updatedGaleriArray = [];
      
      for (const gal of newFotoGaleri) {
        if (gal.startsWith('http')) {
          needsGaleriUpdate = true;
        } else {
          updatedGaleriArray.push(gal); // Keep offline images
        }
      }

      // If it was empty but foto_utama was online, we might as well give it a new gallery. Or if it needed update
      if (needsGaleriUpdate || (newFotoGaleri.length === 0 && updated)) {
        // Let's add 2 random gallery images
        for (let i = 0; i < 2; i++) {
          const srcFile = files[fileIndex % files.length];
          const destFilename = `offline_${Date.now()}_galeri_${p.id}_${i}${path.extname(srcFile)}`;
          fs.copyFileSync(path.join(SOURCE_DIR, srcFile), path.join(UPLOAD_DIR, destFilename));
          updatedGaleriArray.push(destFilename);
          fileIndex++;
        }
        newFotoGaleri = updatedGaleriArray;
        updated = true;
      }

      if (updated) {
        await db.getPool().query(
          'UPDATE pesantren SET foto_utama = ?, foto_galeri = ? WHERE id = ?',
          [newFotoUtama, JSON.stringify(newFotoGaleri), p.id]
        );
        console.log(`Pesantren ID ${p.id} diperbarui.`);
        updatedCount++;
      }
    }

    console.log(`Migrasi Selesai! Total ${updatedCount} pesantren berhasil diperbarui.`);

  } catch (err) {
    console.error('Terjadi kesalahan:', err);
  } finally {
    process.exit();
  }
}

main();
