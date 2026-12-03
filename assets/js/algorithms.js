/**
 * Modul Logika, Algoritma & Validasi KasirQ
 * Menerapkan: Fungsi (function), Percabangan (if/else), Perulangan (for/while), dan Validasi Data.
 */

// 1. Fungsi Format Rupiah
function formatRupiah(nominal) {
    return "Rp" + Number(nominal || 0).toLocaleString("id-ID");
}

// 2. Fungsi Inisial Nama (Contoh: "Budi Santoso" -> "BS")
function getInisialNama(namaLengkap) {
    if (!namaLengkap) return "KS";
    const bagian = namaLengkap.trim().split(" ");
    if (bagian.length === 1) {
        return bagian[0].substring(0, 2).toUpperCase();
    }
    return (bagian[0][0] + bagian[1][0]).toUpperCase();
}

// 3. Fungsi Generate Nomor Order Berurut (#0012, dst)
function generateNomorOrder(daftarTransaksi) {
    const nomorBerikutnya = daftarTransaksi.length + 12;
    return "#" + String(nomorBerikutnya).padStart(4, "0");
}

// 4. Algoritma Filter Produk (Perulangan for + Percabangan if/else)
function filterProduk(daftarProduk, idKategori, kataKunci) {
    const hasil = [];
    const keyword = (kataKunci || "").toLowerCase().trim();

    for (let i = 0; i < daftarProduk.length; i++) {
        const item = daftarProduk[i];
        const cocokKategori = (idKategori === "all") || (Number(item.id_kategori) === Number(idKategori));
        const cocokKeyword = item.nama_produk.toLowerCase().includes(keyword) ||
                             item.sku.toLowerCase().includes(keyword);

        if (cocokKategori && cocokKeyword) {
            hasil.push(item);
        }
    }
    return hasil;
}

// 5. Algoritma Penentuan Status Stok Berdasarkan Kolom Database (stok & batas_menipis)
function evaluasiStatusStok(stok, batasMenipis) {
    if (stok <= 0) {
        return { label: "Habis", badgeClass: "bg-danger-subtle text-danger", barColor: "#E12525" };
    } else if (stok <= batasMenipis) {
        return { label: "Menipis", badgeClass: "bg-warning-subtle text-warning-emphasis", barColor: "#F59E0B" };
    } else {
        return { label: "Aman", badgeClass: "bg-success-subtle text-success", barColor: "#10B981" };
    }
}

// 6. Algoritma Perhitungan Keranjang, Diskon Member & PPN 11%
function hitungKalkulasiPOS(keranjang, pelangganAktif, voucherNominal = 0) {
    let subtotal = 0;

    // Perulangan for untuk menjumlahkan setiap item
    for (let i = 0; i < keranjang.length; i++) {
        keranjang[i].subtotal_item = keranjang[i].qty * keranjang[i].harga_satuan;
        subtotal += keranjang[i].subtotal_item;
    }

    // Percabangan diskon berdasarkan level_member
    let diskonMember = 0;
    if (pelangganAktif && pelangganAktif.level_member === "Gold") {
        diskonMember = Math.round(subtotal * 0.10); // 10% untuk Gold
    } else if (pelangganAktif && pelangganAktif.level_member === "Silver") {
        diskonMember = Math.round(subtotal * 0.05); // 5% untuk Silver
    }

    const totalDiskon = diskonMember + Number(voucherNominal || 0);
    const setelahDiskon = Math.max(0, subtotal - totalDiskon);
    const pajakPpn = Math.round(setelahDiskon * 0.11); // PPN 11%
    const totalBayar = setelahDiskon + pajakPpn;

    return {
        subtotal: subtotal,
        diskon: totalDiskon,
        pajak_ppn: pajakPpn,
        total_bayar: totalBayar
    };
}

// 7. Proses Validasi Data Transaksi Sebelum Dikirim ke Backend
function validasiDataTransaksi(formInput, keranjang, ringkasan) {
    // Validasi 1: Keranjang tidak boleh kosong
    if (!keranjang || keranjang.length === 0) {
        return { valid: false, pesan: "Keranjang pesanan masih kosong. Pilih menu terlebih dahulu." };
    }

    // Validasi 2: Nomor meja wajib diisi jika Dine In
    if (formInput.tipe_pesanan === "Dine In" && (!formInput.nomor_meja || formInput.nomor_meja.trim() === "")) {
        return { valid: false, pesan: "Nomor meja wajib diisi untuk pesanan Dine In." };
    }

    // Validasi 3: Cek ketersediaan stok tiap item menggunakan perulangan while
    let idx = 0;
    while (idx < keranjang.length) {
        const item = keranjang[idx];
        if (item.qty <= 0) {
            return { valid: false, pesan: `Jumlah item "${item.nama_produk}" tidak valid.` };
        }
        if (item.qty > item.stok_tersedia) {
            return { valid: false, pesan: `Stok "${item.nama_produk}" tidak mencukupi (Tersisa: ${item.stok_tersedia}).` };
        }
        idx++;
    }

    // Validasi 4: Pembayaran sesuai metode
    if (formInput.metode_pembayaran === "Tunai") {
        if (isNaN(formInput.uang_diterima) || formInput.uang_diterima < ringkasan.total_bayar) {
            return { valid: false, pesan: "Nominal uang tunai yang diterima kurang dari Total Bayar." };
        }
    } else if (formInput.metode_pembayaran === "Kartu") {
        if (!/^\d{4}$/.test(formInput.kartu_4_digit)) {
            return { valid: false, pesan: "Masukkan tepat 4 digit terakhir nomor kartu." };
        }
    }

    return { valid: true, pesan: "" };
}

// 8. Algoritma Agregasi Statistik Riwayat & Inventaris Stok (Perulangan for)
function hitungStatistikStok(daftarProduk) {
    let totalProduk = daftarProduk.length;
    let stokMenipis = 0;
    let stokHabis = 0;
    let nilaiStok = 0;

    for (let i = 0; i < daftarProduk.length; i++) {
        const p = daftarProduk[i];
        nilaiStok += (p.stok * p.harga_modal);

        if (p.stok === 0) {
            stokHabis++;
        } else if (p.stok <= p.batas_menipis) {
            stokMenipis++;
        }
    }

    return { totalProduk, stokMenipis, stokHabis, nilaiStok };
}
