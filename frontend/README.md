# Tazivo Organic — Frontend SPA (Phase 5)

React.js + Vite storefront and customer portal for **Tazivo Organic**.

## Setup & Commands

1. Ensure the Oracle container (`tazivo-oracle-26ai`) and Express backend (`cd backend && npm.cmd run dev` on port `5000`) are running.
2. Install dependencies:
   ```powershell
   cd frontend
   npm.cmd install
   ```
3. Start Vite dev server (proxies `/api` requests to `http://localhost:5000`):
   ```powershell
   npm.cmd run dev
   ```
4. Build production bundle:
   ```powershell
   npm.cmd run build
   ```
