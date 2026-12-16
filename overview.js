import {videoSources} from "./media.js";

function guideSteps(guide) {
  const steps = guide.steps ?? [];
  const ingredients = steps.find(step => step.helper && step.title?.toLowerCase().includes("ingredient"));
  const last = steps.at(-1);
  const preparation = steps
    .map((step, index) => ({ step, index }))
    .filter(({ step }) => !(step.helper && step.title?.toLowerCase().includes("ingredient")) &&
      !(step === last && step.slug?.includes("feedback")));

  return { ingredients, preparation };
}

function mediaMarkup(context, content, className) {
  const { asset, escape, icon } = context;
  const image = asset(content.image || content.noVideoThumbnail);
  const video = asset(content.video);

  return `<div class="background-video ${className}" aria-hidden="true">
    ${image ? `<img class="joule-guide-poster" src="${escape(image)}" alt="">` : `<div class="steps-background-img">${icon("imagePlaceholder")}</div>`}
    ${video ? `<video class="background-video-player" ${videoSources(content.video, asset, escape)}
      ${image ? `poster="${escape(image)}"` : ""} autoplay muted playsinline preload="metadata"></video>` : ""}
  </div>`;
}

function playButton({ icon }) {
  return `<button type="button" class="background-video-control-button joule-guide-play" aria-label="Play video">
    <span class="background-video-play-button show">
      <span class="play-button">${icon("play", "play-button-icon")}</span>
      <span class="play-button-label show">Play</span>
    </span>
  </button>`;
}

function moreLink(context, step) {
  const { escape } = context;
  if (!step.buttonText || !/^https?:\/\//i.test(step.buttonLink ?? "")) return "";
  return `<div class="steps-option-button"><a class="style-bordered active-dark style-rounded step-learn-more"
    href="${escape(step.buttonLink)}" target="_blank" rel="noopener noreferrer">${escape(step.buttonText.slice(0, 65))}</a></div>`;
}

function stepListItem(context, { step, index }, position) {
  const { asset, escape, icon } = context;
  const thumbnail = asset(step.image || step.noVideoThumbnail);
  return `<article class="guide-step">
    <div class="guide-step-content joule-guide-step-row">
      <div class="guide-step-header">
        <div class="guide-step-image">
          ${thumbnail ? `<img class="step-thumbnail" src="${escape(thumbnail)}" alt="" loading="lazy">` : ""}
          ${step.video ? `<div class="play-button-wrapper"><div class="play-button">${icon("play", "play-button-icon")}</div></div>` : ""}
        </div>
        <div class="guide-step-text">
          <div class="guide-step-count">Step ${position + 1}</div>
          <h2>${escape(step.title)}</h2>
        </div>
        ${icon("spanner", "spanner-icon")}
      </div>
      <div class="guide-step-description"><p>${escape(step.description)}</p></div>
      <button type="button" class="joule-guide-step-button" data-action="step"
        data-value="${index}" aria-label="Step ${position + 1}. ${escape(step.title)}"></button>
    </div>
  </article>`;
}

export function hasOverview(guide) {
  return guide.title != null && guide.description != null && guide.image != null;
}

export function renderOverview(context) {
  const { guide, escape, icon, sanitize } = context;
  const { ingredients, preparation } = guideSteps(guide);
  return `<section class="guide-overview-view placeholder-background-color joule-guide-overview">
    ${preparation.length ? `<button type="button" class="steps-shortcut" aria-label="Go to preparation steps">
      ${icon("steps")}</button><div class="overview-header-background-gradient"></div>` : ""}
    ${mediaMarkup(context, guide, "overview-page-video guide-hero")}
    <div class="guide-content">
      <div class="joule-guide-cover">${guide.video ? playButton(context) : ""}</div>
      <div class="guide-steps-container background-white">
        <header class="guide-intro">
          <h1 class="guide-overview-title">${escape(guide.title.slice(0, 100))}</h1>
          ${guide.duration ? `<div class="guide-overview-time">${icon("time-small", "timer-icon")}
            <div class="estimate">${escape(guide.duration)}</div></div>` : ""}
          <div class="guide-description">${escape(guide.description)}</div>
        </header>
        ${ingredients ? `<div class="guide-step ingredients-list"><div class="guide-step-content">${sanitize(ingredients.helper)}</div></div>` : ""}
        <div class="steps-list">${preparation.map((entry, position) => stepListItem(context, entry, position)).join("")}</div>
      </div>
    </div>
    <div class="scroll-gradient"></div>
    <button class="icon-button" data-action="doneness" type="button">
      Set temp${icon("spanner", "icon-spanner-right icon-button-spanner")}
    </button>
    <button class="navigation-button navigation-button-white" data-action="back" type="button" aria-label="Back">${icon("arrow")}</button>
  </section>`;
}

function stepArrow(context, entry, direction) {
  if (!entry) return "";
  return `<button class="spanner ${direction} shown" type="button" data-action="step" data-value="${entry.index}"
    aria-label="${direction === "left" ? "Previous step" : "Next step"}">${context.icon("spanner", `icon-spanner-${direction}`)}</button>`;
}

export function renderStep(context) {
  const { guide, stepIndex, escape, icon, sanitize } = context;
  const { preparation } = guideSteps(guide);
  const position = preparation.findIndex(({ index }) => index === stepIndex);
  if (position === -1) return renderOverview(context);
  const { step } = preparation[position];

  return `<section class="placeholder-background-color joule-guide-step">
    <div class="steps-carousel">
      <div class="steps-slide">
        ${step.helper ? "" : mediaMarkup(context, step, "background-video-switchable")}
        <div class="steps-scroller hide-overflow-scrollbar">
          ${!step.helper && step.video ? `<div class="video-controls">${playButton(context)}</div>` : ""}
          <div class="steps-container${step.helper ? " ingredients-container" : ""}">
            ${stepArrow(context, preparation[position - 1], "left")}
            ${stepArrow(context, preparation[position + 1], "right")}
            <div class="step-content">
              <h1 class="step-title">${escape(step.title)}</h1>
              <div class="step-description">${escape(step.description)}</div>
              ${moreLink(context, step)}
              ${step.helper ? `<div class="ingredients-list">${sanitize(step.helper)}</div>` : ""}
            </div>
          </div>
        </div>
      </div>
    </div>
    <footer class="joule-step-footer">
      <div class="step-carousel-count">${position + 1} of ${preparation.length}</div>
      <button class="steps-close-button" data-action="back" type="button" aria-label="Close preparation steps">${icon("close")}</button>
    </footer>
  </section>`;
}

function bindVideo(view) {
  const video = view.querySelector("video");
  const button = view.querySelector(".joule-guide-play");
  if (!video || !button) return;

  const showPlay = () => {
    const label = video.ended ? "Play again" : "Play";
    button.querySelector(".play-button-label").textContent = label;
    button.setAttribute("aria-label", `${label} video`);
    button.hidden = false;
  };
  video.addEventListener("playing", () => { button.hidden = true; });
  video.addEventListener("pause", showPlay);
  video.addEventListener("ended", showPlay);
  button.addEventListener("click", () => {
    if (video.ended) video.currentTime = 0;
    video.play().catch(showPlay);
  });
  if (!video.paused) button.hidden = true;
}

function bindStepSwipe(view) {
  const scroller = view.querySelector(".steps-scroller");
  let start;
  scroller.addEventListener("touchstart", event => {
    const touch = event.touches[0];
    start = { x: touch.clientX, y: touch.clientY };
  }, { passive: true });
  scroller.addEventListener("touchend", event => {
    if (!start) return;
    const touch = event.changedTouches[0];
    const distance = touch.clientX - start.x;
    if (Math.abs(distance) > 45 && Math.abs(distance) > Math.abs(touch.clientY - start.y)) {
      view.querySelector(distance > 0 ? ".spanner.left" : ".spanner.right")?.click();
    }
    start = undefined;
  }, { passive: true });
}

export function bindOverviewView(root) {
  const view = root.querySelector(".joule-guide-overview, .joule-guide-step");
  if (!view) return;
  bindVideo(view);
  if (view.classList.contains("joule-guide-step")) {
    bindStepSwipe(view);
    return;
  }

  const content = view.querySelector(".guide-content");
  const cover = content.querySelector(".joule-guide-cover");
  const video = view.querySelector("video");
  let pausedForScroll = false;
  view.querySelector(".steps-shortcut")?.addEventListener("click", () => {
    const steps = content.querySelector(".steps-list");
    content.scrollTo({ top: steps.getBoundingClientRect().top + content.scrollTop - content.getBoundingClientRect().top, behavior: "smooth" });
  });
  const updateScrollEffects = () => {
    view.classList.toggle("hide-controls", content.scrollTop > 100);
    view.querySelector(".scroll-gradient").classList.toggle("hide-scroll-prompt", content.scrollTop > 0);
    if (!video) return;
    if (content.scrollTop > cover.offsetHeight && !video.paused) {
      pausedForScroll = true;
      video.pause();
    } else if (content.scrollTop <= cover.offsetHeight && pausedForScroll) {
      pausedForScroll = false;
      video.play().catch(() => {});
    }
  };
  content.addEventListener("scroll", updateScrollEffects, { passive: true });
  video?.addEventListener("playing", updateScrollEffects);
  updateScrollEffects();
}
