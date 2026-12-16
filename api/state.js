import { getPool } from './_db.js';

const mapKategoriLayanan = (cat) => {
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

export default async function handler(req, res) {
  const pool = getPool();

  try {
    // --- AMBIL DATA SAAT WEBSITE DIBUKA ---
    if (req.method === 'GET') {
      const [rows] = await pool.query('SELECT raw_state FROM profil_perusahaan WHERE id = 1 LIMIT 1');
      if (rows.length === 0 || !rows[0].raw_state) {
        return res.status(200).json({ seeded: false });
      }
      return res.status(200).json(JSON.parse(rows[0].raw_state));
    }

    // --- SIMPAN & SINKRONKAN KE 12 TABEL TIDB CLOUD ---
    if (req.method === 'POST') {
      const dbState = req.body;
      if (!dbState || typeof dbState !== 'object') {
        return res.status(400).json({ error: 'Payload tidak valid' });
      }

      // 1. Update tabel profil_perusahaan
      const c = dbState.company || {};
      await pool.query(
        `INSERT INTO profil_perusahaan (id, nama_perusahaan, sejarah, visi, misi, alamat, telepon, whatsapp, email, website, direktur, tahun_berdiri, raw_state)
         VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           nama_perusahaan = VALUES(nama_perusahaan),
           sejarah = VALUES(sejarah),
           visi = VALUES(visi),
           misi = VALUES(misi),
           alamat = VALUES(alamat),
           telepon = VALUES(telepon),
           whatsapp = VALUES(whatsapp),
           email = VALUES(email),
           website = VALUES(website),
           direktur = VALUES(direktur),
           tahun_berdiri = VALUES(tahun_berdiri),
           raw_state = VALUES(raw_state)`,
        [
          c.name || 'CV. Kumango Teknik',
          c.history || '',
          c.vision || '',
          Array.isArray(c.mission) ? c.mission.join('; ') : '',
          c.address || '',
          c.phone || '',
          c.wa || '',
          c.email || '',
          c.web || '',
          c.director || '',
          c.founded || '',
          JSON.stringify(dbState),
        ]
      );

      // 2. Sync tabel users
      try {
        await pool.query("ALTER TABLE users MODIFY COLUMN role VARCHAR(30) DEFAULT 'pembeli'");
      } catch { /* abaikan */ }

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

      // 3. Sync tabel dokumen_legalitas
      if (Array.isArray(c.legal)) {
        for (const doc of c.legal) {
          await pool.query(
            `INSERT INTO dokumen_legalitas (id, nama_dokumen, nomor_keterangan, penerbit, nama_file, file_data)
             VALUES (?, ?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE nama_dokumen = VALUES(nama_dokumen), nomor_keterangan = VALUES(nomor_keterangan), nama_file = VALUES(nama_file), file_data = VALUES(file_data)`,
            [doc.id, doc.name, doc.number, doc.issuer, doc.fileName || null, doc.fileData || null]
          );
        }
      }

      // 4. Sync tabel produk
      if (Array.isArray(dbState.products)) {
        for (const p of dbState.products) {
          await pool.query(
            `INSERT INTO produk (sku, nama_produk, kategori, harga, stok, spesifikasi, deskripsi, foto)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE nama_produk = VALUES(nama_produk), kategori = VALUES(kategori), harga = VALUES(harga), stok = VALUES(stok), spesifikasi = VALUES(spesifikasi), deskripsi = VALUES(deskripsi), foto = VALUES(foto)`,
            [p.sku, p.name, p.category, Number(p.price) || 0, Number(p.stock) || 0, p.spec || '', p.description || '', p.photo || null]
          );
        }
      }

      // 5. Sync tabel layanan
      if (Array.isArray(dbState.subServices)) {
        for (let i = 0; i < dbState.subServices.length; i++) {
          const s = dbState.subServices[i];
          const kode = `JASA-${String(i + 1).padStart(3, '0')}`;
          await pool.query(
            `INSERT INTO layanan (kode_layanan, nama_layanan, kategori, harga_estimasi, deskripsi)
             VALUES (?, ?, ?, 0, ?)
             ON DUPLICATE KEY UPDATE nama_layanan = VALUES(nama_layanan), deskripsi = VALUES(deskripsi)`,
            [kode, s.name, mapKategoriLayanan(s.category), `${s.description} (${s.estimate})`]
          );
        }
      }

      // 6. Sync tabel pelanggan, pesanan_proyek, dan detail_pesanan
      if (Array.isArray(dbState.orders)) {
        for (const o of dbState.orders) {
          const [exist] = await pool.query('SELECT id FROM pesanan_proyek WHERE no_order = ? LIMIT 1', [o.invoice]);
          const statusMapped = mapStatusOrder(o.status);
          if (exist.length > 0) {
            await pool.query('UPDATE pesanan_proyek SET status = ?, total_biaya = ? WHERE no_order = ?', [statusMapped, Number(o.total) || 0, o.invoice]);
          } else {
            const [resPel] = await pool.query(
              'INSERT INTO pelanggan (nama_perusahaan, nama_pic, no_hp, alamat) VALUES (?, ?, ?, ?)',
              [o.recipient, o.recipient, o.phone || '-', o.address || '-']
            );
            const tgl = (o.createdAt || new Date().toISOString()).slice(0, 10);
            const [resOrd] = await pool.query(
              `INSERT INTO pesanan_proyek (no_order, pelanggan_id, tanggal_order, lokasi_pengerjaan, keluhan_atau_spek, status, total_biaya)
               VALUES (?, ?, ?, ?, ?, ?, ?)`,
              [o.invoice, resPel.insertId, tgl, o.address || '-', `Order Barang (${o.channel})`, statusMapped, Number(o.total) || 0]
            );
            if (Array.isArray(o.items)) {
              for (const it of o.items) {
                await pool.query(
                  `INSERT INTO detail_pesanan (pesanan_id, uraian_pekerjaan, qty, satuan, harga_satuan, subtotal)
                   VALUES (?, ?, ?, 'Unit', ?, ?)`,
                  [resOrd.insertId, it.name, it.qty, it.price, it.price * it.qty]
                );
              }
            }
          }
        }
      }

      // 7. Sync tabel pengajuan_jasa
      if (Array.isArray(dbState.consultations)) {
        for (const con of dbState.consultations) {
          const pemohon = (dbState.users || []).find((u) => u.id === con.userId);
          await pool.query(
            `INSERT INTO pengajuan_jasa (kode_pengajuan, nama_pemohon, kategori, skala_proyek, spesifikasi, lokasi, tanggal_survei, status, catatan_admin)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE status = VALUES(status), tanggal_survei = VALUES(tanggal_survei), catatan_admin = VALUES(catatan_admin)`,
            [
              con.code,
              pemohon?.name || 'Pelanggan',
              con.category,
              con.scale || '',
              con.spec || '',
              con.location || '',
              con.confirmedDate || con.surveyDate || '',
              con.status,
              con.adminNote || con.rejectReason || '',
            ]
          );
        }
      }

      // 8. Sync tabel notifikasi
      if (Array.isArray(dbState.notices) && dbState.notices.length > 0) {
        await pool.query('DELETE FROM notifikasi');
        for (const n of dbState.notices.slice(0, 50)) {
          await pool.query(
            'INSERT INTO notifikasi (user_ref, pesan, dibaca) VALUES (?, ?, ?)',
            [n.userId, n.text, n.read ? 1 : 0]
          );
        }
      }

      return res.status(200).json({ ok: true });
    }

    return res.status(405).json({ error: 'Method tidak diizinkan' });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}