import { useEffect, useRef } from "react";
import { dayNumber, fmt } from "../domain/date";
import type { Point } from "../domain/progress";

const number = new Intl.NumberFormat("cs-CZ", { maximumFractionDigits: 2 });
export const fmtNumber = (value: number) => number.format(value);

export function TrendChart({
  points,
  label,
  unit,
}: {
  points: Point[];
  label: string;
  unit: string;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const ordered = [...points].sort((a, b) => a.date.localeCompare(b.date));
  useEffect(() => {
    const element = canvas.current;
    const context = element?.getContext("2d");
    if (!element || !context || !ordered.length) return;
    const render = () => {
      const width = element.clientWidth;
      const height = element.clientHeight;
      const ratio = window.devicePixelRatio || 1;
      element.width = width * ratio;
      element.height = height * ratio;
      context.scale(ratio, ratio);
      const inset = { left: 64, top: 20, right: 16, bottom: 32 };
      const areaWidth = Math.max(1, width - inset.left - inset.right);
      const areaHeight = height - inset.top - inset.bottom;
      const values = ordered.map((point) => point.value);
      const lo = Math.min(...values);
      const hi = Math.max(...values);
      const range = hi - lo || Math.max(Math.abs(lo) * 0.1, 1);
      const min = lo - range * 0.12;
      const max = hi + range * 0.12;
      const from = dayNumber(ordered[0].date);
      const until = dayNumber(ordered[ordered.length - 1].date);
      const y = (value: number) =>
        inset.top + (areaHeight * (max - value)) / (max - min);
      const x = (day: string) =>
        inset.left +
        areaWidth *
          (from === until ? 0.5 : (dayNumber(day) - from) / (until - from));
      context.font = "12px system-ui";
      context.fillStyle = "#b2beb3";
      context.strokeStyle = "#465248";
      context.textBaseline = "middle";
      for (const mark of lo === hi ? [lo] : [lo, (hi + lo) / 2, hi]) {
        context.textAlign = "right";
        context.fillText(
          fmtNumber(mark),
          inset.left - 7,
          y(mark),
          inset.left - 10,
        );
        context.beginPath();
        context.moveTo(inset.left, y(mark));
        context.lineTo(width - inset.right, y(mark));
        context.stroke();
      }
      context.textAlign = "left";
      context.fillText(fmt(ordered[0].date), inset.left, height - 12);
      if (from !== until) {
        context.textAlign = "right";
        context.fillText(
          fmt(ordered[ordered.length - 1].date),
          width - inset.right,
          height - 12,
        );
      }
      context.strokeStyle = "#a3e635";
      context.fillStyle = "#a3e635";
      context.lineWidth = 2;
      context.beginPath();
      ordered.forEach((point, index) => {
        if (index === 0) context.moveTo(x(point.date), y(point.value));
        else context.lineTo(x(point.date), y(point.value));
      });
      context.stroke();
      for (const point of ordered) {
        context.beginPath();
        context.arc(x(point.date), y(point.value), 3, 0, Math.PI * 2);
        context.fill();
      }
    };
    const observer = new ResizeObserver(render);
    observer.observe(element);
    render();
    return () => observer.disconnect();
  }, [ordered]);
  if (!points.length)
    return <p className="muted">Zatím chybí hodnoty pro zobrazení trendu.</p>;
  return (
    <figure className="trend">
      <figcaption>
        <b>{label}</b> <small>{unit}</small>
      </figcaption>
      <canvas
        className="trend-canvas"
        ref={canvas}
        aria-label={`Graf: ${label}, ${unit}. Hodnoty jsou uvedeny v tabulce.`}
        role="img"
      />
      <details className="chart-values">
        <summary>Hodnoty grafu ({points.length})</summary>
        <table>
          <thead>
            <tr>
              <th scope="col">Záznam</th>
              <th scope="col">{unit}</th>
            </tr>
          </thead>
          <tbody>
            {ordered.map((point, index) => (
              <tr key={index}>
                <td>{point.label}</td>
                <td>{fmtNumber(point.value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
