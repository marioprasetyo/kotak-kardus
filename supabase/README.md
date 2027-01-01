# LIA — Life in Albums · Simpan cerita Lia

Versi 54 barang memakai dua pilihan di layar awal. Tamu menyimpan kamar dan album di browser pada alamat yang dipakai untuk bermain. Jika data browser dihapus, simpanan itu bisa hilang. Game tidak membuat akun Supabase untuk tamu. Saat masuk dengan Google di akun yang masih kosong, pemain boleh menyalin kamar tamu. Salinan tamu tetap ada. Simpanan Google yang sudah ada diprioritaskan saat membuka game di perangkat baru.

## Menjalankan dari repository

1. Jalankan `npm ci`. Salin `supabase/.env.example` ke `.env.local` di direktori utama dan isi URL Supabase serta publishable key. Mode tamu juga berjalan tanpa kedua nilai itu.
2. Jalankan `npm run dev:story` untuk membuka http://127.0.0.1:5192/. Untuk versi hasil build, jalankan `npm run build:story` lalu `npm run preview:story` di http://127.0.0.1:5193/. Kedua alamat punya penyimpanan tamu terpisah.
3. Sumber versi ini berada di `story/` dan `supabase/client/`. Saat mulai, perintah dev dan build menyalin berkas dasar dari `src/` dan `public/`, lalu memakai perubahan dari `story/`. Jalankan ulang setelah mengedit sumber. Jangan edit hasil di `.story-preview/`. Berkas web ada di `.story-preview/dist/`. Build utama masih menjalankan kamar 32 barang.

## Mengaktifkan Google

- Di [Google Cloud](https://console.cloud.google.com/auth/clients), gunakan klien Web application khusus game. Tambahkan origin game. Untuk uji lokal gunakan `http://127.0.0.1:5192` dan `http://127.0.0.1:5193`. Salin alamat callback dari halaman Google di Supabase ke Authorized redirect URIs.
- Di Supabase, buka Authentication → Sign In / Providers → Google. Isi Client ID dan Client Secret langsung di dashboard lalu aktifkan Google. Jangan menyimpan secret Google, service role atau kunci admin dalam game.
- Di Authentication → URL Configuration, izinkan dua alamat lokal di atas dengan garis miring akhir. Saat rilis, tambahkan alamat HTTPS game yang persis sama dengan tujuan kembali setelah masuk. Untuk akun Google dalam mode pengujian, daftarkan akun penguji.
- [Panduan Google](https://supabase.com/docs/guides/auth/social-sign-in/auth-google) dan [tujuan kembali setelah masuk](https://supabase.com/docs/guides/auth/redirect-urls).

## Data dan pengujian

Migrasi 20261230171549 dan 20261230171653 sudah diterapkan pada kotakkardus. Terapkan berurutan hanya pada proyek kosong. Bab 1 tersedia, bab 2–30 terkunci. Fungsi save_lia_room memeriksa sesi Google, kepemilikan, bab, bentuk dasar kamar, dan nomor revisi. Rekor pribadi dihitung oleh game. Server menyimpan tiga revisi kamar sebelumnya dan satu referensi foto per bab. Foto JPEG bersifat privat dan dibatasi 1 MiB.

Perubahan menunggu 6,5 detik setelah kamar stabil. Game mencoba lebih cepat saat selesai, menyimpan foto, atau tab tersembunyi. Jika sambungan putus, data yang belum terkirim tetap ada di browser. Tunggu Saved online sebelum pindah perangkat. Bila ada dua versi, kembali ke menu dan gunakan Check cloud save untuk memilih. Jika pemain mengimpor bab yang sedang diulang, foto lama tetap lokal sampai bab selesai lagi. Hindari menghapus data browser ketika ada simpanan yang masih menunggu.

- `npm test` menguji pembagian simpanan, konflik, dan aturan dasar permainan.
- `bash supabase/tests/postgres.sh` menguji dua pemilik, peran tamu, dan sesi non-Google di PostgreSQL sementara dengan Docker.
- Setelah build, jalankan `node story/checks/assets.mjs`. Untuk mengukur waktu tampilan dengan 54 barang, jalankan `node story/checks/measure54.mjs` sendiri saat preview aktif di port 5193. Dengan server lokal aktif, jalankan `node story/checks/guest.mjs`, `node story/checks/journey.mjs` dan `node supabase/tests/browser.mjs`. Gunakan `node story/checks/endbook.mjs` dengan server dev. Tes akun memakai simulasi respons Supabase di Chrome. Gunakan konfigurasi URL dan publishable key untuk tes itu.
- Untuk uji nyata setelah Google aktif, salin kamar tamu, tunggu Saved online, buka dari profil browser kedua, dan pastikan kamar dan album sama. Keluar, lalu periksa dengan akun lain bahwa foto dan kamar pertama tidak muncul.
