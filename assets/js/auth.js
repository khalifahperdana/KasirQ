let kasirSesi = null;
let pinBuffer = "";

// Toggle visibility password
document.getElementById("toggle-pass").addEventListener("click", () => {
    const inputPass = document.getElementById("input-password");
    const icon = document.querySelector("#toggle-pass i");
    if (inputPass.type === "password") {
        inputPass.type = "text";
        icon.className = "bi bi-eye-slash";
    } else {
        inputPass.type = "password";
        icon.className = "bi bi-eye";
    }
});

// Tahap 1: Submit ID Kasir & Password
document.getElementById("form-login-id").addEventListener("submit", async (e) => {
    e.preventDefault();
    const idKasir = document.getElementById("input-id-kasir").value.trim();
    const password = document.getElementById("input-password").value.trim();
    const alertBox = document.getElementById("alert-login-1");

    // Validasi input kosong
    if (idKasir === "" || password === "") {
        alertBox.textContent = "ID Kasir dan Password tidak boleh kosong.";
        alertBox.classList.remove("d-none");
        return;
    }

    alertBox.classList.add("d-none");
    const respon = await apiLoginKasir(idKasir, password);

    if (respon.status === "success") {
        kasirSesi = respon.data;
        pindahKeLayarPin(kasirSesi);
    } else {
        alertBox.textContent = respon.message;
        alertBox.classList.remove("d-none");
    }
});

function pindahKeLayarPin(user) {
    document.getElementById("step-login-id").classList.add("d-none");
    const layarPin = document.getElementById("step-login-pin");
    layarPin.classList.remove("d-none");
    layarPin.classList.add("d-flex");

    // Set info kasir & outlet pada header dan kartu PIN
    document.getElementById("pin-outlet-info").innerHTML = `<i class="bi bi-shop me-1"></i> ${user.outlet} · ${user.shift}`;
    document.getElementById("pin-nama-kasir").textContent = user.nama_lengkap;
    
    const parts = user.nama_lengkap.split(" ");
    const inisial = parts.length > 1 ? (parts[0][0] + parts[1][0]) : parts[0].substring(0, 2);
    document.getElementById("pin-inisial").textContent = inisial.toUpperCase();

    perbaruiJamTopbar();
    setInterval(perbaruiJamTopbar, 1000);
}

function perbaruiJamTopbar() {
    const now = new Date();
    const opsi = { weekday: "short", day: "numeric", month: "short", year: "numeric" };
    const tgl = now.toLocaleDateString("id-ID", opsi);
    const jam = now.toTimeString().slice(0, 5);
    document.getElementById("pin-clock").textContent = `${tgl} · ${jam}`;
}

// Perbarui 6 titik indikator PIN menggunakan perulangan for
function renderTitikPin() {
    const dots = document.querySelectorAll("#pin-dots .pin-dot");
    for (let i = 0; i < dots.length; i++) {
        if (i < pinBuffer.length) {
            dots[i].classList.add("filled");
        } else {
            dots[i].classList.remove("filled");
        }
    }
}

// Event listener tombol angka 0-9
document.querySelectorAll(".numpad-btn").forEach(btn => {
    btn.addEventListener("click", () => {
        if (pinBuffer.length < 6) {
            pinBuffer += btn.dataset.num;
            renderTitikPin();
            if (pinBuffer.length === 6) {
                prosesVerifikasiPin();
            }
        }
    });
});

// Hapus 1 digit PIN
document.getElementById("btn-pin-backspace").addEventListener("click", () => {
    if (pinBuffer.length > 0) {
        pinBuffer = pinBuffer.slice(0, -1);
        renderTitikPin();
    }
});

// Submit manual tombol centang merah
document.getElementById("btn-pin-submit").addEventListener("click", () => {
    prosesVerifikasiPin();
});

// Ganti akun kembali ke layar ID/Password
document.getElementById("btn-ganti-akun").addEventListener("click", (e) => {
    e.preventDefault();
    pinBuffer = "";
    renderTitikPin();
    document.getElementById("step-login-pin").classList.add("d-none");
    document.getElementById("step-login-pin").classList.remove("d-flex");
    document.getElementById("step-login-id").classList.remove("d-none");
});

async function prosesVerifikasiPin() {
    const alertPin = document.getElementById("alert-login-2");

    // Validasi panjang PIN harus 6 digit
    if (pinBuffer.length !== 6) {
        alertPin.textContent = "PIN harus terdiri dari 6 digit angka.";
        alertPin.classList.remove("d-none");
        return;
    }

    const respon = await apiVerifikasiPin(kasirSesi.id_pengguna, pinBuffer);
    if (respon.status === "success") {
        // Simpan sesi kasir ke sessionStorage dan arahkan ke halaman POS
        sessionStorage.setItem("kasirq_user", JSON.stringify(kasirSesi));
        window.location.href = "index.html";
    } else {
        alertPin.textContent = respon.message;
        alertPin.classList.remove("d-none");
        pinBuffer = "";
        renderTitikPin();
    }
}
