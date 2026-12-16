# Tugas Praktikum 1 - Teori Graph (EF234304)

Implementasi web sederhana untuk mencari Largest Monotonically Increasing Subsequence (LMIS) menggunakan pendekatan Tree, sesuai materi Pertemuan 3 mata kuliah Teori Graph (EF234304).

Aplikasi ini dibuat dengan HTML, CSS, dan JavaScript murni tanpa library eksternal, jadi bisa langsung dibuka di browser tanpa perlu proses build atau install apa pun.

## Cara Kerja Singkat

Dari urutan bilangan yang dimasukkan, program membentuk sebuah tree yang dimulai dari simpul akar (root). Setiap angka di dalam urutan bisa menjadi anak dari simpul sebelumnya selama posisinya berada di indeks yang lebih besar dan memenuhi syarat kenaikan: lebih besar (`<`) untuk mode Strictly Increasing, atau lebih besar sama dengan (`<=`) untuk mode Non-Decreasing.

Panjang LMIS didapat dari kedalaman maksimum tree tersebut, sedangkan seluruh jalur dari root ke simpul terdalam adalah kombinasi subsekuens terpanjangnya. Supaya hasilnya pasti benar, panjang LMIS dari tree juga dicocokkan otomatis dengan dua metode pembanding, yaitu Dynamic Programming (`O(n^2)`) dan Patience Sorting dengan binary search (`O(n log n)`).

Karena jumlah simpul pada full tree bisa membengkak cepat kalau inputnya panjang dan cenderung menaik, ada batas aman 800 simpul. Jika melebihi batas itu, tampilan otomatis beralih ke mode pruned (hanya menampilkan cabang yang menghasilkan LMIS) agar browser tidak hang.

## Fitur di Aplikasi

- **Input fleksibel**: bisa ketik angka dipisah koma, spasi, titik koma, atau baris baru (mendukung bilangan negatif dan desimal), impor dari file `.txt` atau `.csv`, pakai generator acak, atau pilih dari 5 contoh preset termasuk data di slide halaman 3 (`4, 1, 13, 7, 0, 2, 8, 11, 3`).
- **Pengaturan tree & algoritma**: pilih aturan Strictly Increasing (`<`) atau Non-Decreasing (`<=`), ganti tampilan Full Tree atau Pruned Tree, serta opsi menggabungkan jalur LMIS yang nilainya sama.
- **Visualisasi interaktif**: tree digambar dengan SVG sehingga bisa di-zoom dan digeser (pan). Jalur LMIS bisa diklik dari daftar atau dari simpul daunnya untuk menyorot jalur di tree sekaligus menandai elemennya di bar urutan.
- **Animasi penelusuran**: tersedia animasi langkah demi langkah untuk BFS dan DFS lengkap dengan kontrol Play/Pause, Prev, Next, dan kecepatan.
- **Info properti graf**: menampilkan jumlah vertex (`v`), edge (`e`), pengecekan Teorema 2-2 (`e = v - 1`), tinggi tree, pendant vertex, leaf, dan internal vertex.
- **Ekspor & tema**: hasil gambar bisa diunduh dalam format SVG atau PNG (2x), ringkasan analisis bisa diekspor ke TXT, dan tersedia mode terang/gelap.

## Struktur File

- `index.html` - halaman utama dan struktur tampilan aplikasi.
- `css/styles.css` - styling layout serta tema terang dan gelap.
- `js/lmisAlgorithms.js` - parsing input, pembuatan LMIS Tree, perhitungan DP, Patience Sorting, dan properti graf.
- `js/treeLayout.js` - perhitungan koordinat tiap simpul tree supaya rapi dan tidak tumpang tindih.
- `js/treeRenderer.js` - rendering SVG, interaksi pan/zoom, sorotan jalur, dan fungsi ekspor.
- `js/app.js` - logika antarmuka, event handler, preset, dan animasi BFS/DFS.
- `tests/verify.cjs` - skrip pengujian otomatis menggunakan Node.js.

## Cara Menjalankan

Cara paling praktis, cukup klik dua kali file `index.html` untuk membukanya langsung di browser.

Kalau ingin dijalankan lewat server lokal, masuk ke folder `Praktikum-1_TG-02` lalu jalankan:

```bash
python3 -m http.server 8765
```

Setelah itu buka `http://127.0.0.1:8765` di browser.

## Menjalankan Pengujian

Untuk memastikan perhitungan dan tata letak tree berjalan sesuai harapan, jalankan skrip tes dengan Node.js dari dalam folder `Praktikum-1_TG-02`:

```bash
node tests/verify.cjs
```

Tes ini mengecek data contoh dari slide halaman 3 (`4, 1, 13, 7, 0, 2, 8, 11, 3` dengan hasil 49 vertex, 48 edge, panjang LMIS 4, dan 4 jalur optimal), kasus input kosong dan satu elemen, urutan menurun, nilai duplikat, angka negatif/desimal, mekanisme auto-pruning pada input menaik panjang, parsing input, serta memastikan tidak ada simpul yang bertumpuk pada layout.
