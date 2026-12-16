# Tugas Praktikum 1 — Teori Graph (EF234304)
## Largest Monotonically Increasing Subsequence (LMIS) dengan Pendekatan Tree

Aplikasi web interaktif tanpa dependency eksternal (**HTML5 + CSS3 + Vanilla JavaScript + SVG**) untuk menyelesaikan permasalahan **Largest Monotonically Increasing Subsequence (LMIS)** menggunakan model **Tree** sebagaimana dijelaskan pada **Pertemuan III (Slide Hal. 3 & Hal. 17)**.

---

## Rekomendasi Bahasa Pemrograman

| Pilihan | Bahasa / Stack | Keunggulan | Kapan Dipilih |
| :--- | :--- | :--- | :--- |
| **1 (Direkomendasikan)** | **HTML5 + CSS3 + Vanilla JS + SVG** | Zero-setup (buka `index.html` langsung tanpa internet/instalasi), visualisasi tree interaktif (pan/zoom, animasi BFS/DFS, tooltip simpul, sorot jalur, ekspor SVG/PNG), sangat kuat untuk **presentasi Minggu ke-7** | Tugas praktikum dengan penilaian kebenaran algoritma + kemudahan pengguna + demo kelas |
| **2 (Alternatif)** | **Python (NetworkX + Matplotlib / Tkinter)** | Sintaks ringkas, cocok bila fokus ke analisis/skrip cepat di terminal atau desktop | Jika dosen/asisten mewajibkan pengumpulan satu file `.py` |
| **3 (Alternatif)** | **C++** | Sangat cepat untuk komputasi CLI berskala besar | Jika fokus utama murni pada benchmark kecepatan CLI tanpa visualisasi |

---

## Fitur Utama (Sesuai Rubrik Penilaian Hal. 17)

1. **Kebenaran Algoritma & Verifikasi Silang**
   - Membangun **LMIS Tree** (Full Tree sesuai Slide Hal. 3 maupun mode Pruned khusus jalur optimal).
   - Mendukung mode **Strictly Increasing (`<`)** dan **Non-Decreasing (`≤`)** serta opsi penggabungan duplikat.
   - Memverifikasi hasil panjang LMIS secara otomatis terhadap **Dynamic Programming (`O(n²)`)** dan **Patience Sorting + Binary Search (`O(n log n)`)**.
   - Pengaman otomatis (`autoPruned`) apabila full tree melebihi batas aman 800 simpul sehingga browser tidak pernah hang pada input menaik panjang.
2. **Properti Teori Graph (Hal. 2–7)**
   - Menghitung jumlah **Vertex (`v`)**, **Edge (`ε`)**, pembuktian **Teorema 2-2 (`ε = v − 1`)**, **Height (`l_max`)**, **Pendant Vertex (`d = 1`)**, **Leaf**, dan **Internal Vertex**.
3. **Kemudahan Pengguna & Fleksibilitas (Untuk Presentasi Minggu ke-7)**
   - Input fleksibel (koma, spasi, titik koma, baris baru), **5 Preset**, **Generator Acak**, dan **Impor `.txt` / `.csv`**.
   - **Klik jalur LMIS** di panel kiri (atau daun optimal di tree) untuk menyorot jalur di kanvas SVG dan di bar indeks array.
   - **Animasi Step-by-Step (BFS / DFS)** lengkap dengan Play/Pause, Prev, Next, dan pengatur kecepatan.
   - **Ekspor SVG, PNG (2x), dan Laporan TXT** + **Dark / Light Mode**.

---

## Cara Menjalankan

### Opsi A — Langsung (Tanpa Instalasi / Tanpa Server)
Klik ganda file:
```
index.html
```
Aplikasi langsung berjalan di browser secara offline.

### Opsi B — Menggunakan Server Lokal
```powershell
cd g:\Data-Pend1X\Code\TEGRAF\tugas-praktikum-1-lmis
python -m http.server 8765
```
Lalu buka `http://127.0.0.1:8765` di browser.

---

## Cara Menjalankan Unit Test (Node.js)

```powershell
cd g:\Data-Pend1X\Code\TEGRAF\tugas-praktikum-1-lmis
node tests/verify.cjs
```

Semua pengujian akan memverifikasi dataset **Slide Hal. 3 (`4, 1, 13, 7, 0, 2, 8, 11, 3`)** (`v = 49`, `ε = 48`, `maxLength = 4`, 4 jalur LMIS eksak), edge cases, auto-pruning, serta invarian tata letak tree tanpa simpul tumpang tindih.
