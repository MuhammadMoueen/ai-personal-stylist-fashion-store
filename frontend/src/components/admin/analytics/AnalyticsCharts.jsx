import { CalendarDays, ChevronDown } from "lucide-react";

export function SalesOverviewChart({ dateRange, rangeOpen, onToggleRange, onSelectRange, sales = null }) {
  const salesValues = sales?.series?.map((point) => Number(point.revenue || 0)) || [];
  const width = 680;
  const height = 260;
  const left = 62;
  const right = 655;
  const top = 18;
  const bottom = 220;
  const max = Math.max(...salesValues, 1);
  const x = (index) =>
    left + (index * (right - left)) / (salesValues.length - 1);
  const y = (value) => bottom - (value / max) * (bottom - top);
  const points = salesValues.map((value, index) => `${x(index)},${y(value)}`).join(" ");
  const area = `${left},${bottom} ${points} ${right},${bottom}`;

  return (
    <article className="min-w-0 rounded-[16px] border border-[#eee5d7] bg-[#fffaf4] p-5 shadow-[0_3px_10px_rgba(73,45,20,.035)]">
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-[17px] font-extrabold text-[#302319]">Sales Overview</h2>
        <div className="relative">
          <button
            type="button"
            onClick={onToggleRange}
            aria-expanded={rangeOpen}
            className="hidden h-9 items-center gap-2 rounded-[9px] border border-[#eadbc7] bg-white px-3 text-[11px] font-bold sm:flex"
          >
            <CalendarDays size={15} aria-hidden="true" />
            {dateRange}
            <ChevronDown size={14} aria-hidden="true" />
          </button>
          {rangeOpen && (
            <div className="absolute right-0 top-full z-20 mt-1 w-[210px] rounded-[10px] border border-[#eadbc7] bg-white p-1 shadow-lg">
              {["Nov 1, 2026 – Nov 30, 2026", "Oct 1, 2026 – Oct 31, 2026", "Sep 1, 2026 – Sep 30, 2026"].map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => onSelectRange(option)}
                  className="block w-full rounded-md px-3 py-2 text-left text-[11px] font-bold text-[#302319] hover:bg-[#f7eadb]"
                >
                  {option}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="mt-3 overflow-hidden">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label="Paid sales trend"
          className="h-[260px] w-full"
        >
          <defs>
            <linearGradient id="analyticsSalesFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#dfad55" stopOpacity=".42" />
              <stop offset="100%" stopColor="#dfad55" stopOpacity=".06" />
            </linearGradient>
          </defs>
          {[0, 0.25, 0.5, 0.75, 1].map((fraction) => {
            const value = max * fraction;
            return (
            <g key={value}>
              <line x1={left} x2={right} y1={y(value)} y2={y(value)} stroke="#e9dfcf" strokeWidth="1" />
              <text x="54" y={y(value) + 4} textAnchor="end" fontSize="10" fill="#604f40">
                Rs. {value === 0 ? "0" : value >= 1000 ? `${Math.round(value / 1000)}K` : Math.round(value)}
              </text>
            </g>
            );
          })}
          <polygon points={area} fill="url(#analyticsSalesFill)" />
          <polyline
            points={points}
            fill="none"
            stroke="#cf902c"
            strokeWidth="3"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          {salesValues.map((value, index) => (
            <circle
              key={index}
              cx={x(index)}
              cy={y(value)}
              r="3.5"
              fill="#fffaf4"
              stroke="#cf902c"
              strokeWidth="2"
            />
          ))}
          {(sales?.series || []).filter((_, index, all) => index % Math.max(1, Math.ceil(all.length / 6)) === 0).map((point) => (
            <text
              key={point.date}
              x={left + ((sales.series.findIndex((item) => item.date === point.date)) * (right - left)) / Math.max(1, sales.series.length - 1)}
              y="244"
              textAnchor="middle"
              fontSize="10"
              fill="#604f40"
            >
              {point.date.slice(5)}
            </text>
          ))}
        </svg>
      </div>
    </article>
  );
}

export function OrdersStatusChart({ overview = null }) {
  const segments = [
    { label: "Delivered", count: overview?.completed_orders || 0, dot: "bg-[#78cf68]" },
    { label: "Pending", count: overview?.pending_orders || 0, dot: "bg-[#eeb54d]" },
    { label: "Cancelled", count: overview?.cancelled_orders || 0, dot: "bg-[#e66d62]" },
  ];
  const total = segments.reduce((sum, segment) => sum + segment.count, 0);
  const deliveredPercent = total ? (segments[0].count / total) * 100 : 0;
  const pendingPercent = total ? deliveredPercent + (segments[1].count / total) * 100 : 0;
  const pieStyle = {
    background: `conic-gradient(#78cf68 0% ${deliveredPercent}%, #eeb54d ${deliveredPercent}% ${pendingPercent}%, #e66d62 ${pendingPercent}% 100%)`,
  };

  return (
    <article className="min-w-0 rounded-[16px] border border-[#eee5d7] bg-[#fffaf4] p-5 shadow-[0_3px_10px_rgba(73,45,20,.035)]">
      <h2 className="flex items-center gap-2 text-[17px] font-extrabold text-[#302319]">
        <span aria-hidden="true" className="text-[#704316]">▣</span>
        Orders by Status
      </h2>
      <div className="mt-4 grid items-center gap-5 sm:grid-cols-[210px_minmax(150px,1fr)]">
        <div className="relative mx-auto h-[190px] w-[190px] rounded-full" style={pieStyle}>
          <div className="absolute inset-[42px] grid place-items-center rounded-full bg-[#fffaf4] text-center">
            <div>
              <p className="text-[23px] font-extrabold leading-none text-[#241a11]">{total}</p>
              <p className="mt-1 text-[12px] font-bold text-[#604f40]">Orders</p>
            </div>
          </div>
        </div>
        <div className="grid gap-3">
          {segments.map((segment) => (
            <div key={segment.label} className="grid grid-cols-[10px_1fr_auto] items-center gap-2 text-[12px]">
              <span className={`h-2.5 w-2.5 rounded-full ${segment.dot}`} />
              <span className="font-bold text-[#604f40]">{segment.label}</span>
              <span className="font-extrabold text-[#302319]">{segment.count}</span>
            </div>
          ))}
        </div>
      </div>
    </article>
  );
}
