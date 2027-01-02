# JANA OPR — Penjana One Page Report

Aplikasi web untuk menyediakan **Laporan Satu Muka Surat (OPR)** program/aktiviti PPD dan
mencetaknya terus sebagai satu muka surat A4. Kandungan (objektif, implementasi, SWOT,
refleksi, tindakan susulan) boleh dijana dengan AI (Gemini).

## Struktur

| Fail | Fungsi |
|---|---|
| `index.html` | Keseluruhan aplikasi (borang, pratonton A4, cetak, draf, OPR Saya) |
| `config.js` | **Tetapan organisasi** — nama pejabat, pengepala laporan, teks logo lalai |
| `styles.css` | CSS Tailwind yang telah dibina (jangan sunting terus) |
| `api/generate.js` | Fungsi serverless Vercel yang memanggil Gemini |
| `tests/` | Ujian untuk `api/generate.js` |

## Guna untuk PPD / sekolah lain

Sunting `config.js` sahaja (nama pejabat, baris pengepala, teks logo), kemudian deploy.

## Deploy ke Vercel

1. Import repositori ini ke Vercel (tiada langkah build diperlukan).
2. Tetapkan Environment Variables:

| Pemboleh ubah | Wajib | Keterangan |
|---|---|---|
| `GEMINI_API_KEY` | Ya | Kunci API Gemini |
| `GEMINI_MODEL` | Tidak | Model utama (lalai: `gemini-3.6-flash`) |
| `HAD_HARIAN` | Tidak | Bilangan janaan AI sehari bagi semua pengguna (lalai: `300`) |
| `HAD_HARIAN_IP` | Tidak | Bilangan janaan AI sehari bagi setiap rangkaian (lalai: `60`) |
| `GEMINI_FALLBACKS` | Tidak | Model sandaran, dipisah koma |
| `ALLOWED_ORIGIN` | Tidak | Domain tambahan yang boleh memanggil API, dipisah koma. Domain app sendiri sentiasa dibenarkan. |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Tidak | Had kadar dikongsi antara semua instans (atau `KV_REST_API_URL` / `KV_REST_API_TOKEN` daripada Vercel KV). Tanpa ini, had kadar hanya dalam memori. |

API menerima maksimum 8 permintaan seminit bagi setiap IP, dan menolak permintaan yang bukan
dari halaman app (tiada header `Origin` atau domain lain).

## Pembangunan

```bash
npm install
npm test            # ujian api/generate.js (Node 18+)
npm run build:css   # WAJIB selepas menambah/menukar kelas Tailwind dalam index.html
```

## Simpanan data

Semua data kekal dalam pelayar pengguna sahaja:
- **Draf semasa** disimpan automatik (teks dalam `localStorage`, gambar dalam IndexedDB).
- **OPR Saya** menyimpan banyak laporan dalam IndexedDB pelayar yang sama.
- Butang **Simpan / Buka** memuat turun dan membuka fail `.opr.json` untuk sandaran atau
  pindah ke peranti lain.

Dalam paparan terbenam Google Sites, storan pelayar mungkin disekat; guna Simpan/Buka atau
butang "Buka Tab Baharu".
