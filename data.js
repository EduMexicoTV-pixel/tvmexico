const SECTIONS = [
  {
    key: "mananitas",
    pageUrl: "mananitasasantamariadeguadalupe.html",
    rowCode: "FILA 02",
    title: "Mañanitas a Santa María de Guadalupe",
    img: "./img/mananitas.png",
    keywords: ["mañanitas", "mananitas", "guadalupe", "virgen"]
  },
  {
    key: "fiesta",
    pageUrl: "fiestamexicana.html",
    rowCode: "FILA 03",
    title: "Fiesta Mexicana",
    img: "./img/fiesta-mexicana.png",
    keywords: ["fiesta mexicana", "grito", "independencia", "septiembre"]
  },
  {
    key: "superbowl",
    pageUrl: "superbowl.html",
    rowCode: "FILA 04",
    title: "Super Bowl",
    img: "./img/super-bowl.png",
    keywords: ["super bowl", "superbowl", "nfl"]
  },
  {
    key: "mundial-retro",
    pageUrl: "copamundialdelafifaretro.html",
    rowCode: "FILA 05",
    title: "Copa Mundial de la FIFA Retro",
    img: "./img/mundial-retro.png",
    keywords: ["mundial retro", "copa mundial", "world cup"]
  },
  {
    key: "mundial-2026",
    pageUrl: "copamundialdelafifa2026.html",
    rowCode: "FILA 06",
    title: "Copa Mundial de la FIFA 2026",
    img: "./img/mundial-2026.png",
    keywords: ["mundial 2026", "2026 fifa", "fifa 2026"]
  },
  {
    key: "juegos-olimpicos",
    pageUrl: "juegosolimpicos.html",
    rowCode: "FILA 07",
    title: "Juegos Olímpicos",
    img: "./img/juegos-olimpicos.png",
    keywords: ["juegos olimpicos", "olimpicos", "olimpiada", "jjoo", "paris 2024", "los angeles 2028"]
  },
  {
    key: "tv-independiente",
    pageUrl: "tvindependiente.html",
    rowCode: "FILA 08",
    title: "Videos Independientes de la TV Mexicana",
    img: "./img/tv-independiente.png",
    keywords: ["independiente", "independientes", "tv mexicana", "especial"]
  },
  {
    key: "futbol-box-televisa",
    pageUrl: "futbolboxtelevisa.html",
    rowCode: "FILA 09",
    title: "Fútbol + Box de Televisa",
    img: "./img/futbol-box-televisa.png",
    keywords: ["futbol televisa", "box televisa", "boxeo televisa", "liga mx", "tudn", "televisa deportes"]
  },
  {
    key: "tv-internacional",
    pageUrl: "tvinternacional.html",
    rowCode: "FILA 10",
    title: "TV Internacional",
    img: "./img/tv-internacional.png",
    keywords: ["internacional", "tv internacional", "usa", "eeuu", "españa", "univision", "telemundo", "cbs", "fox", "nbc", "espn"]
  }
];

let catalog = [];

function parseCatalogItem(entry) {
  if (Array.isArray(entry)) {
    const [id, title, date = "S/F", section = "", img = ""] = entry;
    return {
      id,
      title,
      year: date && date !== "S/F" ? String(date).slice(0, 4) : "S/F",
      date,
      section,
      img
    };
  }
  return entry;
}

const catalogReady = (async () => {
  try {
    const res = await fetch("./catalogo.json", { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const raw = await res.json();
    catalog = Array.isArray(raw) ? raw.map(parseCatalogItem) : [];
  } catch (err) {
    console.error("Error cargando catalogo.json:", err);
  }
  return catalog;
})();

function normalizeText(str) {
  return String(str || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function detectSection(item) {
  if (item.section) return item.section;
  const text = normalizeText(item.title + " " + item.id);
  for (const sec of SECTIONS) {
    if (sec.keywords.some(kw => text.includes(normalizeText(kw)))) {
      return sec.key;
    }
  }
  return "mananitas";
}

function getVideosForSection(sectionKey) {
  const seenIds = new Set();
  const seenTitles = new Set();

  return catalog.filter(item => {
    if (!item || !item.id) return false;
    if (detectSection(item) !== sectionKey) return false;

    const cleanId = normalizeText(item.id);
    const cleanTitle = normalizeText(item.title);

    if (seenIds.has(cleanId)) return false;
    if (cleanTitle && seenTitles.has(cleanTitle)) return false;

    seenIds.add(cleanId);
    if (cleanTitle) seenTitles.add(cleanTitle);
    return true;
  });
}

function getFallbackThumb(videoId) {
  return `https://archive.org/services/img/${videoId}`;
}

function renderPlaylistCardHTML(sec, idx) {
  const vids = getVideosForSection(sec.key);
  return `
    <a class="playlist-card" href="${sec.pageUrl}">
      <div class="card-thumb">
        <img
          src="${sec.img}"
          alt="${sec.title}"
          onerror="this.style.display='none'"
        />
        <span class="card-badge mono">${vids.length} VIDEOS</span>
      </div>
      <div class="card-body">
        <span class="mono">PLAYLIST 0${idx + 1}</span>
        <h3>${sec.title}</h3>
      </div>
    </a>
  `;
}

function renderVideoCardHTML(v, secKey) {
  const primarySrc = v.img || getFallbackThumb(v.id);
  const secondSrc = getFallbackThumb(v.id);
  return `
    <a class="video-card" href="reproductor.html?v=${encodeURIComponent(v.id)}&s=${encodeURIComponent(secKey)}">
      <div class="card-thumb">
        <img
          src="${primarySrc}"
          alt="${v.title}"
          onerror="if(this.dataset.fb){this.style.display='none'}else{this.dataset.fb='1';this.src='${secondSrc}'}"
        />
        <span class="card-badge mono">${v.year}</span>
      </div>
      <div class="card-body">
        <h3>${v.title}</h3>
        <span class="mono">ARCHIVE // ${v.date}</span>
      </div>
    </a>
  `;
}

async function syncArchive(onComplete) {
  await catalogReady;
  if (onComplete) onComplete();

  const badge = document.getElementById("syncBadge");
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 4500);

  try {
    const query = encodeURIComponent('(creator:"TVMéxico" OR uploader:"fullmatchm_xico" OR title:"Mañanitas A Santa Maria De Guadalupe") AND mediatype:movies');
    const url = `https://archive.org/advancedsearch.php?q=${query}&fl[]=identifier,title,year,date&sort[]=year+desc&rows=80&output=json`;
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timeout);
    if (!res.ok) return;

    const data = await res.json();
    const docs = data?.response?.docs || [];
    if (docs.length > 0) {
      const docsById = new Map(docs.map(d => [d.identifier, d]));

      catalog = catalog.map(item => {
        const doc = docsById.get(item.id);
        if (!doc) return item;
        return {
          ...item,
          title: item.title || doc.title || item.id,
          year: item.year || String(doc.year || (doc.date ? doc.date.slice(0, 4) : "S/F")),
          date: item.date || (doc.date ? doc.date.slice(0, 10) : "TVMéxico")
        };
      });

      if (badge) {
        badge.textContent = `● ARCHIVE EN VIVO (${catalog.length})`;
        badge.classList.add("live");
      }
      if (onComplete) onComplete();
    }
  } catch (err) {
    if (badge) badge.textContent = `CATÁLOGO LOCAL (${catalog.length})`;
  }
}

function goBack() {
  if (window.history.length > 1 && document.referrer && document.referrer.includes(window.location.host)) {
    window.history.back();
  } else {
    window.location.href = "index.html";
  }
}

function renderBackButtonHTML(extraClass = "btn") {
  return `<button type="button" class="${extraClass}" onclick="goBack()">← Regresar</button>`;
}