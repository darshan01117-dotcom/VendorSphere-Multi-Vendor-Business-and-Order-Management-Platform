// Topic 42: Cookies & HttpOnly Cookies (XSS-Safe Session Transport)
import { createRequire } from "node:module";

const require = createRequire(new URL("../../server/package.json", import.meta.url));
const express = require("express");
const cookieParser = require("cookie-parser");

export async function runHttpOnlyCookieDemo() {
  console.log("\n=== Topic 42: Cookies & HttpOnly Cookies ===");
  const app = express();
  app.use(cookieParser());

  app.post("/lab/set-cookie", (req, res) => {
    res.cookie("lab_session", "signed_jwt_placeholder", {
      httpOnly: true, // Hidden from browser document.cookie JS!
      sameSite: "lax",
      secure: false, // Set true over HTTPS production
    });
    res.status(200).json({ success: true, message: "HttpOnly cookie set" });
  });

  app.get("/lab/read-cookie", (req, res) => {
    res.status(200).json({
      success: true,
      serverSawCookie: req.cookies.lab_session || null,
    });
  });

  await new Promise((resolve) => {
    const server = app.listen(0, async () => {
      const base = `http://127.0.0.1:${server.address().port}`;
      const setRes = await fetch(`${base}/lab/set-cookie`, { method: "POST" });
      const rawSetCookie = setRes.headers.get("set-cookie");
      console.log("Set-Cookie header flags:", rawSetCookie);
      console.log("Contains HttpOnly?", /HttpOnly/i.test(rawSetCookie));

      const cookiePair = rawSetCookie.split(";")[0];
      const readRes = await fetch(`${base}/lab/read-cookie`, {
        headers: { Cookie: cookiePair },
      });
      console.log("Server verified cookie:", await readRes.json());
      server.close(resolve);
    });
  });
}
