# Chit Fund ERP — Next.js Full-Stack

Unified **Next.js (App Router + API Route Handlers)** Chit Fund ERP with **MongoDB** and **Material UI (MUI)**, mobile-first and desktop-responsive.

## Features
- **Login (`/login`)**: 10-digit mobile + password with HMAC-SHA256 JWT (HTTP-only cookie + Bearer header support) and demo quick-fill pills.
- **Dashboard (`/`)**: Welcome header, Active Cycle Cash/UPI-Bank split, 6-tile KPI grid (Active Chits, Members, Total Seats, Payouts Done, Overdue, Collection Rate %), Portfolio value & commission card, Cash vs Online Donut chart, Collection by Chit bar chart, Attention Needed overdue alert, and chit cards with progress bars.
- **Chit Groups (`/chits`, `/chits/new`)**: Daily / Weekly / Monthly filters, auto end date, cycle count, total per person, first/last due preview.
- **Members (`/members`)**: Jan / Mar / Nov tabs, icon-prefixed **Add Client** modal, masked Aadhaar (`XXXX XXXX 1234`, encrypted at rest with AES-256-GCM), automatic due generation, and Excel (`.xlsx`/`.csv`) bulk import with template download.
- **Collection (`/collection`)**: POS-style desktop table with 1-tap `Pay` button + mobile stacked cards, FIFO oldest-due-first allocation, printable receipts, and WhatsApp share.
- **Member Ledger (`/ledger/[enrolmentId]`)**: Hero summary card, full due schedule, payment history, WhatsApp reminder, Admin-only **cancel-with-reason** (never deleted).
- **Payout & Kulukkal (`/payouts`)**: Requesting member selection, `crypto.randomInt` kulukkal draw saved to audit log, commission % & reduction calculator with automatic **> 7% Chit Funds Act warning**.
- **Day Closing Settlement (`/settlement`)**: Cash denomination counter (`₹500` down to `₹1`), live Cash in Hand vs System Cash Today comparison, saved to audit log.
- **Reports (`/reports`)**: Not paid list, Paid list, Daily collection, Member ledger, Payout history, with **Excel (`.xlsx`)** and **PDF** exports.
- **Users & Audit (`/users`)**: Admin-only user creation/disable and immutable activity log.

## Demo Login Accounts
> Change these passwords before production use.

| Role | Name | Mobile | Password | Access |
|---|---|---|---|---|
| **Admin (Owner)** | Owner (Admin) | `9876543210` | `Admin@123` | All chits, payouts, cancellations, reports, users & audit |
| **In-charge** | Sankar | `9876543211` | `Chit@123` | Jan Chit only |
| **In-charge** | Mohan | `9876543212` | `Chit@123` | Mar Chit only |
| **In-charge** | Kumaran | `9876543213` | `Chit@123` | Nov Chit only |

## Run Locally (Single Command!)
```powershell
pnpm dev
```
Open **http://localhost:3000** (both frontend UI and backend `/api/*` run inside one Next.js server).

> MongoDB must be running at `mongodb://127.0.0.1:27017/chit-fund-erp` (already seeded with 3 chits, 60 enrolments, and ₹37,00,000 total value).
