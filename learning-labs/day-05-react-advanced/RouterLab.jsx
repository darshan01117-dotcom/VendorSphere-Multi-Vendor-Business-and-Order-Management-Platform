import { Link, MemoryRouter, Route, Routes } from "react-router-dom";

// Topic 22: React Router – Navigation without full page reload
function LabHomePage() {
  return (
    <p className="text-sm text-slate-700">
      <strong>Home View:</strong> Switched instantaneously without reloading the browser document.
    </p>
  );
}

function LabAboutPage() {
  return (
    <p className="text-sm text-slate-700">
      <strong>About View:</strong> Rendered cleanly by React Router matching <code>/about</code>.
    </p>
  );
}

export default function RouterLab() {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h3 className="text-base font-bold text-slate-900">
        Topic 22: React Router (Home &amp; About Lab)
      </h3>
      <p className="mt-1 text-sm text-slate-600">
        Uses an isolated MemoryRouter inside this lab so it runs independently alongside the main
        app.
      </p>

      <MemoryRouter initialEntries={["/"]}>
        <nav className="mt-3 flex gap-2 border-b border-slate-200 pb-2">
          <Link
            to="/"
            className="rounded-md bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-800 hover:bg-blue-600 hover:text-white"
          >
            Home
          </Link>
          <Link
            to="/about"
            className="rounded-md bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-800 hover:bg-blue-600 hover:text-white"
          >
            About
          </Link>
        </nav>

        <div className="mt-3 rounded-lg bg-slate-50 p-3">
          <Routes>
            <Route path="/" element={<LabHomePage />} />
            <Route path="/about" element={<LabAboutPage />} />
          </Routes>
        </div>
      </MemoryRouter>
    </section>
  );
}
