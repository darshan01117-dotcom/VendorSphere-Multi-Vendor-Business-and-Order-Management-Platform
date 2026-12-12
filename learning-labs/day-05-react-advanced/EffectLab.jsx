import { useEffect, useState } from "react";

// Topic 19: useEffect – API Fetching (Simulated local fallback if backend isn't running)
function fetchSampleVendorNotice() {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve({
        source: "Simulated Async API Promise",
        vendorsOnline: 2,
        timestamp: new Date().toLocaleTimeString(),
      });
    }, 350);
  });
}

export default function EffectLab() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);

    async function load() {
      const result = await fetchSampleVendorNotice();
      if (active) {
        setData(result);
        setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [reloadTick]);

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h3 className="text-base font-bold text-slate-900">
        Topic 19: useEffect – Fetching Async Data
      </h3>
      <p className="mt-1 text-sm text-slate-600">
        Runs side effects after render and cleans up stale subscriptions cleanly.
      </p>

      <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm">
        {loading ? (
          <span className="text-blue-600 font-medium">Loading async payload...</span>
        ) : (
          <pre className="text-xs text-slate-800">{JSON.stringify(data, null, 2)}</pre>
        )}
      </div>

      <button
        type="button"
        onClick={() => setReloadTick((n) => n + 1)}
        className="mt-3 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
      >
        Re-run useEffect Fetch
      </button>
    </section>
  );
}
