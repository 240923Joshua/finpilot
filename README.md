# FinPilot - Digital Lending & Alternative Credit Assessment Platform

FinPilot is an end-to-end fintech lending platform featuring PyTorch 1D-TCN alternative credit risk scoring, dynamic monthly expense classification, Account Aggregator (AA) cashflow intelligence, automated micro-loan underwriting, and an offline local RAG AI financial advisor powered by Mistral.

---

## ⚡ Quick Start (1-Click Automated Setup)

### 1. Requirements (Before running the installer):
- **Node.js (v18+)**: [https://nodejs.org](https://nodejs.org)
- **Python (v3.9+)**: [https://python.org](https://python.org) *(Check "Add Python to PATH" during install)*

---

### 2. Automatic Installation
Double-click:
```cmd
install_all.bat
```
This script automatically:
- Installs all Node.js backend & Next.js frontend dependencies.
- Installs PyTorch, FastAPI, Uvicorn, and Python ML packages.
- Downloads and installs **Ollama** and pulls the **Mistral** local AI LLM model.
- Initializes the zero-dependency SQLite database (`prisma/dev.db`).
- Compiles TypeScript and builds production bundles.
- Creates a `Start FinPilot` shortcut on your Desktop.

---

### 3. Launching FinPilot
Double-click:
```cmd
start_finpilot.bat
```
All microservices run silently in the background:
- **Visual Dashboard**: `http://localhost:3000`
- **Core Backend API**: `http://localhost:4000` (Swagger docs at `/docs`)
- **PyTorch Credit Scoring**: `http://localhost:8000`
- **RAG AI Advisor**: `http://localhost:8001`

---

### 4. Stopping FinPilot
Double-click:
```cmd
stop_finpilot.bat
```

---

## 👥 Role-Based Portals

- **Borrower / Client Portal (`/login` -> "Client")**:
  - Live Monthly Expenses Tracker with AI Necessity Auto-Classification.
  - Live PyTorch Credit Risk Scoring (340 to 880) with Explainable AI (XAI) feature attributions.
  - Micro-Loan Application with instant EMI calculator.
  - Interactive Mistral AI Financial Advisor.
  - Downloadable official audit & credit score dossiers.

- **Loan Underwriter Portal (`/login` -> "Loan Officer")**:
  - Live Review Queue loaded straight from the SQLite database.
  - Applicant credit risk inspection.
  - One-click loan application approval or rejection with database updates.
