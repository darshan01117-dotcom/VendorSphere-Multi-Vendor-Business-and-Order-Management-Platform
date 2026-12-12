# Remaining Issues and Manual Actions

1. **Port `5000` Occupied by Unrelated External Process (`PID 33100`):**
   - Stop `PID 33100` (`Stop-Process -Id 33100`) if you are finished with that separate server, then run `npm --prefix server run dev` and `npm --prefix client run dev`.
2. **Docker Runtime Verification (`BLOCKED`):**
   - Start **Docker Desktop**, then run `docker compose build` and `docker compose up -d`.
3. **Chrome Lighthouse & Live Multi-Viewport Responsive Inspection (`NOT VERIFIED`):**
   - Open `http://localhost:5173` in Google Chrome, toggle responsive viewports (`360px`, `768px`, `1440px`) and run **Lighthouse** under DevTools (`F12`).
4. **Optional Non-Breaking Dependency Advisories (`INFORMATIONAL`):**
   - `zod <4.6.6` and `react-router` v6 advisories require breaking major upgrades (`zod@4`, `react-router-dom@7`) deferred to preserve stability.
