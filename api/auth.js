import crypto from 'crypto';
import { getPool } from './_db.js';

const hashSandi = (text) => crypto.createHash('sha256').update(text).digest('hex');

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method tidak diizinkan' });
  }

  const pool = getPool();
  const { action, nama, email, password, password_lama, password_baru, no_hp, nama_perusahaan, alamat } = req.body;

  try {
    // --- LOGIN ---
    if (action === 'login') {
      const [rows] = await pool.query('SELECT * FROM users WHERE email = ? LIMIT 1', [email]);
      if (rows.length === 0) {
        return res.status(401).json({ error: 'Email tidak ditemukan' });
      }

      const user = rows[0];
      const cocok = user.password === password || user.password === hashSandi(password);
      if (!cocok) {
        return res.status(401).json({ error: 'Kata sandi salah' });
      }

      const [pelangganRows] = await pool.query('SELECT * FROM pelanggan WHERE user_id = ? LIMIT 1', [user.id]);

      return res.status(200).json({
        message: 'Login berhasil',
        user: {
          id: user.id,
          nama: user.nama,
          email: user.email,
          role: user.role,
          no_hp: user.no_hp,
          pelanggan: pelangganRows[0] || null,
        },
      });
    }

    // --- REGISTER PEMBELI ---
    if (action === 'register') {
      const [cek] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
      if (cek.length > 0) {
        return res.status(400).json({ error: 'Email sudah terdaftar' });
      }

      const [resUser] = await pool.query(
        `INSERT INTO users (nama, email, password, role, no_hp) VALUES (?, ?, ?, 'pembeli', ?)`,
        [nama, email, hashSandi(password), no_hp || '']
      );
      const userId = resUser.insertId;

      await pool.query(
        `INSERT INTO pelanggan (user_id, nama_perusahaan, nama_pic, no_hp, alamat) VALUES (?, ?, ?, ?, ?)`,
        [userId, nama_perusahaan || nama, nama, no_hp || '-', alamat || '-']
      );

      return res.status(201).json({ message: 'Registrasi berhasil, silakan login', userId });
    }

    // --- UBAH SANDI ---
    if (action === 'change-password') {
      const [rows] = await pool.query('SELECT * FROM users WHERE email = ? LIMIT 1', [email]);
      if (rows.length === 0) {
        return res.status(404).json({ error: 'Akun tidak ditemukan' });
      }

      const user = rows[0];
      const cocok = user.password === password_lama || user.password === hashSandi(password_lama);
      if (!cocok) {
        return res.status(400).json({ error: 'Kata sandi lama tidak sesuai' });
      }

      await pool.query('UPDATE users SET password = ? WHERE id = ?', [hashSandi(password_baru), user.id]);
      return res.status(200).json({ message: 'Kata sandi berhasil diperbarui' });
    }

    return res.status(400).json({ error: 'Action tidak valid' });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}