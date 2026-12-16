if ("serviceWorker" in navigator) {
  const workerURL = new URL("./sw.js", import.meta.url);
  navigator.serviceWorker.register(workerURL).catch(error => {
    console.warn("Offline setup failed.", error);
  });
}
