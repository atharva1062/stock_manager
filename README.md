# StockManager Pro | Local Inventory & Stock Management System

A complete, production-ready, and offline-capable stock and inventory management web application for local businesses. Built with a Node.js/Express SQLite backend for local data storage and a Vite + React frontend for a high-performance, responsive, and beautiful user interface.

---

## Key Features
- **Automatic Stock Tracking**: Live quantity updates. Recording a sale decrements stock; recording a purchase increments stock.
- **Low Stock Alerts**: Displays warnings when stock quantities drop below a custom threshold, with an option to instantly trigger a Restock order.
- **Ledger Audit Log**: Keeps a detailed historical timeline of all purchases, sales, and manual quantity adjustments.
- **Custom Category Manager**: Classify stocks into categories (e.g. Raw Materials, Finished Goods, Office Supplies, Custom Groups).
- **Interactive Analytics**: Custom SVG dashboards and charts displaying inventory value and stock distribution without external bloat.
- **Offline Capable**: Stores all data on your PC in a local SQLite file (`database.sqlite`). Runs without requiring an active internet connection.

---

## Local Setup & Run Instructions

### Prerequisites
Make sure you have [Node.js](https://nodejs.org/) (version 18 or above) installed on your PC.

### 1. Install Dependencies
Open a terminal in this root folder (`stock_manager/`) and run:
```bash
npm run install-all
```
*(If using PowerShell, run `npm.cmd run install-all` instead).*

### 2. Run the Application
Start both backend and frontend servers concurrently by running:
```bash
npm run dev
```
*(If using PowerShell, run `npm.cmd run dev` instead).*

This will spin up:
- **Backend API**: `http://localhost:5000`
- **Frontend App**: `http://localhost:5173`

### 3. Log In Credentials
Sign in using the default manager credentials:
- **Username**: `admin`
- **Password**: `admin123`
