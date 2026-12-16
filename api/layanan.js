import { getPool } from './_db.js';

export default async function handler(req, res) {
  const pool = getPool();

  try {
    // Ambil semua katalog layanan
    if (req.method === 'GET') {
      const [rows] = await pool.query('SELECT * FROM layanan ORDER BY id ASC');
      return res.status(200).json(rows);
    }

    // Tambah layanan baru (Admin)
    if (req.method === 'POST') {
      const { kode_layanan, nama_layanan, kategori, harga_estimasi, deskripsi } = req.body;
      const kode = kode_layanan || `SRV-${Date.now().toString().slice(-4)}`;

      const [result] = await pool.query(
        `INSERT INTO layanan (kode_layanan, nama_layanan, kategori, harga_estimasi, deskripsi)
         VALUES (?, ?, ?, ?, ?)`,
        [kode, nama_layanan, kategori || 'Servis Genset', Number(harga_estimasi) || 0, deskripsi || '']
      );
      return res.status(201).json({ message: 'Layanan ditambahkan', id: result.insertId });
    }

    // Edit layanan (Admin)
    if (req.method === 'PUT') {
      const { id, nama_layanan, kategori, harga_estimasi, deskripsi } = req.body;
      await pool.query(
        `UPDATE layanan SET nama_layanan = ?, kategori = ?, harga_estimasi = ?, deskripsi = ? WHERE id = ?`,
        [nama_layanan, kategori, Number(harga_estimasi) || 0, deskripsi || '', id]
      );
      return res.status(200).json({ message: 'Layanan diperbarui' });
    }

    // Hapus layanan (Admin)
    if (req.method === 'DELETE') {
      const { id } = req.query;
      await pool.query('DELETE FROM layanan WHERE id = ?', [id]);
      return res.status(200).json({ message: 'Layanan dihapus' });
    }

    return res.status(405).json({ error: 'Method tidak diizinkan' });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}