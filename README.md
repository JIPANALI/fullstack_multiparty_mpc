# 🔐 Solana FROST MPC Wallet (Turborepo)

A high-performance, Full-Stack Multi-Party Computation (MPC) wallet infrastructure for the Solana blockchain. 

This project uses a Threshold Signature Scheme (TSS) powered by a Rust/WebAssembly (WASM) implementation of the FROST protocol. It distributes private key shares across multiple backend nodes, ensuring that a full private key never exists in a single location, while still generating mathematically perfect Ed25519 signatures validated by the Solana network.

## 🏗 Architecture Overview

This project is structured as a monorepo using **Turborepo** to manage multiple Node.js applications and shared packages:

* **`apps/primary_backend`**: The main user-facing Express API (Handles Auth & orchestrates MPC signatures). Runs on Port `3004`.
* **`apps/mpc_server_1`**: MPC Node 1. Holds Key Share A. Runs on Port `3001`.
* **`apps/mpc_server_2`**: MPC Node 2. Holds Key Share B. Runs on Port `3002`.
* **`apps/mpc_server_3`**: MPC Node 3. Holds Key Share B. Runs on Port `3003`.
* **`packages/solana-mpc-tss`**: The shared TypeScript library handling API routing and payload formatting.
* **`packages/db`**: Shared Prisma database schemas for Primary, MPC1,MPC2 and MPC3 databases.

---

## ⚙️ Prerequisites

Before you begin, ensure you have the following installed:
* **Node.js** (v18+)
* **PostgreSQL** (Running locally or via Docker)
* **Rust & Cargo** (For compiling the cryptography engine)
* **wasm-pack** (`cargo install wasm-pack`)

---

## 🔐 Environment Variables (`.env`)

Create a `.env` file in the root of your workspace (or inside the respective `apps/` folders depending on your setup strategy). 

```env
# --- Primary Backend ---
PORT=3004
BETTER_AUTH_URL=http://localhost:3004
BETTER_AUTH_SECRET=your_super_secret_auth_string_here

# --- Database URLs (Requires 3 logical databases) ---
PRIMARY_DATABASE_URL="postgresql://user:password@localhost:5432/primary_db"
MPC1_DATABASE_URL="postgresql://user:password@localhost:5432/mpc1_db"
MPC2_DATABASE_URL="postgresql://user:password@localhost:5432/mpc2_db"
MPC3_DATABASE_URL="postgresql://user:password@localhost:5432/mpc3_db"

# --- Solana Network ---
SOLANA_NETWORK=devnet