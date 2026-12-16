import {renderDoneness, renderTimer, bindCookingView} from "./cooking.js";
import {renderOverview, renderStep, bindOverviewView, hasOverview} from "./overview.js";
import {bindVideoSources} from "./media.js";
import {
  renderCollection, renderHome, renderSearch, renderMenu, renderSettings, searchResults,
} from "./library.js";

const root = document.querySelector("#app");
const by = (records, field) => new Map(records.map(record => [record[field], record]));
const escape = value => String(value ?? "").replace(/[&<>"']/g, character => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
})[character]);
const asset = path => path?.startsWith("assets/") ? "media/" + path.split("/").map(encodeURIComponent).join("/") : "";
const icon = (name, classes = "", viewBox = "") =>
  `<svg class="${escape(classes)}"${viewBox ? ` viewBox="${escape(viewBox)}"` : ""} aria-hidden="true" focusable="false"><use href="svg/${name}.svg#${name}"></use></svg>`;

function duration(minutes) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  const hourText = `${hours} hour${hours === 1 ? "" : "s"}`;
  const minuteText = `${rest} minute${rest === 1 ? "" : "s"}`;
  if (!hours) return minuteText;
  return rest ? `${hourText} ${minuteText}` : hourText;
}

function sanitize(value) {
  const fragment = document.createElement("template");
  fragment.innerHTML = value;
  const permitted = new Set("H2 H3 H4 P BR UL OL LI EM STRONG B I DIV SPAN".split(" "));
  for (const element of fragment.content.querySelectorAll("*")) {
    if (!permitted.has(element.tagName)) {
      element.replaceWith(element.textContent);
    } else {
      for (const {name} of [...element.attributes]) element.removeAttribute(name);
    }
  }
  return fragment.innerHTML;
}

const response = await fetch("./data.json");
if (!response.ok) {
  root.textContent = "The cooking guides could not be loaded.";
  throw new Error(`Catalog request failed (${response.status})`);
}
const {guides, collections, steps} = await response.json();
const guidesBySlug = by(guides, "slug");
const guidesById = by(guides, "id");
const collectionsBySlug = by(collections, "slug");
const collectionsById = by(collections, "id");
const stepsById = by(steps, "id");
let unit = localStorage.getItem("joule-temperature-unit") === "F" ? "F" : "C";
let measurement = localStorage.getItem("joule-measurement-unit") === "in" ? "in" : "cm";
let stopVideoFallback;
let menuOpen = false;
let state;

const renderers = {
  home: renderHome,
  collection: renderCollection,
  search: renderSearch,
  overview: renderOverview,
  doneness: renderDoneness,
  timing: renderTimer,
  step: renderStep,
  tutorial: renderStep,
  settings: renderSettings,
};

function defaultGuideState(guide) {
  const programIndex = guide.defaultProgramIndex;
  const {freshTimes} = guide.programs[programIndex];
  return {slug: guide.slug, programIndex, frozen: false, timeIndex: freshTimes.length === 1 ? 0 : null};
}

function collectionState(slug) {
  const collection = collectionsBySlug.get(slug);
  const stepsOnly = collection.items.length > 0 && collection.items.every(item => item.type === "step");
  return stepsOnly ? {view: "tutorial", slug, stepIndex: 0} : {view: "collection", slug};
}

function routeFromHash() {
  const [view, slug, step] = location.hash.slice(1).split("/");
  const guide = guidesBySlug.get(slug);
  switch (view) {
    case "guide":
      if (guide) return {...defaultGuideState(guide), view: hasOverview(guide) ? "overview" : "doneness"};
      break;
    case "doneness":
    case "timing":
      if (guide) return {...defaultGuideState(guide), view};
      break;
    case "step":
      if (guide?.steps[Number(step)]) return {...defaultGuideState(guide), view, stepIndex: Number(step)};
      break;
    case "collection":
      if (collectionsBySlug.has(slug)) return collectionState(slug);
      break;
    case "search":
    case "settings":
      return {view};
  }
  return {view: "home"};
}

function address({view, slug, stepIndex}) {
  if (view === "home") return location.pathname + location.search;
  if (view === "tutorial") return `#collection/${slug}`;
  if (view === "step") return `#step/${slug}/${stepIndex}`;
  if (view === "overview") return `#guide/${slug}`;
  return `#${view}${slug ? "/" + slug : ""}`;
}

function context() {
  const collection = collectionsBySlug.get(state.slug);
  return {
    ...state, collection, menuOpen, unit, measurement,
    query: state.query || "",
    guide: state.view === "tutorial"
      ? {...collection, steps: collection.items.map(item => stepsById.get(item.id)).filter(Boolean)}
      : guidesBySlug.get(state.slug),
    escape, asset, icon, duration, sanitize, guidesBySlug, guidesById, collectionsBySlug, collectionsById,
    temperature: celsius => unit === "C" ? `${celsius}°C` : `${Math.round(celsius * 9 / 5 + 32)}°F`,
  };
}

function scroller() {
  return root.querySelector("[data-scroll], .guide-content, .apk-timer-scroll, .apk-doneness-scroll");
}

function render(focus) {
  const model = context();
  stopVideoFallback?.();
  for (const video of root.querySelectorAll("video")) video.pause();
  root.classList.toggle("menu-open", menuOpen);
  root.innerHTML = `${menuOpen ? renderMenu(model) : ""}<div class="web-screen">
    ${renderers[state.view](model)}
    ${menuOpen ? '<button type="button" class="browser-reset web-menu-scrim" data-action="menu" aria-label="Close menu"></button>' : ""}
    </div>`;
  const video = root.querySelector("video[data-cdn-src]");
  stopVideoFallback = video ? bindVideoSources(video) : undefined;
  bindCookingView(root, model);
  bindOverviewView(root);
  if (scroller()) scroller().scrollTop = state.scroll || 0;
  if (focus) root.querySelector(focus)?.focus({preventScroll: true});
}

function save(changes = {}) {
  state = {...state, ...changes};
  history.replaceState({joule: state}, "", address(state));
}

function navigate(next) {
  save({scroll: scroller()?.scrollTop || 0});
  menuOpen = false;
  state = {...next, appBack: true, scroll: 0};
  history.pushState({joule: state}, "", address(state));
  render(state.view === "search" ? "#search-input" : undefined);
}

function back() {
  if (menuOpen) {
    menuOpen = false;
    render("[data-action=menu]");
    return;
  }
  if (state.appBack) {
    history.back();
    return;
  }
  const guide = guidesBySlug.get(state.slug);
  const fallback = {
    timing: "doneness",
    doneness: guide && hasOverview(guide) ? "overview" : "home",
    step: guide && hasOverview(guide) ? "overview" : "home",
  }[state.view] || "home";
  state = fallback === "home" ? {view: "home"} : {...state, view: fallback, scroll: 0};
  save();
  render();
}

function update(changes, focus) {
  save({scroll: scroller()?.scrollTop || 0, ...changes});
  render(focus);
}

function updateSearch(query) {
  save({query});
  root.querySelector(".search-results").innerHTML = searchResults(context(), query);
  root.querySelector(".clear-search").hidden = !query;
  root.querySelector(".search-form .search-icon").classList.toggle("hide-icon", Boolean(query));
}

const actions = {
  back,
  menu: () => {
    save({scroll: scroller()?.scrollTop || 0});
    menuOpen = !menuOpen;
    render(menuOpen ? ".web-side-menu button" : "[data-action=menu]");
  },
  home: () => state.view === "home" ? back() : navigate({view: "home"}),
  search: () => navigate({view: "search"}),
  settings: () => navigate({view: "settings"}),
  collection: slug => navigate(collectionState(slug)),
  guide: slug => {
    const guide = guidesBySlug.get(slug);
    navigate({...defaultGuideState(guide), view: hasOverview(guide) ? "overview" : "doneness"});
  },
  doneness: () => navigate({...state, view: "doneness"}),
  timing: () => navigate({...state, view: "timing"}),
  program: value => {
    const programIndex = Number(value);
    const {freshTimes} = guidesBySlug.get(state.slug).programs[programIndex];
    update({programIndex, frozen: false, timeIndex: freshTimes.length === 1 ? 0 : null},
      `[data-action=program][data-value="${value}"]`);
  },
  condition: value => update({frozen: value === "frozen"}, `[data-action=condition][data-value="${value}"]`),
  "cook-time": value => update({timeIndex: Number(value)}, `[data-action=cook-time][data-value="${value}"]`),
  step: value => {
    const stepIndex = Number(value);
    if (state.view === "step" || state.view === "tutorial") update({stepIndex});
    else navigate({...state, view: "step", stepIndex});
  },
  "temperature-units": () => root.querySelector("#temperature-units").showModal(),
  "measurement-units": () => root.querySelector("#measurement-units").showModal(),
  unit: value => {
    unit = value;
    localStorage.setItem("joule-temperature-unit", unit);
    render("[data-action=temperature-units]");
  },
  measurement: value => {
    measurement = value;
    localStorage.setItem("joule-measurement-unit", measurement);
    render("[data-action=measurement-units]");
  },
  "clear-search": () => {
    const input = root.querySelector("#search-input");
    input.value = "";
    updateSearch("");
    input.focus();
  },
};

root.addEventListener("click", event => {
  const button = event.target.closest("[data-action]");
  if (button) actions[button.dataset.action]?.(button.dataset.value);
});
root.addEventListener("input", event => {
  if (event.target.id === "search-input") updateSearch(event.target.value);
});
root.addEventListener("submit", event => {
  if (event.target.matches(".search-form")) event.preventDefault();
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && !root.querySelector("dialog[open]")) back();
});
window.addEventListener("popstate", event => {
  menuOpen = false;
  state = event.state?.joule || routeFromHash();
  render();
});

state = history.state?.joule || routeFromHash();
save();
render();
