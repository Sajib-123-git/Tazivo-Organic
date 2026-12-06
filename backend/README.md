# Tazivo Organic — Backend REST API (Phase 3)

Node.js + Express.js backend connected exclusively to **Oracle Database Free 26ai** via **`node-oracledb` Thin Mode**.

## Setup & Commands

1. Copy `.env.example` to `.env` inside `backend/` and configure `DB_USER`, `DB_PASSWORD`, and `DB_CONNECTION_STRING`.
2. Install dependencies:
   ```powershell
   cd backend
   npm.cmd install
   ```
3. Verify Oracle Thin Mode connectivity:
   ```powershell
   npm.cmd run test:db
   ```
4. Start the API server:
   ```powershell
   npm.cmd run dev
   ```
5. Run automated API integration tests:
   ```powershell
   npm.cmd run test:api
   ```

Full endpoint specifications are documented in [../docs/api-documentation.md](../docs/api-documentation.md).
