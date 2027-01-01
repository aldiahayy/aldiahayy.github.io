// TEMPEL URL WEB APP APPS SCRIPT (/exec) ANDA DI SINI
const API_URL = "https://script.google.com/macros/s/AKfycbxhyPqVchC4GOdYjEgdNazViKhnwhJQ1CL-zklr6sQypPeD3m7lNeFXE0T0AKqDf5HQ/exec";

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
  if (btn) btn.textContent = tema === "dark" ? "Light Mode" : "Dark Mode";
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
// AUTH ADMIN
// ==========================================
function isAdminLoggedIn() {
  return !!localStorage.getItem("admin_token");
}

function cekStatusAdmin() {
  const tabAdmin = document.getElementById("tabAdmin");
  if (!tabAdmin) return;

  if (isAdminLoggedIn()) {
    tabAdmin.classList.remove("hidden");
  } else {
    tabAdmin.classList.add("hidden");
  }
}

function logoutAdmin() {
  localStorage.removeItem("admin_token");
  window.location.href = "index.html";
}

// ==========================================
// HELPER UI (ALERT & TOAST)
// ==========================================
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

// Inisialisasi tema & status menu admin di semua halaman
window.addEventListener("DOMContentLoaded", () => {
  const saved = localStorage.getItem("portal_theme") || "light";
  terapkanTema(saved);
  cekStatusAdmin();

  // Simpan nama halaman terakhir (kecuali kuis.html & edit.html)
  const halamanSekarang = window.location.pathname.split("/").pop() || "index.html";
  if (["index.html", "absensi.html", "materi.html", "admin.html"].includes(halamanSekarang)) {
    localStorage.setItem("halaman_terakhir", halamanSekarang);
  }
});