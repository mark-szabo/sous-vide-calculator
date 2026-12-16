import {videoSources} from "./media.js";
import {sizeLabel} from "./measurements.js";

function backButton(icon, light = false) {
  return `<button type="button" class="navigation-button${light ? " navigation-button-white" : ""}" data-action="back"
    aria-label="Back">${icon("arrow")}</button>`;
}

function timeButton(icon) {
  return `<button type="button" class="icon-button" data-action="timing">Set time
    ${icon("spanner", "icon-spanner-right icon-button-spanner")}</button>`;
}

function visualProgram(context) {
  const {guide, programIndex, asset, escape, icon} = context;
  const program = guide.programs[programIndex];
  const poster = asset(program.image);
  const source = asset(program.video);

  return `<div class="visual-doneness-slides" data-visual-doneness>
    <div class="swiper-slide-active">
      <div class="center-play-button visual-doneness-video">
        <div class="background-video">
          ${source ? `<video class="background-video-player" ${videoSources(program.video, asset, escape)} poster="${escape(poster)}"
            autoplay muted playsinline preload="auto"></video>` : `<img class="background-video-player" src="${escape(poster)}" alt="">`}
          <div class="guide-doneness-gradient"></div>
          ${source ? `<button type="button" class="background-video-control-button" data-doneness-play hidden>
            <span class="background-video-play-button show">
              <span class="play-button">${icon("play", "play-button-icon")}</span>
              <span class="play-button-label show">Play</span>
            </span>
          </button>` : ""}
        </div>
      </div>
      ${program.helper ? `<div class="program-helper-gradient"><div class="program-helper-gradient-spacer"></div></div>
      <div class="program-helper-text">${escape(program.helper)}</div>` : ""}
    </div>
    ${programCarousel(context)}
  </div>`;
}

function programCarousel({guide, programIndex, temperature, escape, icon}) {
  const options = guide.programs.map((program, index) => {
    const selected = index === programIndex;
    const recommended = index === guide.defaultProgramIndex;
    return `<button type="button" class="program-carousel-item${selected ? " selected" : ""}"
      data-action="program" data-value="${index}" aria-pressed="${selected}" tabindex="${selected ? 0 : -1}">
      <span class="carousel-item-temperature">${escape(temperature(program.cookingTemperature))}</span>
      ${program.duration ? `<span class="program-carousel-item-duration">${escape(program.duration)}</span>` : ""}
      ${recommended ? `<span class="default-program${selected ? " default-program-selected" : ""}">
        ${icon("small-filled-star", "", "-0.1 -0.1 15.2 14.6")} Our fave</span>` : ""}
    </button>`;
  });
  return `<div class="program-carousel" style="transform:translateX(-${programIndex * 70}px)" aria-label="Doneness options">
    ${options.join("")}</div>`;
}

function programDuration(program, duration) {
  const minutes = [...program.freshTimes, ...(program.frozenTimes || [])].map(time => time.duration);
  const min = Math.min(...minutes);
  const max = Math.max(...minutes);
  return min === max ? duration(min) : `${duration(min)} - ${duration(max)}`;
}

function textPrograms({guide, programIndex, temperature, duration, escape}) {
  const options = guide.programs
    .map((program, index) => ({program, index}))
    .sort((a, b) => a.program.cookingTemperature - b.program.cookingTemperature)
    .map(({program, index}) => {
      const selected = index === programIndex;
      return `<button type="button" class="guide-doneness-option${selected ? " selected" : ""}"
        data-action="program" data-value="${index}" aria-pressed="${selected}">
        <span class="guide-doneness-option-temp">${escape(temperature(program.cookingTemperature))}</span>
        <span class="guide-doneness-option-body"><span class="guide-doneness-option-wrapper">
          <span class="guide-doneness-option-title">${escape(program.title)}</span>
          <span class="guide-doneness-option-duration">${escape(programDuration(program, duration))}</span>
        </span></span>
      </button>`;
    });
  const program = guide.programs[programIndex];
  return `<div class="apk-doneness-scroll">
    <div class="guide-doneness-container"><div class="guide-doneness-options">
    <div class="guide-doneness-header">${escape(guide.donenessDescription || `How would you like your ${guide.title}?`)}</div>
    ${options.join("")}
    </div></div>
  </div>
  <div class="bottom-gradient brand-primary-gradient guide-timer"></div>
  <div class="guide-doneness-temp-container" aria-live="polite">
    <div class="final-doneness-header">Your ${escape(guide.title.toLowerCase())} will be
      ${escape(program.title.toLowerCase())}.</div>
    <div class="doneness-option-temp"><span class="final-doneness-temp">${escape(temperature(program.cookingTemperature))}</span></div>
  </div>`;
}

export function renderDoneness(context) {
  const {guide, icon} = context;
  const visual = guide.programs.every(program => program.image != null);
  return `<section class="apk-cooking-view ${visual ? "placeholder-background-color" : "background-brand-primary"}"
    aria-label="Choose doneness">
    ${visual ? visualProgram(context) : textPrograms(context)}
    ${timeButton(icon)}
    ${backButton(icon, visual)}
  </section>`;
}

function temperatureOptions(frozen, icon) {
  const options = ["Fresh", "Frozen"].map((label, index) => {
    const selected = frozen === Boolean(index);
    return `<button type="button" class="starting-temperature-option${selected ? " selected" : ""}"
      data-action="condition" data-value="${label.toLowerCase()}" aria-pressed="${selected}">
      <span class="timer-radio-button">${icon("tick", "radio-tick")}</span>
      <span class="starting-temp-text">${label}</span>
    </button>`;
  });
  return `<div class="starting-temperature-options">
    <div class="guide-timer-header">Is your food fresh or frozen?</div>
    ${options.join("")}
  </div>`;
}

function timerOptions({guide, timeIndex, measurement, escape, icon}, times, canCookFrozen) {
  const options = times.map((time, index) => {
    const selected = index === timeIndex;
    return `<button type="button" class="time-option${selected ? " selected" : ""}"
      data-action="cook-time" data-value="${index}" aria-pressed="${selected}">
      <span class="time-option-inner">
        <span class="timer-radio-button">${icon("tick", "radio-tick")}</span>
        <span class="time-option-title">${escape(sizeLabel(time.title, measurement))}</span>
      </span>
    </button>`;
  });
  return `<div class="time-options${times[timeIndex] ? "" : " none-selected"}${canCookFrozen ? "" : " no-starting-temp"}">
    <div class="guide-timer-header">${escape(guide.timerDescription || "")}</div>
    <div>${options.join("")}</div>
  </div>`;
}

function timerResult(context, time, program) {
  const {duration, temperature, escape} = context;
  const bathTemperature = escape(temperature(program.cookingTemperature));
  if (!time) {
    return `<div class="final-time-instruction">Select from above for final cook time.</div>
      <div class="apk-timer-details">Set your water bath to ${bathTemperature}.</div>`;
  }
  const holding = time.holdingTime > 0 ? ` · Hold up to ${escape(duration(time.holdingTime))}` : "";
  return `<div class="final-time-header">Your cook time will be</div>
    <div class="time-option-time"><span class="final-cook-time">${escape(duration(time.duration))}</span></div>
    <div class="apk-timer-details">Bath ${bathTemperature}${holding}</div>`;
}

export function renderTimer(context) {
  const {guide, programIndex, timeIndex, frozen, icon} = context;
  const program = guide.programs[programIndex];
  const canCookFrozen = Boolean(program.frozenTimes?.length);
  const times = frozen && canCookFrozen ? program.frozenTimes : program.freshTimes;
  return `<section class="apk-cooking-view guide-timer-view background-brand-primary" nav-view="active" aria-label="Set time">
    <div class="apk-timer-scroll">
      <div class="auto-margin-top-container">
        <div class="guide-timer-container">
          ${canCookFrozen ? temperatureOptions(frozen, icon) : ""}
          ${timerOptions(context, times, canCookFrozen)}
        </div>
      </div>
    </div>
    <div class="bottom-gradient brand-primary-gradient guide-timer"></div>
    <div class="final-cook-time-container" aria-live="polite">
      ${timerResult(context, times[timeIndex], program)}
    </div>
    ${backButton(icon)}
  </section>`;
}

function bindPreview(view) {
  const video = view.querySelector("video");
  if (!video) return;
  const control = view.querySelector("[data-doneness-play]");
  const label = control.querySelector(".play-button-label");
  const showControl = text => {
    label.textContent = text;
    control.hidden = false;
  };
  const play = () => video.play().catch(() => showControl("Play"));
  control.addEventListener("click", play);
  video.addEventListener("playing", () => { control.hidden = true; });
  video.addEventListener("ended", () => showControl("Play again"));
  video.addEventListener("pause", () => {
    if (!video.ended) showControl("Resume");
  });
  video.addEventListener("click", () => {
    if (!video.paused) video.pause();
  });
  video.addEventListener("error", () => { control.hidden = true; });
  play();
}

function bindProgramSelection(view, programIndex) {
  const selectAdjacent = offset => view.querySelector(`[data-value="${programIndex + offset}"]`)?.click();
  let swipeStart;
  let lastSwipe = -Infinity;
  view.addEventListener("pointerdown", event => { swipeStart = event.clientX; });
  view.addEventListener("pointercancel", () => { swipeStart = undefined; });
  view.addEventListener("pointerup", event => {
    const distance = event.clientX - swipeStart;
    swipeStart = undefined;
    if (Math.abs(distance) < 35 || !Number.isFinite(distance)) return;
    lastSwipe = performance.now();
    selectAdjacent(distance < 0 ? 1 : -1);
  });
  view.addEventListener("click", event => {
    if (event.detail && performance.now() - lastSwipe < 150) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }, true);
  view.addEventListener("keydown", event => {
    if (!event.target.matches(".program-carousel-item")) return;
    if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    selectAdjacent(event.key === "ArrowRight" ? 1 : -1);
  });
}

export function bindCookingView(root, {programIndex}) {
  const view = root.querySelector("[data-visual-doneness]");
  if (!view) return;
  bindPreview(view);
  bindProgramSelection(view, programIndex);
}
