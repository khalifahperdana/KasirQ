// State Global Aplikasi KasirQ
const appState = {
    user: null,
    kategori: [],
    produk: [],
    pelanggan: [],
    transaksi: [],
    keranjang: [],
    filterPosKategori: "all",
    filterPosSearch: "",
    tipePesanan: "Dine In",
    pelangganTerpilihId: 1,
    filterRiwayatStatus: "Semua",
    filterStokKategori: "all",
    filterPelangganLevel: "Semua",
    pelangganDetailId: 2
};

// Inisialisasi Aplikasi
document.addEventListener("DOMContentLoaded", async () => {
    // Cek sesi login kasir
    const savedUser = sessionStorage.getItem("kasirq_user");
    if (savedUser) {
        appState.user = JSON.parse(savedUser);
    } else {
        // Default fallback jika langsung membuka index.html
        appState.user = {
            id_pengguna: 1,
            id_kasir: "KSR-001",
            nama_lengkap: "Budi Santoso",
            outlet: "Outlet Sudirman",
            shift: "Shift Pagi"
        };
    }

    perbaruiInfoUserHeader();

    // Ambil data dari backend via AJAX JSON
    const dbData = await apiFetchAllData();
    appState.kategori = dbData.kategori || [];
    appState.produk = dbData.produk || [];
    appState.pelanggan = dbData.pelanggan || [];
    appState.transaksi = dbData.transaksi || [];

    // Render seluruh komponen awal
    renderKategoriPills();
    renderSelectPelangganModal();
    renderPosProduk();
    renderPosKeranjang();
    renderRiwayatTransaksi();
    renderManajemenStok();
    renderDataPelanggan();
    pasangSemuaEventListener();
});

function perbaruiInfoUserHeader() {
    const inisial = getInisialNama(appState.user.nama_lengkap);
    document.querySelectorAll(".user-avatar-inisial").forEach(el => el.textContent = inisial);
    document.querySelectorAll(".user-nama-display").forEach(el => el.textContent = appState.user.nama_lengkap);
    document.querySelectorAll(".user-shift-display").forEach(el => el.textContent = `Kasir · ${appState.user.shift}`);
    document.querySelectorAll(".user-outlet-display").forEach(el => el.textContent = appState.user.outlet);
}

// ==========================================
// NAVIGASI ANTAR MODUL (SPA SIDEBAR)
// ==========================================
function gantiModul(namaModul) {
    document.querySelectorAll(".nav-item-kasirq[data-modul]").forEach(btn => {
        btn.classList.toggle("active", btn.dataset.modul === namaModul);
    });

    document.querySelectorAll(".modul-section").forEach(sec => {
        sec.classList.add("d-none");
    });

    const target = document.getElementById(`modul-${namaModul}`);
    if (target) target.classList.remove("d-none");
}

// ==========================================
// MODUL 1: KASIR (POINT OF SALE)
// ==========================================
function getIconKategori(idKategori) {
    if (idKategori === 1) return "bi-cup-hot";
    if (idKategori === 2) return "bi-cup-straw";
    if (idKategori === 3) return "bi-egg-fried";
    if (idKategori === 4) return "bi-cake2";
    return "bi-box-seam";
}

function renderKategoriPills() {
    const containerPos = document.getElementById("pos-kategori-pills");
    const containerStok = document.getElementById("stok-kategori-pills");

    containerPos.innerHTML = `<button class="pill-filter active" data-kat="all">Semua Menu</button>`;
    containerStok.innerHTML = `<button class="pill-filter active" data-kat="all">Semua Produk</button>`;

    for (let i = 0; i < appState.kategori.length; i++) {
        const k = appState.kategori[i];
        containerPos.innerHTML += `<button class="pill-filter" data-kat="${k.id_kategori}">${k.nama_kategori}</button>`;
        containerStok.innerHTML += `<button class="pill-filter" data-kat="${k.id_kategori}">${k.nama_kategori}</button>`;
    }
}

function renderPosProduk() {
    const grid = document.getElementById("pos-produk-grid");
    const listTersaring = filterProduk(appState.produk, appState.filterPosKategori, appState.filterPosSearch);

    if (listTersaring.length === 0) {
        grid.innerHTML = `<div class="col-12 text-center text-muted py-5">Menu tidak ditemukan.</div>`;
        return;
    }

    grid.innerHTML = "";
    for (let i = 0; i < listTersaring.length; i++) {
        const p = listTersaring[i];
        const habis = p.stok <= 0;
        const icon = getIconKategori(p.id_kategori);

        grid.innerHTML += `
            <div class="col-xl-3 col-md-4 col-sm-6">
                <div class="product-card p-3 h-100 ${habis ? 'out-of-stock' : ''}" onclick="tambahItemKeranjang(${p.id_produk})">
                    <div class="product-thumb mb-3 position-relative">
                        <i class="bi ${icon}"></i>
                        ${habis ? '<span class="badge bg-danger position-absolute top-0 end-0 m-2">Habis</span>' : ''}
                    </div>
                    <div class="fw-bold text-dark mb-1">${p.nama_produk}</div>
                    <div class="d-flex justify-content-between align-items-center">
                        <span class="text-kasirq fw-bold">${formatRupiah(p.harga_jual)}</span>
                        <small class="text-muted">Stok: ${p.stok}</small>
                    </div>
                </div>
            </div>
        `;
    }
}

function tambahItemKeranjang(idProduk) {
    const produk = appState.produk.find(p => p.id_produk === idProduk);
    if (!produk || produk.stok <= 0) return;

    const existing = appState.keranjang.find(item => item.id_produk === idProduk);
    if (existing) {
        if (existing.qty < produk.stok) {
            existing.qty++;
        } else {
            alert(`Stok maksimal untuk ${produk.nama_produk} hanya ${produk.stok}.`);
            return;
        }
    } else {
        appState.keranjang.push({
            id_produk: produk.id_produk,
            nama_produk: produk.nama_produk,
            harga_satuan: produk.harga_jual,
            qty: 1,
            stok_tersedia: produk.stok,
            catatan: "",
            subtotal_item: produk.harga_jual
        });
    }
    renderPosKeranjang();
}

function ubahQtyKeranjang(index, delta) {
    const item = appState.keranjang[index];
    const baru = item.qty + delta;
    if (baru <= 0) {
        appState.keranjang.splice(index, 1);
    } else if (baru <= item.stok_tersedia) {
        item.qty = baru;
    }
    renderPosKeranjang();
}

function editCatatanItem(index) {
    const catatanBaru = prompt("Masukkan catatan pesanan (cth: Less sugar, pedas):", appState.keranjang[index].catatan);
    if (catatanBaru !== null) {
        appState.keranjang[index].catatan = catatanBaru.trim();
        renderPosKeranjang();
    }
}

function renderPosKeranjang() {
    const container = document.getElementById("pos-cart-list");
    const noOrder = generateNomorOrder(appState.transaksi);
    const meja = document.getElementById("pos-input-meja").value || "05";

    document.getElementById("pos-order-title").textContent = `Pesanan ${noOrder}`;
    document.getElementById("pos-order-subtitle").textContent = `Meja ${meja} · ${appState.keranjang.length} item`;

    if (appState.keranjang.length === 0) {
        container.innerHTML = `<div class="text-center text-muted py-5 small">Belum ada item dipilih.<br>Klik menu di sebelah kiri untuk menambahkan.</div>`;
    } else {
        container.innerHTML = "";
        for (let i = 0; i < appState.keranjang.length; i++) {
            const item = appState.keranjang[i];
            const subtotal = item.qty * item.harga_satuan;
            container.innerHTML += `
                <div class="d-flex justify-content-between align-items-center py-2 border-bottom">
                    <div class="pe-2">
                        <div class="fw-semibold small text-dark">${item.nama_produk}</div>
                        <div class="text-muted" style="font-size: 0.75rem;">
                            ${item.catatan ? item.catatan : '<a href="#" class="text-decoration-none text-muted" onclick="editCatatanItem(' + i + '); return false;">+ Tambah catatan</a>'}
                        </div>
                    </div>
                    <div class="d-flex align-items-center gap-2">
                        <button class="btn btn-outline-secondary btn-sm py-0 px-2" onclick="ubahQtyKeranjang(${i}, -1)">-</button>
                        <span class="fw-bold small">${item.qty}</span>
                        <button class="btn btn-kasirq btn-sm py-0 px-2" onclick="ubahQtyKeranjang(${i}, 1)">+</button>
                        <span class="fw-bold small text-end" style="min-width: 75px;">${formatRupiah(subtotal)}</span>
                    </div>
                </div>
            `;
        }
    }

    // Update Kalkulasi Biaya
    const pelanggan = appState.pelanggan.find(p => p.id_pelanggan === appState.pelangganTerpilihId);
    const kalkulasi = hitungKalkulasiPOS(appState.keranjang, pelanggan);

    document.getElementById("pos-subtotal").textContent = formatRupiah(kalkulasi.subtotal);
    document.getElementById("pos-diskon").textContent = "-" + formatRupiah(kalkulasi.diskon);
    document.getElementById("pos-ppn").textContent = formatRupiah(kalkulasi.pajak_ppn);
    document.getElementById("pos-total").textContent = formatRupiah(kalkulasi.total_bayar);
    document.getElementById("btn-bayar-label").textContent = `Bayar ${formatRupiah(kalkulasi.total_bayar)}`;
}

function renderSelectPelangganModal() {
    const select = document.getElementById("modal-select-pelanggan");
    select.innerHTML = "";
    for (let i = 0; i < appState.pelanggan.length; i++) {
        const p = appState.pelanggan[i];
        select.innerHTML += `<option value="${p.id_pelanggan}">${p.nama_pelanggan} (${p.level_member})</option>`;
    }
}

// ==========================================
// MODUL 2: RIWAYAT TRANSAKSI
// ==========================================
function renderRiwayatTransaksi() {
    const tbody = document.getElementById("tbody-riwayat");
    const keyword = (document.getElementById("search-riwayat").value || "").toLowerCase();
    tbody.innerHTML = "";

    let totalPenjualan = 0;
    let jumlahSelesai = 0;

    for (let i = 0; i < appState.transaksi.length; i++) {
        const trx = appState.transaksi[i];
        if (trx.status_transaksi === "Selesai") {
            totalPenjualan += trx.total_bayar;
            jumlahSelesai++;
        }

        const cocokStatus = (appState.filterRiwayatStatus === "Semua") || (trx.status_transaksi === appState.filterRiwayatStatus);
        const cocokCari = trx.no_order.toLowerCase().includes(keyword) || trx.nama_pelanggan.toLowerCase().includes(keyword);

        if (cocokStatus && cocokCari) {
            let badgeStatus = `<span class="badge bg-success-subtle text-success rounded-pill px-3">● Selesai</span>`;
            if (trx.status_transaksi === "Dibatalkan") {
                badgeStatus = `<span class="badge bg-danger-subtle text-danger rounded-pill px-3">● Dibatalkan</span>`;
            } else if (trx.status_transaksi === "Ditahan") {
                badgeStatus = `<span class="badge bg-warning-subtle text-warning-emphasis rounded-pill px-3">● Ditahan</span>`;
            }

            tbody.innerHTML += `
                <tr>
                    <td class="fw-bold text-kasirq">${trx.no_order}</td>
                    <td>${trx.waktu}</td>
                    <td>${trx.nama_pelanggan}</td>
                    <td>${trx.tipe_pesanan}</td>
                    <td>${trx.metode_pembayaran}</td>
                    <td class="fw-bold">${formatRupiah(trx.total_bayar)}</td>
                    <td>${badgeStatus}</td>
                    <td><button class="btn btn-link text-kasirq text-decoration-none fw-semibold p-0 small" onclick="lihatDetailTransaksi(${i})">Detail ›</button></td>
                </tr>
            `;
        }
    }

    document.getElementById("stat-riwayat-count").textContent = appState.transaksi.length;
    document.getElementById("stat-riwayat-sales").textContent = formatRupiah(totalPenjualan);
    const avg = jumlahSelesai > 0 ? Math.round(totalPenjualan / jumlahSelesai) : 0;
    document.getElementById("stat-riwayat-avg").textContent = formatRupiah(avg);
}

function lihatDetailTransaksi(index) {
    const trx = appState.transaksi[index];
    let rincian = `Detail Transaksi ${trx.no_order}
Pelanggan: ${trx.nama_pelanggan}
Metode: ${trx.metode_pembayaran}

Item:
`;
    for (let i = 0; i < trx.items.length; i++) {
        rincian += `- ${trx.items[i].nama_produk} (${trx.items[i].qty}x) : ${formatRupiah(trx.items[i].subtotal_item)}
`;
    }
    rincian += `
Total Bayar: ${formatRupiah(trx.total_bayar)}`;
    alert(rincian);
}

// ==========================================
// MODUL 3: MANAJEMEN STOK
// ==========================================
function renderManajemenStok() {
    const stats = hitungStatistikStok(appState.produk);
    document.getElementById("stat-stok-total").textContent = stats.totalProduk;
    document.getElementById("stat-stok-menipis").textContent = stats.stokMenipis;
    document.getElementById("stat-stok-habis").textContent = stats.stokHabis;
    document.getElementById("stat-stok-nilai").textContent = formatRupiah(stats.nilaiStok);

    const tbody = document.getElementById("tbody-stok");
    const keyword = document.getElementById("search-stok").value || "";
    const daftar = filterProduk(appState.produk, appState.filterStokKategori, keyword);

    tbody.innerHTML = "";
    for (let i = 0; i < daftar.length; i++) {
        const p = daftar[i];
        const kat = appState.kategori.find(k => k.id_kategori === p.id_kategori);
        const statusInfo = evaluasiStatusStok(p.stok, p.batas_menipis);
        const persen = Math.min(100, Math.round((p.stok / (p.stok_maks || 50)) * 100));

        tbody.innerHTML += `
            <tr>
                <td>
                    <div class="fw-bold">${p.nama_produk}</div>
                    <small class="text-muted">SKU ${p.sku}</small>
                </td>
                <td>${kat ? kat.nama_kategori : '-'}</td>
                <td class="fw-semibold">${formatRupiah(p.harga_jual)}</td>
                <td style="min-width: 170px;">
                    <div class="d-flex align-items-center gap-2">
                        <div class="progress flex-grow-1" style="height: 6px;">
                            <div class="progress-bar" style="width: ${persen}%; background-color: ${statusInfo.barColor};"></div>
                        </div>
                        <small class="fw-semibold text-muted">${p.stok} / ${p.stok_maks}</small>
                    </div>
                </td>
                <td><span class="badge ${statusInfo.badgeClass} rounded-pill px-3">● ${statusInfo.label}</span></td>
                <td>
                    <button class="btn btn-link text-kasirq text-decoration-none fw-semibold p-0 small" onclick="tambahStokProduk(${p.id_produk})">+ Stok</button>
                </td>
            </tr>
        `;
    }
}

async function tambahStokProduk(idProduk) {
    const prod = appState.produk.find(p => p.id_produk === idProduk);
    if (!prod) return;

    const input = prompt(`Tambah stok untuk "${prod.nama_produk}" (Stok saat ini: ${prod.stok}):`, "10");
    if (input === null) return;

    const jumlah = parseInt(input);
    if (isNaN(jumlah) || jumlah <= 0) {
        alert("Jumlah penambahan stok harus angka lebih dari 0.");
        return;
    }

    const stokBaru = prod.stok + jumlah;
    await apiMutasiStok({
        id_produk: prod.id_produk,
        id_pengguna: appState.user.id_pengguna,
        jenis: "Masuk",
        jumlah: jumlah,
        stok_akhir: stokBaru,
        keterangan: "Restock manual oleh kasir"
    });

    prod.stok = stokBaru;
    renderManajemenStok();
    renderPosProduk();
}

// ==========================================
// MODUL 5: DATA PELANGGAN
// ==========================================
function renderDataPelanggan() {
    const tbody = document.getElementById("tbody-pelanggan");
    const keyword = (document.getElementById("search-pelanggan").value || "").toLowerCase();
    tbody.innerHTML = "";

    let memberAktif = 0;

    for (let i = 0; i < appState.pelanggan.length; i++) {
        const plg = appState.pelanggan[i];
        if (plg.level_member !== "Reguler") memberAktif++;

        const cocokLevel = (appState.filterPelangganLevel === "Semua") || (plg.level_member === appState.filterPelangganLevel);
        const cocokCari = plg.nama_pelanggan.toLowerCase().includes(keyword) || (plg.no_hp && plg.no_hp.includes(keyword));

        if (cocokLevel && cocokCari) {
            let badgeLevel = `<span class="badge bg-light text-secondary border rounded-pill px-3">● Reguler</span>`;
            if (plg.level_member === "Gold") badgeLevel = `<span class="badge bg-warning-subtle text-warning-emphasis rounded-pill px-3">● Gold</span>`;
            if (plg.level_member === "Silver") badgeLevel = `<span class="badge bg-primary-subtle text-primary rounded-pill px-3">● Silver</span>`;

            const selected = plg.id_pelanggan === appState.pelangganDetailId ? "row-selected" : "";

            tbody.innerHTML += `
                <tr class="${selected}" style="cursor:pointer;" onclick="pilihDetailPelanggan(${plg.id_pelanggan})">
                    <td>
                        <div class="d-flex align-items-center gap-2">
                            <div class="rounded-circle bg-kasirq-soft text-kasirq fw-bold d-flex align-items-center justify-content-center" style="width:34px;height:34px;font-size:0.8rem;">
                                ${getInisialNama(plg.nama_pelanggan)}
                            </div>
                            <span class="fw-bold">${plg.nama_pelanggan}</span>
                        </div>
                    </td>
                    <td>${plg.no_hp || '-'}</td>
                    <td>${badgeLevel}</td>
                    <td>${plg.total_transaksi}</td>
                    <td class="fw-bold">${formatRupiah(plg.total_belanja)}</td>
                    <td class="text-muted">${plg.terakhir_transaksi || '-'}</td>
                </tr>
            `;
        }
    }

    document.getElementById("stat-plg-total").textContent = appState.pelanggan.length;
    document.getElementById("stat-plg-member").textContent = memberAktif;
    renderPanelKananPelanggan();
}

function pilihDetailPelanggan(idPelanggan) {
    appState.pelangganDetailId = idPelanggan;
    renderDataPelanggan();
}

function renderPanelKananPelanggan() {
    const plg = appState.pelanggan.find(p => p.id_pelanggan === appState.pelangganDetailId) || appState.pelanggan[0];
    if (!plg) return;

    document.getElementById("detail-plg-inisial").textContent = getInisialNama(plg.nama_pelanggan);
    document.getElementById("detail-plg-nama").textContent = plg.nama_pelanggan;
    document.getElementById("detail-plg-badge").textContent = `● Member ${plg.level_member}`;
    document.getElementById("detail-plg-hp").textContent = plg.no_hp || "-";
    document.getElementById("detail-plg-email").textContent = plg.email || "-";
    document.getElementById("detail-plg-trx").textContent = plg.total_transaksi;
    document.getElementById("detail-plg-belanja").textContent = formatRupiah(plg.total_belanja);
    document.getElementById("detail-plg-poin").textContent = plg.poin.toLocaleString("id-ID");

    document.getElementById("btn-pakai-di-kasir").onclick = () => {
        appState.pelangganTerpilihId = plg.id_pelanggan;
        document.getElementById("pos-nama-pelanggan").textContent = `${plg.nama_pelanggan} (${plg.level_member})`;
        renderPosKeranjang();
        gantiModul("kasir");
    };
}

// ==========================================
// EVENT LISTENERS UTAMA
// ==========================================
function pasangSemuaEventListener() {
    // Navigasi Sidebar
    document.querySelectorAll(".nav-item-kasirq[data-modul]").forEach(btn => {
        btn.addEventListener("click", () => gantiModul(btn.dataset.modul));
    });

    // Logout
    document.getElementById("btn-logout").addEventListener("click", () => {
        sessionStorage.removeItem("kasirq_user");
        window.location.href = "login.html";
    });

    // Filter Kategori POS
    document.getElementById("pos-kategori-pills").addEventListener("click", (e) => {
        if (e.target.classList.contains("pill-filter")) {
            document.querySelectorAll("#pos-kategori-pills .pill-filter").forEach(b => b.classList.remove("active"));
            e.target.classList.add("active");
            appState.filterPosKategori = e.target.dataset.kat;
            renderPosProduk();
        }
    });

    // Pencarian Menu POS
    document.getElementById("pos-search-input").addEventListener("input", (e) => {
        appState.filterPosSearch = e.target.value;
        renderPosProduk();
    });

    // Tab Tipe Pesanan (Dine In / Take Away / Delivery)
    document.querySelectorAll(".order-type-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            document.querySelectorAll(".order-type-btn").forEach(b => b.classList.remove("active"));
            btn.classList.add("active");
            appState.tipePesanan = btn.dataset.tipe;
            document.getElementById("pos-input-meja").disabled = (appState.tipePesanan !== "Dine In");
        });
    });

    document.getElementById("pos-input-meja").addEventListener("input", renderPosKeranjang);

    // Hapus Semua Keranjang
    document.getElementById("btn-clear-cart").addEventListener("click", () => {
        appState.keranjang = [];
        renderPosKeranjang();
    });

    // Pilih Pelanggan dari Modal
    document.getElementById("btn-simpan-pilih-pelanggan").addEventListener("click", () => {
        const id = parseInt(document.getElementById("modal-select-pelanggan").value);
        appState.pelangganTerpilihId = id;
        const plg = appState.pelanggan.find(p => p.id_pelanggan === id);
        document.getElementById("pos-nama-pelanggan").textContent = `${plg.nama_pelanggan} (${plg.level_member})`;
        renderPosKeranjang();
        bootstrap.Modal.getInstance(document.getElementById("modalPilihPelanggan")).hide();
    });

    // Buka Modal Pembayaran
    document.getElementById("btn-buka-bayar").addEventListener("click", () => {
        if (appState.keranjang.length === 0) {
            alert("Pilih minimal 1 menu sebelum melakukan pembayaran.");
            return;
        }
        const pelanggan = appState.pelanggan.find(p => p.id_pelanggan === appState.pelangganTerpilihId);
        const kalkulasi = hitungKalkulasiPOS(appState.keranjang, pelanggan);
        document.getElementById("pay-total-tagihan").textContent = formatRupiah(kalkulasi.total_bayar);
        document.getElementById("pay-uang-diterima").value = kalkulasi.total_bayar;
        document.getElementById("pay-kembalian").textContent = "Rp0";
        document.getElementById("pay-alert").classList.add("d-none");

        new bootstrap.Modal(document.getElementById("modalPembayaran")).show();
    });

    // Toggle Metode Pembayaran di Modal
    document.getElementById("pay-metode").addEventListener("change", (e) => {
        const m = e.target.value;
        document.getElementById("pay-box-tunai").classList.toggle("d-none", m !== "Tunai");
        document.getElementById("pay-box-kartu").classList.toggle("d-none", m !== "Kartu");
    });

    // Hitung Kembalian Real-time
    document.getElementById("pay-uang-diterima").addEventListener("input", (e) => {
        const pelanggan = appState.pelanggan.find(p => p.id_pelanggan === appState.pelangganTerpilihId);
        const kalkulasi = hitungKalkulasiPOS(appState.keranjang, pelanggan);
        const diterima = parseFloat(e.target.value) || 0;
        const kembali = diterima >= kalkulasi.total_bayar ? (diterima - kalkulasi.total_bayar) : 0;
        document.getElementById("pay-kembalian").textContent = formatRupiah(kembali);
    });

    // Proses Konfirmasi Pembayaran & Kirim JSON via AJAX
    document.getElementById("btn-konfirmasi-bayar").addEventListener("click", async () => {
        const pelanggan = appState.pelanggan.find(p => p.id_pelanggan === appState.pelangganTerpilihId);
        const kalkulasi = hitungKalkulasiPOS(appState.keranjang, pelanggan);

        const formInput = {
            tipe_pesanan: appState.tipePesanan,
            nomor_meja: document.getElementById("pos-input-meja").value,
            metode_pembayaran: document.getElementById("pay-metode").value,
            uang_diterima: parseFloat(document.getElementById("pay-uang-diterima").value) || 0,
            jenis_kartu: document.getElementById("pay-jenis-kartu").value,
            kartu_4_digit: document.getElementById("pay-kartu-digit").value
        };

        const cek = validasiDataTransaksi(formInput, appState.keranjang, kalkulasi);
        const alertEl = document.getElementById("pay-alert");
        if (!cek.valid) {
            alertEl.textContent = cek.pesan;
            alertEl.classList.remove("d-none");
            return;
        }
        alertEl.classList.add("d-none");

        const noOrder = generateNomorOrder(appState.transaksi);
        const payloadJSON = {
            no_order: noOrder,
            id_pengguna: appState.user.id_pengguna,
            id_pelanggan: appState.pelangganTerpilihId,
            nomor_meja: formInput.tipe_pesanan === "Dine In" ? formInput.nomor_meja : null,
            tipe_pesanan: formInput.tipe_pesanan,
            metode_pembayaran: formInput.metode_pembayaran,
            subtotal: kalkulasi.subtotal,
            diskon: kalkulasi.diskon,
            pajak_ppn: kalkulasi.pajak_ppn,
            total_bayar: kalkulasi.total_bayar,
            uang_diterima: formInput.metode_pembayaran === "Tunai" ? formInput.uang_diterima : kalkulasi.total_bayar,
            kembalian: formInput.metode_pembayaran === "Tunai" ? (formInput.uang_diterima - kalkulasi.total_bayar) : 0,
            jenis_kartu: formInput.metode_pembayaran === "Kartu" ? formInput.jenis_kartu : null,
            kartu_4_digit: formInput.metode_pembayaran === "Kartu" ? formInput.kartu_4_digit : null,
            items: appState.keranjang.map(i => ({
                id_produk: i.id_produk,
                qty: i.qty,
                harga_satuan: i.harga_satuan,
                catatan: i.catatan,
                subtotal_item: i.subtotal_item
            }))
        };

        const res = await apiSimpanTransaksi(payloadJSON);
        if (res.status === "success") {
            // Potong stok lokal & catat ke riwayat lokal
            for (let i = 0; i < appState.keranjang.length; i++) {
                const k = appState.keranjang[i];
                const prod = appState.produk.find(p => p.id_produk === k.id_produk);
                if (prod) prod.stok -= k.qty;
            }

            const now = new Date();
            appState.transaksi.unshift({
                id_transaksi: Date.now(),
                no_order: noOrder,
                waktu: now.toTimeString().slice(0, 5),
                id_pelanggan: appState.pelangganTerpilihId,
                nama_pelanggan: pelanggan.nama_pelanggan,
                tipe_pesanan: formInput.tipe_pesanan,
                metode_pembayaran: formInput.metode_pembayaran,
                total_bayar: kalkulasi.total_bayar,
                status_transaksi: "Selesai",
                items: [...appState.keranjang]
            });

            appState.keranjang = [];
            bootstrap.Modal.getInstance(document.getElementById("modalPembayaran")).hide();
            renderPosProduk();
            renderPosKeranjang();
            renderRiwayatTransaksi();
            renderManajemenStok();
            alert(`Transaksi ${noOrder} berhasil diproses!`);
        }
    });

    // Filter & Search Riwayat
    document.getElementById("search-riwayat").addEventListener("input", renderRiwayatTransaksi);
    document.getElementById("riwayat-status-pills").addEventListener("click", (e) => {
        if (e.target.classList.contains("pill-filter")) {
            document.querySelectorAll("#riwayat-status-pills .pill-filter").forEach(b => b.classList.remove("active"));
            e.target.classList.add("active");
            appState.filterRiwayatStatus = e.target.dataset.status;
            renderRiwayatTransaksi();
        }
    });

    // Filter & Search Stok
    document.getElementById("search-stok").addEventListener("input", renderManajemenStok);
    document.getElementById("stok-kategori-pills").addEventListener("click", (e) => {
        if (e.target.classList.contains("pill-filter")) {
            document.querySelectorAll("#stok-kategori-pills .pill-filter").forEach(b => b.classList.remove("active"));
            e.target.classList.add("active");
            appState.filterStokKategori = e.target.dataset.kat;
            renderManajemenStok();
        }
    });

    // Filter & Search Pelanggan
    document.getElementById("search-pelanggan").addEventListener("input", renderDataPelanggan);
    document.getElementById("pelanggan-level-pills").addEventListener("click", (e) => {
        if (e.target.classList.contains("pill-filter")) {
            document.querySelectorAll("#pelanggan-level-pills .pill-filter").forEach(b => b.classList.remove("active"));
            e.target.classList.add("active");
            appState.filterPelangganLevel = e.target.dataset.level;
            renderDataPelanggan();
        }
    });

    // Simpan Pelanggan Baru
    document.getElementById("form-tambah-pelanggan").addEventListener("submit", async (e) => {
        e.preventDefault();
        const nama = document.getElementById("new-plg-nama").value.trim();
        const hp = document.getElementById("new-plg-hp").value.trim();
        const email = document.getElementById("new-plg-email").value.trim();
        const level = document.getElementById("new-plg-level").value;

        if (!nama) {
            alert("Nama pelanggan wajib diisi.");
            return;
        }

        const payload = { nama_pelanggan: nama, no_hp: hp, email: email, level_member: level };
        const res = await apiTambahPelanggan(payload);

        appState.pelanggan.push({
            id_pelanggan: res.id_pelanggan,
            nama_pelanggan: nama,
            no_hp: hp || "-",
            email: email || "-",
            level_member: level,
            poin: 0,
            total_transaksi: 0,
            total_belanja: 0,
            terakhir_transaksi: "Baru saja"
        });

        renderSelectPelangganModal();
        renderDataPelanggan();
        e.target.reset();
        bootstrap.Modal.getInstance(document.getElementById("modalTambahPelanggan")).hide();
    });
}
