import { getPool } from './_db.js';

const mapKategori = (cat) => {
  if (cat === 'Engineering') return 'Servis Genset';
  if (cat === 'Mechanical') return 'Perbaikan Mesin';
  if (cat === 'Electrical' || cat === 'Civil') return 'Instalasi & Proyek';
  return 'Pengadaan';
};

const mapStatusOrder = (st) => {
  if (st === 'Selesai') return 'Selesai';
  if (st === 'Dibatalkan' || st === 'Dana Dikembalikan (Refunded)') return 'Batal';
  if (st === 'Dikirim' || st === 'Lunas / Diproses') return 'Dikerjakan';
  return 'Penawaran';
};

const mapStatusConsult = (st) => {
  if (st === 'Selesai') return 'Selesai';
  if (st === 'Ditolak') return 'Batal';
  if (st === 'Jadwal Survei Dikonfirmasi' || st === 'Penyesuaian Jadwal') return 'Dijadwalkan';
  if (st === 'Survei Disetujui / RAB Diterbitkan') return 'Dikerjakan';
  return 'Penawaran';
};

export default async function handler(req, res) {
  const pool = getPool();

  try {
    // Pastikan tabel penyimpanan state utama tersedia di TiDB Cloud
    await pool.query(`
      CREATE TABLE IF NOT EXISTS app_state (
        id INT PRIMARY KEY,
        payload LONGTEXT NOT NULL,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);

    // --- AMBIL DATA DARI TIDB CLOUD SAAT WEB DIBUKA ---
    if (req.method === 'GET') {
      const [rows] = await pool.query('SELECT payload FROM app_state WHERE id = 1 LIMIT 1');
      if (rows.length === 0) {
        return res.status(200).json({ seeded: false });
      }
      return res.status(200).json(JSON.parse(rows[0].payload));
    }

    // --- SIMPAN PERUBAHAN DATA KE TIDB CLOUD ---
    if (req.method === 'POST') {
      const dbState = req.body;
      if (!dbState || typeof dbState !== 'object') {
        return res.status(400).json({ error: 'Payload tidak valid' });
      }

      await pool.query(
        `INSERT INTO app_state (id, payload) VALUES (1, ?)
         ON DUPLICATE KEY UPDATE payload = VALUES(payload)`,
        [JSON.stringify(dbState)]
      );

      // Sinkronkan juga ke 5 tabel relasional (users, pelanggan, layanan, pesanan_proyek)
      try {
        await pool.query("ALTER TABLE users MODIFY COLUMN role VARCHAR(30) DEFAULT 'pembeli'");
      } catch { /* abaikan jika sudah diubah */ }

      try {
        // 1. Sync Users & Teknisi
        if (Array.isArray(dbState.users)) {
          for (const u of dbState.users) {
            await pool.query(
              `INSERT INTO users (nama, email, password, role, no_hp)
               VALUES (?, ?, ?, 'pembeli', ?)
               ON DUPLICATE KEY UPDATE nama = VALUES(nama), password = VALUES(password), no_hp = VALUES(no_hp)`,
              [u.name, u.email, u.password, u.phone || '']
            );
          }
        }

        // 2. Sync Produk ke Tabel Layanan
        if (Array.isArray(dbState.products)) {
          for (const p of dbState.products) {
            await pool.query(
              `INSERT INTO layanan (kode_layanan, nama_layanan, kategori, harga_estimasi, deskripsi)
               VALUES (?, ?, ?, ?, ?)
               ON DUPLICATE KEY UPDATE nama_layanan = VALUES(nama_layanan), harga_estimasi = VALUES(harga_estimasi), deskripsi = VALUES(deskripsi)`,
              [p.sku, p.name, mapKategori(p.category), Number(p.price) || 0, p.description || '']
            );
          }
        }

        // 3. Sync Pesanan Barang & Pengajuan Jasa ke Pelanggan & Pesanan Proyek
        const syncTransaksi = async (noOrder, namaPic, noHp, alamat, tgl, lokasi, spek, status, total) => {
          const [existOrder] = await pool.query('SELECT id FROM pesanan_proyek WHERE no_order = ? LIMIT 1', [noOrder]);
          if (existOrder.length > 0) {
            await pool.query('UPDATE pesanan_proyek SET status = ?, total_biaya = ? WHERE no_order = ?', [status, total, noOrder]);
            return;
          }

          const [resPel] = await pool.query(
            `INSERT INTO pelanggan (nama_perusahaan, nama_pic, no_hp, alamat) VALUES (?, ?, ?, ?)`,
            [namaPic, namaPic, noHp || '-', alamat || '-']
          );

          await pool.query(
            `INSERT INTO pesanan_proyek (no_order, pelanggan_id, tanggal_order, lokasi_pengerjaan, keluhan_atau_spek, status, total_biaya)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [noOrder, resPel.insertId, tgl, lokasi || '-', spek || '-', status, total]
          );
        };

        if (Array.isArray(dbState.orders)) {
          for (const o of dbState.orders) {
            const tgl = (o.createdAt || new Date().toISOString()).slice(0, 10);
            const ringkasan = Array.isArray(o.items) ? o.items.map((i) => `${i.name} (${i.qty}x)`).join(', ') : 'Order Barang';
            await syncTransaksi(o.invoice, o.recipient, o.phone, o.address, tgl, o.address, ringkasan, mapStatusOrder(o.status), Number(o.total) || 0);
          }
        }

        if (Array.isArray(dbState.consultations)) {
          for (const c of dbState.consultations) {
            const pemohon = (dbState.users || []).find((u) => u.id === c.userId);
            const tgl = (c.surveyDate || c.createdAt || new Date().toISOString()).slice(0, 10);
            await syncTransaksi(
              c.code,
              pemohon?.name || 'Klien Jasa',
              pemohon?.phone || '-',
              c.location,
              tgl,
              c.location,
              `[${c.category}] ${c.spec}`,
              mapStatusConsult(c.status),
              0
            );
          }
        }
      } catch {
        // Data utama sudah aman tersimpan di app_state
      }

      return res.status(200).json({ ok: true });
    }

    return res.status(405).json({ error: 'Method tidak diizinkan' });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}