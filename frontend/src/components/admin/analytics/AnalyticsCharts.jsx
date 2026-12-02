import { CalendarDays, ChevronDown } from "lucide-react";

const salesValues = [20, 35, 54, 43, 68, 50, 73, 61, 82, 96, 83, 107, 118, 96, 108, 121, 108, 134, 150, 137, 126, 141, 129, 152];
const salesLabels = ["Nov 1", "Nov 5", "Nov 9", "Nov 13", "Nov 17", "Nov 21", "Nov 25", "Nov 30"];

export function SalesOverviewChart({ dateRange, rangeOpen, onToggleRange, onSelectRange }) {
  const width = 680;
  const height = 260;
  const left = 62;
  const right = 655;
  const top = 18;
  const bottom = 220;
  const max = 150;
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
          aria-label="November sales trend"
          className="h-[260px] w-full"
        >
          <defs>
            <linearGradient id="analyticsSalesFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#dfad55" stopOpacity=".42" />
              <stop offset="100%" stopColor="#dfad55" stopOpacity=".06" />
            </linearGradient>
          </defs>
          {[0, 30, 60, 90, 120, 150].map((value) => (
            <g key={value}>
              <line x1={left} x2={right} y1={y(value)} y2={y(value)} stroke="#e9dfcf" strokeWidth="1" />
              <text x="54" y={y(value) + 4} textAnchor="end" fontSize="10" fill="#604f40">
                Rs. {value === 0 ? "0" : `${value}K`}
              </text>
            </g>
          ))}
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
          {salesLabels.map((label, index) => (
            <text
              key={label}
              x={left + (index * (right - left)) / (salesLabels.length - 1)}
              y="244"
              textAnchor="middle"
              fontSize="10"
              fill="#604f40"
            >
              {label}
            </text>
          ))}
          <g>
            <rect x="450" y="12" width="82" height="28" rx="6" fill="#704316" />
            <text x="491" y="30" textAnchor="middle" fontSize="10" fontWeight="700" fill="white">
              Rs. 128,450
            </text>
          </g>
        </svg>
      </div>
    </article>
  );
}

export function OrdersStatusChart() {
  const segments = [
    { label: "Delivered", value: "58.2%", count: "726", dot: "bg-[#78cf68]" },
    { label: "Shipped", value: "25.0%", count: "312", dot: "bg-[#9b82ef]" },
    { label: "Processing", value: "14.7%", count: "184", dot: "bg-[#eeb54d]" },
    { label: "Cancelled", value: "2.1%", count: "26", dot: "bg-[#e66d62]" },
  ];

  return (
    <article className="min-w-0 rounded-[16px] border border-[#eee5d7] bg-[#fffaf4] p-5 shadow-[0_3px_10px_rgba(73,45,20,.035)]">
      <h2 className="flex items-center gap-2 text-[17px] font-extrabold text-[#302319]">
        <span aria-hidden="true" className="text-[#704316]">▣</span>
        Orders by Status
      </h2>
      <div className="mt-4 grid items-center gap-5 sm:grid-cols-[210px_minmax(150px,1fr)]">
        <div className="relative mx-auto h-[190px] w-[190px] rounded-full bg-[conic-gradient(#78cf68_0deg_209.52deg,#9b82ef_209.52deg_299.52deg,#eeb54d_299.52deg_352.44deg,#e66d62_352.44deg_360deg)]">
          <div className="absolute inset-[42px] grid place-items-center rounded-full bg-[#fffaf4] text-center">
            <div>
              <p className="text-[23px] font-extrabold leading-none text-[#241a11]">1,248</p>
              <p className="mt-1 text-[12px] font-bold text-[#604f40]">Orders</p>
            </div>
          </div>
        </div>
        <div className="grid gap-3">
          {segments.map((segment) => (
            <div key={segment.label} className="grid grid-cols-[10px_1fr_auto] items-center gap-2 text-[12px]">
              <span className={`h-2.5 w-2.5 rounded-full ${segment.dot}`} />
              <span className="font-bold text-[#604f40]">{segment.label}</span>
              <span className="font-extrabold text-[#302319]">{segment.value} ({segment.count})</span>
            </div>
          ))}
        </div>
      </div>
    </article>
  );
}
