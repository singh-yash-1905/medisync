import React, { useLayoutEffect, useRef, useState } from "react";

// Small hand-made SVG charts (no chart library: less to download, full control).
// Rules followed: one colour per chart (a single series needs no legend; the
// card title names it), thin marks with rounded ends, faint grid, labels in text
// colours (not the series colour), and a hover tooltip on every mark.

const MARK = "var(--chart-mark, #0d9488)";

// Width of the parent element, kept up to date as the window resizes.
const useWidth = () => {
  const ref = useRef(null);
  const [width, setWidth] = useState(600);
  useLayoutEffect(() => {
    if (!ref.current) return undefined;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(240, entry.contentRect.width)));
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  return [ref, width];
};

// Round the top of the scale to a friendly number (5, 10, 20, 50...).
const niceMax = (value) => {
  if (value <= 4) return 4;
  const step = 10 ** Math.floor(Math.log10(value));
  const nice = [1, 2, 2.5, 5, 10].find((m) => m * step >= value);
  return nice * step;
};

const Tooltip = ({ tip }) =>
  tip ? (
    <div className="chart-tip" style={{ left: tip.x, top: tip.y }} role="status">
      <strong>{tip.title}</strong>
      <span>{tip.value}</span>
    </div>
  ) : null;

// Line + soft area for a value over time, with a crosshair that follows the mouse.
export const TrendChart = ({ data, x, y, label, formatX, height = 220 }) => {
  const [ref, width] = useWidth();
  const [hover, setHover] = useState(null);
  const pad = { top: 12, right: 12, bottom: 28, left: 34 };
  const w = width - pad.left - pad.right;
  const h = height - pad.top - pad.bottom;
  const max = niceMax(Math.max(...data.map((d) => d[y]), 1));
  const px = (i) => pad.left + (data.length === 1 ? w / 2 : (i / (data.length - 1)) * w);
  const py = (v) => pad.top + h - (v / max) * h;
  const line = data.map((d, i) => `${i ? "L" : "M"}${px(i)},${py(d[y])}`).join(" ");
  const area = `${line} L${px(data.length - 1)},${pad.top + h} L${px(0)},${pad.top + h} Z`;
  const ticks = [0, max / 2, max];
  // Label about every 6th day so labels never collide.
  const every = Math.ceil(data.length / 6);

  const onMove = (e) => {
    const box = e.currentTarget.getBoundingClientRect();
    const rel = e.clientX - box.left - pad.left;
    const i = Math.max(0, Math.min(data.length - 1, Math.round((rel / w) * (data.length - 1))));
    setHover(i);
  };

  return (
    <div className="chart" ref={ref}>
      <svg width={width} height={height} role="img" aria-label={label}
        onMouseMove={onMove} onMouseLeave={() => setHover(null)}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.left} x2={width - pad.right} y1={py(t)} y2={py(t)} className="chart-grid" />
            <text x={pad.left - 8} y={py(t)} className="chart-axis" textAnchor="end" dominantBaseline="middle">
              {t}
            </text>
          </g>
        ))}
        <path d={area} fill={MARK} opacity="0.12" />
        <path d={line} fill="none" stroke={MARK} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        {data.map((d, i) =>
          i % every === 0 || i === data.length - 1 ? (
            <text key={d[x]} x={px(i)} y={height - 8} className="chart-axis" textAnchor="middle">
              {formatX(d[x])}
            </text>
          ) : null
        )}
        {hover !== null && (
          <g>
            <line x1={px(hover)} x2={px(hover)} y1={pad.top} y2={pad.top + h} className="chart-crosshair" />
            <circle cx={px(hover)} cy={py(data[hover][y])} r="5" fill={MARK} stroke="#fff" strokeWidth="2" />
          </g>
        )}
      </svg>
      <Tooltip
        tip={
          hover !== null && {
            x: Math.min(px(hover) + 10, width - 150),
            y: py(data[hover][y]) - 48,
            title: formatX(data[hover][x], true),
            value: `${data[hover][y]} appointment${data[hover][y] === 1 ? "" : "s"}`,
          }
        }
      />
    </div>
  );
};

// Vertical columns, e.g. appointments by hour of day.
export const ColumnChart = ({ data, x, y, label, unit = "appointments", height = 200 }) => {
  const [ref, width] = useWidth();
  const [hover, setHover] = useState(null);
  const pad = { top: 12, right: 8, bottom: 26, left: 30 };
  const w = width - pad.left - pad.right;
  const h = height - pad.top - pad.bottom;
  const max = niceMax(Math.max(...data.map((d) => d[y]), 1));
  const slot = w / data.length;
  const barW = Math.max(6, slot - 4); // 2px gap each side between bars
  const py = (v) => pad.top + h - (v / max) * h;

  return (
    <div className="chart" ref={ref}>
      <svg width={width} height={height} role="img" aria-label={label}>
        {[0, max / 2, max].map((t) => (
          <g key={t}>
            <line x1={pad.left} x2={width - pad.right} y1={py(t)} y2={py(t)} className="chart-grid" />
            <text x={pad.left - 8} y={py(t)} className="chart-axis" textAnchor="end" dominantBaseline="middle">
              {t}
            </text>
          </g>
        ))}
        {data.map((d, i) => {
          const bx = pad.left + i * slot + (slot - barW) / 2;
          const bh = Math.max(d[y] ? 2 : 0, (d[y] / max) * h);
          return (
            <g key={d[x]} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
              {/* Bigger invisible hit area than the bar itself */}
              <rect x={pad.left + i * slot} y={pad.top} width={slot} height={h} fill="transparent" />
              {/* Rounded top, square bottom: anchored to the baseline */}
              <path
                d={`M${bx},${pad.top + h} V${pad.top + h - bh + Math.min(4, bh)} q0,-${Math.min(4, bh)} ${Math.min(4, bh)},-${Math.min(4, bh)} H${bx + barW - Math.min(4, bh)} q${Math.min(4, bh)},0 ${Math.min(4, bh)},${Math.min(4, bh)} V${pad.top + h} Z`}
                fill={MARK}
                opacity={hover === null || hover === i ? 1 : 0.45}
              />
              {i % 2 === 0 && (
                <text x={bx + barW / 2} y={height - 8} className="chart-axis" textAnchor="middle">
                  {d[x].slice(0, 2)}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      <Tooltip
        tip={
          hover !== null && {
            x: Math.min(pad.left + hover * slot, width - 150),
            y: py(data[hover][y]) - 52,
            title: data[hover][x],
            value: `${data[hover][y]} ${unit}`,
          }
        }
      />
    </div>
  );
};

// Ranked horizontal bars with the value at the end of each bar.
export const BarList = ({ data, labelKey, valueKey, unit = "appointments" }) => {
  const max = Math.max(...data.map((d) => d[valueKey]), 1);
  return (
    <ul className="bar-list">
      {data.map((d) => (
        <li key={d[labelKey]} title={`${d[labelKey]}: ${d[valueKey]} ${unit}`}>
          <span className="bar-label">{d[labelKey]}</span>
          <span className="bar-track">
            <span className="bar-fill" style={{ width: `${(d[valueKey] / max) * 100}%` }} />
          </span>
          <span className="bar-value">{d[valueKey]}</span>
        </li>
      ))}
    </ul>
  );
};

// A chart card with a Chart / Table switch, so the numbers are always readable
// without relying on the picture (screen readers, colour-blind users, exports).
export const ChartCard = ({ title, subtitle, table, children }) => {
  const [asTable, setAsTable] = useState(false);
  return (
    <section className="card chart-card">
      <div className="chart-head">
        <div>
          <h3>{title}</h3>
          {subtitle && <p className="muted small">{subtitle}</p>}
        </div>
        <div className="seg" role="group" aria-label={`${title} view`}>
          <button className={asTable ? "" : "active"} onClick={() => setAsTable(false)} aria-pressed={!asTable}>
            Chart
          </button>
          <button className={asTable ? "active" : ""} onClick={() => setAsTable(true)} aria-pressed={asTable}>
            Table
          </button>
        </div>
      </div>
      {asTable ? (
        <div className="table-wrap chart-table">
          <table>
            <thead>
              <tr>
                {table.columns.map((c) => (
                  <th key={c}>{c}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.rows.map((row, i) => (
                <tr key={i}>
                  {row.map((cell, j) => (
                    <td key={j}>{cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        children
      )}
    </section>
  );
};
