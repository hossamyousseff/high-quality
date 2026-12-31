# High Quality Volleyball Academy — attendance website (design)

## Intent
Replace paper attendance. Each player has an account (ID + password) and a personal QR.
At every training the coach scans the QR; attendance is recorded and the player's full
card appears (name, position, sessions count, last attendance, subscription state).

## Decisions (from the user)
- A website, not a phone-only app.
- Backend: Google Sheets + Google Apps Script web app (free, data visible as a sheet).
- Players can only view their own data (no editing).
- v1 = the basics: accounts, scan, attendance, player profile, subscription status, absence alerts.

## Approaches considered
1. **Google Sheets + Apps Script** — chosen: free, no server, coach can open the sheet.
2. Supabase + Vercel — faster, custom domain, but more setup and data not in a sheet.
3. Own Node server — paid hosting + maintenance; too heavy.

## Design
- Sheets: `Players`, `Attendance`, `Admins` (created automatically).
- Roles: admin (coach) and player. First visit creates the first admin account.
- Passwords stored salted + hashed; login returns a signed token (60 days); resetting a
  password invalidates old player tokens.
- Player IDs auto: `HQ-0001`, … ; password auto 6 digits (or set by admin).
- QR encodes the site URL + `?p=HQ-0001`, so it works two ways:
  in-site camera scanner, or the phone's normal camera opening the link (coach logged in).
- One check-in per player per day (second scan shows "already recorded").
- Scan card warns if subscription expired or player inactive.
- Admin pages: Scan · Today (present/absent) · Players (add/edit/QR/print card/reset
  password/renew subscription/deactivate) · Absences (no attendance for N days + WhatsApp parent).
- Player page: profile, QR, total sessions, this month, attendance history, subscription.
- Photos: resized in the browser and stored in the sheet (small JPEG).

## Builder's calls
Cairo timezone; Arabic RTL UI; deactivate instead of delete to keep history.
