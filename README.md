# PYSCAL: Pyramid Bid Calculator untuk Trader IDX

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

Kalkulator untuk trader saham IDX yang memasang beberapa bid bertingkat (papan) dengan averaging down. PYSCAL menghitung lot di tiap papan, harga rata-rata, harga jual target, dan untung rugi, dengan memperhitungkan tick size IDX dan fee beli/jual. Repo ini bernama `scalc`, tetapi aplikasi live bernama PYSCAL.

**Coba langsung: https://scal.lotmetrik.my.id**

## Yang bisa dilakukan

- Hitung tiap papan: bid, lot, harga rata-rata, harga jual target, biaya, dan P&L (`src/lib/compute.ts`).
- Target jual ditentukan dalam jumlah tick di atas harga rata-rata, dengan syarat minimum profit persen setelah fee beli dan jual.
- Harga mengikuti tick size (fraksi harga) IDX.
- Mode posisi existing: masukkan rata-rata dan lot yang sudah kamu pegang untuk melihat rata-rata gabungan.
- Tambah dan reset papan, undo dan redo, salin hasil, dan pintasan keyboard yang bisa diatur.
- Riwayat trade yang bisa disimpan dan dipanggil lagi, tersimpan di penyimpanan lokal browser.
- Halaman FAQ (`/faq`), panduan onboarding, dan bisa dipasang sebagai PWA.

## Cara menjalankan di komputer sendiri

Butuh [Bun](https://bun.sh) (ada file `bun.lock`).

```bash
git clone https://github.com/alfindigital/scalc.git
cd scalc
bun install
bun run dev      # server pengembangan, alamat tampil di terminal
bun run build    # build produksi
bun run test     # tes unit (vitest)
bun run lint     # ESLint
```

Dibangun dengan TanStack Start, React, Tailwind CSS, shadcn/ui, dan Vite.

## Catatan privasi

Data kalkulasi dan riwayat tersimpan di browser kamu. Situs live ada di hosting Lovable, yang menambahkan skrip statistik pengunjungnya sendiri.

## Catatan

Alat bantu hitung, bukan saran investasi.

## Lisensi

[MIT](LICENSE)
