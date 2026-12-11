import {
  ArrowLeft,
  ArrowUp,
  Code2,
  Crosshair,
  Dice5,
  FolderKanban,
  Gamepad2,
  Gauge,
  Goal,
  Home,
  Mail,
  MapPin,
  MessageCircle,
  Mountain,
  Phone,
  Skull,
  Sparkles,
  Trophy,
  UserRound,
  Wand2,
} from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { animate } from "framer-motion";
import { projects } from "./portfolioProjects";
import ASCIIText from "./components/ASCIIText";
import FaultyTerminal from "./components/FaultyTerminal";
import GooeyNav from "./components/GooeyNav/GooeyNav";
import PixelGooeyNav from "./components/PixelGooeyNav/PixelGooeyNav";
import BorderGlow from "./components/BorderGlow/BorderGlow";
import ProjectDetail from "./components/ProjectDetail/ProjectDetail";
import ProjectPackTable from "./components/ProjectPackTable/ProjectPackTable";
import { transitionToPackTable } from "./components/ProjectPackTable/transitionToPackTable";
import ProjectRouteTransition from "./components/ProjectRouteTransition/ProjectRouteTransition";
import FavoriteTimeline, { FavoriteVideoBackground } from "./components/FavoriteTimeline/FavoriteTimeline";
import VisualEditor from "./components/VisualEditor";

import AwardsShowcase from "./components/AwardsShowcase/AwardsShowcase";
import Internships from "./components/Internships/Internships";
import ContactFooter from "./components/ContactFooter/ContactFooter";
import PortfolioNavigation from "./components/SakugaUI/PortfolioNavigation";
import ShaderTvScene from "./components/ShaderTvScene/ShaderTvScene";
import { studioCameraFraming } from "./components/ShaderTvScene/studioTravel";
import {
  SakugaButton,
  SakugaToastHost,
} from "./components/SakugaUI/SakugaUI";

const EDITOR_PASSWORD = "838485";
const VISUAL_SETTINGS_KEY = "wjt-portfolio-visual-settings-v1";
const LEGACY_ASCII_BLEED_X_BASE = 10.8;
const LEGACY_ASCII_BLEED_Y_BASE = 2.7;
const HERO_DISPLAY_NAME = "羊哞哞";
const PROJECT_ROUTE_GRID_SIZE = 12;

const PROJECT_ROUTE_FALLBACKS = {
  "beast-incarnation": "#10162d",
  "wood-cat": "#27320f",
  "job-hop-life": "#2c7b19",
  "endless-rush-hour": "#26292f",
  "headhunter-company": "#241810",
  "balatro-shader": "#24103d",
  "ue5-jett-3c": "#241810",
};

function sampleProjectRouteColors(project, sourceElement) {
  const fallbackColor = PROJECT_ROUTE_FALLBACKS[project.slug] || "#07040c";
  const fallbackColors = Array(PROJECT_ROUTE_GRID_SIZE ** 2).fill(fallbackColor);
  const source = sourceElement?.querySelector(project.slug === "balatro-shader" ? "canvas, video" : "img");

  if (!source) return fallbackColors;

  const sourceWidth = source.naturalWidth || source.videoWidth || source.width;
  const sourceHeight = source.naturalHeight || source.videoHeight || source.height;
  if (!sourceWidth || !sourceHeight) return fallbackColors;

  try {
    const canvas = document.createElement("canvas");
    canvas.width = PROJECT_ROUTE_GRID_SIZE;
    canvas.height = PROJECT_ROUTE_GRID_SIZE;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) return fallbackColors;

    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = "high";

    const scale = Math.max(canvas.width / sourceWidth, canvas.height / sourceHeight);
    const drawWidth = sourceWidth * scale;
    const drawHeight = sourceHeight * scale;
    context.drawImage(
      source,
      (canvas.width - drawWidth) / 2,
      (canvas.height - drawHeight) / 2,
      drawWidth,
      drawHeight,
    );

    const verticalScrim = context.createLinearGradient(0, 0, 0, canvas.height);
    verticalScrim.addColorStop(0, "rgba(5, 2, 7, 0.34)");
    verticalScrim.addColorStop(1, "rgba(5, 2, 7, 0.7)");
    context.fillStyle = verticalScrim;
    context.fillRect(0, 0, canvas.width, canvas.height);

    const horizontalScrim = context.createLinearGradient(0, 0, canvas.width, 0);
    horizontalScrim.addColorStop(0, "rgba(5, 2, 7, 0.93)");
    horizontalScrim.addColorStop(0.42, "rgba(5, 2, 7, 0.76)");
    horizontalScrim.addColorStop(0.76, "rgba(5, 2, 7, 0.24)");
    horizontalScrim.addColorStop(1, "rgba(5, 2, 7, 0.48)");
    context.fillStyle = horizontalScrim;
    context.fillRect(0, 0, canvas.width, canvas.height);

    const imageData = context.getImageData(0, 0, canvas.width, canvas.height).data;
    const colors = [];
    let sampledBrightness = 0;

    for (let index = 0; index < imageData.length; index += 4) {
      const red = imageData[index];
      const green = imageData[index + 1];
      const blue = imageData[index + 2];
      sampledBrightness += red + green + blue;
      colors.push(`rgb(${red}, ${green}, ${blue})`);
    }

    return sampledBrightness > 0 ? colors : fallbackColors;
  } catch {
    return fallbackColors;
  }
}

const defaultVisualSettings = {
  terminal: {
    scale: 1.48,
    gridX: 2.2,
    gridY: 1,
    digitSize: 1.18,
    timeScale: 0.72,
    scanlineIntensity: 0.5,
    glitchAmount: 1.08,
    flickerAmount: 0.72,
    noiseAmp: 0.74,
    chromaticAberration: 1.45,
    dither: 0.42,
    curvature: 0.16,
    tint: "#7c3aed",
    mouseReact: true,
    mouseStrength: 0.28,
    pageLoadAnimation: true,
    brightness: 0.78,
  },
  ascii: {
    text: HERO_DISPLAY_NAME,
    asciiFontSize: 7,
    textFontSize: 138,
    textColor: "#ffffff",
    planeBaseHeight: 8,
    enableWaves: true,
    enableMouseFollow: true,
    bleedX: 180,
    bleedY: 72,
    bleedUnit: "px",
    heroTextVersion: 2,
  },
  screen: {
    slotLeft: 40.1,
    slotTop: 41.3,
    slotWidth: 28.2,
    slotHeight: 24.5,
    frameWidthVw: 132,
    frameHeightVh: 100,
    frameScale: 0.245,
    frameOffsetX: 0,
    frameOffsetY: 0,
    cameraScale: 4.08,
    cameraOriginX: 54.2,
    cameraOriginY: 54.7,
  },
  nav: {
    variant: "classic",
    particleCount: 8,
    animationTime: 600,
    animationVariance: 500,
    radiusFactor: 400,
    particleOuterDistance: 90,
    particleInnerDistance: 10,
    navVersion: 3,
    particleOne: "#ffffff",
    particleTwo: "#c4b5fd",
    particleThree: "#8b5cf6",
    particleFour: "#22ff88",
  },
  hero: {
    introSize: 86,
    welcomeSize: 56,
    eyebrowSize: 18,
    leftOffset: 420,
  },
  glow: {
    edgeSensitivity: 28,
    backgroundColor: "#120f17",
    borderRadius: 22,
    glowRadius: 36,
    glowIntensity: 0.95,
    coneSpread: 24,
    fillOpacity: 0.5,
    animated: false,
    colorOne: "#c084fc",
    colorTwo: "#f472b6",
    colorThree: "#38bdf8",
  },
  balatro: {
    spinRotation: -2,
    spinSpeed: 7,
    offsetX: 0,
    offsetY: 0,
    colorOne: "#de443b",
    colorTwo: "#006bb4",
    colorThree: "#162325",
    contrast: 3.5,
    lighting: 0.4,
    spinAmount: 0.25,
    pixelFilter: 745,
    spinEase: 1,
    isRotate: true,
    mouseInteraction: true,
  },
  transition: {
    gridSize: 12,
    animationDuration: 0.68,
  },
  splitText: {
    titleDelay: 58,
    titleDuration: 0.95,
    titleOffsetY: 88,
    bodyDelay: 22,
    bodyDuration: 0.78,
    bodyOffsetY: 46,
  },
  folder: {
    color: "#3b82f6",
    size: 1.25,
    gap: 28,
  },
};

function cloneSettings(settings) {
  return JSON.parse(JSON.stringify(settings));
}

function scrollToPosition(top, instant = false) {
  const settleImmediately = instant || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({ top, behavior: settleImmediately ? "instant" : "smooth" });
}

function pinnedStride(section, count) {
  if (count <= 1) return 0;
  return (section.offsetHeight - section.firstElementChild.offsetHeight) / (count - 1);
}

function scrollToItem(section, count, index, instant = false) {
  scrollToPosition(section.offsetTop + pinnedStride(section, count) * index, instant);
}

function tvZoomDistance(section) {
  // Reserve part of the pinned screen for reading the tags after the zoom finishes.
  return Math.max(1, (section.offsetHeight - section.firstElementChild.offsetHeight) * 0.7);
}

function mergeKnownGroup(defaults, source = {}) {
  return Object.fromEntries(
    Object.keys(defaults).map((key) => [key, source[key] ?? defaults[key]]),
  );
}

function mergeVisualSettings(settings) {
  const sourceAscii = settings?.ascii || {};
  const ascii = mergeKnownGroup(defaultVisualSettings.ascii, sourceAscii);
  const sourceNav = settings?.nav || {};
  const nav = mergeKnownGroup(defaultVisualSettings.nav, sourceNav);

  if (sourceAscii.bleedUnit !== "px") {
    ascii.bleedX = Math.round((sourceAscii.bleedX ?? 16) * LEGACY_ASCII_BLEED_X_BASE);
    ascii.bleedY = Math.round((sourceAscii.bleedY ?? 26) * LEGACY_ASCII_BLEED_Y_BASE);
    ascii.bleedUnit = "px";
  }

  if (sourceAscii.heroTextVersion !== defaultVisualSettings.ascii.heroTextVersion) {
    ascii.text = HERO_DISPLAY_NAME;
    ascii.heroTextVersion = defaultVisualSettings.ascii.heroTextVersion;
  }

  if (sourceNav.navVersion !== defaultVisualSettings.nav.navVersion) {
    nav.particleCount = defaultVisualSettings.nav.particleCount;
    nav.animationVariance = defaultVisualSettings.nav.animationVariance;
    nav.radiusFactor = defaultVisualSettings.nav.radiusFactor;
    nav.particleOuterDistance = defaultVisualSettings.nav.particleOuterDistance;
    nav.particleInnerDistance = defaultVisualSettings.nav.particleInnerDistance;
    nav.animationTime = defaultVisualSettings.nav.animationTime;
    nav.navVersion = defaultVisualSettings.nav.navVersion;
  }

  return {
    terminal: mergeKnownGroup(defaultVisualSettings.terminal, settings?.terminal),
    ascii,
    screen: mergeKnownGroup(defaultVisualSettings.screen, settings?.screen),
    nav,
    hero: mergeKnownGroup(defaultVisualSettings.hero, settings?.hero),
    glow: mergeKnownGroup(defaultVisualSettings.glow, settings?.glow),
    balatro: mergeKnownGroup(defaultVisualSettings.balatro, settings?.balatro),
    transition: mergeKnownGroup(defaultVisualSettings.transition, settings?.transition),
    splitText: mergeKnownGroup(defaultVisualSettings.splitText, settings?.splitText),
    folder: mergeKnownGroup(defaultVisualSettings.folder, settings?.folder),
  };
}

function loadVisualSettings() {
  if (typeof window === "undefined") return cloneSettings(defaultVisualSettings);
  try {
    const saved = window.localStorage.getItem(VISUAL_SETTINGS_KEY);
    return saved ? mergeVisualSettings(JSON.parse(saved)) : cloneSettings(defaultVisualSettings);
  } catch {
    return cloneSettings(defaultVisualSettings);
  }
}

function ViewportVideo({ className, src, type = "video/mp4" }) {
  const videoRef = useRef(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return undefined;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && document.visibilityState !== "hidden") {
          video.play().catch(() => {});
        } else {
          video.pause();
        }
      },
      { rootMargin: "240px 0px", threshold: 0.01 },
    );

    const handleVisibilityChange = () => {
      const rect = video.getBoundingClientRect();
      const nearViewport = rect.bottom > -240 && rect.top < window.innerHeight + 240;
      if (document.visibilityState === "hidden" || !nearViewport) video.pause();
      else video.play().catch(() => {});
    };

    observer.observe(video);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      video.pause();
    };
  }, []);

  return (
    <video ref={videoRef} className={className} muted loop playsInline preload="none" aria-hidden="true">
      <source src={src} type={type} />
    </video>
  );
}

function HeroVisual({
  terminalSettings, terminalGrid, asciiSettings, onExplore, exploreLabel = "了解更多",
  exploreClickMarks = true, variant = "full",
}) {
  const asciiWrapStyle = {
    "--ascii-bleed-x": `${asciiSettings.bleedX}px`,
    "--ascii-bleed-y": `${asciiSettings.bleedY}px`,
  };

  return (
    <>
      <div className={variant === "mini" ? "terminalBackdrop miniTerminalBackdrop" : "terminalBackdrop"} aria-hidden="true">
        <FaultyTerminal
          scale={terminalSettings.scale}
          gridMul={terminalGrid}
          digitSize={terminalSettings.digitSize}
          timeScale={terminalSettings.timeScale}
          scanlineIntensity={terminalSettings.scanlineIntensity}
          glitchAmount={terminalSettings.glitchAmount}
          flickerAmount={terminalSettings.flickerAmount}
          noiseAmp={terminalSettings.noiseAmp}
          chromaticAberration={terminalSettings.chromaticAberration}
          dither={terminalSettings.dither}
          curvature={terminalSettings.curvature}
          tint={terminalSettings.tint}
          mouseReact={terminalSettings.mouseReact}
          mouseStrength={terminalSettings.mouseStrength}
          pageLoadAnimation={terminalSettings.pageLoadAnimation}
          brightness={terminalSettings.brightness}
        />
      </div>

      <div className={variant === "mini" ? "heroContent miniHeroContent" : "heroContent shell"}>
        <div className="heroGreeting" aria-label="你好，我是羊哞哞。欢迎来到我的主页。">
          <div className="heroIdentity">
            <span className="heroGreetingText">你好，我是：</span>
            <div className={variant === "mini" ? "asciiTitleWrap miniAsciiTitleWrap" : "asciiTitleWrap"} style={asciiWrapStyle}>
              <ASCIIText
                text={asciiSettings.text}
                enableWaves={asciiSettings.enableWaves}
                asciiFontSize={asciiSettings.asciiFontSize}
                textFontSize={asciiSettings.textFontSize}
                textColor={asciiSettings.textColor}
                planeBaseHeight={asciiSettings.planeBaseHeight * 1.55}
                enableRotation={asciiSettings.enableMouseFollow}
              />
            </div>
            <span className="heroWelcome">欢迎来到我的主页。</span>
            {onExplore && (
              <div className="heroExploreButtonWrap">
                <SakugaButton size="lg" onClick={onExplore} clickMarks={exploreClickMarks}>{exploreLabel}</SakugaButton>
              </div>
            )}
          </div>
          <blockquote className="heroQuote">
            <p>
              “世界上只有一种真正的英雄主义，那就是在认清生活的真相之后依然热爱生活。”
            </p>
            <cite>——罗曼-罗兰</cite>
          </blockquote>
        </div>
      </div>
    </>
  );
}

const stats = [
  { value: "5+", label: "可展示游戏项目" },
  { value: "7天", label: "AI Native Demo 闭环" },
  { value: "Top 3", label: "高校创作大赛三等奖" },
];

const firstProjectCards = ["beast-incarnation", "anchor-cat", "apple-falls-up"];
const lastProjectCards = ["chrono-chick", "cat-shadow-stealth"];
const featuredProjectSlugs = new Set([...firstProjectCards, ...lastProjectCards]);
const projectsBySlug = new Map(projects.map(project => [project.slug, project]));

// The fan wraps, placing the last cards immediately to the left of the first.
const allProjectCards = [
  ...firstProjectCards.map(slug => projectsBySlug.get(slug)),
  ...projects.filter(project => !featuredProjectSlugs.has(project.slug)),
  ...lastProjectCards.map(slug => projectsBySlug.get(slug)),
].filter(Boolean);
const PROJECT_FILTERS = [
  { value: "all", label: "全部作品", items: allProjectCards },
  {
    value: "jam",
    label: "Game Jam",
    slugs: ["beast-incarnation", "job-hop-life", "wood-cat", "anchor-cat", "chrono-chick"],
  },
  {
    value: "taptap",
    label: "TapTap",
    items: projects.filter(project => project.link?.startsWith("https://www.taptap.cn/app/")),
  },
  {
    value: "recreation",
    label: "技术复刻",
    slugs: ["chibi-valorant", "balatro-shader", "ue5-jett-3c"],
  },
].map(({ value, label, slugs, items }) => ({
  value, label,
  items: items ?? (slugs ? projects.filter((project) => slugs.includes(project.slug)) : projects),
}));


const strengths = [
  {
    icon: Gamepad2,
    title: "玩法推演与白盒验证",
    text: "能从核心心流出发拆解机制，用低成本原型快速证明玩法是否成立。",
  },
  {
    icon: Code2,
    title: "Unity / UE 快速原型开发",
    text: "结合 Cursor、Copilot 与自然语言工作流，高速搭建 3C、物理交互与系统框架。",
  },
  {
    icon: Wand2,
    title: "AI Native 创作闭环",
    text: "熟悉从需求拆解、代码实现、美术资源生产到部署排障的 AI 协作研发流程。",
  },
  {
    icon: Sparkles,
    title: "产品拆解与商业洞察",
    text: "长期玩家视角与竞品分析能力并行，能判断题材包装、美术基调和受众亲和力。",
  },
];

const favoriteGameModules = [
  {
    slug: "sports-fc",
    icon: Goal,
    label: "Sports",
    video: "/assets/favorites/fc26/favorite-fc26-full.mp4",
    backgroundImage: "/assets/favorites/fc26/messi-world-cup-trophy.jpg",
    poster: "/assets/favorites/fc26/favorite-fc26-full.jpg",
    title: "体育类",
    playtime: "1500h+",
    games: ["EA SPORTS FC 26", "Career Mode", "Ultimate Team"],
    text: "喜欢足球游戏中观察空间、调整阵型与把握进攻节奏的过程，每一次攻防转换都是一场即时战术博弈。",
  },
  {
    slug: "soulslike-elden-ring",
    icon: Skull,
    label: "Soulslike",
    video: "/assets/favorites/fc26/favorite-soulslike.mp4",
    poster: "/assets/favorites/fc26/favorite-soulslike.jpg",
    title: "魂类",
    playtime: "500h+",
    games: ["Elden Ring", "Dark Souls", "Sekiro"],
    text: "享受观察敌人、理解招式并在一次次失败中掌握战斗节奏，最终靠判断与执行跨过强敌。",
  },
  {
    slug: "action-celeste",
    icon: Mountain,
    label: "Action Platformer",
    video: "/assets/favorites/fc26/favorite-action-celeste.mp4",
    poster: "/assets/favorites/fc26/favorite-action-celeste.jpg",
    title: "动作类",
    playtime: "500h+",
    games: ["Celeste", "Super Meat Boy", "Katana ZERO"],
    text: "喜欢精准操作、快速重试和清晰反馈共同形成的心流，让困难关卡成为不断理解动作与路线的过程。",
  },
  {
    slug: "roguelike-balatro",
    icon: Dice5,
    label: "Roguelike Deckbuilder",
    video: "/assets/favorites/fc26/favorite-roguelike-balatro.mp4",
    poster: "/assets/favorites/fc26/favorite-roguelike-balatro.jpg",
    title: "肉鸽类",
    playtime: "500h+",
    games: ["Balatro", "Slay the Spire", "Hades"],
    text: "偏爱简单规则与高上限组合，让数字、概率和构筑在每一局中产生不同的策略故事。",
  },
  {
    slug: "fps-call-of-duty",
    icon: Crosshair,
    label: "First-Person Shooter",
    video: "/assets/favorites/fc26/favorite-fps.mp4",
    poster: "/assets/favorites/fc26/favorite-fps.jpg",
    title: "FPS 类",
    playtime: "500h+",
    games: ["Call of Duty", "Titanfall 2", "Valorant"],
    text: "关注枪械反馈、移动节奏、空间控制与瞬间决策，喜欢高速对抗中信息和操作共同带来的压迫感。",
  },
  {
    slug: "racing",
    icon: Gauge,
    label: "Open-World Racing",
    video: "/assets/favorites/fc26/favorite-racing-lego.mp4",
    poster: "/assets/favorites/fc26/favorite-racing-lego.jpg",
    title: "竞速类",
    playtime: "100h+",
    games: ["Forza Horizon", "Need for Speed", "The Crew"],
    text: "喜欢速度、路线选择和开放世界探索结合的自由感，也关注车辆操控反馈与场景节奏带来的沉浸体验。",
  },
];

const favoriteDetailArchives = {
  "sports-fc": {
    playtime: "1500h+",
    playedGames: [
      "EA SPORTS FC 系列",
      "FIFA 15 至 FIFA 23",
      "实况足球 / eFootball 系列",
      "NBA 2K 系列",
      "NBA Live 系列",
      "麦登橄榄球系列",
      "上旋高手系列",
      "VR 网球系列",
      "网球世界巡回赛系列",
      "经理生涯模式",
      "终极球队模式",
    ],
    achievements: [
      { title: "Power Shot", text: "EA SPORTS FC 26 Steam 成就：Score a goal，完成一次进球。" },
      { title: "PlayStyles+", text: "EA SPORTS FC 26 Steam 成就：Score a goal with an active PlayStyle+，使用激活的 PlayStyle+ 完成进球。" },
      { title: "Tactical Designer", text: "EA SPORTS FC 26 Steam 成就：Create your own custom Tactic in Football Ultimate Team，创建自定义战术。" },
    ],
    story: [
      "我是足球项目国家二级运动员，也一直很喜欢足球和各种体育运动。真实训练和比赛经历让我对空间、身体对抗、跑位选择和团队节奏有更直接的感受。",
      "体育给我的性格里留下了很明显的一部分：开朗、阳光、愿意协作，也愿意在一次次训练和比赛里不断复盘自己。这种热爱也延伸到了我玩体育类游戏的方式里。",
      "FC 系列对我来说不是单纯的足球操作游戏，更像一个长期经营和即时战术结合的系统。我最喜欢的部分，是在经理生涯里从低级别联赛开始，用青训、转会和战术调整一点点把球队带上去。",
      "在这个过程中，我会研究球员动作模组、比赛风格和战术板之间的关系：什么样的球员适合高压逼抢，什么样的边路配置能制造空间，什么样的中场组合能让球队稳定推进。这些经验也让我更敏感于游戏系统如何把现实运动抽象成可操作的规则。",
    ],
    images: [
      { src: "/assets/favorites/sports/football-medals.png", alt: "足球比赛奖牌照" },
      { src: "/assets/favorites/sports/national-level-2-certificate.png", alt: "足球项目国家二级运动员证书" },
    ],
  },
  "soulslike-elden-ring": {
    playtime: "500h+",
    playedGames: [
      "艾尔登法环",
      "黑暗之魂 3",
      "只狼",
      "匹诺曹的谎言",
      "仁王系列",
      "卧龙：苍天陨落",
      "遗迹系列",
      "黑神话：悟空",
    ],
    achievements: [
      { title: "Shardbearer Malenia", text: "ELDEN RING Steam 成就：Defeated Shardbearer Malenia，击败碎片君王玛莲妮亚。" },
      { title: "Age of the Stars", text: "ELDEN RING Steam 成就：Achieved the “Age of the Stars” ending，达成星星时代结局。" },
      { title: "Elden Lord", text: "ELDEN RING Steam 成就：Achieved the “Elden Lord” ending，达成艾尔登之王结局。" },
    ],
    story: [
      "在数百小时的游玩中，我不仅享受跨越极高难度的成就感，更习惯以专业视角拆解其底层逻辑。",
      "我深度研究了魂类游戏的 3C 设计，特别是复杂的角色输入缓存机制、受击硬直的精确计算，以及面对巨型多动症 Boss 时，镜头锁定逻辑与空间感处理的优劣势。",
      "此外，我对游戏内的高精视觉特效与动作表现有极高的关注度。我经常复盘其如何通过材质更迭、粒子系统与动作前摇的配合，来塑造史诗级张力和精确的打击反馈。",
      "我也会尝试在底层引擎中逆向推导或复现这些特效与角色控制器的实现逻辑。对复杂 Boss AI 状态机、基于动量的物理反馈等硬核机制的偏爱，让我不仅是在体验内容，更是在持续积累动作游戏开发的实战化参考库。",
    ],
  },
  "action-celeste": {
    playtime: "500h+",
    playedGames: [
      "蔚蓝",
      "超级肉肉哥",
      "武士零",
      "空洞骑士",
      "奥日系列",
      "死亡细胞",
      "茶杯头",
      "铲子骑士",
      "信使",
    ],
    achievements: [
      { title: "Celeste Mountain", text: "Celeste Steam 成就：Complete Chapter 7，完成第 7 章并登上山顶。" },
      { title: "Heart of the Mountain", text: "Celeste Steam 成就：Collect the Crystal Heart in Chapter 8，收集第 8 章水晶之心。" },
      { title: "Farewell", text: "Celeste Steam 成就：Complete Chapter 9，完成第 9 章 Farewell。" },
    ],
    story: [
      "在超过 500 小时的硬核平台跳跃游戏体验中，我不仅追求操作的极限，更习惯于逆向拆解这些顶尖作品的底层 3C 设计。",
      "我极度关注角色控制器的调优，特别是针对基于动量的复杂物理反馈、不同形态与状态切换时的惯性保留，以及土狼时间和跳跃输入缓冲的精确帧数设置。",
      "我经常深入复盘《蔚蓝》中极其严苛但又绝对公平的微操手感是如何通过底层代码实现的，并把这种拆解方式反向应用到自己的动作系统设计里。",
    ],
  },
  "roguelike-balatro": {
    playtime: "500h+",
    playedGames: [
      "小丑牌",
      "杀戮尖塔",
      "哈迪斯",
      "死亡细胞",
      "以撒的结合",
      "雨中冒险 2",
      "挺进地牢",
      "吸血鬼幸存者",
      "盗贼遗产系列",
    ],
    achievements: [
      { title: "Ante Upper!", text: "Balatro Steam 成就：Reach Ante 8，进入 Ante 8。" },
      { title: "Heads Up", text: "Balatro Steam 成就：Win a Run，完成并赢下一局。" },
      { title: "Legendary", text: "Balatro Steam 成就：Discover a Legendary Joker，发现一张传奇小丑牌。" },
    ],
    story: [
      "在超过 500 小时的肉鸽类游戏体验中，我最关注的不是单局通关结果，而是随机性、构筑路线和玩家决策之间如何形成可重复但不雷同的系统循环。",
      "我会拆解《小丑牌》《杀戮尖塔》等作品如何通过少量基础规则，叠加倍率、牌组压缩、遗物协同和风险收益选择，制造出极高的策略上限。",
      "在体验过程中，我尤其关注数值成长曲线、奖励池设计、稀有度分布和失败后的再开局动机。好的肉鸽系统不是简单堆随机，而是让玩家在不确定性里持续做有意义的判断。",
      "这种偏好也直接影响我对系统设计的理解：我会把每一次构筑看作一个可验证的玩法假设，并思考如何通过反馈、动画、音效和视觉刺激，把复杂数值变化转化成玩家能感知到的爽感。",
    ],
  },
  "fps-call-of-duty": {
    playtime: "500h+",
    playedGames: [
      "使命召唤系列",
      "泰坦陨落 2",
      "无畏契约",
      "Apex 英雄",
      "战地系列",
      "反恐精英系列",
      "彩虹六号：围攻",
      "守望先锋系列",
      "绝地求生",
    ],
    achievements: [
      { title: "Legendary Pilot", text: "Titanfall 2 Steam 成就：Complete the Campaign on Master，以大师难度完成战役。" },
      { title: "...Becomes the Master", text: "Titanfall 2 Steam 成就：Place in the top 3 on the Gauntlet scoreboard，在铁驭试炼排行榜进入前三。" },
      { title: "Every Nook and Cranny", text: "Titanfall 2 Steam 成就：Find All Collectibles，收集全部收藏品。" },
    ],
    story: [
      "在超过 500 小时的 FPS 类游戏体验中，我不仅关注对枪结果，更习惯拆解移动、瞄准、开火、受击和击杀反馈之间的完整 3C 链路。",
      "我会重点观察枪械后坐力曲线、开镜速度、镜头晃动、命中音效和击杀提示如何共同构成“枪感”。一次击杀是否爽快，往往不是单个数值决定，而是多层反馈在极短时间内完成了正确叠加。",
      "在《使命召唤》《泰坦陨落 2》《无畏契约》等游戏中，我会复盘地图动线、交火距离、掩体分布和转点节奏，理解关卡空间如何引导玩家做出战术选择。",
      "这种长期体验让我更关注射击游戏中输入响应与信息表达的平衡：玩家必须能在高速对抗里快速读懂空间、敌人状态和自身风险，这对 UI、音画反馈和角色控制器都有很高要求。",
    ],
  },
  racing: {
    playtime: "100h+",
    playedGames: [
      "极限竞速：地平线系列",
      "极限竞速系列",
      "极品飞车系列",
      "飙酷车神系列",
      "乐高 2K 竞速",
      "F1 系列",
      "尘埃拉力赛系列",
      "神力科莎",
    ],
    achievements: [
      { title: "Welcome to México", text: "Forza Horizon 5 Steam 成就：Arrive at Horizon Festival México，抵达墨西哥 Horizon 嘉年华。" },
      { title: "Race into Action", text: "Forza Horizon 5 Steam 成就：Complete any Horizon Race Event，完成任意 Horizon 赛事。" },
      { title: "Adaptable", text: "Forza Horizon 5 Steam 成就：Complete the On a Wing and a Prayer Showcase Event，完成展示赛事。" },
    ],
    story: [
      "在 100 小时以上的竞速类游戏体验中，我最关注的是速度感如何被拆解成可控的驾驶反馈，而不是单纯依赖画面模糊或速度数值。",
      "我会观察车辆转向响应、漂移入弯、抓地力变化、碰撞反馈和镜头跟随逻辑如何共同塑造驾驶手感。不同竞速游戏之间的差异，往往藏在油门响应、刹车距离和车身惯性这些细节里。",
      "在《极限竞速：地平线》《极品飞车》《飙酷车神》等作品中，我也会研究开放世界道路设计如何服务驾驶节奏：长直道制造速度释放，连续弯道提供操作密度，地标和天气变化则强化探索动机。",
      "这种体验让我理解到，竞速游戏的核心并不只是“快”，而是让玩家在高速移动中依然拥有清晰判断、路线选择和可预期反馈。这对相机、物理参数和场景节奏设计都有很强的参考价值。",
    ],
  },
};

function getFavoriteDetailArchive(favorite) {
  return (
    favoriteDetailArchives[favorite.slug] || {
      playtime: "500h+",
      playedGames: favorite.games,
      achievements: favorite.games.map((game) => ({
        title: game,
        text: "这个条目可以后续替换成你的具体游玩记录、截图或成就。",
      })),
      story: [favorite.text],
    }
  );
}

const activityExperiences = [
  {
    icon: Gamepad2,
    type: "Game Jam",
    title: "限时游戏创作",
    period: "2026",
    text: "参与短周期 GameJam，从玩法提案、白盒验证到可玩版本交付，完成《万兽化身》等项目。",
  },
  {
    icon: Sparkles,
    type: "TapTap Creator",
    title: "TapTap 制造活动",
    period: "2026.05",
    text: "参与多人协作创作活动，负责《木头喵》的核心玩法策划、体验验证和版本推进。",
  },
  {
    icon: Trophy,
    type: "Competition",
    title: "高校游戏创作赛事",
    period: "Top 3",
    text: "围绕玩法创新与完整 Demo 交付参与高校创作比赛，并获得三等奖。",
  },
];

const identityTags = [
  { label: "#游戏开发", icon: Code2 },
  { label: "#技术策划", icon: FolderKanban },
  { label: "#Unity", icon: Gamepad2 },
  { label: "#UE5", icon: Wand2 },
  { label: "#独立游戏", icon: Gamepad2 },
  { label: "#GameJam", icon: Trophy },
  { label: "#AI Native", icon: Sparkles },
  { label: "#像素风", icon: Wand2 },
  { label: "#Roguelike", icon: Gamepad2 },
  { label: "#关卡设计", icon: MapPin },
];

const navItems = [
  { label: "首页", href: "#top", icon: Home },
  { label: "经历", href: "#profile", icon: UserRound },
  { label: "项目", href: "#projects", icon: FolderKanban },
  { label: "最爱", href: "#strengths", icon: Sparkles },
  { label: "联系", href: "#contact", icon: Mail },
];

const sectionIndex = { home: 0, awards: 1, internships: 2, projects: 3, favorites: 4, contact: 5 };

function PortfolioApp({
  initialProjectIndex = -1,
  initialFavoriteIndex = 0,
  isActive = true,
  onOpenProject,
  onOpenFavorite,
  routeTransitionActive = false,
  detailTransitionSource = null,
  onDetailGathered,
  visualSettings,
  editorOpen = false,
}) {
  const [isTvSettled, setIsTvSettled] = useState(false);
  const [isTvInside, setIsTvInside] = useState(true);
  const tvScrollAnimation = useRef(null);
  const skipPackIntroDuringNavigation = useRef(false);
  const [openedPack, setOpenedPack] = useState(null);
  const [packIntroLocked, setPackIntroLocked] = useState(false);
  const canStartPackIntro = useCallback(() => !skipPackIntroDuringNavigation.current, []);
  const visibleProjects = (PROJECT_FILTERS.find(pack => pack.value === openedPack) ?? PROJECT_FILTERS[0]).items;
  const hasOpenedPack = openedPack !== null;
  const projectStops = hasOpenedPack ? visibleProjects.length : 1;

  const [activeProjectIndex, setActiveProjectIndex] = useState(() =>
    Math.min(projects.length - 1, Math.max(0, initialProjectIndex)),
  );
  const [activeFavoriteIndex, setActiveFavoriteIndex] = useState(0);
  const [favoriteVideoVisible, setFavoriteVideoVisible] = useState(false);
  const [activeNavIndex, setActiveNavIndex] = useState(0);
  const heroRef = useRef(null);
  const tvScreenSlotRef = useRef(null);
  const tvTravelRef = useRef(0);
  const backdropRef = useRef(null);
  const restoredRef = useRef(false);
  const profileRef = useRef(null);
  const projectsRef = useRef(null);
  const strengthsRef = useRef(null);
  const activitiesRef = useRef(null);
  const internshipsRef = useRef(null);
  const syncScrollRef = useRef(null);
  const contactRef = useRef(null);
  const terminalSettings = visualSettings.terminal;
  const asciiSettings = visualSettings.ascii;
  const screenSettings = visualSettings.screen;
  const heroSettings = visualSettings.hero;
  const glowSettings = visualSettings.glow;

  const glowProps = {
    edgeSensitivity: glowSettings.edgeSensitivity,
    backgroundColor: glowSettings.backgroundColor,
    borderRadius: glowSettings.borderRadius,
    glowRadius: glowSettings.glowRadius,
    glowIntensity: glowSettings.glowIntensity,
    coneSpread: glowSettings.coneSpread,
    fillOpacity: glowSettings.fillOpacity,
    animated: glowSettings.animated,
    colors: [glowSettings.colorOne, glowSettings.colorTwo, glowSettings.colorThree],
  };
  const terminalGrid = useMemo(
    () => [terminalSettings.gridX, terminalSettings.gridY],
    [terminalSettings.gridX, terminalSettings.gridY],
  );

  useLayoutEffect(() => {
    if (!isActive) {
      restoredRef.current = false;
      return;
    }
    if (restoredRef.current) return;
    const hash = window.location.hash;
    const returnToProjects = new URLSearchParams(window.location.search).get("return") === "projects";
    if (hash === "#projects" || returnToProjects) {
      const index = visibleProjects.indexOf(projects[initialProjectIndex]);
      if (initialProjectIndex >= 0 && (!openedPack || index < 0)) {
        const category = PROJECT_FILTERS.slice(1).find(pack => pack.items.includes(projects[initialProjectIndex]));
        setOpenedPack(category?.value ?? "all");
        return;
      }
      scrollToItem(projectsRef.current, projectStops, Math.max(0, index), true);
      if (returnToProjects) window.history.replaceState(null, "", "/#projects");
    } else if (hash === "#strengths") {
      scrollToItem(strengthsRef.current, favoriteGameModules.length, initialFavoriteIndex, true);
    } else if (hash === "#activities") {
      const offset = window.history.state?.awardScrollOffset;
      scrollToPosition(activitiesRef.current.offsetTop + (Number.isFinite(offset) ? offset : 0), true);
    } else if (hash === "#profile" || hash === "#internships") {
      scrollToPosition(document.getElementById(hash.slice(1)).offsetTop, true);
    }
    restoredRef.current = true;
  }, [isActive, initialProjectIndex, initialFavoriteIndex, openedPack, projectStops, visibleProjects]);

  useLayoutEffect(() => {
    if (!isActive) return;
    const hero = heroRef.current;
    const awards = activitiesRef.current;
    const internships = internshipsRef.current;
    const projectsSection = projectsRef.current;
    const favorites = strengthsRef.current;
    const footer = contactRef.current;
    let layout;
    const backdrop = backdropRef.current;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let lastSettled, lastInside, lastTagOpacity, lastNav, lastProject, lastFavorite;
    let lastVideoOpacity, lastVideoVisible;
    let lastInternshipProgress;
    let favoriteFadeFrame = 0;
    let lastFavoriteFadeTime = 0;
    let favoriteOpacityTarget = 0;
    let atFavoriteEntrance = false;
    let projectUnderlayAvailable = false;

    const paintFavoriteOpacity = (opacity) => {
      if (opacity !== lastVideoOpacity) {
        backdrop.style.setProperty("--game-opacity", String(opacity));
        backdrop.toggleAttribute("data-covered", opacity === 1);
        lastVideoOpacity = opacity;
      }
      backdrop.toggleAttribute("data-project-handoff",
        hasOpenedPack && ((atFavoriteEntrance && opacity < 1) || (projectUnderlayAvailable && opacity > 0)));
    };

    const fadeFavoriteBackdrop = (now) => {
      favoriteFadeFrame = 0;
      const elapsed = Math.min(64, Math.max(0, now - lastFavoriteFadeTime));
      lastFavoriteFadeTime = now;
      const opacity = favoriteOpacityTarget + (lastVideoOpacity - favoriteOpacityTarget) * Math.exp(-elapsed / 105);
      const settled = Math.abs(opacity - favoriteOpacityTarget) < 0.004;
      paintFavoriteOpacity(settled ? favoriteOpacityTarget : opacity);
      if (!settled) favoriteFadeFrame = requestAnimationFrame(fadeFavoriteBackdrop);
    };

    const syncFavoriteOpacity = (target) => {
      favoriteOpacityTarget = target;
      if (lastVideoOpacity === undefined || reducedMotion.matches
        || document.documentElement.classList.contains("pp-scene-crossfade")) {
        cancelAnimationFrame(favoriteFadeFrame);
        favoriteFadeFrame = 0;
        paintFavoriteOpacity(target);
        return;
      }
      paintFavoriteOpacity(lastVideoOpacity);
      if (!favoriteFadeFrame && target !== lastVideoOpacity) {
        lastFavoriteFadeTime = performance.now();
        favoriteFadeFrame = requestAnimationFrame(fadeFavoriteBackdrop);
      }
    };

    const sectionAt = (position) => position >= layout.footerTop ? sectionIndex.contact
      : position >= layout.favoritesTop ? sectionIndex.favorites
      : position >= layout.projectsTop ? sectionIndex.projects
      : position >= layout.internshipsTop ? sectionIndex.internships
      : position >= layout.awardsTop ? sectionIndex.awards : sectionIndex.home;

    const syncScroll = () => {
      const y = window.scrollY;
      const atEnd = y >= layout.scrollLimit - 1;
      const footerEntry = layout.footerTop - layout.viewportHeight;
      const footerSettled = Math.min(layout.footerTop, layout.scrollLimit);
      const favoriteEntry = (y + layout.viewportHeight - layout.favoritesTop) / layout.viewportHeight;
      const favoriteExit = (footerSettled - y) / Math.max(1, footerSettled - footerEntry);
      const favoriteCoverage = Math.max(0, Math.min(1, favoriteEntry, favoriteExit));
      const videoOpacity = favoriteCoverage * favoriteCoverage * (3 - 2 * favoriteCoverage);
      atFavoriteEntrance = favoriteEntry > 0 && favoriteExit >= 1;
      projectUnderlayAvailable = y >= layout.projectsTop && y < layout.favoritesTop;
      syncFavoriteOpacity(videoOpacity);
      const videoVisible = favoriteCoverage >= (lastVideoVisible ? 0.08 : 0.18);
      if (videoVisible !== lastVideoVisible) {
        lastVideoVisible = videoVisible;
        setFavoriteVideoVisible(videoVisible);
      }
      const internshipProgress = Math.max(0, Math.min(1,
        (y + layout.viewportHeight - layout.internshipsTop) / layout.internshipEntrance));
      if (internshipProgress !== lastInternshipProgress) {
        internships.style.setProperty("--logo-offset", String((1 - internshipProgress) ** 2));
        internships.style.setProperty("--copy-offset", String(Math.max(0, 1 - internshipProgress / 0.64)));
        lastInternshipProgress = internshipProgress;
      }
      const progress = Math.max(0, Math.min(1, (y - layout.heroTop) / layout.zoomDistance));
      tvTravelRef.current = progress;
      const framing = studioCameraFraming(progress, reducedMotion.matches);
      const tagOpacity = Math.min(1, Math.max(0, (framing - 0.83) / 0.15));
      if (lastTagOpacity !== tagOpacity) {
        hero.style.setProperty("--studio-tags-opacity", String(tagOpacity));
        hero.style.setProperty("--studio-tags-visibility", tagOpacity ? "visible" : "hidden");
        lastTagOpacity = tagOpacity;
      }
      const inside = !editorOpen && framing < 0.09;
      if (inside !== lastInside) {
        lastInside = inside;
        setIsTvInside(inside);
      }
      const settled = progress >= 0.995;
      if (settled !== lastSettled) {
        lastSettled = settled;
        setIsTvSettled(settled);
      }
      const readingPosition = y + layout.viewportHeight * 0.35;
      const nav = atEnd ? sectionIndex.contact : sectionAt(readingPosition);
      if (nav !== lastNav) {
        lastNav = nav;
        setActiveNavIndex(nav);
      }
      const project = Math.min(projectStops - 1, Math.max(0, Math.round((y - layout.projectsTop) / layout.projectStep)));
      if (project !== lastProject) {
        lastProject = project;
        setActiveProjectIndex(project);
      }
      const favorite = Math.min(favoriteGameModules.length - 1, Math.max(0, Math.round((y - layout.favoritesTop) / layout.favoriteStep)));
      if (favorite !== lastFavorite) {
        lastFavorite = favorite;
        setActiveFavoriteIndex(favorite);
      }
    };

    // Measure only when geometry changes. Wheel/touch input stays on the native scroll path.
    const measure = () => {
      layout = {
        heroTop: hero.offsetTop,
        zoomDistance: tvZoomDistance(hero),
        awardsTop: awards.offsetTop,
        internshipsTop: internships.offsetTop,
        internshipEntrance: Math.max(1, Math.min(internships.offsetHeight, window.innerHeight)),
        projectsTop: projectsSection.offsetTop,
        favoritesTop: favorites.offsetTop,
        footerTop: footer.offsetTop,
        projectStep: Math.max(1, pinnedStride(projectsSection, projectStops)),
        favoriteStep: Math.max(1, pinnedStride(favorites, favoriteGameModules.length)),
        viewportHeight: window.innerHeight,
        scrollLimit: document.documentElement.scrollHeight - window.innerHeight,
      };
      syncScroll();
    };
    measure();
    syncScrollRef.current = syncScroll;
    const observer = new ResizeObserver(measure);
    for (const section of [hero, awards, internships, projectsSection, favorites, footer]) observer.observe(section);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", syncScroll, { passive: true });
    reducedMotion.addEventListener("change", syncScroll);
    return () => {
      syncScrollRef.current = null;
      cancelAnimationFrame(favoriteFadeFrame);
      observer.disconnect();
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", syncScroll);
      reducedMotion.removeEventListener("change", syncScroll);
    };
  }, [editorOpen, hasOpenedPack, isActive, projectStops]);

  useEffect(() => {
    if (!isActive) return;
    const stopTravel = () => tvScrollAnimation.current?.stop();
    const resumeManualScroll = () => {
      stopTravel();
      skipPackIntroDuringNavigation.current = false;
    };
    const inputs = ["wheel", "touchstart", "keydown"];
    for (const input of inputs) window.addEventListener(input, resumeManualScroll, { passive: true });
    window.addEventListener("pointerdown", resumeManualScroll, { passive: true });
    return () => {
      resumeManualScroll();
      for (const input of inputs) window.removeEventListener(input, resumeManualScroll);
      window.removeEventListener("pointerdown", resumeManualScroll);
    };
  }, [editorOpen, isActive]);

  const travelToTv = (progress) => {
    const hero = heroRef.current;
    const destination = hero.offsetTop + Math.ceil(tvZoomDistance(hero) * progress);
    tvScrollAnimation.current?.stop();
    if (editorOpen || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      scrollToPosition(destination);
      return;
    }
    tvScrollAnimation.current = animate(window.scrollY, destination, {
      duration: progress === 1 ? 1.35 : 1.5,
      ease: [0.33, 0.08, 0.23, 1],
      onUpdate: (top) => scrollToPosition(top, true),
    });
  };

  const navigateFromNav = (hash) => {
    tvScrollAnimation.current?.stop();
    const section = document.getElementById(hash.slice(1));
    if (!section) return;
    skipPackIntroDuringNavigation.current = hash !== "#projects";
    if (hash === "#projects" && Math.abs(section.getBoundingClientRect().top) > 2) {
      transitionToPackTable(() => {
        scrollToPosition(section.offsetTop, true);
        syncScrollRef.current?.();
      });
    } else {
      scrollToPosition(section.offsetTop);
    }
  };

  const navigateToSection = (hash) => {
    if (packIntroLocked) return;
    window.history.replaceState(null, "", `/${hash}`);
    navigateFromNav(hash);
  };

  const openContactMessage = () => {
    window.history.replaceState(null, "", "/#profile");
    window.location.assign("/contact/");
  };

  const selectProject = (index) => {
    if (index < 0) {
      navigateToSection("#internships");
    } else if (index >= visibleProjects.length) {
      navigateFromNav("#strengths");
    } else {
      // An arrow selects exactly one card. Keep the pinned scroll position in sync
      // before the card can be clicked, including when wrapping to the first one.
      scrollToItem(projectsRef.current, visibleProjects.length, index, true);
      setActiveProjectIndex(index);
    }
  };

  const revealPack = useCallback((key) => {
    setOpenedPack(key);
    setActiveProjectIndex(0);
    scrollToPosition(projectsRef.current.offsetTop, true);
  }, []);

  const selectFavorite = (index) => {
    scrollToItem(strengthsRef.current, favoriteGameModules.length, index);
  };

  const openProjectDetails = (project, sourceElement, award = null) => {
    if (routeTransitionActive) return;

    if (award || sourceElement?.closest("#projects")) {
      const section = award ? "#activities" : "#projects";
      if (window.location.hash !== section) {
        window.history.replaceState(window.history.state, "", `${window.location.pathname}${window.location.search}${section}`);
      }
      onOpenProject?.({
        slug: project.slug,
        sourceElement,
        variant: "card-wipe",
        award: award && {
          ...award,
          image: project.image,
          scrollOffset: window.scrollY - activitiesRef.current.offsetTop,
        },
      });
      return;
    }
    const rect = sourceElement?.getBoundingClientRect();
    const pixelColors = sampleProjectRouteColors(project, sourceElement);
    onOpenProject?.({
      slug: project.slug,
      image: project.slug === "balatro-shader" ? null : project.image,
      backgroundColor: PROJECT_ROUTE_FALLBACKS[project.slug] || "#07040c",
      pixelColors,
      direction: "forward",
      left: rect?.left ?? window.innerWidth / 2,
      top: rect?.top ?? window.innerHeight / 2,
      width: rect?.width ?? 1,
      height: rect?.height ?? 1,
    });
  };

  return (
    <main
      className={`portfolioPage${isActive ? "" : " portfolioRouteHidden"}`}
      aria-hidden={!isActive}
      inert={routeTransitionActive}
    >
      <div className="portfolioBackdrop" ref={backdropRef} aria-hidden="true">
        <div className="portfolioContours__field" />
        <FavoriteVideoBackground items={favoriteGameModules} activeIndex={activeFavoriteIndex}
          isVisible={isActive && favoriteVideoVisible} />
      </div>
      <PortfolioNavigation selectedIndex={activeNavIndex} hidden={editorOpen || !isActive}
        locked={packIntroLocked} onNavigate={navigateToSection} />

      <section
        ref={heroRef}
        className={`heroTvTransition${isTvSettled ? " isTvSettled" : ""}${isTvInside ? " isTvInside" : ""}${editorOpen ? " isRangePreview" : " isStudioHero"}`}
        id="top"
        style={{
          "--tv-frame-offset-x": `${screenSettings.frameOffsetX}px`,
          "--tv-frame-offset-y": `${screenSettings.frameOffsetY}px`,
          "--tv-frame-width": `${screenSettings.frameWidthVw / defaultVisualSettings.screen.frameWidthVw * 100}vw`,
          "--tv-frame-height": `${screenSettings.frameHeightVh}vh`,
          "--tv-frame-scale": screenSettings.frameScale / defaultVisualSettings.screen.frameScale,
          "--hero-intro-size": `${heroSettings.introSize}px`,
          "--hero-welcome-size": `${heroSettings.welcomeSize}px`,
          "--hero-eyebrow-size": `${heroSettings.eyebrowSize}px`,
          "--hero-left-offset": `${heroSettings.leftOffset}px`,
        }}
        aria-label="从像素首页退出到电视机外的场景转场"
      >
        <div className="heroTvSticky">
          <div className="tvSceneLayer">
            <ShaderTvScene
              isSettled={isTvSettled}
              travelRef={tvTravelRef}
              screenSlotRef={tvScreenSlotRef}
              studioView={!editorOpen}
              zoom={screenSettings.cameraScale / defaultVisualSettings.screen.cameraScale}
              aimX={(screenSettings.cameraOriginX - defaultVisualSettings.screen.cameraOriginX) / 100}
              aimY={(screenSettings.cameraOriginY - defaultVisualSettings.screen.cameraOriginY) / 100}
            />
            <div ref={tvScreenSlotRef} className="tvScreenSlot" aria-label="电视机中的主页预览">
              <div className="tvScreenContent">
                <div className="tvScreenFrame" inert={editorOpen ? isTvSettled : !isTvInside}>
                  <HeroVisual
                    terminalSettings={terminalSettings}
                    terminalGrid={terminalGrid}
                    asciiSettings={asciiSettings}
                    onExplore={() => travelToTv(1)}
                    exploreLabel={editorOpen ? "了解更多" : "进入主页"}
                    exploreClickMarks={editorOpen}
                  />
                </div>
                {editorOpen && <div className="tvCabinetReadout" aria-hidden={!isTvSettled}>
                  <span>你好，我是</span>
                  <strong>{asciiSettings.text}</strong>
                  <span>欢迎来到我的主页。</span>
                </div>}
              </div>
              <div className="tvScreenGlass" aria-hidden="true" />
            </div>
          </div>
          <aside className="tvTagPanel" aria-label="个人标签">
            <div className="tvTagTitle">
              <i aria-hidden="true" />
              {editorOpen ? <strong>我的 Tag</strong> : <h1>我的 Tag</h1>}
              <i aria-hidden="true" />
            </div>
            <ul className="tvIdentityTags">
              {identityTags.map((tag, index) => {
                const Icon = tag.icon;
                return (
                  <li className="tvPixelTag" style={{ "--tag-index": index }} key={tag.label}>
                    <div className="tvPixelTagInner">
                      <span className="tvIdentityIcon">
                        <Icon size={20} strokeWidth={2.2} aria-hidden="true" />
                      </span>
                      <strong>{tag.label}</strong>
                    </div>
                  </li>
                );
              })}
            </ul>
            <div className="tvTagMotto">
              <Sparkles size={18} aria-hidden="true" />
              <span>持续学习 · 不断创造</span>
              <b aria-hidden="true">›</b>
            </div>
            {!editorOpen && (
              <div className="crtStudioActions">
                <button className="crtStudioExplore" type="button" onClick={() => travelToTv(0)}>
                  <ArrowUp size={19} aria-hidden="true" /> 回到屏幕
                </button>
                <a className="crtStudioExplore" href="#activities" onClick={(event) => {
                  event.preventDefault();
                  navigateToSection("#activities");
                }}>浏览荣誉与作品</a>
              </div>
            )}
          </aside>
        </div>
      </section>
      <section ref={activitiesRef} className="activitySection pageSection" id="activities" aria-labelledby="awards-title">
        <AwardsShowcase projects={projects} onOpenProject={openProjectDetails} active={isActive} />
      </section>
      <Internships sectionRef={internshipsRef} />

      <section ref={projectsRef} className="pp-section pageSection" id="projects"
        style={{ "--project-count": projectStops }} aria-label="游戏项目">
        <ProjectPackTable packs={PROJECT_FILTERS} openedKey={openedPack} cardIndex={activeProjectIndex}
          onReveal={revealPack} onChange={selectProject} onOpen={openProjectDetails} active={isActive}
          introLocked={packIntroLocked} onIntroLockChange={setPackIntroLocked} canStartIntro={canStartPackIntro}
          detailTransitionSource={detailTransitionSource} onDetailGathered={onDetailGathered}
          backdropRef={backdropRef} balatroSettings={visualSettings.balatro}/>
      </section>

      <FavoriteTimeline
        sectionRef={strengthsRef}
        isVisible={favoriteVideoVisible}
        items={favoriteGameModules}
        activeIndex={activeFavoriteIndex}
        onSelect={selectFavorite}
        onOpenDetails={onOpenFavorite}
      />

      {false && (
      <section className="section favorites pageSection">
        <div className="projectFanHeading favoriteHeading">
          <div>
            <p>Favorite Games</p>
            <h2>我的最爱</h2>
          </div>
        </div>
        <div className="shell favoriteGrid">
          {favoriteGameModules.map((item, index) => {
            const Icon = item.icon;
            return (
              <BorderGlow key={item.title} className="favoriteGlow" {...glowProps}>
                <article className="favoriteCard" style={{ "--favorite-index": index }}>
                  <div className="favoriteCardTop">
                    <div className="favoriteIconBox">
                      <Icon size={24} />
                    </div>
                    <span>{item.label}</span>
                  </div>
                  <h3>{item.title}</h3>
                  <div className="favoriteGameList" aria-label={`${item.title}代表游戏`}>
                    {item.games.map((game) => (
                      <span key={game}>{game}</span>
                    ))}
                  </div>
                  <p>{item.text}</p>
                </article>
              </BorderGlow>
            );
          })}
        </div>
      </section>
      )}

      <section ref={contactRef} className="pageSection" id="profile">
        <ContactFooter
          onOpenMessage={openContactMessage}
          onBackToTop={() => navigateToSection("#top")}
        />
      </section>

      {false && (
      <section ref={profileRef} className="profile section pageSection">
        <ViewportVideo className="profileVideoBg" src="/assets/profile-room-video.mp4" />
        <div className="shell profileLayout">
          <BorderGlow className="profileGlow portraitGlow" {...glowProps}>
            <div className="portraitWrap">
              <img src="/assets/portrait.png" alt="王俊涛人物图" />
            </div>
          </BorderGlow>

          <BorderGlow className="profileGlow profileCopyGlow" {...glowProps}>
            <div className="profileCopy">
              <p className="sectionKicker">Profile</p>
              <h2>游戏策划与程序开发双栈，偏向 AI Native 快速创作。</h2>
              <p>
                我的方向是玩法策划、关卡验证、Unity / UE 原型开发和 AI 辅助内容生产。
                在多个 GameJam 与高校赛事中，我负责从创意推演、系统拆解、程序实现到 Demo 交付的完整链路。
              </p>
              <div className="infoGrid">
                <a href="tel:18359795479">
                  <Phone size={18} />
                  18359795479
                </a>
                <a href="mailto:3414884729@qq.com">
                  <Mail size={18} />
                  3414884729@qq.com
                </a>
                <span>
                  <MessageCircle size={18} />
                  QQ 3414884729
                </span>
              </div>
            </div>
          </BorderGlow>
        </div>

        <div className="shell statGrid" aria-label="项目数据">
          {stats.map((stat) => (
            <BorderGlow key={stat.label} className="statGlow" {...glowProps}>
              <div className="statCard">
                <strong>{stat.value}</strong>
                <span>{stat.label}</span>
              </div>
            </BorderGlow>
          ))}
        </div>
      </section>
      )}

    </main>
  );
}

function FavoriteDetail({ favorite, onBack }) {
  const Icon = favorite.icon;
  const archive = getFavoriteDetailArchive(favorite);

  return (
    <main className="favoriteDetailPage">
      <div className="favoriteDetailScene" aria-hidden="true">
        {favorite.video ? (
          <video className="favoriteDetailVideo" muted loop playsInline autoPlay preload="metadata" poster={favorite.poster || undefined}>
            <source src={favorite.video} type="video/mp4" />
          </video>
        ) : favorite.backgroundImage || favorite.poster ? (
          <img className="favoriteDetailImage" src={favorite.backgroundImage || favorite.poster} alt="" />
        ) : null}
        <div className="favoriteDetailOverlay" />
      </div>

      <header className="favoriteDetailHeader">
        <SakugaButton variant="secondary" size="sm" onClick={onBack}>
          <ArrowLeft size={16} />
          返回最爱列表
        </SakugaButton>
        <span>羊哞哞 / FAVORITE GAMES</span>
      </header>

      <section className="favoriteDetailHero">
        <div className="favoriteDetailContent">
          <div className="favoriteDetailKicker">
            <div className="favoriteDetailIcon" aria-hidden="true">
              <Icon size={30} strokeWidth={2.2} />
            </div>
            <p>{favorite.label}</p>
          </div>
          <h1>{favorite.title}</h1>
          <div className="favoriteDetailSummary">
            <div className="favoritePlaytime">
              <span>游玩时间</span>
              <strong>{archive.playtime}</strong>
            </div>
            <p className="favoriteDetailLead">{favorite.text}</p>
          </div>
        </div>
      </section>

      <section className="favoriteDetailArchive" aria-label={`${favorite.title} 详细档案`}>
        <article className="favoriteArchivePanel favoriteArchiveGames">
          <p>PLAYED GAMES</p>
          <h2>这个品类我玩过什么游戏</h2>
          <div className="favoriteArchiveGameGrid">
            {archive.playedGames.map((game) => (
              <span key={game}>{game}</span>
            ))}
          </div>
        </article>

        <article className="favoriteArchivePanel favoriteArchiveAchievements">
          <p>ACHIEVEMENTS</p>
          <h2>我的一些游戏成就</h2>
          <div className="favoriteAchievementList">
            {archive.achievements.map((item) => (
              <div key={item.title}>
                <strong>{item.title}</strong>
                <span>{item.text}</span>
              </div>
            ))}
          </div>
        </article>

        <article className={`favoriteArchivePanel favoriteArchiveStory${archive.images?.length ? "" : " hasNoImages"}`}>
          <div>
            <p>STORY</p>
            <h2>我和这个游戏类型的故事</h2>
            {archive.story.map((paragraph) => (
              <span key={paragraph}>{paragraph}</span>
            ))}
          </div>
          {archive.images?.length ? (
            <figure className={archive.images?.length > 1 ? "favoriteStoryGallery" : undefined}>
              {archive.images.map((image) => (
                <img key={image.src} src={image.src} alt={image.alt} />
              ))}
            </figure>
          ) : null}
        </article>
      </section>
    </main>
  );
}

function App() {
  const initialProjectSlug = new URLSearchParams(window.location.search).get("project");
  const initialFavoriteSlug = new URLSearchParams(window.location.search).get("favorite");
  const [savedVisualSettings, setSavedVisualSettings] = useState(loadVisualSettings);
  const [draftVisualSettings, setDraftVisualSettings] = useState(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [projectSlug, setProjectSlug] = useState(initialProjectSlug);
  const [favoriteSlug, setFavoriteSlug] = useState(initialFavoriteSlug);
  const [projectRouteTransition, setProjectRouteTransition] = useState(null);
  const [projectDeckGathered, setProjectDeckGathered] = useState(false);
  const [returnProjectIndex, setReturnProjectIndex] = useState(() =>
    projects.findIndex((project) => project.slug === initialProjectSlug),
  );
  const [returnFavoriteIndex, setReturnFavoriteIndex] = useState(() =>
    Math.max(0, favoriteGameModules.findIndex((favorite) => favorite.slug === initialFavoriteSlug)),
  );
  const selectedProject = projects.find((project) => project.slug === projectSlug);
  const selectedFavorite = favoriteGameModules.find((favorite) => favorite.slug === favoriteSlug);
  const awardScrollOffset = window.history.state?.awardScrollOffset;
  const openedFromAwards = Number.isFinite(awardScrollOffset);
  const detailTransitionActive = projectRouteTransition?.variant === "card-wipe";
  const detailTransitionSource = detailTransitionActive ? (projectRouteTransition.award ? "awards" : "projects") : null;
  const visualSettings = draftVisualSettings || savedVisualSettings;

  useLayoutEffect(() => {
    if (!selectedFavorite) return;
    const root = document.documentElement;
    const previousScrollBehavior = root.style.scrollBehavior;
    root.style.scrollBehavior = "auto";
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
    root.style.scrollBehavior = previousScrollBehavior;
  }, [selectedFavorite?.slug]);

  useEffect(() => {
    const onKeyDown = (event) => {
      const target = event.target;
      const isTyping =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        target?.isContentEditable;

      if (editorOpen || event.code !== "KeyE" || !event.altKey || !event.shiftKey || event.ctrlKey || event.metaKey || isTyping) {
        return;
      }

      const footer = document.getElementById("profile");
      if (footer?.offsetHeight && footer.getBoundingClientRect().top < window.innerHeight) return;
      event.preventDefault();
      setDraftVisualSettings(cloneSettings(savedVisualSettings));
      setEditorOpen(true);
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [editorOpen, savedVisualSettings]);

  const closeVisualEditor = ({ save }) => {
    if (save && draftVisualSettings) {
      const nextSettings = mergeVisualSettings(draftVisualSettings);
      setSavedVisualSettings(nextSettings);
      window.localStorage.setItem(VISUAL_SETTINGS_KEY, JSON.stringify(nextSettings));
    }

    setDraftVisualSettings(null);
    setEditorOpen(false);
  };

  useEffect(() => {
    const syncRoute = () => {
      const params = new URLSearchParams(window.location.search);
      const nextProject = params.get("project");
      const update = () => {
        setProjectRouteTransition(null);
        setProjectSlug(nextProject);
        setFavoriteSlug(params.get("favorite"));
      };
      if (projectSlug && !nextProject && window.location.hash === "#projects") transitionToPackTable(update);
      else update();
    };

    window.addEventListener("popstate", syncRoute);
    return () => window.removeEventListener("popstate", syncRoute);
  }, [projectSlug]);

  const openProject = (transition) => {
    if (projectRouteTransition) return;

    const projectIndex = projects.findIndex((project) => project.slug === transition.slug);
    setReturnProjectIndex(Math.max(0, projectIndex));
    setProjectDeckGathered(false);
    setProjectRouteTransition(transition);
  };

  const openFavorite = (favorite) => {
    if (!favorite?.slug) return;

    const favoriteIndex = favoriteGameModules.findIndex((item) => item.slug === favorite.slug);
    setReturnFavoriteIndex(Math.max(0, favoriteIndex));
    window.history.pushState(null, "", `/?favorite=${encodeURIComponent(favorite.slug)}`);
    setFavoriteSlug(favorite.slug);
  };

  const returnToFavorites = (event) => {
    event?.preventDefault();
    window.history.replaceState(null, "", "/#strengths");
    setFavoriteSlug(null);
  };

  const returnFromProject = (event) => {
    event?.preventDefault();
    if (!selectedProject || projectRouteTransition) return;

    if (openedFromAwards) {
      window.history.replaceState({ awardScrollOffset }, "", "/#activities");
      setProjectSlug(null);
      return;
    }

    const projectIndex = projects.findIndex((project) => project.slug === selectedProject.slug);
    transitionToPackTable(() => {
      setReturnProjectIndex(Math.max(0, projectIndex));
      window.history.replaceState(null, "", "/#projects");
      setProjectSlug(null);
    });
  };

  const handleRouteTransitionMidpoint = useCallback((transition) => {
    const awardReturn = transition.award ? { awardScrollOffset: transition.award.scrollOffset } : null;
    if (awardReturn) window.history.replaceState({ ...window.history.state, ...awardReturn }, "");

    // Portfolio sections restore their own card or award position on Back.
    const restoration = window.history.scrollRestoration;
    if (awardReturn || window.location.hash === "#projects") window.history.scrollRestoration = "manual";
    window.history.pushState(awardReturn, "", `/?project=${encodeURIComponent(transition.slug)}`);
    window.history.scrollRestoration = restoration;
    const root = document.documentElement;
    const previousScrollBehavior = root.style.scrollBehavior;
    root.style.scrollBehavior = "auto";
    window.scrollTo(0, 0);
    root.style.scrollBehavior = previousScrollBehavior;
    setProjectSlug(transition.slug);
  }, []);

  const handleRouteTransitionComplete = useCallback(() => {
    setProjectRouteTransition(null);
  }, []);

  const handleDetailGathered = useCallback(() => {
    setProjectDeckGathered(true);
  }, []);

  return (
    <>
      <SakugaToastHost />
      <PortfolioApp
        initialProjectIndex={returnProjectIndex}
        initialFavoriteIndex={returnFavoriteIndex}
        isActive={!selectedProject && !selectedFavorite}
        onOpenProject={openProject}
        onOpenFavorite={openFavorite}
        routeTransitionActive={Boolean(projectRouteTransition)}
        detailTransitionSource={detailTransitionSource}
        onDetailGathered={handleDetailGathered}
        visualSettings={visualSettings}
        editorOpen={editorOpen}
      />
      {selectedProject && (
        <ProjectDetail
          project={selectedProject}
          onBack={returnFromProject}
          backLabel={openedFromAwards ? "返回获奖经历" : undefined}
          animateText={!projectRouteTransition || detailTransitionActive}
          inert={detailTransitionActive}
          visualSettings={visualSettings}
        />
      )}
      {selectedFavorite && <FavoriteDetail favorite={selectedFavorite} onBack={returnToFavorites} />}
      {projectRouteTransition && (
        <ProjectRouteTransition
          transition={projectRouteTransition}
          deckGathered={projectDeckGathered}
          settings={visualSettings.transition}
          onMidpoint={handleRouteTransitionMidpoint}
          onComplete={handleRouteTransitionComplete}
        />
      )}
      {editorOpen && draftVisualSettings && (
        <VisualEditor
          settings={draftVisualSettings}
          defaultSettings={defaultVisualSettings}
          password={EDITOR_PASSWORD}
          onChange={setDraftVisualSettings}
          onClose={closeVisualEditor}
        />
      )}
    </>
  );
}

export default App;
