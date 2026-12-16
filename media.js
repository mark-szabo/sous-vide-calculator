const cdnBase = "https://d92f495ogyf88.cloudfront.net/circulator/";
const playbackTimeout = 8000;

export function videoSources(path, asset, escape) {
  const local = asset(path);
  const remote = cdnBase + local.slice("media/".length);
  return `data-cdn-src="${escape(remote)}" data-local-src="${escape(local)}"`;
}

export function bindVideoSources(video) {
  const {cdnSrc, localSrc} = video.dataset;
  if (!cdnSrc || !localSrc) return;

  let playRequested = video.autoplay;
  let deadline;
  const clearDeadline = () => {
    clearTimeout(deadline);
    deadline = undefined;
  };
  const waitForPlayback = () => {
    if (deadline === undefined) deadline = setTimeout(fallBack, playbackTimeout);
  };
  const trackPlay = () => { playRequested = true; };
  const trackPause = () => {
    if (!video.error) {
      playRequested = false;
      clearDeadline();
    }
  };
  const disconnect = () => {
    clearDeadline();
    video.removeEventListener("playing", clearDeadline);
    video.removeEventListener("waiting", waitForPlayback);
    video.removeEventListener("play", trackPlay);
    video.removeEventListener("pause", trackPause);
    video.removeEventListener("error", fallBack);
  };

  function fallBack() {
    disconnect();
    if (!video.isConnected) return;
    const position = video.currentTime;
    if (position > 0) {
      video.addEventListener("loadedmetadata", () => {
        video.currentTime = Math.min(position, video.duration);
      }, {once: true});
    }
    video.src = localSrc;
    if (playRequested) video.play().catch(() => {});
  }

  video.addEventListener("play", trackPlay);
  video.addEventListener("pause", trackPause);
  video.addEventListener("playing", clearDeadline);
  video.addEventListener("waiting", waitForPlayback);
  video.addEventListener("error", fallBack, {once: true});
  waitForPlayback();
  video.src = cdnSrc;
  return disconnect;
}
