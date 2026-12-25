/**
 * js/state.js
 * Menyimpan state aplikasi Cairn dan contoh file bawaan.
 */

export const DEFAULT_FILES = {
  'index.html': `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>Halo dari Cairn</title>
  <link rel="stylesheet" href="style.css" />
</head>
<body>
  <div class="card">
    <h1>Halo, <span>Cairn</span>!</h1>
    <p>Edit kode ini lalu tekan tombol <strong>Run</strong> di kanan atas.</p>
    <button id="btn">Klik saya</button>
  </div>
  <script src="script.js"></script>
</body>
</html>`,

  'style.css': `body {
  margin: 0;
  min-height: 100vh;
  display: grid;
  place-items: center;
  font-family: system-ui, sans-serif;
  background: #1e1f24;
  color: #f7f5f2;
}

.card {
  padding: 28px 32px;
  border-radius: 18px;
  text-align: center;
  background: rgba(247, 245, 242, 0.08);
  border: 1px solid rgba(247, 245, 242, 0.18);
  backdrop-filter: blur(12px);
}

span {
  color: #f25a84;
}

button {
  margin-top: 12px;
  padding: 10px 18px;
  border: none;
  border-radius: 999px;
  background: #e03e6b;
  color: #f7f5f2;
  font-weight: 600;
  cursor: pointer;
}`,

  'script.js': `const btn = document.getElementById('btn');
let count = 0;

btn?.addEventListener('click', () => {
  count++;
  console.log('Tombol diklik ke-' + count);
  btn.textContent = 'Diklik ' + count + 'x';
});`
};

export const state = {
  // Peta path -> isi file (contoh: { "index.html": "...", "src/app.js": "..." })
  files: { ...DEFAULT_FILES },

  // Daftar folder kosong atau yang dibuat manual
  folders: [],

  // Daftar path file yang sedang terbuka di tab bar
  openTabs: ['index.html'],

  // Path file yang sedang aktif di editor
  activeFile: 'index.html',

  // Status UI
  sidebarOpen: window.innerWidth > 768,
  previewOpen: window.innerWidth > 900,
  consoleOpen: true,
  isDirty: false,

  // Listener sederhana agar modul UI bisa ikut update saat state berubah
  listeners: new Set()
};

/**
 * Daftarkan fungsi callback yang dipanggil saat state berubah.
 */
export function subscribe(listener) {
  state.listeners.add(listener);
  return () => state.listeners.delete(listener);
}

/**
 * Beri tahu semua modul yang mendengarkan perubahan state.
 */
export function notify(event = 'update', payload = null) {
  state.listeners.forEach((fn) => fn(event, payload, state));
}

/**
 * Ambil isi file aktif.
 */
export function getActiveContent() {
  if (!state.activeFile) return '';
  return state.files[state.activeFile] ?? '';
}

/**
 * Perbarui isi file tertentu dan tandai state sebagai berubah.
 */
export function updateFileContent(path, content) {
  if (!path) return;
  state.files[path] = content;
  state.isDirty = true;
  notify('content-change', { path, content });
}

/**
 * Deteksi bahasa file berdasarkan ekstensi untuk syntax highlighting.
 */
export function getLanguage(path = '') {
  const ext = path.split('.').pop().toLowerCase();
  switch (ext) {
    case 'html':
    case 'htm':
      return 'html';
    case 'css':
      return 'css';
    case 'js':
    case 'mjs':
    case 'cjs':
      return 'js';
    case 'json':
      return 'json';
    case 'md':
      return 'md';
    default:
      return 'text';
  }
}
