# Day 11 – Google Lighthouse & Largest Contentful Paint (LCP)

## 1. What is Google Lighthouse?
Lighthouse is an automated open-source auditing tool built into Chrome DevTools (and available via CLI) that evaluates web pages across four core categories:
1. **Performance:** Measures loading speed, visual stability, and Largest Contentful Paint (**LCP** — target `<= 2.5s`).
2. **Accessibility:** Checks ARIA labels, color contrast, keyboard navigation, and alt text.
3. **Best Practices:** Checks HTTPS, console errors, safe APIs, and image aspect ratios.
4. **SEO:** Checks `<title>`, meta descriptions, semantic headings, and crawlability.

## 2. Running Lighthouse on Windows 11
1. Build and preview the production Vite bundle:
   ```powershell
   cd client
   npm run build
   npm run preview
   ```
2. Open `http://localhost:5173` in Google Chrome.
3. Press `F12` -> open the **Lighthouse** tab -> select **Desktop** or **Mobile** -> click **Analyze page load**.
