# Tugas Praktikum 2 — The Knight’s Tour (Teori Graph EF234304)

Aplikasi web statis interaktif (HTML/CSS/JavaScript murni tanpa build step) untuk menyelesaikan permasalahan **The Knight’s Tour** pada papan catur **8 × 8** (dan ukuran fleksibel lainnya) dengan mode **Open Tour** maupun **Closed Tour**.

---

## Struktur File

- `index.html` — Antarmuka utama aplikasi (cukup dibuka langsung di browser atau via local HTTP server).
- `styles.css` — Desain tata letak papan, mode *Diagram Slide* (seperti referensi Slide 8), dan mode *Papan Catur Klasik*.
- `solver.js` — Engine algoritma *Knight’s Graph*, Warnsdorff’s Heuristic, backtracking, pruning khusus *Closed Tour*, validator rute, serta pencatat *trace* langkah demi langkah.
- `app.js` — Pengendali interaksi UI, animasi langkah per langkah, mode coba manual, dan fitur ekspor gambar PNG / salin rute JSON.
- `test.js` — Pengujian otomatis menggunakan Node.js untuk memverifikasi seluruh **64/64 posisi awal** pada papan 8×8 (Open & Closed) serta kasus papan 5×5, 6×6, dan 7×7.

---

## Cara Kerja Logika & Algoritma

### 1. Pemodelan ke Teori Graph
Papan ukuran $N \times N$ dimodelkan sebagai **Knight’s Graph** tak berarah $G = (V, E)$:
- **Simpul ($V$)**: setiap kotak pada papan (untuk 8×8, $|V| = 64$).
- **Sisi ($E$)**: menghubungkan dua kotak $(r_1, c_1)$ dan $(r_2, c_2)$ apabila memenuhi lompatan kuda:
  $$(|r_1 - r_2| = 1 \land |c_1 - c_2| = 2) \lor (|r_1 - r_2| = 2 \land |c_1 - c_2| = 1)$$
  Untuk papan 8×8, $|E| = 168$.
- **Open Tour**: mencari **Hamiltonian Path** (lintasan yang mengunjungi seluruh $N^2$ simpul tepat satu kali).
- **Closed Tour**: mencari **Hamiltonian Cycle** (lintasan yang mengunjungi seluruh $N^2$ simpul tepat sekali dan simpul terakhir terhubung kembali ke simpul awal).

### 2. Mengapa Tidak Memakai DFS/Backtracking Polos?
Pencarian *Depth-First Search* (DFS) polos pada graf dengan 64 simpul memiliki percabangan hingga 8 arah per langkah, sehingga dari beberapa titik awal bisa memakan waktu sangat lama karena harus mencoba jutaan cabang buntu.

### 3. Solusi: Warnsdorff’s Rule + Backtracking + Pruning
Pada `solver.js`, pencarian dilakukan dengan langkah berikut:
1. **Heuristik Warnsdorff**: dari posisi saat ini, hitung *onward degree* $d(v)$ setiap kotak tetangga yang belum dikunjungi (banyaknya jalan keluar yang masih tersisa dari kotak tersebut). Urutkan kandidat dari **$d(v)$ paling kecil**. Logikanya: kotak dengan jalan keluar paling sedikit harus segera dikunjungi sebelum menjadi jalan buntu yang terisolasi.
2. **Tie-Breaker (Pemecah Seri)**: jika beberapa kandidat memiliki nilai $d(v)$ yang sama, solver menggunakan prioritas (*edge-first*, *Pohl lookahead*, dan *center-first* sebagai cadangan) agar pencarian tetap cepat.
3. **Pruning Khusus Closed Tour**:
   - Sebelum langkah terakhir, kotak awal harus selalu memiliki minimal 1 tetangga kuda yang belum dikunjungi (agar pada langkah ke-64 kuda masih punya akses kembali ke kotak awal).
   - Kotak dengan $d(v) = 0$ tidak boleh dipilih sebelum langkah terakhir.
4. **Pengecekan Paritas Graf Bipartit**: pada papan ganjil $N \times N$ (mis. 5×5 atau 7×7), *Knight’s Graph* bersifat bipartit dengan selisih jumlah warna 1 kotak. Karena setiap lompatan kuda berpindah warna, **Closed Tour** mustahil terbentuk pada papan ganjil, dan **Open Tour** hanya mungkin dimulai dari kotak mayoritas (`(r + c) % 2 == 0`).
5. **Validator Otomatis**: setiap solusi langsung diperiksa panjang rutenya, keunikan simpul, keabsahan setiap lompatan kuda, dan syarat serangan balik ke kotak awal untuk *Closed Tour*.

---

## Cara Menjalankan

### Membuka Aplikasi Web
- **Cara paling mudah**: klik dua kali file `index.html` untuk membukanya langsung di browser, **atau**
- Jalankan server lokal di folder `praktikum-2-knights-tour`:
  ```bash
  python3 -m http.server 8080
  ```
  Lalu buka `http://localhost:8080`.

### Menjalankan Pengujian Otomatis
```bash
node test.js
```
