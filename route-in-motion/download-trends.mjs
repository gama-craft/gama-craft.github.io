const source = "https://raw.githubusercontent.com/gama-craft/gama-craft.github.io/route-download-history/route-in-motion-download-history.json";
const number = new Intl.NumberFormat("ko-KR");
const korea = new Intl.DateTimeFormat("sv-SE", {dateStyle: "short", timeZone: "Asia/Seoul"});
const dayMillis = 86400000;
const filters = document.getElementById("history-filters");
const period = document.getElementById("history-period");
const release = document.getElementById("history-release");
const status = document.getElementById("history-status");
const chart = document.getElementById("history-chart");
const chartPlot = document.getElementById("chart-plot");
const chartReading = document.getElementById("chart-reading");
const table = document.getElementById("history-table");
const save = document.getElementById("history-save");
let snapshots = [];
let intervals = [];
let activeRequest;

function difference(before, after, tag) {
  const tags = tag ? [tag] : new Set([...Object.keys(before), ...Object.keys(after)]);
  let sum = 0;
  for (const name of tags) {
    const earlier = before[name];
    const later = after[name];
    if (!earlier && !later) continue;
    if (earlier && (!later || later.asset !== earlier.asset || later.count < earlier.count)) return null;
    sum += later.count - (earlier?.count ?? 0);
  }
  return sum;
}

function renderChart(peak) {
  chart.hidden = !intervals.length;
  chartPlot.replaceChildren();
  if (chart.hidden) return;

  const oldest = intervals.at(-1).start;
  const newest = intervals[0].end;
  const origin = Date.parse(oldest);
  const range = Date.parse(newest) - origin;
  const ceiling = peak === 1 ? 1 : Math.ceil(peak / 2) * 2;
  const ticks = ceiling === 1 ? [1, 0] : [ceiling, ceiling / 2, 0];
  document.getElementById("chart-y").replaceChildren(...ticks.map(value => {
    const label = document.createElement("span");
    label.textContent = number.format(value);
    return label;
  }));
  document.getElementById("chart-start").textContent = oldest;
  document.getElementById("chart-end").textContent = newest;
  const center = document.getElementById("chart-center");
  const centerOffset = Math.floor(range / dayMillis / 2) * dayMillis;
  center.textContent = range >= 7 * dayMillis
    ? new Date(origin + centerOffset).toISOString().slice(0, 10)
    : "";
  center.style.setProperty("--center", centerOffset / range * 100 + "%");
  chartPlot.toggleAttribute("data-mid", ticks.length === 3);

  let selected;
  function select(slot) {
    if (selected) {
      selected.tabIndex = -1;
      selected.setAttribute("aria-pressed", "false");
    }
    selected = slot;
    selected.tabIndex = 0;
    selected.setAttribute("aria-pressed", "true");
    chartReading.textContent = selected.getAttribute("aria-label");
  }

  const slots = intervals.slice().reverse().map(({start, end, count}) => {
    const slot = document.createElement("button");
    slot.type = "button";
    slot.className = "chart-slot";
    slot.tabIndex = -1;
    slot.setAttribute("aria-pressed", "false");
    slot.setAttribute("aria-label", start + " → " + end + " · " + (count === null ? "집계 불가" : number.format(count) + "회"));
    slot.style.setProperty("--start", (Date.parse(start) - origin) / range * 100 + "%");
    slot.style.setProperty("--span", (Date.parse(end) - Date.parse(start)) / range * 100 + "%");
    slot.style.setProperty("--height", (count ?? 0) / ceiling * 100 + "%");
    slot.toggleAttribute("data-missing", count === null);
    slot.addEventListener("click", () => select(slot));
    slot.addEventListener("focus", () => select(slot));
    slot.addEventListener("pointerenter", () => { chartReading.textContent = slot.getAttribute("aria-label"); });
    return slot;
  });
  chartPlot.append(...slots);
  select(slots.at(-1));
}

function render() {
  const first = snapshots[0];
  const last = snapshots.at(-1);
  const cutoff = Date.parse(korea.format(new Date())) - Number(period.value) * dayMillis;
  intervals = [];
  for (let i = snapshots.length - 1; i > 0; i--) {
    const before = snapshots[i - 1];
    const after = snapshots[i];
    if (Date.parse(before.date) < cutoff) break;
    if (release.value && !(before.releases[release.value] || after.releases[release.value])) continue;
    intervals.push({start: before.date, end: after.date, count: difference(before.releases, after.releases, release.value)});
  }

  const body = table.tBodies[0];
  body.replaceChildren();
  table.hidden = !intervals.length;
  save.hidden = !intervals.length;
  const peak = Math.max(1, ...intervals.map(interval => interval.count ?? 0));
  renderChart(peak);
  if (!first) return;

  status.textContent = "가장 오래된 기록 " + first.date + " · 마지막 집계 " + last.recorded.slice(0, 16).replace("T", " ");
  if (snapshots.length === 1) {
    status.textContent += " · 다음 집계부터 변화가 표시됩니다.";
  } else if (!intervals.length) {
    status.textContent += " · 선택한 기간에 표시할 변화 기록이 없습니다.";
  }

  for (const {start, end, count} of intervals) {
    const row = body.insertRow();
    const dates = document.createElement("span");
    dates.className = "trend-dates";
    dates.textContent = start + " → " + end;
    row.insertCell().append(dates);
    const value = row.insertCell();
    value.className = "numeric";
    value.textContent = count === null ? "—" : number.format(count);
    const visual = row.insertCell();
    visual.className = "trend-visual";
    visual.setAttribute("aria-hidden", "true");
    if (count > 0) {
      const bar = document.createElement("span");
      bar.className = "trend-bar";
      bar.style.setProperty("--fill", count / peak * 100 + "%");
      visual.append(bar);
    }
  }
}

function releaseLabel(tag) {
  return tag.startsWith("route-studio-") ? tag.replace("route-studio-", "Route Studio ") : tag.replace("route-in-motion-", "");
}

async function update() {
  activeRequest?.abort();
  const controller = new AbortController();
  activeRequest = controller;
  const timeout = setTimeout(() => controller.abort(), 15000);
  status.textContent = "기록된 집계를 불러오는 중입니다.";
  try {
    const response = await fetch(source, {
      signal: controller.signal, cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer"
    });
    if (!response.ok) throw new Error(String(response.status));
    const data = await response.json();
    if (!Array.isArray(data.snapshots)) throw new Error("history");
    if (activeRequest !== controller) return;
    snapshots = data.snapshots;
    if (!snapshots.length) {
      filters.hidden = true;
      render();
      status.textContent = "첫 집계를 기다리고 있습니다.";
      return;
    }
    const selected = release.value;
    const tags = new Set(snapshots.flatMap(snapshot => Object.keys(snapshot.releases)));
    const options = Array.from(tags).sort((a,b) => b.localeCompare(a, undefined, {numeric:true}));
    release.replaceChildren(new Option("전체", ""), ...options.map(tag => new Option(releaseLabel(tag), tag)));
    if (tags.has(selected)) release.value = selected;
    filters.hidden = snapshots.length < 2;
    render();
  } catch (error) {
    if (activeRequest !== controller) return;
    status.textContent = error.message === "404"
      ? "첫 집계를 기다리고 있습니다."
      : "집계 기록을 불러오지 못했습니다. 새로고침하여 다시 시도하세요.";
  } finally {
    clearTimeout(timeout);
  }
}

save.addEventListener("click", () => {
  const rows = [["시작 집계일 (한국 시간)","종료 집계일 (한국 시간)","배포본","ZIP 다운로드 증가"],
    ...intervals.map(({start, end, count}) => [start, end, release.value || "전체", count ?? ""])];
  const csv = "\uFEFF" + rows.map(row => row.join(",")).join("\r\n") + "\r\n";
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([csv], {type: "text/csv;charset=utf-8"}));
  link.download = "RouteInMotion-download-history-" + korea.format(new Date()) + ".csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
});
chartPlot.addEventListener("pointerleave", () => {
  const selected = chartPlot.querySelector('[aria-pressed="true"]');
  if (selected) chartReading.textContent = selected.getAttribute("aria-label");
});
chartPlot.addEventListener("keydown", event => {
  let next;
  if (event.key === "ArrowLeft") next = event.target.previousElementSibling;
  if (event.key === "ArrowRight") next = event.target.nextElementSibling;
  if (event.key === "Home") next = chartPlot.firstElementChild;
  if (event.key === "End") next = chartPlot.lastElementChild;
  if (next) {
    event.preventDefault();
    next.focus();
  }
});
period.addEventListener("change", render);
release.addEventListener("change", render);
document.getElementById("refresh").addEventListener("click", update);
update();
