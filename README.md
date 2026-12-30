# Supun Arcade guest experience

Use Node 24 and a running local MySQL or MariaDB server. From the project root run

```sh
npm ci
npm ci --prefix server
npm run db:setup
npm run build
npm start
```

Setup uses the local database administrator only to create supun_feedback, tables, 26 initial locations and the application user. Set DB_ADMIN and DB_ADMIN_PASSWORD in your shell if required. Keep the generated .env.mysql.local and .env.admin.local files private. Back them up separately from the repository. The latter contains the initial staff login. Staff passwords in the database are salted scrypt hashes.

- Open http://127.0.0.1:4173/login for staff. Administrators can add managers and change roles. Managers can handle cases and view location QR codes.
- Open http://127.0.0.1:4173/f/RST-01 for a restaurant survey or /f/APT-401 for an apartment.
- Guests can copy the private reference and enter it at /track. Case notes are visible to anyone with that reference. Email replies open in the staff member’s mail app.
- npm run dev runs the Vite development server with the same API. npm test exercises the API against the local database and deletes its own test submission using the setup administrator.

The server listens on loopback. For phone access, put the Node server behind an HTTPS reverse proxy and open the dashboard on that public origin before printing QR codes. Static hosting alone cannot run the API. Sessions are in memory for eight hours and expire on restart. Native shells need a hosted app origin before use.
