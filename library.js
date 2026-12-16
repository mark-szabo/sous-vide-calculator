function artwork(path, {asset, escape}) {
  const url = asset(path);
  return url ? ` style="background-image:url('${escape(url)}')"` : "";
}

function header({icon}, menuOpen, showMenu = true) {
  return `<header class="header-autohide">
    ${showMenu ? `<button class="menu-button-transparent hamburger browser-reset" type="button" data-action="menu"
      aria-label="${menuOpen ? "Close menu" : "Menu"}" aria-expanded="${menuOpen}">
      <span class="hamburger-inner"></span>
    </button>` : ""}
    <div class="header-container">
      <button class="header-search browser-reset" type="button" data-action="search">
        <span class="header-title">Search</span> ${icon("search", "search-icon")}
      </button>
    </div>
  </header>`;
}

export function backButton({icon}) {
  return `<button class="navigation-button navigation-button-white browser-reset" type="button"
    data-action="back" aria-label="Back">${icon("arrow")}</button>`;
}

function itemCards(context, entries) {
  const {escape, icon, temperature} = context;
  return entries.map(item => {
    const guide = context.guidesById.get(item.id);
    const collection = context.collectionsById.get(item.id);
    const entry = guide || collection;
    if (!entry) return "";
    const temperatures = guide?.programs.map(program => program.cookingTemperature);
    const image = guide?.slim
      ? `<span class="item item-image item-max-min-temp"><span class="item-max-min-contents">
          <span class="item-min-temp">${temperature(Math.min(...temperatures))}</span>
          <span class="item-max-temp">${temperature(Math.max(...temperatures))}</span>
        </span></span>`
      : `<span class="item item-image"${artwork(entry.thumbnail, context)}></span>`;
    return `<div class="list-item">
      <button class="card browser-reset library-card" type="button" data-action="${guide ? "guide" : "collection"}"
        data-value="${escape(entry.slug)}">
        ${image}<span class="card-title-container"><span class="card-title">${escape(entry.title)}</span>
        ${collection ? `<span class="collection-label">${icon("collection")}</span>` : ""}</span>
      </button>
    </div>`;
  }).join("");
}

function dividers(title) {
  return `<div class="category-title"><h6>${title}</h6></div>`;
}

export function renderHome(context) {
  const {collectionsBySlug, guidesBySlug, menuOpen} = context;
  const featured = guidesBySlug.get("pro-salmon");
  const categories = collectionsBySlug.get("home-filters").items;
  const referenceOrder = ["pork", "game", "beef", "poultry", "lamb", "seafood"];
  const orderedCategories = [
    ...referenceOrder.map(slug => categories.find(item => item.slug === slug)).filter(Boolean),
    ...categories.filter(item => !referenceOrder.includes(item.slug)),
  ];
  return `<section class="library-view background-primary">
    ${header(context, menuOpen)}
    <div class="home-view web-scroll" data-scroll>
      <button class="advertisement browser-reset" type="button" data-action="guide" data-value="pro-salmon">
        <span class="advertisement-image"${artwork(featured.thumbnail, context)}></span>
        <span class="advertisement-title-container">
          <span class="advertisement-title">Ultimate Sous Vide Salmon</span>
          <span class="advertisement-description">A serious weeknight win.</span>
          <span class="advertisement-cta">Let’s go.</span>
        </span>
      </button>
      ${dividers("Search by Type")}
      <div class="overlay-card three-col"><div class="list">${itemCards(context, orderedCategories)}</div></div>
      ${dividers("Cooking Guides")}
      <div class="side-card home-collections"><div class="list">
        ${itemCards(context, collectionsBySlug.get("home-collections").items)}
      </div></div>
      <footer class="home-credit">An independent sous vide calculator from the no longer supported ChefSteps Joule app.</footer>
    </div>
  </section>`;
}

export function renderCollection(context) {
  const {collection, escape, menuOpen} = context;
  return `<section class="library-view background-primary">
    ${header(context, menuOpen, false)}
    <div class="collection-content web-scroll" data-scroll>
      <div class="collection-title-container"><h1 class="collection-title">${escape(collection.title)}</h1></div>
      <div class="two-col"><div class="list">${itemCards(context, collection.items)}</div></div>
    </div>
    ${backButton(context)}
  </section>`;
}

function searchRow(context, guide) {
  const {escape, temperature} = context;
  const temperatures = guide.programs.map(program => program.cookingTemperature);
  const min = Math.min(...temperatures);
  const max = Math.max(...temperatures);
  return `<div class="list-item"><button type="button" class="browser-reset search-listing listing" data-action="guide"
    data-value="${escape(guide.slug)}">
    ${guide.slim
      ? `<span class="search-listing-item item-max-min-temp"><span class="item-max-min-contents${min === max ? " single-temp" : ""}">
          <span class="item-min-temp">${temperature(min)}</span>
          ${min === max ? "" : `<span class="item-max-temp">${temperature(max)}</span>`}
        </span></span>`
      : `<span class="search-listing-item item-image"${artwork(guide.thumbnail, context)}></span>`}
    <span class="search-listing-title-container">
      <span class="search-listing-text"><span class="search-listing-title">${escape(guide.title)}</span>
      <span class="search-listing-type">${guide.slim ? escape(guide.duration) : "Visual Doneness Guides"}</span></span>
    </span>
  </button></div>`;
}

export function searchResults(context, query) {
  const tokens = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  if (!tokens.length) return "";
  const guides = [...context.guidesBySlug.values()].filter(guide => {
    const searchText = `${guide.title} ${guide.canonicalName || ""} ${guide.slug.replaceAll("-", " ")}`.toLowerCase();
    return tokens.every(token => searchText.includes(token));
  });
  if (!guides.length) return `<div class="search-no-results" role="status" aria-label="No results">${context.icon("no-results")}</div>`;
  return ["Visual Doneness Guides", "Just Time &amp; Temp"].map((title, index) => {
    const rows = guides.filter(guide => Boolean(guide.slim) === Boolean(index));
    if (!rows.length) return "";
    return `<div class="search-list list"><div class="search-category"><h6>${title}</h6></div>
      ${rows.map(guide => searchRow(context, guide)).join("")}</div>`;
  }).join("");
}

export function renderSearch(context) {
  const {escape, icon, query} = context;
  return `<section class="search library-view background-white">
    <div class="search-header-container-white-background"><div class="search-header">
      <form class="search-form" role="search">
        ${icon("search", `search-icon${query ? " hide-icon" : ""}`)}
        <label class="search-input-wrapper">
          <button type="button" class="browser-reset clear-search" aria-label="Clear search" data-action="clear-search"
            ${query ? "" : "hidden"}>${icon("close", "clear-search-icon")}</button>
          <input type="search" autocapitalize="off" id="search-input" placeholder="Search"
            aria-label="Search cooking guides" value="${escape(query)}">
        </label>
        <button type="button" class="browser-reset cancel-search" data-action="back">Cancel</button>
      </form>
    </div></div>
    <div class="search-slides web-scroll" data-scroll><div class="search-results">
      ${searchResults(context, query)}
    </div></div>
    ${backButton(context)}
  </section>`;
}

export function renderMenu({icon}) {
  return `<aside class="web-side-menu background-primary" aria-label="Menu">
    <button class="browser-reset sidemenu-item" type="button" data-action="home">
      <span class="sidemenu-item-text">Home</span>${icon("home-menu", "sidemenu-item-icon")}
    </button>
    <button class="browser-reset sidemenu-item" type="button" data-action="settings">
      <span class="sidemenu-item-text">Settings</span>${icon("cog", "sidemenu-item-icon")}
    </button>
  </aside>`;
}

function unitRow(icon, {id, label, options, current}) {
  return `<button type="button" class="settings-item browser-reset" data-action="${id}">
    <span class="settings-item-text">${label}</span>
    <span class="settings-unit-value">${options[current]}${icon("spanner", "icon-spanner-right")}</span>
  </button>`;
}

function unitPicker(icon, {id, prompt, options, current, action, artwork}) {
  return `<dialog class="settings-unit-dialog" id="${id}" aria-labelledby="${id}-title">
      ${artwork ? `<div class="alert-header alert-yellow">${icon(artwork, "joule-alert-icon")}</div>` : ""}
      <div class="alert-content">
        <div class="alert-body" id="${id}-title">${prompt}</div>
        <div class="settings-unit-options">${Object.entries(options).map(([value, label]) => `<button type="button"
          class="browser-reset settings-unit-option" data-action="${action}" data-value="${value}"
          aria-pressed="${value === current}">${label}${value === current ? icon("tick") : ""}</button>`).join("")}</div>
      </div>
    </dialog>`;
}

export function renderSettings({icon, unit, measurement}) {
  const preferences = [
    {id: "temperature-units", label: "Default Temperature Unit", prompt: "Choose your preferred temperature scale, please.",
      options: {C: "Celsius", F: "Fahrenheit"}, current: unit, action: "unit", artwork: "temp-switcher"},
    {id: "measurement-units", label: "Measurement Unit", prompt: "Choose the units for food sizes.",
      options: {cm: "Centimetres (cm)", in: "Inches (in)"}, current: measurement, action: "measurement"},
  ];
  return `<section class="library-view background-primary settings">
    <header class="settings-header-background"><h1 class="settings-container-header">Settings</h1></header>
    <div class="web-scroll settings-scroll" data-scroll>
      <div class="settings-container">
        <div class="settings-item-container">${preferences.map(preference => unitRow(icon, preference)).join("")}</div>
      </div>
    </div>
    ${preferences.map(preference => unitPicker(icon, preference)).join("")}
    ${backButton({icon})}
  </section>`;
}
