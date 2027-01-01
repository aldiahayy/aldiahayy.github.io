async function muatDaftarDokumen() {
  const wadahPeserta = document.getElementById("daftarMateriContainer");
  if (!wadahPeserta) return;

  wadahPeserta.innerHTML = `<p class="text-muted">Memuat daftar materi...</p>`;

  try {
    const res = await callApi("getDokumen");
    if (!res.sukses || !res.data || res.data.length === 0) {
      wadahPeserta.innerHTML = `<p class="text-muted">Belum ada materi yang diupload.</p>`;
      return;
    }

    localStorage.setItem("cache_dokumen", JSON.stringify(res.data));

    const perFolder = {};
    res.data.forEach((d) => {
      const f = d.folder || "Umum";
      if (!perFolder[f]) perFolder[f] = [];
      perFolder[f].push(d);
    });

    wadahPeserta.innerHTML = Object.keys(perFolder).map((namaFolder) => `
      <div class="folder-group mb-12">
        <h3 class="folder-title">📁 ${namaFolder} (${perFolder[namaFolder].length})</h3>
        ${perFolder[namaFolder].map((d) => `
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
        `).join("")}
      </div>
    `).join("");
  } catch (err) {
    wadahPeserta.innerHTML = `<p class="text-muted">Gagal memuat materi: ${err.message}</p>`;
  }
}

window.addEventListener("DOMContentLoaded", () => {
  muatDaftarDokumen();
});