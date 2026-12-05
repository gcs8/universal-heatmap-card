import { writeFile } from "node:fs/promises";

const days = ["May 10", "May 11", "May 12", "May 13", "May 14", "May 15", "May 16"];
const hours = Array.from({ length: 24 }, (_, hour) => hour);
const unit = "°F";
const colorStops = ["#2f7ebc", "#55ad8a", "#f0cf62", "#f29a42", "#e33f32"];

function makeSeries(name, entity, base, dayShift, phase, shoulder = 0) {
  const values = days.map((_, dayIndex) => {
    return hours.map((hour) => {
      const daily = Math.sin(((hour - phase) / 24) * Math.PI * 2) * 2.8;
      const secondWave = Math.sin(((hour + dayIndex * 1.7) / 12) * Math.PI * 2) * 0.9;
      const dayWave = Math.sin((dayIndex / 6) * Math.PI * 2) * dayShift;
      const lunchBump = Math.exp(-Math.pow(hour - 13, 2) / 18) * shoulder;
      const eveningBump = Math.exp(-Math.pow(hour - 20, 2) / 12) * shoulder * 0.8;
      const notch = (dayIndex === 3 && hour >= 2 && hour <= 4) ? -4.8 : 0;
      return round(base + daily + secondWave + dayWave + lunchBump + eveningBump + notch);
    });
  });
  return { name, entity, values };
}

function round(value) {
  return Math.round(value * 10) / 10;
}

function flatten(series) {
  return series.values.flat().filter((value) => Number.isFinite(value));
}

function stats(series) {
  const values = flatten(series);
  return {
    min: Math.min(...values),
    max: Math.max(...values),
    latest: values[values.length - 1],
  };
}

function interpolateColor(a, b, t) {
  const left = parseInt(a.slice(1), 16);
  const right = parseInt(b.slice(1), 16);
  const ar = (left >> 16) & 255;
  const ag = (left >> 8) & 255;
  const ab = left & 255;
  const br = (right >> 16) & 255;
  const bg = (right >> 8) & 255;
  const bb = right & 255;
  const r = Math.round(ar + (br - ar) * t);
  const g = Math.round(ag + (bg - ag) * t);
  const blue = Math.round(ab + (bb - ab) * t);
  return `#${[r, g, blue].map((part) => part.toString(16).padStart(2, "0")).join("")}`;
}

function colorFor(value, min, max) {
  if (!Number.isFinite(value)) return "#e5e7eb";
  if (max <= min) return colorStops[Math.floor(colorStops.length / 2)];
  const normalized = Math.max(0, Math.min(1, (value - min) / (max - min)));
  const scaled = normalized * (colorStops.length - 1);
  const index = Math.min(colorStops.length - 2, Math.floor(scaled));
  return interpolateColor(colorStops[index], colorStops[index + 1], scaled - index);
}

function xmlEscape(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatValue(value) {
  return `${value.toFixed(1)} ${unit}`;
}

function timeLabel(hour) {
  if (hour === 0) return "12am";
  if (hour < 12) return `${hour}am`;
  if (hour === 12) return "12pm";
  return `${hour - 12}pm`;
}

const rooms = ["Kitchen", "Living Room", "Office"];
const initial = makeSeries(rooms[0], "sensor.example_kitchen_temperature", 71.8, 0.8, 7, 2.1);
const initialStats = stats(initial);
const cellWidth = 32;
const cellHeight = 24;
const gap = 4;
const gridX = 190;
const gridY = 250;
const labelX = 162;
const tickY = 234;

const cells = initial.values
  .flatMap((row, rowIndex) =>
    row.map((value, colIndex) => {
      const x = gridX + colIndex * (cellWidth + gap);
      const y = gridY + rowIndex * (cellHeight + gap);
      const title = `${initial.name} - ${days[rowIndex]} ${String(colIndex).padStart(2, "0")}:00 - ${formatValue(value)}`;
      return `      <rect class="cell" x="${xmlEscape(x)}" y="${xmlEscape(y)}" width="${xmlEscape(cellWidth)}" height="${xmlEscape(cellHeight)}" rx="3" fill="${xmlEscape(colorFor(value, initialStats.min, initialStats.max))}"><title>${xmlEscape(title)}</title></rect>`;
    }),
  )
  .join("\n");

const rowLabels = days
  .map((day, rowIndex) => {
    const y = gridY + rowIndex * (cellHeight + gap) + 16;
    return `      <text class="axis-label" x="${xmlEscape(labelX)}" y="${xmlEscape(y)}">${xmlEscape(day)}</text>`;
  })
  .join("\n");

const timeTicks = [0, 6, 12, 18, 23]
  .map((hour) => {
    const x = gridX + hour * (cellWidth + gap) + cellWidth / 2;
    return `      <text class="axis-label tick" x="${xmlEscape(x)}" y="${xmlEscape(tickY)}">${xmlEscape(timeLabel(hour))}</text>`;
  })
  .join("\n");

const tabs = rooms
  .map((room, index) => {
    const tabGap = 14;
    const widths = [120, 140, 120];
    const x = 124 + widths.slice(0, index).reduce((total, width) => total + width + tabGap, 0);
    const width = widths[index] ?? 120;
    return `    <g class="tab${xmlEscape(index === 0 ? " active" : "")}">
      <rect x="${xmlEscape(x)}" y="170" width="${xmlEscape(width)}" height="46" rx="8"></rect>
      <text x="${xmlEscape(x + width / 2)}" y="200">${xmlEscape(room)}</text>
    </g>`;
  })
  .join("\n");

const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg version="1.1" width="1200" height="610" viewBox="0 0 1200 610" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="title desc">
  <title id="title">Universal Heatmap Card preview</title>
  <desc id="desc">Hourly kitchen temperatures in degrees Fahrenheit from May 10 through May 16 using synthetic data.</desc>
  <defs>
    <filter id="soft-shadow" x="-12%" y="-12%" width="124%" height="124%">
      <feDropShadow dx="0" dy="14" stdDeviation="16" flood-color="#334155" flood-opacity="0.14"/>
    </filter>
    <linearGradient id="legend-gradient" x1="0" x2="1" y1="0" y2="0">
      <stop offset="0%" stop-color="${xmlEscape(colorStops[0])}"/>
      <stop offset="28%" stop-color="${xmlEscape(colorStops[1])}"/>
      <stop offset="56%" stop-color="${xmlEscape(colorStops[2])}"/>
      <stop offset="78%" stop-color="${xmlEscape(colorStops[3])}"/>
      <stop offset="100%" stop-color="${xmlEscape(colorStops[4])}"/>
    </linearGradient>
  </defs>
  <style type="text/css"><![CDATA[
    :root { color-scheme: light; }
    .page { fill: #f3f6fb; }
    .card { fill: #ffffff; stroke: #dce5ef; stroke-width: 2; filter: url(#soft-shadow); }
    text { font-family: "Segoe UI", Arial, sans-serif; fill: #0f2138; }
    .title { font-size: 38px; font-weight: 750; letter-spacing: 0; }
    .subtitle, .axis-label, .legend-label { fill: #708298; }
    .subtitle { font-size: 20px; }
    .axis-label { font-size: 15px; text-anchor: end; }
    .tick { text-anchor: middle; }
    .summary { font-size: 21px; font-weight: 700; text-anchor: middle; fill: #1d3b5d; }
    .chip { fill: #f0f5fb; stroke: #dbe5f0; stroke-width: 2; }
    .tab rect { fill: #eef4fa; stroke: #d6e0ea; stroke-width: 2; }
    .tab text { font-size: 20px; fill: #36506d; text-anchor: middle; }
    .tab.active rect { fill: #2f74b5; stroke: #2f74b5; }
    .tab.active text { fill: #ffffff; font-weight: 700; }
    .cell { shape-rendering: crispEdges; stroke: #ffffff; stroke-width: 1; }
    .legend-track { fill: url(#legend-gradient); }
    .legend-label { font-size: 15px; }
    .low { text-anchor: start; }
    .high { text-anchor: middle; }
    .latest { text-anchor: end; }
  ]]></style>
  <rect class="page" x="0" y="0" width="1200" height="610"/>
  <rect class="card" x="86" y="58" width="1028" height="535" rx="14"/>
  <text class="title" x="124" y="118">Universal Heatmap Card</text>
  <text id="entity" class="subtitle" x="124" y="158">${xmlEscape(initial.entity)}</text>
  <rect class="chip" x="918" y="88" width="148" height="46" rx="24"/>
  <text id="chip" class="summary" x="992" y="118">${xmlEscape(formatValue(initialStats.latest))}</text>
${tabs}
  <g id="axis">
${timeTicks}
${rowLabels}
  </g>
  <g id="cells">
${cells}
  </g>
  <text id="low" class="legend-label low" x="124" y="522">Low ${xmlEscape(formatValue(initialStats.min))}</text>
  <text id="high" class="legend-label high" x="600" y="522">High ${xmlEscape(formatValue(initialStats.max))}</text>
  <text id="latest" class="legend-label latest" x="1066" y="522">Latest ${xmlEscape(formatValue(initialStats.latest))}</text>
  <rect class="legend-track" x="124" y="536" width="942" height="15" rx="8"/>
  <text id="legend-min" class="legend-label low" x="124" y="576">${xmlEscape(formatValue(Math.floor(initialStats.min)))}</text>
  <text id="legend-max" class="legend-label latest" x="1066" y="576">${xmlEscape(formatValue(Math.ceil(initialStats.max)))}</text>
</svg>
`;

if (process.argv.includes("--write")) {
  const outputUrl = new URL("../docs/images/demo-heatmap.svg", import.meta.url);
  await writeFile(outputUrl, svg, "utf8");
  console.log(`Wrote ${outputUrl.pathname}`);
} else {
  process.stdout.write(svg);
}
