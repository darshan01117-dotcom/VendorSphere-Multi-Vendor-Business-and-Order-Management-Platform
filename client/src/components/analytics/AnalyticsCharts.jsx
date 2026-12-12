import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatINRFromPaise } from "../../utils/formatters.js";

const PIE_COLORS = ["#1d4ed8", "#0f172a", "#059669", "#d97706", "#dc2626", "#64748b", "#7c3aed"];

function formatRupeeAxis(paise) {
  const rupees = Math.round(Number(paise || 0) / 100);
  if (rupees >= 100000) return `₹${(rupees / 100000).toFixed(1)}L`;
  if (rupees >= 1000) return `₹${(rupees / 1000).toFixed(1)}k`;
  return `₹${rupees}`;
}

function CurrencyTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-md">
      {label && <p className="mb-1 font-semibold text-navy-950">{label}</p>}
      {payload.map((entry) => (
        <p key={entry.dataKey} className="text-slate-700">
          <span className="font-medium">{entry.name}: </span>
          <span className="font-semibold text-navy-950">
            {String(entry.dataKey).toLowerCase().includes("paise")
              ? formatINRFromPaise(entry.value)
              : entry.value}
          </span>
        </p>
      ))}
    </div>
  );
}

export function SalesLineChart({ data = [], dataKey = "salesPaise", name = "Sales (INR)" }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={{ top: 8, right: 16, left: 4, bottom: 4 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
        <XAxis dataKey="period" tick={{ fontSize: 11, fill: "#64748b" }} />
        <YAxis tickFormatter={formatRupeeAxis} tick={{ fontSize: 11, fill: "#64748b" }} />
        <Tooltip content={<CurrencyTooltip />} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Line
          type="monotone"
          dataKey={dataKey}
          name={name}
          stroke="#1d4ed8"
          strokeWidth={2.5}
          dot={{ r: 3 }}
          activeDot={{ r: 5 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function RevenueAreaChart({ data = [] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 8, right: 16, left: 4, bottom: 4 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
        <XAxis dataKey="period" tick={{ fontSize: 11, fill: "#64748b" }} />
        <YAxis tickFormatter={formatRupeeAxis} tick={{ fontSize: 11, fill: "#64748b" }} />
        <Tooltip content={<CurrencyTooltip />} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Area
          type="monotone"
          dataKey="gmvPaise"
          name="GMV"
          stroke="#1d4ed8"
          fill="#dbeafe"
          strokeWidth={2}
        />
        <Area
          type="monotone"
          dataKey="commissionPaise"
          name="Platform Commission"
          stroke="#059669"
          fill="#d1fae5"
          strokeWidth={2}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function OrdersBarChart({ data = [] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 4 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
        <XAxis dataKey="period" tick={{ fontSize: 11, fill: "#64748b" }} />
        <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#64748b" }} />
        <Tooltip content={<CurrencyTooltip />} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Bar dataKey="deliveredOrders" name="Delivered" fill="#059669" radius={[4, 4, 0, 0]} />
        <Bar dataKey="cancelledOrders" name="Cancelled" fill="#dc2626" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function OrderStatusPieChart({ data = [] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <PieChart>
        <Pie
          data={data}
          dataKey="count"
          nameKey="status"
          cx="50%"
          cy="50%"
          outerRadius={88}
          label={({ status, count }) => `${status} (${count})`}
        >
          {data.map((entry, idx) => (
            <Cell key={entry.status || idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
          ))}
        </Pie>
        <Tooltip />
        <Legend wrapperStyle={{ fontSize: 12 }} />
      </PieChart>
    </ResponsiveContainer>
  );
}

export function VendorComparisonChart({ data = [] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 8, right: 16, left: 4, bottom: 4 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
        <XAxis dataKey="vendorName" tick={{ fontSize: 11, fill: "#64748b" }} />
        <YAxis tickFormatter={formatRupeeAxis} tick={{ fontSize: 11, fill: "#64748b" }} />
        <Tooltip content={<CurrencyTooltip />} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Bar dataKey="grossSalesPaise" name="Gross Sales" fill="#1d4ed8" radius={[4, 4, 0, 0]} />
        <Bar dataKey="vendorEarningsPaise" name="Vendor Earnings" fill="#059669" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function ProductPerformanceChart({ data = [] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 4 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
        <XAxis dataKey="productName" tick={{ fontSize: 11, fill: "#64748b" }} />
        <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#64748b" }} />
        <Tooltip />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Bar dataKey="salesCount" name="Units Sold" fill="#1d4ed8" radius={[4, 4, 0, 0]} />
        <Bar dataKey="stock" name="Current Stock" fill="#0f172a" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
