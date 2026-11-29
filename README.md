# Audio Time Marker

A static, offline-capable Progressive Web App (PWA) for marking audio segment **Start** and **End** timestamps (`M:SS`) and exporting exact **TSV**, **CSV**, or **XLSX** files for educational applications.

- **100% Client-Side & Private:** Audio files are opened locally from your device and never uploaded to any server.
- **Bilingual UI:** Switch smoothly between **English** and **Myanmar (Unicode)** at any time without losing audio or data.
- **Autosave & Resume:** Saves audio and marked rows locally in IndexedDB so work survives refreshes and works offline.
- **Exact Output Format:** Always exports English headers `Start` and `End` with `M:SS` timestamps (and plain-text `@` cells in XLSX).

---

## Run Locally

### Requirements
- Node.js LTS (v20 or newer)

### Commands

```bash
# 1. Install dependencies
npm install

# 2. Start local development server (http://localhost:3000)
npm run dev

# 3. Run unit tests
npm test

# 4. Build static production site to dist/
npm run build

# 5. Preview the production build locally
npm run preview
```

---

## Deploy to GitHub Pages

This project is pre-configured with relative paths (`base: './'`) so it works cleanly at `https://USERNAME.github.io/REPO/`.

### Steps

1. Create a new repository on GitHub (for example, `audio-time-marker`).
2. Upload all project files (or push them to the `main` branch), making sure `.github/workflows/deploy.yml` is included.
3. On GitHub, open your repository and go to **Settings → Pages**.
4. Under **Build and deployment → Source**, choose **GitHub Actions**.
5. Push a commit to `main` (or go to the **Actions** tab and click **Run workflow** on *Deploy to GitHub Pages*).
6. Once the workflow finishes, your live HTTPS PWA URL will appear in the workflow summary and under **Settings → Pages**.

### GitHub Actions Workflow (`.github/workflows/deploy.yml`)

If the `.github` folder was not uploaded when using ZIP upload, create `.github/workflows/deploy.yml` on GitHub with this exact content:

```yaml
name: Deploy to GitHub Pages
on:
  push:
    branches: ['main']
  workflow_dispatch:
permissions:
  contents: read
  pages: write
  id-token: write
concurrency:
  group: 'pages'
  cancel-in-progress: true
jobs:
  deploy:
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: lts/*
      - name: Install dependencies
        run: if [ -f package-lock.json ]; then npm ci; else npm install; fi
      - name: Build
        run: npm run build
      - uses: actions/configure-pages@v6
      - uses: actions/upload-pages-artifact@v5
        with:
          path: './dist'
      - id: deployment
        uses: actions/deploy-pages@v5
```
