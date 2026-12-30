// TEMPEL URL WEB APP APPS SCRIPT (/exec) ANDA DI SINI
const API_URL = "https://script.google.com/macros/s/AKfycbxhyPqVchC4GOdYjEgdNazViKhnwhJQ1CL-zklr6sQypPeD3m7lNeFXE0T0AKqDf5HQ/exec";

// Variabel global
let streamKamera = null;
let hasilFotoKamera = null;
let facingModeKamera = "environment";
let statusAbsenSaatIni = "TUTUP";

// Helper panggil API Apps Script (pakai text/plain agar bebas error CORS)
async function callApi(action, data = {}) {
  const res = await fetch(API_URL, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify({ action, ...data })
  });
  return await res.json();
}

// Konversi file (gambar / PDF / dokumen) ke Base64
function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = reader.result.split(",")[1];
      resolve(base64);
    };
    reader.onerror = (err) => reject(err);
    reader.readAsDataURL(file);
  });
}

// ==========================================
// TEMA (DARK / LIGHT MODE)
// ==========================================
function terapkanTema(tema) {
  document.documentElement.setAttribute("data-theme", tema);
  localStorage.setItem("portal_theme", tema);
  const btn = document.getElementById("btnTheme");
  if (btn) btn.textContent = tema === "dark" ? "☀️ Light Mode" : "🌙 Dark Mode";
}

function toggleTheme() {
  const sekarang = document.documentElement.getAttribute("data-theme") || "light";
  terapkanTema(sekarang === "dark" ? "light" : "dark");
}

// ==========================================
// MENU HAMBURGER (MOBILE)
// ==========================================
function toggleMenuMobile() {
  const navLinks = document.getElementById("navLinks");
  const btn = document.getElementById("btnHamburger");
  if (!navLinks || !btn) return;
  const isOpen = navLinks.classList.toggle("open");
  btn.textContent = isOpen ? "✕" : "☰";
}

function tutupMenuMobile() {
  const navLinks = document.getElementById("navLinks");
  const btn = document.getElementById("btnHamburger");
  if (navLinks) navLinks.classList.remove("open");
  if (btn) btn.textContent = "☰";
}

// ==========================================
// AUTH & NAVIGASI TAB
// ==========================================
function isAdminLoggedIn() {
  return !!localStorage.getItem("admin_token");
}

function cekStatusAdmin() {
  const tabAdmin = document.getElementById("tabAdmin");
  if (!tabAdmin) return;

  if (isAdminLoggedIn()) {
    tabAdmin.classList.remove("hidden");
    // Jika diarahkan dari halaman /login (dengan #admin), langsung buka tab admin
    if (window.location.hash === "#admin") {
      pindahTab("admin");
    }
  } else {
    tabAdmin.classList.add("hidden");
    const secAdmin = document.getElementById("secAdmin");
    if (secAdmin) secAdmin.classList.add("hidden");
  }
}

function logoutAdmin() {
  localStorage.removeItem("admin_token");
  window.location.hash = "";
  cekStatusAdmin();
  pindahTab("absensi");
}

function pindahTab(namaTab) {
  if (namaTab === "admin" && !isAdminLoggedIn()) {
    window.location.href = "login/";
    return;
  }

  document.getElementById("tabAbsensi").classList.toggle("active", namaTab === "absensi");
  document.getElementById("tabDokumen").classList.toggle("active", namaTab === "dokumen");
  document.getElementById("tabAdmin").classList.toggle("active", namaTab === "admin");

  document.getElementById("secAbsensi").classList.toggle("hidden", namaTab !== "absensi");
  document.getElementById("secDokumen").classList.toggle("hidden", namaTab !== "dokumen");
  document.getElementById("secAdmin").classList.toggle("hidden", namaTab !== "admin");

  if (namaTab === "dokumen" || namaTab === "admin") {
    muatDaftarDokumen();
  }

  tutupMenuMobile();
}

// ==========================================
// HELPER UI (ALERT, TOAST & PREVIEW)
// ==========================================
function previewGambar(event) {
  const file = event.target.files[0];
  const wrap = document.getElementById("wrapPreview");
  const img = document.getElementById("imgPreview");

  if (!file) {
    wrap.classList.add("hidden");
    return;
  }
  hasilFotoKamera = null;
  img.src = URL.createObjectURL(file);
  wrap.classList.remove("hidden");

  const label = document.getElementById("labelFileAbsen");
  if (label) label.textContent = file.name;
}

function tampilkanNamaFileDoc(event) {
  const file = event.target.files[0];
  const label = document.getElementById("labelFileDoc");
  if (label) label.textContent = file ? file.name : "Klik atau tarik file materi ke sini";
}

function tampilkanAlert(idEl, sukses, pesan) {
  const el = document.getElementById(idEl);
  if (!el) return;
  el.textContent = pesan;
  el.className = "alert " + (sukses ? "alert-ok" : "alert-err");
  el.classList.remove("hidden");
}

function showToast(sukses, pesan, judul = "") {
  const container = document.getElementById("toastContainer");
  if (!container) return;

  const toast = document.createElement("div");
  toast.className = "toast " + (sukses ? "toast-ok" : "toast-err");
  toast.innerHTML = `
    <div class="toast-icon">${sukses ? "✅" : "⚠️"}</div>
    <div class="toast-body">
      <div class="toast-title">${judul || (sukses ? "BERHASIL" : "PERINGATAN")}</div>
      <div class="toast-msg">${pesan}</div>
    </div>
  `;
  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.add("keluar");
    setTimeout(() => toast.remove(), 220);
  }, 3000);
}

// ==========================================
// KAMERA LIVE & KOMPRESI GAMBAR
// ==========================================
async function bukaKamera() {
  const wrap = document.getElementById("wrapKamera");
  const video = document.getElementById("videoKamera");

  if (streamKamera) {
    streamKamera.getTracks().forEach((track) => track.stop());
    streamKamera = null;
  }

  try {
    streamKamera = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: facingModeKamera },
      audio: false
    });
    video.srcObject = streamKamera;
    wrap.classList.remove("hidden");
  } catch (err) {
    showToast(false, "Kamera tidak dapat diakses: " + err.message, "KAMERA");
  }
}

function balikKamera() {
  facingModeKamera = facingModeKamera === "user" ? "environment" : "user";
  bukaKamera();
}

function jepretFoto() {
  const video = document.getElementById("videoKamera");
  const canvas = document.getElementById("canvasKamera");
  const imgPreview = document.getElementById("imgPreview");
  const wrapPreview = document.getElementById("wrapPreview");

  const maxWidth = 800;
  const scale = Math.min(1, maxWidth / video.videoWidth);
  canvas.width = video.videoWidth * scale;
  canvas.height = video.videoHeight * scale;

  canvas.getContext("2d").drawImage(video, 0, 0, canvas.width, canvas.height);

  const dataUrl = canvas.toDataURL("image/jpeg", 0.6);
  hasilFotoKamera = {
    fileBase64: dataUrl.split(",")[1],
    mimeType: "image/jpeg",
    fileName: "absen_" + Date.now() + ".jpg"
  };

  imgPreview.src = dataUrl;
  wrapPreview.classList.remove("hidden");
  document.getElementById("absenFoto").value = "";
  tutupKamera();
}

function tutupKamera() {
  if (streamKamera) {
    streamKamera.getTracks().forEach((track) => track.stop());
    streamKamera = null;
  }
  const wrap = document.getElementById("wrapKamera");
  if (wrap) wrap.classList.add("hidden");
}

function ambilUlangFoto() {
  hasilFotoKamera = null;
  document.getElementById("absenFoto").value = "";
  document.getElementById("wrapPreview").classList.add("hidden");
  bukaKamera();
}

function hapusPreviewFoto() {
  hasilFotoKamera = null;
  document.getElementById("absenFoto").value = "";
  document.getElementById("wrapPreview").classList.add("hidden");
  const label = document.getElementById("labelFileAbsen");
  if (label) label.textContent = "Klik atau tarik foto bukti ke sini";
}

function kompresGambar(file, maxWidth = 800, quality = 0.6) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      const scale = Math.min(1, maxWidth / img.width);
      canvas.width = img.width * scale;
      canvas.height = img.height * scale;

      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      const dataUrl = canvas.toDataURL("image/jpeg", quality);
      resolve({
        fileName: "absen_" + Date.now() + ".jpg",
        mimeType: "image/jpeg",
        fileBase64: dataUrl.split(",")[1]
      });
    };
    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });
}

// ==========================================
// STATUS BUKA / TUTUP ABSENSI (CACHE + AUTO-POLLING)
// ==========================================
function perbaruiUIAbsen(status) {
  statusAbsenSaatIni = status;
  localStorage.setItem("cache_status_absen", status);

  const isBuka = status === "BUKA";
  const loadingEl = document.getElementById("loadingAbsen");
  const infoTutup = document.getElementById("infoAbsenTutup");
  const formWrap = document.getElementById("formAbsensiWrap");
  const labelAdmin = document.getElementById("labelStatusAbsenAdmin");
  const btnToggle = document.getElementById("btnToggleAbsen");

  if (loadingEl) loadingEl.classList.add("hidden");
  if (infoTutup) infoTutup.classList.toggle("hidden", isBuka);
  if (formWrap) formWrap.classList.toggle("hidden", !isBuka);

  if (labelAdmin) {
    labelAdmin.textContent = isBuka ? "DIBUKA ✅" : "DITUTUP 🔒";
  }
  if (btnToggle) {
    btnToggle.textContent = isBuka ? "🔒 Tutup Absensi" : "🔓 Buka Absensi";
    btnToggle.className = "btn-sm " + (isBuka ? "btn-danger" : "btn-success");
  }
}

async function muatStatusAbsen() {
  try {
    const res = await callApi("getStatusAbsen");
    if (res.sukses) {
      perbaruiUIAbsen(res.status);
    }
  } catch (err) {
    console.error("Gagal memuat status absensi:", err);
  }
}

async function toggleStatusAbsen() {
  const btn = document.getElementById("btnToggleAbsen");
  const targetStatus = statusAbsenSaatIni === "BUKA" ? "TUTUP" : "BUKA";

  btn.disabled = true;
  btn.textContent = "Memproses...";

  try {
    const res = await callApi("setStatusAbsen", { status: targetStatus });
    if (res.sukses) {
      perbaruiUIAbsen(res.status);
      showToast(true, res.pesan, res.status === "BUKA" ? "ABSENSI DIBUKA" : "ABSENSI DITUTUP");
    } else {
      showToast(false, res.pesan, "GAGAL");
    }
  } catch (err) {
    showToast(false, "Terjadi kesalahan: " + err.message, "ERROR");
  } finally {
    btn.disabled = false;
  }
}

// ==========================================
// FITUR 1: KIRIM ABSENSI + GAMBAR
// ==========================================
async function kirimAbsensi(e) {
  e.preventDefault();
  const btn = document.getElementById("btnSubmitAbsen");
  const nama = document.getElementById("absenNama").value.trim();
  const nim = document.getElementById("absenNim").value.trim();
  const inputFile = document.getElementById("absenFoto").files[0];

  let payloadFile = null;

  if (hasilFotoKamera) {
    payloadFile = hasilFotoKamera;
  } else if (inputFile) {
    payloadFile = await kompresGambar(inputFile);
  } else {
    tampilkanAlert("statusAbsen", false, "Silakan ambil foto kamera atau pilih gambar terlebih dahulu!");
    return;
  }

  btn.disabled = true;
  btn.textContent = "Mengirim Absensi...";

  try {
    const res = await callApi("submitAbsen", {
      nama,
      nim,
      ...payloadFile
    });

    tampilkanAlert("statusAbsen", res.sukses, res.pesan);
    if (res.sukses) {
      e.target.reset();
      hasilFotoKamera = null;
      document.getElementById("wrapPreview").classList.add("hidden");
      showToast(true, "Absensi kamu berhasil tercatat!", "TERKIRIM");
    }
  } catch (err) {
    tampilkanAlert("statusAbsen", false, "Gagal terhubung ke server: " + err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = "Kirim Absensi";
  }
}

// ==========================================
// FITUR 2: LIHAT, UPLOAD & HAPUS DOKUMEN
// ==========================================
async function muatDaftarDokumen() {
  const wadahPeserta = document.getElementById("daftarMateriContainer");
  const wadahAdmin = document.getElementById("daftarMateriAdmin");

  wadahPeserta.innerHTML = `<p class="text-muted">Memuat daftar materi...</p>`;
  wadahAdmin.innerHTML = `<p class="text-muted">Memuat daftar materi...</p>`;

  try {
    const res = await callApi("getDokumen");
    if (!res.sukses || !res.data || res.data.length === 0) {
      wadahPeserta.innerHTML = `<p class="text-muted">Belum ada materi yang diupload.</p>`;
      wadahAdmin.innerHTML = `<p class="text-muted">Belum ada materi yang diupload.</p>`;
      return;
    }

    wadahPeserta.innerHTML = res.data.map((d) => `
      <div class="materi-item">
        <div class="materi-info">
          <h4>${d.judul}</h4>
          <p>${d.deskripsi || "Tidak ada deskripsi."}</p>
          <div class="materi-meta">Kode: ${d.idDokumen} &bull; ${new Date(d.tanggalUpload).toLocaleString("id-ID")}</div>
        </div>
        <div class="materi-actions">
          <a href="${d.urlFile}" target="_blank" class="btn-link">Buka / Unduh</a>
        </div>
      </div>
    `).join("");

    wadahAdmin.innerHTML = res.data.map((d) => `
      <div class="materi-item">
        <div class="materi-info">
          <h4>${d.judul}</h4>
          <p>${d.deskripsi || "Tidak ada deskripsi."}</p>
          <div class="materi-meta">Kode: ${d.idDokumen}</div>
        </div>
        <div class="materi-actions">
          <a href="${d.urlFile}" target="_blank" class="btn-link">Buka</a>
          <button type="button" class="btn-sm btn-danger" onclick="hapusDokumenAdmin('${d.idDokumen}')">Hapus</button>
        </div>
      </div>
    `).join("");
  } catch (err) {
    wadahPeserta.innerHTML = `<p class="text-muted">Gagal memuat materi: ${err.message}</p>`;
    wadahAdmin.innerHTML = `<p class="text-muted">Gagal memuat materi: ${err.message}</p>`;
  }
}

async function kirimDokumenAdmin(e) {
  e.preventDefault();
  const btn = document.getElementById("btnUploadDoc");
  const judul = document.getElementById("docJudul").value.trim();
  const deskripsi = document.getElementById("docDesk").value.trim();
  const file = document.getElementById("docFile").files[0];

  if (!file) return;

  btn.disabled = true;
  btn.textContent = "Mengupload Materi...";

  try {
    const fileBase64 = await fileToBase64(file);
    const res = await callApi("uploadDokumen", {
      judul,
      deskripsi,
      fileName: file.name,
      mimeType: file.type,
      fileBase64
    });

    tampilkanAlert("statusDoc", res.sukses, res.pesan);
    if (res.sukses) {
      e.target.reset();
      const label = document.getElementById("labelFileDoc");
      if (label) label.textContent = "Klik atau tarik file materi ke sini";
      muatDaftarDokumen();
      showToast(true, "Materi berhasil diupload!", "UPLOAD SUKSES");
    }
  } catch (err) {
    tampilkanAlert("statusDoc", false, "Gagal mengupload materi: " + err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = "Upload Materi";
  }
}

async function hapusDokumenAdmin(idDokumen) {
  if (!confirm(`Hapus materi ${idDokumen}?`)) return;
  try {
    const res = await callApi("hapusDokumen", { idDokumen });
    showToast(res.sukses !== false, res.pesan, "HAPUS MATERI");
    muatDaftarDokumen();
  } catch (err) {
    showToast(false, "Gagal menghapus materi: " + err.message, "ERROR");
  }
}

// ==========================================
// INISIALISASI SAAT HALAMAN DIMUAT
// ==========================================
window.addEventListener("DOMContentLoaded", () => {
  const saved = localStorage.getItem("portal_theme") || "light";
  terapkanTema(saved);
  cekStatusAdmin();

  // Tampilkan instan dari cache terakhir agar tidak kedip merah
  const cacheStatus = localStorage.getItem("cache_status_absen");
  if (cacheStatus) {
    perbaruiUIAbsen(cacheStatus);
  }

  // Ambil status terbaru dari server
  muatStatusAbsen();

  // Auto-cek setiap 7 detik di latar belakang
  setInterval(() => {
    if (!document.hidden) {
      muatStatusAbsen();
    }
  }, 7000);
});