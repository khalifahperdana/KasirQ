const API_BASE_URL = "http://localhost/backend";

// Data default sesuai dump SQL database kasir_cihuy (fallback jika server backend belum dijalankan)
const MOCK_DATABASE = {
    pengguna: [
        {
            id_pengguna: 1,
            id_kasir: "KSR-001",
            nama_lengkap: "Budi Santoso",
            outlet: "Outlet Sudirman",
            shift: "Shift Pagi",
            role: "kasir",
            password: "123456",
            pin: "123456"
        }
    ],
    kategori: [
        { id_kategori: 1, nama_kategori: "Kopi" },
        { id_kategori: 2, nama_kategori: "Non-Kopi" },
        { id_kategori: 3, nama_kategori: "Makanan Berat" },
        { id_kategori: 4, nama_kategori: "Dessert" },
        { id_kategori: 5, nama_kategori: "Snack" }
    ],
    produk: [
        { id_produk: 1, id_kategori: 1, sku: "KS-001", nama_produk: "Kopi Susu Gula Aren", harga_modal: 16000, harga_jual: 28000, stok: 24, stok_maks: 50, batas_menipis: 10 },
        { id_produk: 2, id_kategori: 2, sku: "ML-004", nama_produk: "Matcha Latte", harga_modal: 20000, harga_jual: 34000, stok: 9, stok_maks: 30, batas_menipis: 10 },
        { id_produk: 3, id_kategori: 3, sku: "NG-007", nama_produk: "Nasi Goreng Special", harga_modal: 20000, harga_jual: 35000, stok: 15, stok_maks: 30, batas_menipis: 8 },
        { id_produk: 4, id_kategori: 4, sku: "CC-010", nama_produk: "Cheesecake", harga_modal: 22000, harga_jual: 38000, stok: 6, stok_maks: 20, batas_menipis: 8 },
        { id_produk: 5, id_kategori: 5, sku: "KG-012", nama_produk: "Kentang Goreng", harga_modal: 10000, harga_jual: 18000, stok: 30, stok_maks: 50, batas_menipis: 10 },
        { id_produk: 6, id_kategori: 1, sku: "AM-002", nama_produk: "Americano", harga_modal: 11000, harga_jual: 22000, stok: 18, stok_maks: 40, batas_menipis: 10 },
        { id_produk: 7, id_kategori: 3, sku: "MA-008", nama_produk: "Mie Ayam Bakso", harga_modal: 18000, harga_jual: 30000, stok: 0, stok_maks: 25, batas_menipis: 8 }
    ],
    pelanggan: [
        { id_pelanggan: 1, nama_pelanggan: "Pelanggan Umum", no_hp: "-", email: "-", level_member: "Reguler", poin: 0, total_transaksi: 0, total_belanja: 0, terakhir_transaksi: null },
        { id_pelanggan: 2, nama_pelanggan: "Rina Wulandari", no_hp: "081234567890", email: "rina.w@email.com", level_member: "Gold", poin: 1240, total_transaksi: 24, total_belanja: 3420000, terakhir_transaksi: "Hari ini" },
        { id_pelanggan: 3, nama_pelanggan: "Agus Pratama", no_hp: "085711223344", email: "agus.p@email.com", level_member: "Silver", poin: 540, total_transaksi: 15, total_belanja: 2180000, terakhir_transaksi: "Hari ini" }
    ],
    transaksi: [
        { id_transaksi: 1, no_order: "#0011", waktu: "22:30", id_pelanggan: 2, nama_pelanggan: "Rina Wulandari", tipe_pesanan: "Take Away", metode_pembayaran: "QRIS", total_bayar: 87000, status_transaksi: "Selesai", items: [{ nama_produk: "Kopi Susu Gula Aren", qty: 2, subtotal_item: 56000 }, { nama_produk: "Matcha Latte", qty: 1, subtotal_item: 34000 }] },
        { id_transaksi: 2, no_order: "#0010", waktu: "22:12", id_pelanggan: 1, nama_pelanggan: "Pelanggan Umum", tipe_pesanan: "Dine In", metode_pembayaran: "Tunai", total_bayar: 124500, status_transaksi: "Selesai", items: [{ nama_produk: "Nasi Goreng Special", qty: 2, subtotal_item: 70000 }, { nama_produk: "Cheesecake", qty: 1, subtotal_item: 38000 }] },
        { id_transaksi: 3, no_order: "#0009", waktu: "21:55", id_pelanggan: 3, nama_pelanggan: "Agus Pratama", tipe_pesanan: "Delivery", metode_pembayaran: "Kartu", total_bayar: 215000, status_transaksi: "Selesai", items: [{ nama_produk: "Kopi Susu Gula Aren", qty: 5, subtotal_item: 140000 }] },
        { id_transaksi: 4, no_order: "#0008", waktu: "21:40", id_pelanggan: 1, nama_pelanggan: "Pelanggan Umum", tipe_pesanan: "Dine In", metode_pembayaran: "QRIS", total_bayar: 56000, status_transaksi: "Dibatalkan", items: [{ nama_produk: "Kopi Susu Gula Aren", qty: 2, subtotal_item: 56000 }] }
    ]
};

/**
 * Autentikasi Login Tahap 1 (ID Kasir & Password) via AJAX JSON
 */
async function apiLoginKasir(idKasir, password) {
    try {
        const res = await fetch(`${API_BASE_URL}/auth_login.php`, {
            method: "POST",
            headers: { "Content-Type": "application/json", "Accept": "application/json" },
            body: JSON.stringify({ id_kasir: idKasir, password: password })
        });
        if (!res.ok) throw new Error("Server offline");
        return await res.json();
    } catch (err) {
        // Fallback simulasi menggunakan data tabel pengguna dari SQL
        const user = MOCK_DATABASE.pengguna.find(
            u => u.id_kasir.toLowerCase() === idKasir.toLowerCase() && u.password === password
        );
        if (user) {
            return { status: "success", data: user };
        }
        return { status: "error", message: "ID Kasir atau Password salah. (Coba: KSR-001 / 123456)" };
    }
}

/**
 * Verifikasi PIN 6 Digit via AJAX JSON
 */
async function apiVerifikasiPin(idPengguna, pin) {
    try {
        const res = await fetch(`${API_BASE_URL}/auth_pin.php`, {
            method: "POST",
            headers: { "Content-Type": "application/json", "Accept": "application/json" },
            body: JSON.stringify({ id_pengguna: idPengguna, pin: pin })
        });
        if (!res.ok) throw new Error("Server offline");
        return await res.json();
    } catch (err) {
        const user = MOCK_DATABASE.pengguna.find(u => u.id_pengguna === idPengguna && u.pin === pin);
        if (user) {
            return { status: "success", data: user };
        }
        return { status: "error", message: "PIN 6 digit tidak valid. (Coba: 123456)" };
    }
}

/**
 * Mengambil Seluruh Data Master & Riwayat via AJAX GET (JSON)
 */
async function apiFetchAllData() {
    try {
        const res = await fetch(`${API_BASE_URL}/get_dashboard_data.php`, {
            method: "GET",
            headers: { "Accept": "application/json" }
        });
        if (!res.ok) throw new Error("Server offline");
        return await res.json();
    } catch (err) {
        console.info("Mode Offline/Simulasi: Menggunakan data dari kasir_cihuy.sql");
        return JSON.parse(JSON.stringify(MOCK_DATABASE));
    }
}

/**
 * Mengirim Transaksi Baru ke Backend dalam Format JSON via AJAX POST
 */
async function apiSimpanTransaksi(payloadJSON) {
    try {
        const res = await fetch(`${API_BASE_URL}/simpan_transaksi.php`, {
            method: "POST",
            headers: { "Content-Type": "application/json", "Accept": "application/json" },
            body: JSON.stringify(payloadJSON)
        });
        if (!res.ok) throw new Error("Server offline");
        return await res.json();
    } catch (err) {
        console.log("JSON Payload dikirim ke backend:", JSON.stringify(payloadJSON, null, 2));
        return {
            status: "success",
            message: "Transaksi berhasil disimpan!",
            no_order: payloadJSON.no_order
        };
    }
}

/**
 * Mengirim Mutasi Tambah Stok ke Backend via AJAX POST (JSON)
 */
async function apiMutasiStok(payloadStok) {
    try {
        const res = await fetch(`${API_BASE_URL}/mutasi_stok.php`, {
            method: "POST",
            headers: { "Content-Type": "application/json", "Accept": "application/json" },
            body: JSON.stringify(payloadStok)
        });
        if (!res.ok) throw new Error("Server offline");
        return await res.json();
    } catch (err) {
        return { status: "success", message: "Stok berhasil diperbarui!" };
    }
}

/**
 * Menambah Pelanggan Baru via AJAX POST (JSON)
 */
async function apiTambahPelanggan(payloadPelanggan) {
    try {
        const res = await fetch(`${API_BASE_URL}/tambah_pelanggan.php`, {
            method: "POST",
            headers: { "Content-Type": "application/json", "Accept": "application/json" },
            body: JSON.stringify(payloadPelanggan)
        });
        if (!res.ok) throw new Error("Server offline");
        return await res.json();
    } catch (err) {
        return { status: "success", id_pelanggan: Date.now() };
    }
}
