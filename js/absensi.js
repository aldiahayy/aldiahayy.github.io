let streamKamera = null;
let hasilFotoKamera = null;
let facingModeKamera = "environment";
let statusAbsenSaatIni = "TUTUP";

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
// STATUS BUKA / TUTUP ABSENSI
// ==========================================
function perbaruiUIAbsen(status) {
  statusAbsenSaatIni = status;
  localStorage.setItem("cache_status_absen", status);

  const isBuka = status === "BUKA";
  const loadingEl = document.getElementById("loadingAbsen");
  const infoTutup = document.getElementById("infoAbsenTutup");
  const formWrap = document.getElementById("formAbsensiWrap");

  if (loadingEl) loadingEl.classList.add("hidden");
  if (infoTutup) infoTutup.classList.toggle("hidden", isBuka);
  if (formWrap) formWrap.classList.toggle("hidden", !isBuka);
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

// ==========================================
// KIRIM ABSENSI + GAMBAR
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

window.addEventListener("DOMContentLoaded", () => {
  const cacheStatus = localStorage.getItem("cache_status_absen");
  if (cacheStatus) perbaruiUIAbsen(cacheStatus);

  muatStatusAbsen();

  setInterval(() => {
    if (!document.hidden) muatStatusAbsen();
  }, 7000);
});