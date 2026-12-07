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
  exploreClickMarks = true, entryProgress = null, variant = "full",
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
                {entryProgress === null ? (
                  <SakugaButton size="lg" onClick={onExplore} clickMarks={exploreClickMarks}>{exploreLabel}</SakugaButton>
                ) : (
                  <div className="heroEntryProgress">
                    <div className="heroEntryProgressLabel">
                      <span role="status">正在加载项目封面</span>
                      <span aria-hidden="true">{Math.round(entryProgress / projectCoverUrls.length * 100)}%</span>
                    </div>
                    <progress aria-label="项目封面加载进度" value={entryProgress} max={projectCoverUrls.length} />
                  </div>
                )}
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

const projects = [
  {
    slug: "beast-incarnation",
    documentLink: "https://pcnczf67l88l.feishu.cn/wiki/QGNdw9Apli4rjzk8iURc4yU8nMd",
    title: "万兽化身",
    meta: "Unity / 关卡策划 / 程序",
    period: "2026.03 - 2026.06",
    image: "/assets/project-beast.png",
    demoVideo: "/assets/projects/beast-incarnation-demo.mp4",
    feedbackGallery: [
      "/assets/projects/beast-feedback/beast-feedback-01.jpg",
      "/assets/projects/beast-feedback/beast-feedback-02.jpg",
      "/assets/projects/beast-feedback/beast-feedback-03.jpg",
      "/assets/projects/beast-feedback/beast-feedback-04.jpg",
      "/assets/projects/beast-feedback/beast-feedback-05.jpg",
      "/assets/projects/beast-feedback/beast-feedback-06.jpg",
      "/assets/projects/beast-feedback/beast-feedback-07.jpg",
      "/assets/projects/beast-feedback/beast-feedback-08.jpg",
      "/assets/projects/beast-feedback/beast-feedback-09.jpg",
    ],
    feedbackMetric: "现场试玩反馈",
    feedbackText: "莉莉丝高校游戏创作大赛现场试玩与获奖记录，包含展位体验、玩家试玩、展示交流和奖项留影。",
    tag: "GAME JAM",
    featuredBadge: "莉莉丝全国游戏创作大赛三等奖",
    featuredAwards: ["莉莉丝全国游戏创作大赛三等奖", "网易 MiniGame 入围决赛"],
    desc: "2D 像素风硬核精准平台跳跃游戏。围绕多形态无缝切换与底层物理法则重构，验证狼、蛙、猫、羊等动物动能规律带来的操作心流。",
    contributions: ["设计多动物形态切换与差异化动能规则", "完成关卡白盒、路线节奏与难度迭代", "参与 Unity 核心机制实现和物理参数调优"],
    link: "https://pan.baidu.com/s/1ic6hwxzXqq-s9fBcGGkuGQ?pwd=wmmf",
  },
  {
    slug: "job-hop-life",
    title: "跳槽人生",
    meta: "TapTap 制造新星 Game Jam / 48H / Roguelike 策略卡牌",
    period: "48 小时（制造新星 Game Jam）",
    taptapReleaseDate: "2026-07-13",
    image: "/assets/project-job-hop-life.webp",
    demoVideo: "/assets/projects/job-hop-life-demo.mp4",
    feedbackGallery: [
      "/assets/projects/job-hop-life-feedback/job-hop-life-feedback-01.png",
      "/assets/projects/job-hop-life-feedback/job-hop-life-feedback-02.png",
      "/assets/projects/job-hop-life-feedback/job-hop-life-feedback-03.png",
      "/assets/projects/job-hop-life-feedback/job-hop-life-feedback-04.png",
      "/assets/projects/job-hop-life-feedback/job-hop-life-feedback-05.png",
      "/assets/projects/job-hop-life-feedback/job-hop-life-feedback-06.png",
    ],
    feedbackMetric: "4天 5000+ 下载",
    feedbackText: "TapTap 制造编辑推荐作品，48h 内完成游戏并上线，4 天内下载量突破 5000，新品榜单进入前 40。",
    tag: "GAME JAM",
    featuredBadge: "四天下载量5000+ / 新品榜前40 / TapTap编辑推荐",
    hideAwardPaper: true,
    desc: "一款 2D Roguelike 策略卡牌游戏。核心玩法是通过一次换位调整 7 张履历牌顺序，并根据岗位与颜色自动判定最佳牌型进行计分；游戏融合牌型倍率、效果牌构筑、商店成长与关卡推进，形成完整策略卡牌循环。",
    contributions: [
      "设计履历牌换位与牌型计分机制，提升单次操作的策略深度",
      "搭建牌型识别、效果牌、商店、关卡推进与分数结算系统",
      "设计基础分、倍率、关卡目标和经济节奏，优化成长体验",
      "新增多张效果牌，丰富不同构筑路线和重复游玩价值",
      "针对手机端调整交互布局与操作反馈，提升移动端可玩性",
    ],
    link: "https://www.taptap.cn/app/875196",
  },
  {
    slug: "wood-cat",
    title: "木头喵",
    meta: "TapTap 制造 / 主策划",
    period: "2026.05（聚光灯 48 小时挑战）",
    taptapReleaseDate: "2026-05-31",
    image: "/assets/project-woodcat-web.webp",
    demoVideo: "/assets/projects/wood-cat-demo.mp4",
    feedbackGallery: [
      "/assets/projects/wood-cat-feedback/wood-cat-feedback-01.jpg",
      "/assets/projects/wood-cat-feedback/wood-cat-feedback-02.jpg",
      "/assets/projects/wood-cat-feedback/wood-cat-feedback-03.jpg",
      "/assets/projects/wood-cat-feedback/wood-cat-feedback-04.jpg",
      "/assets/projects/wood-cat-feedback/wood-cat-feedback-05.jpg",
      "/assets/projects/wood-cat-feedback/wood-cat-feedback-06.jpg",
      "/assets/projects/wood-cat-feedback/wood-cat-feedback-07.jpg",
      "/assets/projects/wood-cat-feedback/wood-cat-feedback-08.jpg",
    ],
    feedbackMetric: "现场试玩反馈",
    feedbackText: "聚光灯 TapTap 48H 游戏创作挑战广州场现场试玩记录，包含展位展示、玩家体验、贴纸反馈和现场交流过程。",
    tag: "GAME JAM",
    desc: "双人欢乐乱斗派对游戏。以物理碰撞、载具机制、地形博弈为核心，在短周期内完成创意提出、核心乐趣验证和可玩版本交付。",
    contributions: ["担任主策划并确定双人乱斗的核心玩法", "设计载具、碰撞与地形博弈机制", "组织试玩反馈并推进短周期版本迭代"],
    link: "https://www.taptap.cn/app/864971",
  },
  {
    slug: "endless-rush-hour",
    title: "无尽早高峰",
    meta: "像素 / 多角色 / 关卡节奏设计",
    period: "2026",
    image: "/assets/project-peakrush.png",
    demoVideo: "/assets/projects/endless-rush-hour-demo.mp4",
    tag: "COMPETITION",
    desc: "一款高密度关卡推进的像素动作项目。通过持续障碍、路线分流与节奏压迫，测试玩家在短时间内做决策的爽感曲线。",
    contributions: ["设计多角色能力与切换时机", "规划障碍密度、路线分流和关卡节奏", "根据试玩结果调整操作反馈与难度曲线"],
    link: "#contact",
  },
  {
    slug: "headhunter-company",
    title: "神人猎头公司",
    meta: "Solo Developer / AI Agent / 经营模拟",
    period: "2026.06 - 至今",
    taptapReleaseDate: "2026-06-10",
    image: "/assets/project-agent-web.webp",
    demoVideo: "/assets/projects/headhunter-company-demo.mp4",
    feedbackImage: "/assets/projects/headhunter-feedback.png",
    feedbackMetric: "4000+ 下载",
    feedbackText: "上线后获得 4000+ 下载，说明作品已经有真实玩家触达与试玩反馈。",
    tag: "COMPETITION",
    desc: "基于 AI Agent 工作流构建的黑色幽默模拟经营游戏。接入 Qwen 模型完成语义评分，驱动求职者探查、包装售卖与经营扩张循环。",
    contributions: ["独立完成玩法、程序与整体产品闭环", "接入 Qwen 模型并设计语义评分规则", "搭建求职者探查、包装售卖和经营扩张循环"],
    link: "https://www.taptap.cn/app/868966",
  },
  {
    slug: "balatro-shader",
    title: "小丑牌 Shader 复刻",
    meta: "Shader / VFX / 画面复刻",
    period: "2026",
    image: "/assets/project-beast.png",
    demoVideo: "/assets/projects/balatro-shader-demo.mp4",
    breakdownLink: "https://tcnundy0sz1l.feishu.cn/wiki/OzalwxHXLicIkwkYnRLcxr8anCf",
    tag: "RECREATION",
    desc: "用于展示对小丑牌视觉风格的 Shader 复刻、卡面发光与整体特效还原。后续可替换为真实过程截图或动图。",
    contributions: ["拆解小丑牌卡面形变和色彩流动效果", "实现卡面发光、噪声扰动与像素化 Shader", "完成 Unity WebGL 展示版本和交互调试"],
    link: "#contact",
  },
  {
    slug: "ue5-jett-3c",
    title: "UE5 复刻捷丰 3C",
    meta: "UE5 / 角色控制 / 技能系统",
    period: "2026",
    image: "/assets/project-ue5-valorant-web.webp",
    demoVideo: "/assets/projects/ue5-jett-demo.mp4",
    breakdownLink: "https://tcnundy0sz1l.feishu.cn/wiki/DCc2wyfKUiWhWekqZ0GcXuIQnie",
    tag: "RECREATION",
    desc: "在 UE5 中复刻捷丰的移动、跳跃、冲刺与技能框架，重点展示 3C 手感、输入响应和技能连招结构。",
    contributions: ["复刻移动、跳跃、冲刺与空中控制", "调试镜头、输入响应和角色 3C 手感", "搭建技能状态、冷却与连招框架"],
    link: "#contact",
  },
  {
    slug: "anchor-cat",
    title: "锚了个猫",
    meta: "2026 CIGA / 主题创作 / 第一名",
    cardMeta: "2026 CIGA / 主题创作",
    taptapReleaseDate: "2026-07-05",
    image: "/assets/project-anchor-cat.webp",
    demoVideo: "/assets/projects/anchor-cat-demo.mp4",
    feedbackGallery: [
      "/assets/projects/anchor-cat-feedback/anchor-cat-feedback-01.jpg",
      "/assets/projects/anchor-cat-feedback/anchor-cat-feedback-02.jpg",
      "/assets/projects/anchor-cat-feedback/anchor-cat-feedback-03.jpg",
      "/assets/projects/anchor-cat-feedback/anchor-cat-feedback-04.jpg",
      "/assets/projects/anchor-cat-feedback/anchor-cat-feedback-05.jpg",
      "/assets/projects/anchor-cat-feedback/anchor-cat-feedback-06.jpg",
      "/assets/projects/anchor-cat-feedback/anchor-cat-feedback-07.jpg",
      "/assets/projects/anchor-cat-feedback/anchor-cat-feedback-08.jpg",
      "/assets/projects/anchor-cat-feedback/anchor-cat-feedback-09.jpg",
      "/assets/projects/anchor-cat-feedback/anchor-cat-feedback-10.jpg",
      "/assets/projects/anchor-cat-feedback/anchor-cat-feedback-11.jpg",
      "/assets/projects/anchor-cat-feedback/anchor-cat-feedback-12.jpg",
    ],
    feedbackMetric: "现场试玩反馈",
    feedbackText: "2026 CIGA 广州万物破元站现场试玩记录，包含玩家排队体验、实机试玩、展位交流和反馈收集过程。",
    tag: "COMPETITION",
    featuredBadge: "2026 CIGA 广州万物破元站第一名",
    desc: "2026 CIGA 广州万物破元站第一名作品。围绕主题限制完成创意发散、核心玩法验证与短周期 Demo 交付，突出轻量机制与清晰互动反馈。",
    cardDesc: "围绕主题限制完成创意发散、核心玩法验证与短周期 Demo 交付，突出轻量机制与清晰互动反馈。",
    contributions: ["参与主题拆解与核心玩法方向确定", "推进短周期 Demo 的规则验证和交互节奏打磨", "整理现场试玩反馈并优化展示版本表达"],
    link: "https://www.taptap.cn/app/881272",
  },
  {
    slug: "apple-falls-up",
    link: "https://www.taptap.cn/app/902957",
    title: "苹果怎么往上掉？",
    meta: "策划 / 程序 / 竖屏休闲成长",
    taptapReleaseDate: "2026-08-09",
    image: "/assets/project-apple-falls-up.webp",
    demoVideo: "/assets/projects/apple-falls-up-demo.mp4",
    tag: "休闲成长",
    featuredBadge: "制造新星 Game Jam 第 2 期高校专场入围",
    desc: "驾驶外星飞船闯入牛顿的苹果园，长按释放反重力脉冲，在燃料耗尽前尽可能多地吸走苹果。收集惊叹值解锁技能，强化飞船并触发崩解连锁与星芒炮阵，逐步挑战更坚固的苹果。",
    overviewText: "长按即可采集，落点选择、技能路线与升级顺序带来不同的成长体验。以简单操作、清晰成长和持续爽感为目标，目前仍在持续优化，欢迎反馈数值平衡、操作手感与技能效果。",
    contributions: [
      "策划与程序：负责核心玩法、成长系统与程序实现，将长按采集、燃料限制、技能解锁和连锁效果整合为可玩的成长循环",
      "资源循环构思：以燃料作为单轮采集预算，以惊叹值推动技能解锁；让玩家在有限时间内选择落点与目标，再通过强化飞船提升下一轮采集能力",
      "数值维度构思：伤害影响坚固苹果的突破效率，攻击频率影响脉冲输出节奏，引力范围影响覆盖面，燃料储备影响持续作业时间；升级选择围绕这些不同收益展开",
      "成长节奏构思：围绕苹果坚固程度与飞船采集能力的关系，安排从基础采集到技能扩展的成长过程，让玩家感受到升级带来的效率变化，也保留挑战更坚固苹果的目标",
      "技能联动构思：将采集飞船、崩解连锁与星芒炮阵作为不同的成长方向，结合落点、覆盖范围和触发时机，让升级顺序与技能路线带来不同的推进体验",
    ],
  },
  {
    slug: "chibi-valorant",
    link: "https://craft.qq.com/game?id=2m7yqvejn2",
    linkLabel: "在线试玩",
    videoLink: "https://www.bilibili.com/video/BV1Pheb65Esh/",
    title: "Q版无畏契约",
    meta: "JS 3D / 纯代码构建 / 独立开发",
    period: "2026",
    image: "/assets/project-chibi-valorant.webp",
    demoVideo: "/assets/projects/chibi-valorant-demo.mp4",
    tag: "3D 射击复刻",
    featuredBadge: "B站 34.1万播放 / 1万点赞",
    hideAwardPaper: true,
    feedbackLabel: "B站视频数据",
    feedbackImage: "/assets/projects/chibi-valorant-bilibili.png",
    feedbackMetric: "34.1万播放 / 1万点赞",
    feedbackText: "截至 2026 年 10 月 14 日，B站展示视频累计获得 34.1 万播放、1 万点赞，游客播放占比为 99.97%。数据来源为个人创作后台截图。",
    desc: "使用 JS 3D 独立制作的 Q 版《无畏契约》射击复刻项目。场景、人物与特效均由代码构建，展示纯代码实现的三维游戏画面与射击体验；项目由我一人完成，无其他人员协作。",
    contributions: [
      "独立完成项目开发与整合，无其他人员协作",
      "使用 JS 3D 以代码构建全部场景与人物",
      "以代码实现视觉特效，整合三维画面与射击体验",
      "制作并发布B站演示视频，累计获得 34.1 万播放与 1 万点赞",
    ],
  },
  {
    slug: "cat-shadow-stealth",
    editorGallery: [
      { key: "1", title: "程序化动画编辑器", image: "/assets/projects/cat-editor-animation.webp", text: "实时调整动画、移动与攻击频率、角色尺寸和阴影，支持导出 JSON。" },
      { key: "0", title: "房间模板预览器", image: "/assets/projects/cat-editor-room.webp", text: "切换模板与随机种子，检查潜行路线、遮挡、出口和搜查点。" },
      { key: "2", title: "敌人单挑测试", image: "/assets/projects/cat-editor-enemy.webp", text: "独立测试敌人的视野、追击、攻击、受击与特殊能力。" },
      { key: "4", title: "物品格数预览器", image: "/assets/projects/cat-editor-inventory.webp", text: "按真实背包网格核对物品形状、尺寸与配置。" },
    ],
    title: "三脚猫行动",
    meta: "网易高校 MINI-GAME / 策划与程序 / 编辑器工具开发",
    period: "2026.08",
    taptapReleaseDate: "2026-07-27",
    image: "/assets/project-cat-shadow-stealth.webp",
    demoVideo: "/assets/projects/cat-shadow-stealth-demo.mp4",
    tag: "2D 潜行搜打撤",
    link: "https://www.taptap.cn/app/894113?os=pc",
    featuredBadge: "网易游戏高校 MINI-GAME 决赛一等奖",
    awardImage: "/assets/projects/cat-shadow-stealth-award-certificate.jpg",
    desc: "以“藏”为核心的 2D 潜行搜打撤肉鸽游戏。扮演一只猫，在黑暗房间搜查物资，躲避敌人视野与声音侦查，通过暗杀、藏匿尸体与道具运用，在多层关卡中积累成长并寻找撤离路线。",
    overviewText: "目前仅支持 PC 游玩，移动端适配正在优化。跑得太快会暴露脚步，正面硬拼风险很高；利用环境、路线与道具组合是潜行的关键。现已包含教程、巡逻、暗杀、搜查与多关卡撤离，后续将继续优化敌人行为和关卡变化。",
    contributions: [
      "玩法设计：围绕“藏”构建潜行、躲藏、暗杀、搜查与撤离循环，强化非正面对抗的策略体验",
      "系统设计：搭建敌人视野、声音警戒、尸体发现，以及藏尸、道具、背包、商店、三选一词条与多层关卡流程",
      "关卡设计：设计教学关与 5 层正式关卡，规划敌人分布、房间刷新、搜查点、藏身点与撤离路线",
      "编辑器工具开发：围绕动画、程序化房间、敌人行为与背包配置的高频调试需求，借助 AI 实现四套游戏内可视化工具，将运行预览与验证接入日常迭代流程",
      "程序化动画编辑器（小键盘 1）：实时预览主角与动物敌人的待机、行走动效，调节动画频率、移动速度、攻击频率、角色尺寸与阴影偏移；使用草稿副本调参，支持保存 JSON 与复制数据，减少反复修改代码的成本",
      "房间模板预览器（小键盘 0）：切换房间模板与随机种子，查看墙体、门、家具、藏身点和搜查点，检查潜行路线、遮挡关系、出口堵塞、搜查点可达性与空间疏密，支持程序化关卡的重复验证",
      "敌人单挑测试（小键盘 2）：选择敌人进入独立一对一测试场景，集中验证视野、追击、攻击、受击、击退、特殊能力与死亡行为，避免每次进入完整关卡寻找测试目标",
      "物品格数预览器（小键盘 4）：按真实背包网格展示物品与武器的占格形状，支持翻页检查，比较不同尺寸与物品图片、品质、价值和强度的匹配关系，辅助背包配置与平衡检查",
    ],
  },
  {
  slug: "chrono-chick",
  title: "时光鸡：返祖时代",
  meta: "京造 6h Game Jam / 独立开发 / 策划与程序",
  period: "2026",
  image: "/assets/project-chrono-chick.webp",
  demoVideo: "/assets/projects/chrono-chick-demo.mp4",
  tag: "生存射击 / Roguelike",
  featuredBadge: "京造 6h Game Jam 晋级决赛",
  featuredAwards: ["京造 6h Game Jam 晋级决赛"],
  link: "/games/chrono-chick.html",
  linkLabel: "在线试玩（PC）",
  overviewText: "WASD／方向键移动，鼠标瞄准并自动开火；空格／Shift 翻滚闪避，倒流槽满后按 E 变身霸王龙。霸王龙可扑咬，达到 Lv3 后可用鼠标左键释放陨石。Esc／P 暂停。",
  desc: "扮演小鸡在围攻中走位射击，击杀敌人积攒倒流槽；时机成熟后倒流时空、变身霸王龙，让披甲敌人退化为原始人，吞噬敌人获得强化与奖励。拾取金蛋、三选一叠加武器与词条，挑战不断推进的波次与 Boss。",
  contributions: [
    "独立开发：独立完成玩法策划与程序实现，整合生存射击、时空倒流、形态切换和局内成长，交付可在浏览器运行的完整游戏",
    "核心玩法：设计小鸡走位射击、击杀积攒倒流槽、变身霸王龙吞噬敌人的循环，通过敌人退化与攻守逆转形成阶段性爽感",
    "成长系统：实现经验升级、金蛋孵化与三选一词条，将武器成长、小鸡进化和霸王龙吞噬升级串联为多条局内成长路线",
    "战斗与关卡：实现自动射击、翻滚无敌帧、霸王龙扑咬与陨石技能，搭建敌人波次、区域推进与 Boss 战斗流程",
    "画面与反馈：使用 JavaScript 与 Canvas 构建像素画面、角色精灵、粒子特效与界面，实现倒流转场、形态变化和音效反馈",
  ],
  },
  {
    slug: "dust-break",
    title: "DustBreak",
    meta: "TapTap 制造 / 体素街机竞速 / 制作人",
    taptapReleaseDate: "2026-11-29",
    image: "/assets/project-dust-break.webp",
    demoVideo: "/assets/projects/dust-break-demo.mp4",
    tag: "街机竞速",
    desc: "在樱雪秘境、湖湾公路等体素赛道与对手竞速。用漂移过弯、氮气冲刺和分岔路线争取更快的圈速，再用比赛奖励升级或解锁车辆。",
    overviewText: "选车后进入比赛，利用弯道漂移和直道加速缩短圈速，也可以尝试不同的分岔路线。",
    contributions: ["担任项目制作人，从体素场景的碰撞破坏与街机赛车的漂移加速出发，构思核心竞速体验。"],
    link: "https://www.taptap.cn/app/1052887",
    linkLabel: "前往 TapTap 试玩",
  },
  {
    slug: "spinning-vinyl",
    title: "Spinning Vinyl",
    meta: "TapTap 制造 / 音游与店铺经营 / 制作人",
    taptapReleaseDate: "2026-11-08",
    image: "/assets/project-spinning-vinyl.webp",
    demoVideo: "/assets/projects/spinning-vinyl-demo.mp4",
    tag: "音乐节奏 / 模拟经营",
    desc: "白天跟随节拍刻录唱片，晚上回到音乐商店接待顾客、出售唱片、制作咖啡和甜点。白天的演奏成果会带进晚上的店铺经营。",
    overviewText: "《回旋唱片》以昼夜分配玩法，白天挑战曲目积累唱片，夜晚打理店铺和顾客订单。",
    contributions: ["担任项目制作人，参与制作结合节奏刻录与店铺经营的游戏。"],
    link: "https://www.taptap.cn/app/1015398",
    linkLabel: "前往 TapTap 试玩",
  },
  {
    slug: "table-football-world-cup",
    title: "弹弹世界杯：足球全明星",
    meta: "TapTap 制造 / 回合制足球 / 制作人",
    taptapReleaseDate: "2026-07-01",
    image: "/assets/project-table-football-world-cup.webp",
    demoVideo: "/assets/projects/table-football-world-cup-demo.mp4",
    tag: "体育 / 回合制策略",
    desc: "把弹珠碰撞和足球战术放进回合制对战。拖拽球员控制弹射角度与力度，用碰撞传球或射门，再通过阵容搭配和球员专属技能创造得分机会。",
    overviewText: "拖拽球员可调整方向和力度，松手后让球员碰撞足球。通过射门得分，并在合适的回合使用球员技能。",
    contributions: ["担任项目制作人，参与制作以弹射碰撞和球队策略为核心的足球对战游戏。"],
    link: "https://www.taptap.cn/app/876354",
    linkLabel: "前往 TapTap 试玩",
  },
  {
    slug: "between-poles",
    title: "两极之间",
    meta: "TapTap / 太空解谜 / 磁力机制",
    taptapReleaseDate: "2026-10-20",
    image: "/assets/project-between-poles.webp",
    gameplayGallery: [
      "/assets/project-between-poles.webp",
      "/assets/projects/between-poles-magnet-board.webp",
      "/assets/projects/between-poles-platform.webp",
    ],
    tag: "太空解谜",
    desc: "在星球之间探索，利用磁极的吸引和排斥移动磁铁、搭建通路。让圆环滚过悬浮轨道，再借反冲抵达下一颗星球。",
    overviewText: "从移动一块磁铁开始，逐步尝试组合磁极、连接平台和借反冲穿越空隙。",
    contributions: ["围绕磁力互动制作太空解谜玩法，将磁铁搭桥、圆环滚动和反冲移动串联进星球关卡。"],
    link: "https://www.taptap.cn/app/985719?os=pc",
    linkLabel: "前往 TapTap 试玩",
  },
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
const projectCoverUrls = [...new Set(allProjectCards.map(project => project.image).filter(Boolean))];
const homeEntryTimeout = 8000;
const homeEntryMinimum = 260;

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
  const [homeEntryProgress, setHomeEntryProgress] = useState(null);
  const homeEntry = useRef(null);
  const loadedProjectCovers = useRef(new Map());
  const tvScrollAnimation = useRef(null);
  const [openedPack, setOpenedPack] = useState(null);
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

  const cancelHomeEntry = useCallback(() => {
    const entry = homeEntry.current;
    if (!entry) return;
    homeEntry.current = null;
    window.clearTimeout(entry.deadline);
    window.clearTimeout(entry.finishTimer);
    setHomeEntryProgress(null);
  }, []);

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
      if (homeEntry.current && Math.abs(y - homeEntry.current.scrollStart) > 4) cancelHomeEntry();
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
  }, [cancelHomeEntry, editorOpen, hasOpenedPack, isActive, projectStops]);

  useEffect(() => {
    if (!isActive) return;
    const stopTravel = () => tvScrollAnimation.current?.stop();
    const inputs = ["wheel", "touchstart", "keydown"];
    for (const input of inputs) window.addEventListener(input, stopTravel, { passive: true });
    return () => {
      cancelHomeEntry();
      stopTravel();
      for (const input of inputs) window.removeEventListener(input, stopTravel);
    };
  }, [cancelHomeEntry, editorOpen, isActive]);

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

  function enterHome() {
    if (homeEntry.current) return;
    const covers = loadedProjectCovers.current;
    const pending = projectCoverUrls.filter(url => !covers.has(url));
    if (!pending.length) {
      travelToTv(1);
      return;
    }

    const entry = { startedAt: performance.now(), scrollStart: window.scrollY, deadline: null, finishTimer: null };
    homeEntry.current = entry;
    setHomeEntryProgress(covers.size);

    function finish() {
      if (homeEntry.current !== entry || entry.finishTimer !== null) return;
      window.clearTimeout(entry.deadline);
      const remaining = Math.max(0, homeEntryMinimum - (performance.now() - entry.startedAt));
      entry.finishTimer = window.setTimeout(() => {
        if (homeEntry.current !== entry) return;
        homeEntry.current = null;
        setHomeEntryProgress(null);
        travelToTv(1);
      }, remaining);
    }

    entry.deadline = window.setTimeout(finish, homeEntryTimeout);
    Promise.allSettled(pending.map(async url => {
      const image = new Image();
      image.src = url;
      await image.decode();
      covers.set(url, image);
      if (homeEntry.current === entry) setHomeEntryProgress(covers.size);
    })).then(finish);
  }

  const navigateFromNav = (hash) => {
    cancelHomeEntry();
    tvScrollAnimation.current?.stop();
    const section = document.getElementById(hash.slice(1));
    if (!section) return;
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
        onNavigate={navigateToSection} />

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
                    onExplore={editorOpen ? () => travelToTv(1) : enterHome}
                    exploreLabel={editorOpen ? "了解更多" : "进入主页"}
                    exploreClickMarks={editorOpen}
                    entryProgress={homeEntryProgress}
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
