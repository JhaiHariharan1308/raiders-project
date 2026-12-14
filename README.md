# DRIVARZ — Acting Driver Agency Management Platform

> **Your Car. Our Professional Driver.** (drivarz.com • drivarz.in)

DRIVARZ is a production-structured web platform for an **Acting Driver Agency** serving **Namakkal, Paramathi Velur, and surrounding 50 km radius** — customers own their own vehicles and book verified professional drivers through the agency. The agency manages driver onboarding, verification, dispatch assignment, OTP-secured trip tracking, backend fare calculation, payments, driver earnings/payouts, and customer support.

---

## Key Features

### 1. Public Marketing Website
- Home with live quick-booking fare estimate widget
- How It Works, Services, Pricing (live rules from backend), Safety, About Us, FAQ, Contact
- Customer Login & Registration
- Multi-step Driver Onboarding & Restricted Document Upload (`/driver/register`)

### 2. Customer Portal (`/customer`)
- Dashboard with KPIs, upcoming booking, and notifications
- Full Booking Form with backend-only fare calculation
- Active Bookings (status tracking, OTP display, customer cancellation, payment)
- Booking History, Payments, Saved Locations, Support Tickets, Profile & Settings

### 3. Driver Portal (`/driver`)
- Mobile-first dashboard with Online/Offline availability toggle
- Booking Requests (Accept / Reject with reason)
- Step-gated Active Trip Workflow (`EN_ROUTE` -> `ARRIVED` -> Customer OTP verification -> `TRIP_STARTED` -> `TRIP_IN_PROGRESS` -> `TRIP_COMPLETED`)
- Assignments, Trip History, Earnings & Payouts, Availability, Profile, Documents, Support

### 4. Admin / Dispatcher Portal (`/admin`)
- Operations Dashboard with KPIs, charts, and driver performance
- Smart Dispatch Queue with multi-factor driver eligibility matching & reassignment
- Bookings, Trips, Customers, Drivers (Approve / Reject / Suspend + Restricted Document Review)
- Payments, Driver Earnings, Payouts, Pricing Rules Editor, Service Areas
- Support Ticket Management, Notifications, Audit Logs, Reports, System Settings

---

## Tech Stack

- **Frontend:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4, Lucide Icons, React Hook Form, Zod, Jose (JWT)
- **Backend (Demo Mode):** In-memory TypeScript service (`DemoProvider`) with PBKDF2-SHA256 auth
- **Backend (Live Mode):** Google Apps Script Web App (`gas-backend/`) + Google Sheets (20 tabs) + Google Drive (restricted folder for driver documents)

---

## Quick Start (Local Demo Mode)

On Windows, simply extract the zip folder and double-click **`START-DRIVARZ.bat`**, or run in terminal:

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

### Demo Credentials
- **Admin:** `admin@drivarz.demo` / `Admin@123`
- **Customer:** `customer@drivarz.demo` / `Customer@123`
- **Driver:** `driver@drivarz.demo` / `Driver@123`

---

## Deploying Live Mode (Google Sheets + Google Apps Script)

1. Create a Google Sheet named `DRIVARZ_AGENCY_DATABASE`.
2. Create a Google Drive folder for restricted driver documents (keep sharing **Restricted**).
3. Open **Extensions -> Apps Script** (or create a standalone Apps Script project) and copy all files from `gas-backend/` (`appsscript.json` and all `.gs` files).
4. In Apps Script **Project Settings -> Script Properties**, set:
   - `SPREADSHEET_ID`: Your Google Sheet ID
   - `API_SECRET`: A strong 16+ character secret matching `APPS_SCRIPT_API_SECRET`
   - `RESTRICTED_DOCS_FOLDER_ID`: Your restricted Google Drive folder ID
5. Run `setupDatabase()` once in the Apps Script editor to initialize all 20 sheet tabs and seed default data.
6. Click **Deploy -> New deployment -> Web app**:
   - Execute as: **Me**
   - Who has access: **Anyone** (protected by `API_SECRET` on every `doPost` call)
7. Copy the Web App URL into `.env.local` (or Vercel Environment Variables):
   ```env
   BACKEND_MODE=live
   APPS_SCRIPT_WEB_APP_URL=https://script.google.com/macros/s/.../exec
   APPS_SCRIPT_API_SECRET=your-secret
   AUTH_SESSION_SECRET=your-32-plus-char-jwt-secret
   ```

---

## Google Maps SDK & Real Street Tiles

By default, DRIVARZ renders an interactive **Street & Satellite map** (via Leaflet + OpenStreetMap/CARTO tiles + OSRM driving routes) alongside a zero-network **100 km Offline Map** fallback (`public/offline-map/namakkal-velur-100km.json`) and one-tap **Open in Google Maps** links.

To enable the official **Google Maps JavaScript SDK** (with Google Places Autocomplete and Google Directions) natively inside the portal:

```env
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=your-google-cloud-maps-js-api-key
```

---

## Scripts

- `pnpm dev` — Start development server
- `pnpm typecheck` — Run TypeScript compiler check
- `pnpm build` — Production build
- `pnpm lint` — Run ESLint
