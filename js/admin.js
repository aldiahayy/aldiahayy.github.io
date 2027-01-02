let statusAbsenSaatIni = "TUTUP";
let statusKuisSaatIni = "TUTUP";
let statusPretestSaatIni = "TUTUP";
let daftarDokumenCache = [];
let idDocYangAkanDihapus = null;

// ==========================================
// KONTROL STATUS ABSENSI
// ==========================================
function perbaruiUIAbsenAdmin(status) {
  statusAbsenSaatIni = status;
  localStorage.setItem("cache_status_absen", status);

  const isBuka = status === "BUKA";
  const labelAdmin = document.getElementById("labelStatusAbsenAdmin");
  const btnToggle = document.getElementById("btnToggleAbsen");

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
    if (res.sukses) perbaruiUIAbsenAdmin(res.status);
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
      perbaruiUIAbsenAdmin(res.status);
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
// KONTROL STATUS & DURASI KUIS
// ==========================================
async function muatStatusKuisAdmin() {
  const label = document.getElementById("statusKuisText");
  const inputDurasi = document.getElementById("inputDurasiKuis");
  const btn = document.getElementById("btnToggleKuis");
  if (!label || !btn) return;

  try {
    const res = await callApi("getStatusKuis");
    if (res.sukses) {
      statusKuisSaatIni = res.status;
      if (inputDurasi && res.durasi) inputDurasi.value = res.durasi;
      perbaruiTampilanStatusKuis();
    }
  } catch (err) {
    label.textContent = "GAGAL MEMUAT";
  }
}

function perbaruiTampilanStatusKuis() {
  const label = document.getElementById("statusKuisText");
  const btn = document.getElementById("btnToggleKuis");
  if (!label || !btn) return;

  if (statusKuisSaatIni === "BUKA") {
    label.textContent = "DIBUKA 🔓";
    btn.textContent = "🔒 Tutup Kuis";
    btn.className = "btn-sm btn-danger";
  } else {
    label.textContent = "DITUTUP 🔒";
    btn.textContent = "🔓 Buka Kuis";
    btn.className = "btn-sm btn-success";
  }
}

async function toggleStatusKuis() {
  const btn = document.getElementById("btnToggleKuis");
  const inputDurasi = document.getElementById("inputDurasiKuis");
  const targetStatus = statusKuisSaatIni === "BUKA" ? "TUTUP" : "BUKA";
  const durasi = inputDurasi ? parseInt(inputDurasi.value, 10) || 30 : 30;

  btn.disabled = true;
  btn.textContent = "Menyimpan...";

  try {
    const res = await callApi("setStatusKuis", { status: targetStatus, durasi: durasi });
    if (res.sukses) {
      statusKuisSaatIni = res.status;
      showToast(true, res.pesan, "STATUS KUIS");
    } else {
      showToast(false, res.pesan || "Gagal mengubah status kuis", "ERROR");
    }
  } catch (err) {
    showToast(false, "Terjadi kesalahan: " + err.message, "ERROR");
  } finally {
    btn.disabled = false;
    perbaruiTampilanStatusKuis();
  }
}

async function simpanDurasiKuis() {
  const inputDurasi = document.getElementById("inputDurasiKuis");
  const btn = document.getElementById("btnSetDurasiKuis");
  const durasi = parseInt(inputDurasi.value, 10);

  if (!durasi || durasi < 1) {
    showToast(false, "Masukkan durasi minimal 1 menit.", "DURASI TIDAK VALID");
    return;
  }

  btn.disabled = true;
  btn.textContent = "Menyimpan...";

  try {
    const res = await callApi("setDurasiKuis", { durasi: durasi });
    if (res.sukses) {
      showToast(true, res.pesan, "DURASI TERSIMPAN");
    } else {
      showToast(false, res.pesan || "Gagal menyimpan durasi.", "ERROR");
    }
  } catch (err) {
    showToast(false, "Terjadi kesalahan: " + err.message, "ERROR");
  } finally {
    btn.disabled = false;
    btn.textContent = "✓ Set";
  }
}

// ==========================================
// UPLOAD, KELOLA, EDIT & HAPUS DOKUMEN
// ==========================================
function tampilkanNamaFileDoc(event) {
  const files = event.target.files;
  const label = document.getElementById("labelFileDoc");
  if (!label) return;

  if (!files || files.length === 0) {
    label.textContent = "Klik atau tarik file materi ke sini";
  } else if (files.length === 1) {
    label.textContent = files[0].name;
  } else {
    label.textContent = `${files.length} file dipilih: ${Array.from(files).map(f => f.name).join(", ")}`;
  }
}

async function muatDaftarDokumen() {
  const wadahAdmin = document.getElementById("daftarMateriAdmin");
  if (!wadahAdmin) return;

  wadahAdmin.innerHTML = `<p class="text-muted">Memuat daftar materi...</p>`;

  try {
    const res = await callApi("getDokumen");
    if (!res.sukses || !res.data || res.data.length === 0) {
      wadahAdmin.innerHTML = `<p class="text-muted">Belum ada materi yang diupload.</p>`;
      return;
    }

    daftarDokumenCache = res.data;
    localStorage.setItem("cache_dokumen", JSON.stringify(res.data));

    const perFolder = {};
    res.data.forEach((d) => {
      const f = d.folder || "Umum";
      if (!perFolder[f]) perFolder[f] = [];
      perFolder[f].push(d);
    });

    const datalist = document.getElementById("listFolderAda");
    if (datalist) {
      datalist.innerHTML = Object.keys(perFolder)
        .map((nama) => `<option value="${nama}">`)
        .join("");
    }

    wadahAdmin.innerHTML = Object.keys(perFolder).map((namaFolder) => `
      <div class="folder-group mb-12">
        <h3 class="folder-title">📁 ${namaFolder} (${perFolder[namaFolder].length})</h3>
        ${perFolder[namaFolder].map((d) => `
          <div class="materi-item">
            <div class="materi-info">
              <h4>${d.judul}</h4>
              <p>${d.deskripsi || "Tidak ada deskripsi."}</p>
              <div class="materi-meta">Kode: ${d.idDokumen}</div>
            </div>
            <div class="materi-actions">
              <a href="${d.urlFile}" target="_blank" class="btn-link">Buka</a>
              <button type="button" class="btn-sm btn-primary" onclick="bukaModalEdit('${d.idDokumen}')">Edit</button>
              <button type="button" class="btn-sm btn-danger" onclick="hapusDokumenAdmin('${d.idDokumen}')">Hapus</button>
            </div>
          </div>
        `).join("")}
      </div>
    `).join("");
  } catch (err) {
    wadahAdmin.innerHTML = `<p class="text-muted">Gagal memuat materi: ${err.message}</p>`;
  }
}

async function kirimDokumenAdmin(e) {
  e.preventDefault();

  const btn = document.getElementById("btnUploadDoc");
  const folder = document.getElementById("docFolder").value.trim() || "Umum";
  const judulInput = document.getElementById("docJudul").value.trim();
  const deskripsi = document.getElementById("docDesk").value.trim();
  const files = document.getElementById("docFile").files;

  if (!files || files.length === 0) {
    showToast(false, "Pilih minimal 1 file materi terlebih dahulu!", "GAGAL");
    return;
  }

  btn.disabled = true;
  let berhasil = 0;
  let gagal = 0;

  try {
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      btn.textContent = `Mengupload ${i + 1}/${files.length}...`;

      let judulFile = file.name.replace(/\.[^/.]+$/, "");
      if (judulInput) {
        judulFile = files.length === 1 ? judulInput : `${judulInput} - ${i + 1}`;
      }

      const fileBase64 = await fileToBase64(file);
      const res = await callApi("uploadDokumen", {
        folder,
        judul: judulFile,
        deskripsi,
        fileName: file.name,
        mimeType: file.type,
        fileBase64
      });

      if (res.sukses) berhasil++;
      else gagal++;
    }

    if (berhasil > 0) {
      showToast(
        gagal === 0,
        `${berhasil} file berhasil diupload ke folder "${folder}"${gagal > 0 ? `, ${gagal} gagal.` : "!"}`,
        "UPLOAD SELESAI"
      );
      e.target.reset();
      document.getElementById("labelFileDoc").textContent = "Klik atau tarik file materi ke sini";
      muatDaftarDokumen();
    } else {
      showToast(false, "Semua file gagal diupload.", "ERROR");
    }
  } catch (err) {
    showToast(false, "Terjadi kesalahan: " + err.message, "ERROR");
  } finally {
    btn.disabled = false;
    btn.textContent = "Upload Materi";
  }
}

function hapusDokumenAdmin(idDokumen) {
  idDocYangAkanDihapus = idDokumen;
  document.getElementById("hapusDocLabel").textContent = idDokumen;
  document.getElementById("modalHapusDoc").classList.remove("hidden");
}

function tutupModalHapus() {
  idDocYangAkanDihapus = null;
  document.getElementById("modalHapusDoc").classList.add("hidden");
}

async function eksekusiHapusDokumen() {
  if (!idDocYangAkanDihapus) return;

  const btn = document.getElementById("btnKonfirmasiHapus");
  btn.disabled = true;
  btn.textContent = "Menghapus...";

  try {
    const res = await callApi("hapusDokumen", { idDokumen: idDocYangAkanDihapus });
    tutupModalHapus();
    showToast(res.sukses !== false, res.pesan, "HAPUS MATERI");
    muatDaftarDokumen();
  } catch (err) {
    showToast(false, "Gagal menghapus materi: " + err.message, "ERROR");
  } finally {
    btn.disabled = false;
    btn.textContent = "🗑️ Ya, Hapus";
  }
}

function bukaModalEdit(idDokumen) {
  window.location.href = `edit.html?id=${encodeURIComponent(idDokumen)}`;
}

function tampilkanNamaFileEdit(event) {
  const file = event.target.files[0];
  const label = document.getElementById("labelFileEdit");
  if (label) {
    label.textContent = file ? file.name : "Klik untuk memilih file pengganti";
  }
}

async function muatDataUntukEdit() {
  const params = new URLSearchParams(window.location.search);
  const idDokumen = params.get("id");
  if (!idDokumen) {
    tampilkanAlert("statusEditPage", false, "ID Materi tidak ditemukan di URL.");
    return;
  }

  document.getElementById("editDocId").value = idDokumen;
  document.getElementById("labelEditId").textContent = idDokumen;

  let list = JSON.parse(localStorage.getItem("cache_dokumen") || "[]");
  let doc = list.find((d) => String(d.idDokumen) === String(idDokumen));

  if (!doc) {
    try {
      const res = await callApi("getDokumen");
      if (res.sukses && res.data) {
        list = res.data;
        localStorage.setItem("cache_dokumen", JSON.stringify(list));
        doc = list.find((d) => String(d.idDokumen) === String(idDokumen));
      }
    } catch (err) {
      tampilkanAlert("statusEditPage", false, "Gagal memuat data materi: " + err.message);
      return;
    }
  }

  if (!doc) {
    tampilkanAlert("statusEditPage", false, "Data materi tidak ditemukan.");
    return;
  }

  document.getElementById("editDocJudul").value = doc.judul || "";
  document.getElementById("editDocDesk").value = doc.deskripsi || "";
}

async function simpanEditHalaman(e) {
  e.preventDefault();
  const btn = document.getElementById("btnSimpanEditDoc");
  const idDokumen = document.getElementById("editDocId").value;
  const judul = document.getElementById("editDocJudul").value.trim();
  const deskripsi = document.getElementById("editDocDesk").value.trim();
  const file = document.getElementById("editDocFile").files[0];

  btn.disabled = true;
  btn.textContent = "Menyimpan...";

  try {
    const payload = { idDokumen, judul, deskripsi };
    if (file) {
      payload.fileName = file.name;
      payload.mimeType = file.type;
      payload.fileBase64 = await fileToBase64(file);
    }

    const res = await callApi("editDokumen", payload);
    if (res.sukses) {
      showToast(true, res.pesan, "MATERI DIPERBARUI");
      setTimeout(() => {
        window.location.href = "admin.html";
      }, 1000);
    } else {
      tampilkanAlert("statusEditPage", false, res.pesan);
    }
  } catch (err) {
    tampilkanAlert("statusEditPage", false, "Gagal memperbarui materi: " + err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = "💾 Simpan Perubahan";
  }
}

window.addEventListener("DOMContentLoaded", () => {
  // Proteksi halaman admin.html
  if (document.getElementById("secAdmin")) {
    if (!isAdminLoggedIn()) {
      window.location.href = "login/";
      return;
    }
    const cacheStatus = localStorage.getItem("cache_status_absen");
    if (cacheStatus) perbaruiUIAbsenAdmin(cacheStatus);

    muatStatusAbsen();
    muatStatusKuisAdmin();
    muatStatusPretest();
    muatDaftarDokumen();
  }
});

async function muatStatusPretest() {
  const label = document.getElementById("labelStatusPretest");
  const btn = document.getElementById("btnTogglePretest");
  const inputDurasi = document.getElementById("inputDurasiPretest");
  if (!label || !btn) return;

  try {
    const res = await callApi("getStatusPretest");
    if (res.sukses) {
      statusPretestSaatIni = res.status;
      if (inputDurasi && res.durasi) inputDurasi.value = res.durasi;
      updateUISatusPretest();
    }
  } catch (err) {
    label.textContent = "GAGAL MEMUAT";
  }
}

function updateUISatusPretest() {
  const label = document.getElementById("labelStatusPretest");
  const btn = document.getElementById("btnTogglePretest");

  if (statusPretestSaatIni === "BUKA") {
    label.textContent = "DIBUKA 🔓";
    btn.className = "btn-sm btn-danger";
    btn.textContent = "🔒 TUTUP PRETEST";
  } else {
    label.textContent = "DITUTUP 🔒";
    btn.className = "btn-sm btn-success";
    btn.textContent = "🔓 BUKA PRETEST";
  }
}

async function toggleStatusPretest() {
  const statusBaru = statusPretestSaatIni === "BUKA" ? "TUTUP" : "BUKA";
  const inputDurasi = document.getElementById("inputDurasiPretest");
  const durasi = inputDurasi ? parseInt(inputDurasi.value, 10) || 5 : 5;
  const btn = document.getElementById("btnTogglePretest");

  btn.disabled = true;
  btn.textContent = "Menyimpan...";

  try {
    const res = await callApi("setStatusPretest", { status: statusBaru, durasi: durasi });
    if (res.sukses) {
      statusPretestSaatIni = res.status;
      showToast(true, `Pretest berhasil di-${statusBaru === "BUKA" ? "BUKA" : "TUTUP"}!`, "BERHASIL");
    } else {
      showToast(false, res.pesan || "Gagal mengubah status pretest.", "ERROR");
    }
  } catch (err) {
    showToast(false, "Gagal mengubah status pretest: " + err.message, "ERROR");
  } finally {
    btn.disabled = false;
    updateUISatusPretest();
  }
}

async function simpanDurasiPretest() {
  const durasi = parseInt(document.getElementById("inputDurasiPretest").value, 10) || 5;
  const btn = document.getElementById("btnSetDurasiPretest");

  if (btn) {
    btn.disabled = true;
    btn.textContent = "Menyimpan...";
  }

  try {
    const res = await callApi("setStatusPretest", { status: statusPretestSaatIni, durasi: durasi });
    if (res.sukses) {
      showToast(true, `Durasi pretest diatur menjadi ${res.durasi} menit.`, "TERSIMPAN");
    } else {
      showToast(false, res.pesan || "Gagal menyimpan durasi.", "GAGAL");
    }
  } catch (err) {
    showToast(false, "Gagal menyimpan durasi: " + err.message, "ERROR");
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = "✓ Set";
    }
  }
}