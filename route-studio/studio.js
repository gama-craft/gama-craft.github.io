(() => {
  "use strict";
  const $ = key => document.querySelector(key);
  const all = key => [...document.querySelectorAll(key)];
  // 좁은 영문 글꼴이 없는 환경에서도 두 줄의 제목을 열 너비에 맞춘다.
  document.fonts.ready.then(() => {
    const probe = document.createElement("span");
    probe.style.cssText = "position:fixed;visibility:hidden;white-space:nowrap;font:900 100px var(--display)";
    probe.textContent = "STUDIO";
    document.body.append(probe);
    const width = probe.getBoundingClientRect().width;
    probe.remove();
    document.documentElement.style.setProperty("--fit", Math.min(1, 293 / width));
  });
  const release = window.routeStudio;
  const filename = "RouteStudio-Windows-x64.zip";
  const offline = document.querySelector('meta[name="local-demo"]');
  // Store ID와 앱 패키지 이름은 서로 다릅니다. 공개 전에는 ZIP만 제공합니다.
  const storeId = (release.storeId || "").trim().toUpperCase();
  const fromStore = !offline && /^[A-Z0-9]{12,14}$/.test(storeId);
  const zipUrl = offline ? offline.content + filename :
    "https://github.com/gama-craft/gama-craft.github.io/releases/download/route-studio-v" + release.version + "/" + filename;
  const info = fromStore ? "Windows x64  ·  무료" :
    "v" + release.version + " 베타  ·  Windows x64  ·  ZIP " + (release.bytes / 1e6).toFixed(1) + " MB";
  all("[data-version]").forEach(node => { node.textContent = info; });
  all("[data-download]").forEach(link => {
    if (fromStore) {
      link.href = "https://apps.microsoft.com/store/detail/" + storeId;
      link.replaceChildren(link.querySelector("svg"), "Microsoft Store에서 받기");
    } else {
      link.href = zipUrl;
      link.download = filename;
    }
    link.setAttribute("aria-label", link.textContent.trim() + ", " + info);
  });
  if (fromStore) {
    $(".verify-link").hidden = $("#verify-zip").hidden = true;
    $("#download-notice").textContent = "Microsoft Store에서 가마크래프트가 배포하는 Route Studio를 설치하세요. MOV와 MP4 내보내기에는 FFmpeg를 별도로 받습니다.";
    $("#first-step h3").textContent = "스토어에서 설치하기";
    $("#first-step p").textContent = "Microsoft Store에서 설치한 뒤 Route Studio를 여세요. 언어를 고르고, MOV나 MP4를 만들려면 첫 화면에서 FFmpeg 받기를 선택하세요.";
  } else {
    $("#filename").textContent = filename;
    $("#checksum").textContent = release.sha256;
    setupFileCheck();
    if (location.protocol === "file:" && !offline) {
      all("[data-download]").forEach(link => {
        link.removeAttribute("download");
        link.href = "#download-notice";
      });
      $("#download-notice").textContent = "사이트 소스 미리보기입니다. ZIP 다운로드는 출시 폴더의 미리보기에서 확인하세요.";
    }
  }

  function setupFileCheck() {
    const pick = $("#pick-zip");
    const input = $("#check-zip");
    const message = $("#check-result");
    const report = (state, text) => {
      message.dataset.status = state;
      message.textContent = text;
    };
    if (!window.crypto?.subtle) {
      pick.hidden = $(".check-help").hidden = true;
      $(".integrity").open = true;
      report("info", "이 브라우저에서는 직접 비교할 수 없습니다. 아래 SHA-256을 확인하세요.");
      return;
    }
    pick.addEventListener("click", () => { input.value = ""; input.click(); });
    input.addEventListener("change", async () => {
      const file = input.files[0];
      if (!file) return;
      const mismatch = "이번 버전의 ZIP과 일치하지 않습니다. 실행하지 말고 버전과 다운로드 출처를 확인하세요.";
      if (file.size !== release.bytes) return report("error", mismatch);
      pick.disabled = true;
      report("info", "파일을 확인하는 중입니다…");
      try {
        const digest = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
        const hex = Array.from(new Uint8Array(digest), n => n.toString(16).padStart(2,"0")).join("");
        if (hex === release.sha256) report("ok", "선택한 ZIP이 이 페이지의 v" + release.version + " 파일과 일치합니다.");
        else report("error", mismatch);
      } catch {
        report("error", "파일을 읽지 못했습니다. 다운로드가 끝났는지 확인하고 다시 선택하세요.");
      } finally {
        pick.disabled = false;
        input.value = "";
      }
    });
  }
  if (release.donationUrl) {
    try {
      const url = new URL(release.donationUrl);
      if (url.protocol === "https:" && !url.username && !url.password) {
        $("#support a").href = url.href;
        $("#support").hidden = false;
      }
    } catch { /* 주소를 설정하기 전에는 후원 버튼을 노출하지 않습니다. */ }
  }

  const menu = $(".menu");
  function setMenu(open) {
    menu.setAttribute("aria-expanded", String(open));
    menu.setAttribute("aria-label", open ? "메뉴 닫기" : "메뉴 열기");
    $("#nav").classList.toggle("open", open);
  }
  menu.addEventListener("click", () => setMenu(menu.getAttribute("aria-expanded") !== "true"));
  document.addEventListener("click", event => { if (!menu.contains(event.target)) setMenu(false); });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
      setMenu(false);
      menu.focus();
    }
  });
  matchMedia("(min-width: 701px)").addEventListener("change", () => setMenu(false));

  // 이 예시에서는 같은 위치에 그려진 두 지도를 번갈아 보여 줍니다.
  const toggles = all("[data-toggle]");
  const original = $("#original");
  let showPhoto = false;
  const examples = {
    cycling: {
      title: "서울 여의도 · 자전거 예시", alt: "서울의 물가를 따라 자전거길을 달리는 다섯 사람",
      stats: "시속 21.5km, 이동 거리 1.39km", map: "자전거 아이콘으로 현재 위치를 표시한 여의도 주변 지도",
      layers: ["stats","map"]
    },
    running: {
      title: "서울 경복궁 돌담길 · 러닝 예시", alt: "서울의 햇살 비치는 돌담 옆을 달리는 러너",
      stats: "이동 거리 1.60km, 경과 시간 9분 2초", map: "경복궁 둘레를 따라 달리는 경로와 현재 위치",
      layers: ["stats"]
    },
    motorcycle: {
      title: "서울 남산 소월로 · 오토바이 예시", alt: "서울의 밤 골목길에서 스쿠터를 타고 가는 사람",
      stats: "시속 31.5km", map: "소월로의 굽은 길과 오토바이의 현재 위치",
      layers: ["stats","elevation"]
    },
    driving: {
      title: "부산 광안해변로 · 자동차 여행 예시", alt: "부산 광안대교의 조명이 바다에 비치는 야경",
      stats: "진행률 35%, 남은 거리 3.28km", map: "광안리해수욕장 핀과 자동차의 현재 위치가 표시된 해안도로 지도",
      layers: ["stats","overview"]
    }
  };
  const activities = all("[data-activity]");
  const layers = all("[data-layer]");
  let selected = activities.find(el => el.getAttribute("aria-pressed") === "true").dataset.activity;
  const enabled = new Set(examples[selected].layers);
  let pending = 0;
  async function showActivity(next) {
    const request = ++pending;
    const example = examples[next];
    const photo = next === "cycling" ? "ride" : next;
    const prefix = next === "cycling" ? "" : next + "-";
    const elements = [$("#scene"), ...layers];
    const urls = [photo,...layers.map(el => prefix + el.dataset.layer)].map(file => "assets/" + file + ".webp");
    $(".demo").setAttribute("aria-busy","true");
    try {
      await Promise.all(urls.map(src => {
        const image = new Image();
        image.src = src;
        return image.decode();
      }));
      if (request !== pending) return;
      selected = next;
      elements.forEach((el, i) => {
        el.src = urls[i];
        el.alt = i === 0 ? example.alt : (example[el.dataset.layer] || el.alt);
      });
      activities.forEach(el => el.setAttribute("aria-pressed",String(el.dataset.activity === next)));
      $("#example").textContent = example.title;
      enabled.clear();
      example.layers.forEach(key => enabled.add(key));
      showPhoto = false;
      render();
    } catch {
      if (request === pending) $("#example").textContent = "예시를 불러오지 못했습니다. 다시 선택해 주세요.";
    } finally {
      if (request === pending) $(".demo").removeAttribute("aria-busy");
    }
  }
  activities.forEach(el => el.addEventListener("click", () => showActivity(el.dataset.activity)));
  function showsGeography() {
    return !showPhoto && (enabled.has("map") || enabled.has("overview"));
  }
  function render() {
    $("#map-credit").hidden = !showsGeography();
    $("#map-credit .tile-credit").hidden = selected === "cycling";
    all("[data-layer]").forEach(layer => { layer.hidden = showPhoto || !enabled.has(layer.dataset.layer); });
    toggles.forEach(button => {
      button.setAttribute("aria-pressed", String(!showPhoto && enabled.has(button.dataset.toggle)));
    });
    original.setAttribute("aria-pressed", String(showPhoto || !enabled.size));
  }
  render();
  toggles.forEach(button => button.addEventListener("click", () => {
    const layer = button.dataset.toggle;
    if (showPhoto) enabled.clear();
    showPhoto = false;
    if (enabled.has(layer)) enabled.delete(layer);
    else {
      if (layer === "map") enabled.delete("overview");
      if (layer === "overview") enabled.delete("map");
      enabled.add(layer);
    }
    render();
  }));
  original.addEventListener("click", () => {
    if (!enabled.size) { examples[selected].layers.forEach(key => enabled.add(key)); showPhoto = true; }
    showPhoto = !showPhoto;
    render();
  });

  const shot = $("#app-image");
  const choices = all("[data-image]");
  function selectFeature(item) {
    const path = "assets/" + item.dataset.image + ".webp";
    if (shot.getAttribute("src") !== path) shot.src = path;
    shot.alt = item.dataset.alt;
  }
  choices.forEach(item => item.addEventListener("toggle", () => {
    if (!item.open) return;
    choices.forEach(other => { if (item !== other) other.open = false; });
    selectFeature(item);
  }));

  // 실제 앱 화면의 재생 위치와 장면 목록을 함께 움직인다.
  const session = $("#session");
  const chapters = all("[data-seek]");
  function highlightChapter() {
    const current = chapters.filter(b=>Number(b.dataset.seek)<=session.currentTime+.01).pop();
    chapters.forEach(button=>button.setAttribute("aria-current",String(button===current)));
  }
  session.addEventListener("timeupdate", highlightChapter);
  highlightChapter();
  chapters.forEach(button=>button.addEventListener("click", async()=>{
    session.currentTime=Number(button.dataset.seek);
    highlightChapter();
    if (matchMedia("(max-width:920px)").matches) session.scrollIntoView({block:"center"});
    try { await session.play(); } catch { session.controls=true; }
  }));

  const sourceTiming = "원본 GPX 기준 · 30 fps · 시작 00:00:00:00";
  const samples = {
    premiere: ["xml","새 시퀀스의 마커 5개","프로젝트 열기로 XML을 열고, 마커가 표시된 시퀀스에 원본 영상을 놓으세요.",sourceTiming],
    finalcut: ["fcpxml","빈 클립의 시작점 마커 5개","파일 → 가져오기 → XML로 열고 빈 클립 위에 영상을 연결하세요. 마커 메모에 각 구간의 시작과 종료 시각이 있습니다.",sourceTiming],
    resolve: ["edl","기존 타임라인의 마커 5개","미디어 풀에서 타임라인을 우클릭하고 Timelines → Import → Timeline Markers from EDL을 선택하세요. 예제와 같은 프레임 속도와 시작 타임코드를 사용하세요.","원본 GPX 기준 · 30 fps NDF · 시작 01:00:00:00"],
    csv: ["csv","원본과 편집 후 시간을 한 줄씩 비교","사용한 4개 구간과 제외한 3개 구간을 비교하세요. 원본 2분 3초는 편집 후 1분 1초에 이어집니다.","편집 구간표 · 7개 구간 · 편집 후 6분 32초"]
  };
  function selectEditor(button) {
    const id = button.dataset.nle;
    const [ext,title,body,meta] = samples[id];
    all("[data-nle]").forEach(el=>el.setAttribute("aria-pressed", String(el===button)));
    $("#sample-title").textContent = title;
    $("#sample-text").textContent = body;
    $("#sample-meta").textContent = meta;
    $("#premiere-check").hidden = id !== "premiere";
    const link = $("#sample-link");
    link.download = "Yeouido." + ext;
    link.href = (offline && window.localSamples?.[ext]) || "markers/" + link.download;
    $("#sample-link span").textContent = ext.toUpperCase() + " 샘플 받기";
    $("#export-image").src = "assets/" + id + ".webp";
    $("#export-image").alt = "Route Studio 내보내기 창 · " + button.textContent;
  }
  all("[data-nle]").forEach(button=>button.addEventListener("click",()=>selectEditor(button)));
  selectEditor($("[data-nle=premiere]"));
  const watch = $("#watch-session");
  session.controls = false;
  watch.hidden = false;
  watch.addEventListener("click",()=>chapters[0].click());
  session.addEventListener("play",()=>{
    $(".lesson video").pause();
    watch.hidden = true;
    session.controls = true;
  });
  session.addEventListener("ended",()=>{
    session.controls = false;
    watch.hidden = false;
    session.currentTime = 0;
  });
  $(".lesson video").addEventListener("play",()=>session.pause());

  const lesson = $(".lesson video");
  const play = $("#play");
  function showPoster() {
    lesson.controls = false;
    play.hidden = false;
  }
  showPoster();
  play.addEventListener("click", async () => {
    play.hidden = true;
    lesson.controls = true;
    lesson.focus({ preventScroll: true });
    try { await lesson.play(); }
    catch { showPoster(); }
  });
  lesson.addEventListener("ended", showPoster);

  const viewer = $("dialog");
  const content = $(".viewer");
  all("[data-zoom]").forEach(button => button.addEventListener("click", () => {
    const isDemo = button.dataset.zoom === "demo";
    const images = isDemo ? all(".stage img").filter(image => !image.hidden) : [button.querySelector("img")];
    content.classList.toggle("demo-view", isDemo);
    $(".credit").hidden = isDemo ? !showsGeography() : button.dataset.zoom !== "feature";
    $(".credit .tile-credit").hidden = !isDemo || selected === "cycling";
    content.replaceChildren(...images.map(source => {
      const image = new Image();
      image.src = source.src;
      image.alt = source.alt;
      return image;
    }));
    viewer.showModal();
  }));
  $(".close").addEventListener("click", () => viewer.close());
  viewer.addEventListener("click", event => { if (event.target === viewer) viewer.close(); });
})();
