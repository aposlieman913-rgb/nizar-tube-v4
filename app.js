const feedContainer = document.querySelector("#feedContainer");
const searchBarWrap = document.querySelector("#searchBarWrap");
const openSearchBtn = document.querySelector("#openSearchBtn");
const closeSearchBtn = document.querySelector("#closeSearchBtn");
const searchInput = document.querySelector("#searchInput");
const fileInput = document.querySelector("#fileInput");
const chips = document.querySelectorAll(".chip");
const navItems = document.querySelectorAll(".nav-item");

const audio = document.querySelector("#audioPlayer");
const seekBar = document.querySelector("#seekBar");
const togglePlayBtn = document.querySelector("#togglePlayBtn");
const nextBtn = document.querySelector("#nextBtn");
const shuffleBtn = document.querySelector("#shuffleBtn");
const repeatBtn = document.querySelector("#repeatBtn");
const timerBtn = document.querySelector("#timerBtn");
const playerCover = document.querySelector("#playerCover");
const nowPlayingTitle = document.querySelector("#nowPlayingTitle");
const nowPlayingArtist = document.querySelector("#nowPlayingArtist");

const FAV_KEY = "nizar_tube_favs_v2";
let favorites = new Set(JSON.parse(localStorage.getItem(FAV_KEY) || "[]"));

const curatedMixes = [
  { id: "mix-1", tag: "تشغيل سريع", title: "أغاني مختارة لك", sub: "نزار تيوب • مزيج يومي", cover: "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=800&q=80", query: "arabic hits" },
  { id: "mix-2", tag: "طرب أصيل", title: "أجمل الأغاني الطربية", sub: "قائمة تشغيل • 52 أغنية", cover: "https://images.unsplash.com/photo-1511379938547-c1f69419868d?w=800&q=80", query: "oud arabic" },
  { id: "mix-3", tag: "جلسات لايف", title: "حفلات نزار", sub: "مباشر • تحديث أسبوعي", cover: "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=800&q=80", query: "live acoustic" },
  { id: "mix-4", tag: "أجواء هادئة", title: "ليل وهدوء", sub: "مزيج للاسترخاء", cover: "https://images.unsplash.com/photo-1509316785289-025f5b846b35?w=800&q=80", query: "chill ambient" }
];

const newReleases = [
  { id: "rel-1", title: "أغنية جديدة", sub: "E • 2025 • نزار", cover: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=600&q=80", query: "new pop" },
  { id: "rel-2", title: "مشاوير", sub: "ألبوم • نزار", cover: "https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?w=600&q=80", query: "night drive" },
  { id: "rel-3", title: "ذكريات", sub: "أغنية • نزار", cover: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600&q=80", query: "vintage vinyl" }
];

const defaultTracks = [
  { id: "tr-1", title: "يا طير يا مسافر", artist: "نزار • 3.2M تشغيل", cover: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&q=80", url: "", source: "demo" },
  { id: "tr-2", title: "ليل بغداد", artist: "نزار • 1.8M تشغيل", cover: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=400&q=80", url: "", source: "demo" },
  { id: "tr-3", title: "عشق قديم", artist: "نزار • 986K تشغيل", cover: "https://images.unsplash.com/photo-1511379938547-c1f69419868d?w=400&q=80", url: "", source: "demo" },
  { id: "tr-4", title: "على مهلك", artist: "نزار • 2.1M تشغيل", cover: "https://images.unsplash.com/photo-1557672172-298e090bd0f1?w=400&q=80", url: "", source: "demo" }
];

let localTracks = [];
let onlineTracks = [];
let activeNav = "home";
let activeFilter = "all";
let currentId = null;
let shuffleOn = false;
let repeatOn = false;
let timerIdx = 0;
let sleepTimer = null;
let searchTimer = null;

function esc(v = "") {
  return String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return "صباح الخير";
  if (h < 18) return "مساء الخير";
  return "مساء النور";
}

function allPlayableTracks() {
  return [...localTracks, ...onlineTracks, ...defaultTracks.filter((t) => t.url)];
}

function playTrack(track) {
  if (!track || !track.url) {
    searchBarWrap.classList.remove("hidden");
    searchInput.value = track?.title || "arabic";
    runOnlineSearch(searchInput.value);
    return;
  }
  currentId = track.id;
  audio.pause();
  audio.src = track.url;
  audio.loop = repeatOn;
  audio.load();
  nowPlayingTitle.textContent = track.title;
  nowPlayingArtist.textContent = track.artist || "نزار تيوب ميوزك";
  playerCover.src = track.cover || "./icon-192.png";
  audio.play().then(() => {
    togglePlayBtn.textContent = "❚❚";
    renderFeed();
  }).catch(() => {});
}

async function runOnlineSearch(q) {
  const query = q.trim();
  if (!query) {
    onlineTracks = [];
    renderFeed();
    return;
  }
  try {
    const res = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(query)}&media=music&limit=24`);
    const data = await res.json();
    onlineTracks = (data.results || [])
      .filter((x) => x.previewUrl)
      .map((x) => ({
        id: `onl-${x.trackId}`,
        title: x.trackName || "مقطع",
        artist: `${x.artistName || "أونلاين"} • معاينة`,
        cover: x.artworkUrl100 || "./icon-192.png",
        url: x.previewUrl,
        source: "online"
      }));
  } catch {
    onlineTracks = [];
  }
  renderFeed();
}

function renderTrackRows(list) {
  return list.map((t) => {
    const active = t.id === currentId && !audio.paused;
    const isFav = favorites.has(t.id);
    return `
      <div class="track-item ${active ? "active" : ""}" data-play="${esc(t.id)}">
        <img src="${esc(t.cover || "./icon-192.png")}" alt="" />
        <div class="track-info">
          <div class="track-name">
            ${esc(t.title)}
            ${active ? '<span class="eq-bars">|||</span>' : ""}
          </div>
          <div class="track-meta">${esc(t.artist)}</div>
          ${active ? '<div class="mini-bar-line"><span></span></div>' : ""}
        </div>
        <button type="button" class="dots-btn" data-fav="${esc(t.id)}" title="المفضلة">${isFav ? "♥" : "⋮"}</button>
      </div>
    `;
  }).join("");
}

function renderFeed() {
  if (activeNav === "library") {
    const lib = [...localTracks, ...[...localTracks, ...onlineTracks].filter((t) => favorites.has(t.id))];
    feedContainer.innerHTML = `
      <div class="section-head"><h2>المكتبة (MP3 والمفضلة)</h2></div>
      <div class="track-list">${lib.length ? renderTrackRows(lib) : '<p class="greeting">اضغط + MP3 لإضافة ملفات من جوالك.</p>'}</div>
    `;
  } else if (onlineTracks.length && (searchInput.value.trim() || activeNav === "online")) {
    feedContainer.innerHTML = `
      <div class="section-head"><h2>نتائج نزار تيوب</h2></div>
      <div class="track-list">${renderTrackRows(onlineTracks)}</div>
    `;
  } else {
    feedContainer.innerHTML = `
      <div class="greeting">${getGreeting()}</div>
      <div class="hero-row">
        <h1>استمع إلى ما يحرّكك</h1>
        <button type="button" class="hero-play" id="heroPlayBtn">▶</button>
      </div>

      <div class="grid-2">
        ${curatedMixes.map((m) => `
          <div class="card-mix" data-query="${esc(m.query)}">
            <div class="card-cover">
              <img src="${esc(m.cover)}" alt="" />
              <span class="card-tag">${esc(m.tag)}</span>
            </div>
            <div class="card-foot">
              <div>
                <div class="card-title">${esc(m.title)}</div>
                <div class="card-sub">${esc(m.sub)}</div>
              </div>
              <button type="button" class="dots-btn" data-query="${esc(m.query)}">⋮</button>
            </div>
          </div>
        `).join("")}
      </div>

      <div class="section-head">
        <h2>تم إصداره حديثاً</h2>
        <button type="button" class="more-btn" data-query="arabic 2025">المزيد ›</button>
      </div>
      <div class="releases-row">
        ${newReleases.map((r) => `
          <div class="release-card" data-query="${esc(r.query)}">
            <img src="${esc(r.cover)}" alt="" />
            <div class="release-title">${esc(r.title)}</div>
            <div class="release-sub">${esc(r.sub)}</div>
          </div>
        `).join("")}
      </div>

      <div class="section-head">
        <h2>استمع مرة أخرى</h2>
        <button type="button" class="more-btn" id="openLibBtn">المزيد ›</button>
      </div>
      <div class="track-list">
        ${renderTrackRows([...localTracks, ...defaultTracks])}
      </div>
    `;
  }

  feedContainer.querySelectorAll("[data-query]").forEach((el) => {
    el.addEventListener("click", () => {
      searchBarWrap.classList.remove("hidden");
      searchInput.value = el.dataset.query;
      runOnlineSearch(el.dataset.query);
    });
  });

  feedContainer.querySelectorAll("[data-fav]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const id = btn.dataset.fav;
      if (favorites.has(id)) favorites.delete(id);
      else favorites.add(id);
      localStorage.setItem(FAV_KEY, JSON.stringify([...favorites]));
      renderFeed();
    });
  });

  feedContainer.querySelectorAll("[data-play]").forEach((row) => {
    row.addEventListener("click", () => {
      const id = row.dataset.play;
      const track = [...localTracks, ...onlineTracks, ...defaultTracks].find((x) => x.id === id);
      playTrack(track);
    });
  });

  document.querySelector("#heroPlayBtn")?.addEventListener("click", () => {
    const pool = allPlayableTracks();
    if (pool[0]) playTrack(pool[0]);
    else {
      searchBarWrap.classList.remove("hidden");
      runOnlineSearch("arabic music");
    }
  });

  document.querySelector("#openLibBtn")?.addEventListener("click", () => {
    activeNav = "library";
    syncNav();
    renderFeed();
  });
}

function syncNav() {
  navItems.forEach((n) => n.classList.toggle("active", n.dataset.nav === activeNav));
}

openSearchBtn.addEventListener("click", () => {
  searchBarWrap.classList.toggle("hidden");
  if (!searchBarWrap.classList.contains("hidden")) searchInput.focus();
});

closeSearchBtn.addEventListener("click", () => {
  searchBarWrap.classList.add("hidden");
  searchInput.value = "";
  onlineTracks = [];
  renderFeed();
});

searchInput.addEventListener("input", (e) => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => runOnlineSearch(e.target.value), 350);
});

fileInput.addEventListener("change", (e) => {
  const files = Array.from(e.target.files || []);
  if (!files.length) return;
  const added = files.map((file, i) => ({
    id: `loc-${Date.now()}-${i}`,
    title: file.name.replace(/\.[^.]+$/, ""),
    artist: "ملف الجوال • MP3",
    cover: "./icon-192.png",
    url: URL.createObjectURL(file),
    source: "local"
  }));
  localTracks = [...added, ...localTracks];
  fileInput.value = "";
  activeNav = "library";
  syncNav();
  renderFeed();
  if (added[0]) playTrack(added[0]);
});

chips.forEach((chip) => {
  chip.addEventListener("click", () => {
    chips.forEach((c) => c.classList.remove("active"));
    chip.classList.add("active");
    activeFilter = chip.dataset.filter;
    const map = { music: "arabic music", podcast: "arabic podcast", live: "live concert", releases: "2025 hits", mood: "relaxing", playlists: "playlist" };
    if (activeFilter === "all") {
      onlineTracks = [];
      renderFeed();
    } else {
      searchBarWrap.classList.remove("hidden");
      searchInput.value = map[activeFilter] || "";
      runOnlineSearch(searchInput.value);
    }
  });
});

navItems.forEach((item) => {
  item.addEventListener("click", () => {
    activeNav = item.dataset.nav;
    syncNav();
    if (activeNav === "online") {
      searchBarWrap.classList.remove("hidden");
      runOnlineSearch(searchInput.value || "arabic hits");
    } else {
      renderFeed();
    }
  });
});

togglePlayBtn.addEventListener("click", () => {
  if (!audio.src) return;
  if (audio.paused) audio.play().catch(() => {});
  else audio.pause();
});

nextBtn.addEventListener("click", () => {
  const pool = allPlayableTracks();
  if (!pool.length) return;
  if (shuffleOn && pool.length > 1) {
    playTrack(pool[Math.floor(Math.random() * pool.length)]);
    return;
  }
  const idx = pool.findIndex((t) => t.id === currentId);
  playTrack(pool[(idx + 1) % pool.length]);
});

shuffleBtn.addEventListener("click", () => {
  shuffleOn = !shuffleOn;
  shuffleBtn.classList.toggle("active", shuffleOn);
});

repeatBtn.addEventListener("click", () => {
  repeatOn = !repeatOn;
  repeatBtn.classList.toggle("active", repeatOn);
  audio.loop = repeatOn;
});

timerBtn.addEventListener("click", () => {
  const steps = [0, 15, 30, 60];
  timerIdx = (timerIdx + 1) % steps.length;
  clearTimeout(sleepTimer);
  const mins = steps[timerIdx];
  timerBtn.classList.toggle("active", mins > 0);
  if (mins > 0) {
    sleepTimer = setTimeout(() => {
      audio.pause();
      timerIdx = 0;
      timerBtn.classList.remove("active");
    }, mins * 60 * 1000);
  }
});

audio.addEventListener("play", () => { togglePlayBtn.textContent = "❚❚"; renderFeed(); });
audio.addEventListener("pause", () => { togglePlayBtn.textContent = "▶"; renderFeed(); });
audio.addEventListener("ended", () => { if (!repeatOn) nextBtn.click(); });
audio.addEventListener("timeupdate", () => {
  if (audio.duration) seekBar.value = (audio.currentTime / audio.duration) * 100;
});
seekBar.addEventListener("input", () => {
  if (audio.duration) audio.currentTime = (seekBar.value / 100) * audio.duration;
});

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("./sw.js").catch(() => {});
}

renderFeed();
