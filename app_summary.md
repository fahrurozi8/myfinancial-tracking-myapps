Visi & Tujuan Utama
Sebuah aplikasi Web personal yang dirancang untuk memberikan kendali penuh atas pencatatan, pengalokasian, dan pemantauan arus kas (cash flow) rumah tangga secara mandiri dan privat. Aplikasi ini berfokus pada kemudahan pencatatan setiap kali pendapatan bersih (take home pay) diterima, serta pelacakan pengeluaran harian secara disiplin untuk mencegah kebocoran anggaran.

🚀 Fitur Inti (MVP - Minimum Viable Product)
Manajemen Pemasukan & Pengeluaran Ringkas

Input take home pay bulanan sebagai basis saldo utama.

Pencatatan pengeluaran harian yang dilengkapi dengan tanggal, nominal, kategori, dan catatan tambahan.

Kategorisasi Pengeluaran Multi-Level

Kewajiban & Tagihan Tetap: Cicilan hutang/pay later, uang sekolah anak, utilitas (listrik/air), IPL, internet, dan asuransi.

Kebutuhan Pokok: Nafkah istri/operasional dapur, transportasi, dan kesehatan.

Gaya Hidup: Jajan/makan di luar, rekreasi, langganan digital, dan belanja hobi.

Masa Depan & Kebaikan: Alokasi investasi, tabungan/dana darurat, serta zakat/sedekah.

Multi-Wallet (Sumber Dana)

Kemampuan memisahkan kantong dana berdasarkan rekening bank fisik maupun e-wallet (misal: Tunai, BCA, Mandiri, GoPay). Saldo dompet akan otomatis terpotong atau bertambah secara real-time setiap kali ada transaksi.

Dashboard & Budget Alert

Visualisasi ringkas mengenai total sisa saldo berjalan dan ke mana saja uang dialokasikan bulan ini.

Fitur pembatasan (budgeting) per kategori yang akan memberikan peringatan warna (merah) jika pengeluaran pada pos tertentu sudah melewati batas yang ditentukan.

💻 Fondasi Arsitektur Data
Aplikasi ini dirancang menggunakan basis data relasional (seperti PostgreSQL/MySQL) dengan struktur yang kokoh untuk menjaga integritas data keuangan:

users: Mengelola akun dan otentikasi.

wallets: Mengelola saldo berjalan dari berbagai sumber dana.

categories: Struktur klasifikasi pos keuangan yang dinamis (mendukung sub-kategori).

transactions: Jurnal utama yang mencatat arus keluar-masuk uang secara presisi menggunakan tipe data DECIMAL untuk menghindari selisih pembulatan.

budgets: Menyimpan batas maksimal pengeluaran bulanan per kategori.