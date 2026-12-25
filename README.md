# Cairn

A simple web-based IDE for writing, editing, and running **HTML**, **CSS**, and **JavaScript** directly in the browser or on Android (APK/PWA).

## Build as an Android APK

### 1. Via PWABuilder (Recommended)
1. Upload all **Cairn** files to a GitHub repository and enable **GitHub Pages**.
2. Open [pwabuilder.com](https://www.pwabuilder.com/) and enter your GitHub Pages URL.
3. Click **Package for Stores** → select **Android**.
4. Set the app name (`Cairn`) and package ID (e.g., `com.cairn.ide`), then click **Generate Package** to download the `.apk`.

### 2. Via Web2App / Website 2 APK Builder
1. Use your GitHub Pages URL or load the local project folder (`index.html` as the entry point).
2. Set the app icon using `assets/icons/icon-512.png`.
3. Make sure **JavaScript**, **DOM Storage**, and **File Access** are enabled.
4. Click **Build** to generate the `.apk`.

## Roadmap
- [x] Nested file explorer (create, rename, delete files & folders)
- [x] Syntax highlighting (HTML, CSS, JS, JSON, Markdown)
- [x] Live preview with draggable split-view & mini console
- [x] Auto-save with IndexedDB / localStorage (offline-ready PWA)
- [x] Load folder from device & export/import `.zip` projects
- [x] Command palette (`Ctrl+P`) & mobile quick-symbol bar
- [x] Liquid Glass + Optical Lens UI (Gray, Pure Milk, Raspberry)
- [ ] Search and replace text inside the active file
- [ ] Additional themes and editor font size settings
- [ ] Automatic code formatting (HTML/CSS/JS)
- [ ] Direct GitHub repository sync
- [ ] Basic auto-complete (Emmet & HTML/CSS/JS snippets)
- [ ] Extended undo/redo history
