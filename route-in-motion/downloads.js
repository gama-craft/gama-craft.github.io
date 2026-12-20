(() => {
  "use strict";
  // 공개된 첨부파일 정보만 조회합니다. ZIP 자체를 요청하지 않습니다.
  const repo = "gama-craft/gama-craft.github.io";
  const api = "https://api.github.com/repos/" + repo + "/releases";
  const archives = {"route-in-motion": window.routeInMotion.filename, "route-studio": "RouteStudio-Windows-x64.zip"};
  const currentTag = window.routeInMotion.tag;
  const number = new Intl.NumberFormat("ko-KR");
  const percent = new Intl.NumberFormat("ko-KR", {style: "percent", maximumFractionDigits: 1});
  const kst = new Intl.DateTimeFormat("sv-SE", {
    dateStyle: "short", timeStyle: "medium", timeZone: "Asia/Seoul"
  });
  const refresh = document.getElementById("refresh");
  const save = document.getElementById("save");
  const status = document.getElementById("status");
  let rows = [];
  let checked;
  let total = 0;

  async function readCounts(signal) {
    const result = new Map();
    for (let page = 1; ; page++) {
      const response = await fetch(api + "?per_page=100&page=" + page, {
        signal, cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer"
      });
      if (!response.ok) throw new Error(String(response.status));
      const releases = await response.json();
      for (const release of releases) {
        const tag = release.tag_name;
        const brand = /^(route-in-motion|route-studio)-v\d+\.\d+\.\d+(?:-r\d+)?$/.exec(tag)?.[1];
        if (release.draft || !brand) continue;
        const file = release.assets.find(asset => asset.name === archives[brand] && asset.state === "uploaded");
        if (!file) continue;
        if (!Number.isSafeInteger(file.download_count) || file.download_count < 0) throw new Error("count");
        const published = Date.parse(release.published_at);
        result.set(file.id, {
          tag, published, date: kst.format(published).slice(0, 10),
          version: tag.slice(brand.length + 1),
          count: file.download_count
        });
      }
      if (releases.length < 100) break;
    }
    return Array.from(result.values()).sort((a,b) => b.published - a.published);
  }

  function render() {
    const current = rows.find(item => item.tag === currentTag);
    total = rows.reduce((sum, row) => sum + row.count, 0);
    document.getElementById("total").textContent = number.format(total);
    document.getElementById("current").textContent = current ? number.format(current.count) : "—";
    const body = document.querySelector("#release-counts tbody");
    body.replaceChildren();
    for (const item of rows) {
      const row = body.insertRow();
      const name = row.insertCell();
      const link = document.createElement("a");
      link.href = "https://github.com/" + repo + "/releases/tag/" + item.tag;
      link.textContent = item.version;
      link.target = "_blank";
      link.rel = "noopener";
      name.append(link);
      if (item === current) {
        const label = document.createElement("small");
        label.textContent = "현재 배포본";
        name.append(label);
      }
      row.insertCell().textContent = item.date;
      const count = row.insertCell();
      count.className = "numeric";
      count.textContent = number.format(item.count);
      const share = row.insertCell();
      share.className = "numeric";
      share.textContent = total ? percent.format(item.count / total) : "—";
    }
    save.hidden = !rows.length;
    status.textContent = "조회 시각 " + checked + " (한국 시간)" +
      (current ? "" : " · 현재 배포본은 아직 집계되지 않았습니다.");
  }

  async function update() {
    refresh.disabled = true;
    save.disabled = true;
    status.removeAttribute("data-error");
    status.textContent = "GitHub에서 집계를 불러오는 중입니다.";
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      rows = await readCounts(controller.signal);
      checked = kst.format(new Date());
      render();
    } catch (error) {
      const limit = error.message === "403" || error.message === "429";
      status.setAttribute("data-error","");
      status.textContent = (limit ? "GitHub 조회가 제한되었습니다. 잠시 후 다시 시도하세요." :
        "집계를 불러오지 못했습니다. 연결을 확인하고 새로고침하세요.") +
        (checked ? " 마지막 조회 " + checked + " (한국 시간)" : "");
    } finally {
      clearTimeout(timeout);
      refresh.disabled = false;
      save.disabled = false;
    }
  }

  save.addEventListener("click", () => {
    const data = [["조회 시각 (한국 시간)","배포본","공개일 (한국 시간)","ZIP 다운로드 수","비중"],
      ...rows.map(r => [checked,r.version,r.date,r.count,total ? percent.format(r.count / total) : ""])];
    const csv = "\uFEFF" + data.map(line => line.join(",")).join("\r\n") + "\r\n";
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([csv], {type:"text/csv;charset=utf-8"}));
    link.download = "RouteInMotion-downloads-" + checked.slice(0,10) + ".csv";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  });
  refresh.addEventListener("click", update);
  update();
})();
