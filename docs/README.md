# Tazivo Organic — Phase 1 Documentation Index

**Project Title:** Tazivo Organic — Farm-to-Consumer Organic Grocery E-commerce Management System  
**Phase:** Phase 1 — Project Planning & Architecture  
**Technology Stack:** React.js + Vite | Node.js + Express.js | Oracle Database Free 26ai (`node-oracledb` Thin Mode) | Docker Desktop

---

## Documentation Structure

| Document | File | Purpose |
| :--- | :--- | :--- |
| **1. Project Analysis & SRS** | [01-project-analysis-and-srs.md](./01-project-analysis-and-srs.md) | Problem statement, domain analysis, stakeholder/role matrix, complete Software Requirements Specification (SRS), and detailed Functional & Non-Functional Requirements. |
| **2. System Architecture** | [02-system-architecture.md](./02-system-architecture.md) | Three-tier architecture, component interactions, Oracle Thin Mode connection pooling, JWT + RBAC security design, transaction boundaries, and Docker container topology. |
| **3. System Diagrams** | [03-diagrams.md](./03-diagrams.md) | Use Case diagrams, Data Flow Diagrams (DFD Level 0 & Level 1), and Activity Diagrams for core workflows. |
| **4. Scalable Folder Structure** | [04-folder-structure.md](./04-folder-structure.md) | Separated `frontend/`, `backend/`, `database/`, and `docs/` directory layout with module responsibilities. |
| **5. Development Roadmap** | [05-development-roadmap.md](./05-development-roadmap.md) | Complete 10-phase roadmap detailing deliverables, dependencies, and exit criteria per phase. |
| **6. Technical Decisions (ADRs)** | [06-technical-decisions.md](./06-technical-decisions.md) | Architecture Decision Records explaining why each technology, pattern, and architectural boundary was chosen. |

---

## Architectural Guardrails (Permanent Project Rules)

1. **Oracle Database Free 26ai** running in **Docker Desktop** is the **only primary database** (no MongoDB, MySQL, or SQLite).
2. **`node-oracledb` Thin Mode** is used for database connectivity (pure JavaScript, zero Oracle Instant Client dependency).
3. **Strict Separation of Concerns:** `frontend/`, `backend/`, and `database/` reside in distinct top-level directories.
4. **Role-Based Access Control (RBAC):** Three distinct roles — `Customer`, `Farmer/Supplier`, and `Admin`.
5. **Phase-Gated Execution:** Application source code and database schemas will be implemented in Phases 2–8 after Phase 1 approval.
