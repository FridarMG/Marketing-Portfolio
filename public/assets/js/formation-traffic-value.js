const table = document.querySelector(".formation-traffic-data");
const chart = document.querySelector(".formation-chart-display");
const plot = chart.querySelector(".formation-chart-plot");
const scale = chart.querySelector(".formation-chart-scale");
const months = chart.querySelector(".formation-chart-months");
const readout = document.querySelector(".formation-chart-readout");
const readoutMonth = readout.querySelector("span");
const readoutValue = readout.querySelector("strong");

const series = [...table.querySelectorAll("tbody tr")].map(row => {
  const amount = row.querySelector("data");
  return {
    month: row.querySelector("th").textContent,
    value: Number(amount.value),
    label: amount.textContent,
  };
});

const tickStep = 50000;
const values = series.map(reading => reading.value);
const minimum = Math.floor(Math.min(...values) / tickStep) * tickStep - tickStep;
const maximum = Math.ceil(Math.max(...values) / tickStep) * tickStep + tickStep;
const lastIndex = series.length - 1;
const yPosition = value => 100 * (maximum - value) / (maximum - minimum);
const points = series.map((reading, index) => ({
  ...reading,
  x: 2 + 96 * index / lastIndex,
  y: yPosition(reading.value),
}));

function svgElement(name, attributes) {
  const element = document.createElementNS("http://www.w3.org/2000/svg", name);
  for (const [attribute, value] of Object.entries(attributes)) {
    element.setAttribute(attribute, value);
  }
  return element;
}

const graphic = svgElement("svg", {
  viewBox: "0 0 100 100",
  preserveAspectRatio: "none",
  "aria-hidden": "true",
});

for (let value = maximum; value >= minimum; value -= tickStep) {
  const y = yPosition(value);
  const label = document.createElement("span");
  label.textContent = `$${value / 1000}K`;
  label.style.setProperty("--chart-y", `${y}%`);
  scale.append(label);
  graphic.append(svgElement("line", {
    class: "formation-chart-gridline", x1: 0, x2: 100, y1: y, y2: y,
    "vector-effect": "non-scaling-stroke",
  }));
}

const coordinates = points.map(({ x, y }) => `${x},${y}`).join(" ");
graphic.append(
  svgElement("polygon", { class: "formation-chart-area", points: `2,100 ${coordinates} 98,100` }),
  svgElement("polyline", { class: "formation-chart-line", points: coordinates, "vector-effect": "non-scaling-stroke" }),
);
plot.append(graphic);

const markers = points.map(({ x, y, month, label }, index) => {
  const marker = document.createElement("button");
  marker.type = "button";
  marker.className = "formation-chart-point";
  marker.style.setProperty("--chart-x", `${x}%`);
  marker.style.setProperty("--chart-y", `${y}%`);
  marker.setAttribute("aria-label", `${month}, ${label}`);
  plot.append(marker);

  if (index % 2 === 0) {
    const tick = document.createElement("span");
    tick.textContent = `${month.slice(0, 3)} ’${month.slice(-2)}`;
    tick.style.setProperty("--chart-x", `${x}%`);
    if (index % 4 !== 0) tick.className = "formation-chart-month-minor";
    months.append(tick);
  }
  return marker;
});

let activeMarker;
function showValue(index) {
  activeMarker?.removeAttribute("data-current");
  activeMarker = markers[index];
  activeMarker.setAttribute("data-current", "");
  readoutMonth.textContent = points[index].month;
  readoutValue.textContent = points[index].label;
}

function restoreValue() {
  const focusedIndex = markers.indexOf(document.activeElement);
  showValue(focusedIndex === -1 ? lastIndex : focusedIndex);
}

markers.forEach((marker, index) => {
  marker.addEventListener("pointerenter", () => showValue(index));
  marker.addEventListener("focus", () => showValue(index));
  marker.addEventListener("click", () => showValue(index));
});

plot.addEventListener("pointerleave", restoreValue);
plot.addEventListener("focusout", event => {
  if (!plot.contains(event.relatedTarget)) showValue(lastIndex);
});

showValue(lastIndex);
table.open = false;
chart.hidden = false;
readout.hidden = false;
