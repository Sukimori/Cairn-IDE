# Cairn

A simple web-based IDE for writing, editing, and running **HTML**, **CSS**, and **JavaScript** directly in the browser or on Android (APK/PWA).

**Live Demo:** [Try Cairn here](https://dmaswinata.github.io/Cairn-IDE/)

## Build as an Android APK

- **PWABuilder:** Deploy to GitHub Pages, paste the URL into [pwabuilder.com](https://www.pwabuilder.com/), then select **Android** → **Generate Package**.
- **Web2App:** Import your GitHub Pages URL or local folder (`index.html`), set `assets/icons/icon-512.png` as the icon, enable **JS / DOM Storage / File Access**, and build.

## Build APK dengan GitHub Actions
Buka tab **Actions** → **Build APK** → **Run workflow**, lalu unduh artifact **Cairn-APK**.

## Roadmap
- [x] Nested file explorer
- [x] Syntax highlighting (HTML, CSS, JS, JSON, Markdown)
- [x] Live preview dengan split-view & mini console
- [x] Auto-save (IndexedDB / localStorage)
- [x] Impor/ekspor `.zip`
- [x] Command palette & quick-symbol bar
- [x] Cari & ganti
- [x] Format kode (HTML/CSS/JS/JSON)
- [x] Snippet dengan Tab
- [x] Tema Raspberry, Gray, Pure Milk & ukuran font
- [x] Menu pengaturan
- [x] Build APK lewat GitHub Actions
- [ ] Efek optical lens yang lebih lengkap
- [ ] Riwayat undo per file
- [ ] Buka folder penuh di APK
- [ ] Sinkronisasi GitHub
- [ ] AI helper dengan API key sendiri
- [ ] Ekstensi/plugin VS Code (perlu dikaji)
