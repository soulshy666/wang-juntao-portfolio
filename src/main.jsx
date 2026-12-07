import { projectCoverUrls } from "./portfolioProjects.js";

const startup = document.getElementById("portfolio-startup");
const progress = startup.querySelector("progress");
const percent = startup.querySelector(".startup-percent");
const retry = startup.querySelector(".startup-retry");
const portraitPhone = window.matchMedia("(max-width: 820px) and (pointer: coarse) and (orientation: portrait)");
const warmedCovers = [];
let completedCovers = 0;
let appLoaded = false;

function showProgress() {
  if (!startup.isConnected) return;
  const totalSteps = projectCoverUrls.length + 1;
  const value = Math.round(100 * (completedCovers + Number(appLoaded)) / totalSteps);
  progress.value = value;
  percent.textContent = `${value}%`;
}

async function preloadCovers() {
  let timeout;
  const deadline = new Promise(resolve => { timeout = window.setTimeout(resolve, 8000); });
  const covers = Promise.allSettled(projectCoverUrls.map(async url => {
    const image = new Image();
    image.src = url;
    try {
      await image.decode();
      warmedCovers.push(image);
    } finally {
      completedCovers = Math.min(completedCovers + 1, projectCoverUrls.length);
      showProgress();
    }
  }));
  await Promise.race([covers, deadline]);
  window.clearTimeout(timeout);
  completedCovers = projectCoverUrls.length;
  showProgress();
}

function waitForLandscape() {
  if (!portraitPhone.matches) return Promise.resolve();
  return new Promise(resolve => {
    function onOrientationChange() {
      if (portraitPhone.matches) return;
      portraitPhone.removeEventListener("change", onOrientationChange);
      resolve();
    }
    portraitPhone.addEventListener("change", onOrientationChange);
  });
}

async function startPortfolio() {
  const app = import("./mountPortfolio.jsx").then(module => {
    appLoaded = true;
    showProgress();
    return module;
  });
  const minimumDisplay = new Promise(resolve => {
    window.setTimeout(resolve, Math.max(0, 260 - performance.now()));
  });
  const [{ mountPortfolio }] = await Promise.all([app, preloadCovers(), minimumDisplay]);
  await waitForLandscape();
  mountPortfolio(document.getElementById("root"));
  startup.remove();
}

retry.addEventListener("click", () => window.location.reload());
startPortfolio().catch(error => {
  console.error("作品集加载失败", error);
  startup.dataset.failed = "";
  retry.hidden = false;
});
