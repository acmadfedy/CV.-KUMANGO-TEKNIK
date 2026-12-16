import { getPool } from './_db.js';

export default async function handler(req, res) {
  const pool = getPool();

  try {
    // --- AMBIL DAFTAR PESANAN / KONSULTASI ---
    if (req.method === 'GET') {
      const { user_id } = req.query;
      let query = `
        SELECT 
          p.id,
          p.no_order,
          DATE_FORMAT(p.tanggal_order, '%Y-%m-%d') AS tanggal_order,
          p.lokasi_pengerjaan,
          p.keluhan_atau_spek,
          p.status,
          p.total_biaya,
          p.teknisi_id,
          c.user_id,
          c.nama_perusahaan,
          c.nama_pic,
          c.no_hp,
          c.alamat,
          u.nama AS nama_teknisi
        FROM pesanan_proyek p
        JOIN pelanggan c ON p.pelanggan_id = c.id
        LEFT JOIN users u ON p.teknisi_id = u.id
      `;
      const params = [];

      // Jika pembeli yang membuka, tampilkan miliknya saja
      if (user_id) {
        query += ' WHERE c.user_id = ?';
        params.push(user_id);
      }

      query += ' ORDER BY p.created_at DESC';
      const [rows] = await pool.query(query, params);
      return res.status(200).json(rows);
    }

    // --- BUAT PESANAN / PENGAJUAN KONSULTASI BARU ---
    if (req.method === 'POST') {
      const {
        user_id,
        nama_perusahaan,
        nama_pic,
        no_hp,
        alamat,
        layanan_id,
        tanggal_order,
        lokasi_pengerjaan,
        keluhan_atau_spek,
        total_biaya,
      } = req.body;

      let pelangganId;

      if (user_id) {
        const [existing] = await pool.query('SELECT id FROM pelanggan WHERE user_id = ? LIMIT 1', [user_id]);
        if (existing.length > 0) {
          pelangganId = existing[0].id;
        }
      }

      if (!pelangganId) {
        const [resPelanggan] = await pool.query(
          `INSERT INTO pelanggan (user_id, nama_perusahaan, nama_pic, no_hp, alamat) VALUES (?, ?, ?, ?, ?)`,
          [user_id || null, nama_perusahaan || nama_pic, nama_pic, no_hp || '-', alamat || lokasi_pengerjaan]
        );
        pelangganId = resPelanggan.insertId;
      }

      const noOrder = `KMG-${Date.now().toString().slice(-6)}`;
      const tgl = tanggal_order || new Date().toISOString().split('T')[0];
      const biaya = Number(total_biaya) || 0;

      const [resOrder] = await pool.query(
        `INSERT INTO pesanan_proyek 
          (no_order, pelanggan_id, tanggal_order, lokasi_pengerjaan, keluhan_atau_spek, status, total_biaya)
         VALUES (?, ?, ?, ?, ?, 'Penawaran', ?)`,
        [noOrder, pelangganId, tgl, lokasi_pengerjaan, keluhan_atau_spek || '', biaya]
      );

      await pool.query(
        `INSERT INTO detail_pesanan (pesanan_id, layanan_id, uraian_pekerjaan, qty, satuan, harga_satuan, subtotal)
         VALUES (?, ?, ?, 1, 'Paket', ?, ?)`,
        [resOrder.insertId, layanan_id || null, keluhan_atau_spek || 'Pesanan Jasa Teknik', biaya, biaya]
      );

      return res.status(201).json({ message: 'Pesanan berhasil dibuat', no_order: noOrder });
    }

    // --- UPDATE STATUS, JADWAL SURVEY, HARGA PENAWARAN, ATAU TEKNISI ---
    if (req.method === 'PATCH') {
      const { id, status, tanggal_order, total_biaya, teknisi_id } = req.body;
      const updates = [];
      const values = [];

      if (status) {
        updates.push('status = ?');
        values.push(status);
      }
      if (tanggal_order) {
        updates.push('tanggal_order = ?');
        values.push(tanggal_order);
      }
      if (total_biaya !== undefined) {
        updates.push('total_biaya = ?');
        values.push(Number(total_biaya));
      }
      if (teknisi_id !== undefined) {
        updates.push('teknisi_id = ?');
        values.push(teknisi_id || null);
      }

      if (updates.length === 0) {
        return res.status(400).json({ error: 'Tidak ada data yang diubah' });
      }

      values.push(id);
      await pool.query(`UPDATE pesanan_proyek SET ${updates.join(', ')} WHERE id = ?`, values);
      return res.status(200).json({ message: 'Pesanan berhasil diperbarui' });
    }

    // --- HAPUS PESANAN ---
    if (req.method === 'DELETE') {
      const { id } = req.query;
      await pool.query('DELETE FROM pesanan_proyek WHERE id = ?', [id]);
      return res.status(200).json({ message: 'Pesanan dihapus' });
    }

    return res.status(405).json({ error: 'Method tidak diizinkan' });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}