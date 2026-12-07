import { ArrowUpRight, Award, Images, Maximize2, MessageSquareText, Play, ScrollText, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import UnityGameEmbed from "../UnityGameEmbed/UnityGameEmbed";
import { SakugaButton, SakugaTabs } from "../SakugaUI/SakugaUI";
import "./ProjectPaperStack.css";

function getProjectPapers(project) {
  const featuredAwards = project.featuredAwards || (project.featuredBadge ? [project.featuredBadge] : []);
  const hasGameplayGallery = Boolean(project.gameplayGallery?.length);

  if (project.pendingDetails || project.overviewText || hasGameplayGallery) {
    const papers = project.demoVideo || project.pendingDemoVideo ? [{
      id: "demo",
      label: "游戏实机演示视频",
      kicker: "GAMEPLAY VIDEO",
      icon: Play,
      text: project.demoVideo ? "查看项目的核心玩法与实机表现。" : "实机演示视频待补充。",
    }] : [];
    if (hasGameplayGallery) {
      papers.push({
        id: "gameplay",
        label: "实机截图",
        kicker: "GAMEPLAY SCREENSHOTS",
        icon: Images,
        text: project.overviewText,
      });
    }
    if (!papers.length) {
      papers.push({
        id: "overview",
        label: "项目资料",
        kicker: "PROJECT ARCHIVE",
        icon: ScrollText,
        text: project.overviewText || "项目介绍、实机演示与试玩链接待补充。",
      });
    }
    if (project.editorGallery?.length) {
      papers.push({ id: "editors", label: "编辑器展示", kicker: "IN-GAME EDITORS", icon: ScrollText });
    }
    if (featuredAwards.length && !project.hideAwardPaper) {
      papers.push({
        id: "awards",
        label: "获得奖项",
        kicker: "AWARDS",
        icon: Award,
        text: project.featuredBadge,
        awards: featuredAwards,
      });
    }
    return papers;
  }

  if (project.slug === "balatro-shader") {
    return [
      {
        id: "playable",
        label: "在线试玩",
        kicker: "PLAYABLE WEBGL BUILD",
        icon: Play,
        text: "直接运行 Unity WebGL 版本，查看小丑牌 Shader 复刻的可交互展示。",
      },
      {
        id: "notes",
        label: "拆解笔记",
        kicker: "BREAKDOWN NOTES",
        icon: ScrollText,
        text: "记录卡面发光、噪声扰动、流体背景和像素化视觉效果的拆解与实现思路。",
      },
    ];
  }

  const shouldShowDemoPaper = Boolean(project.demoVideo || project.pendingDemoVideo);
  const papers = shouldShowDemoPaper
    ? [
        {
          id: "demo",
          label: "游戏实机演示视频",
          kicker: "GAMEPLAY VIDEO",
          icon: Play,
          text: project.pendingDemoVideo && !project.demoVideo
            ? "实机演示视频位置已预留，后续会替换为项目的真实试玩视频。"
            : "查看项目的核心玩法、操作流程和当前可玩版本表现。",
        },
      ]
    : [
        {
          id: "release",
          label: "发布成果",
          kicker: "RELEASE RESULT",
          icon: Award,
          text: project.feedbackText || project.desc,
        },
      ];

  if (project.tag !== "RECREATION") {
    papers.push({
      id: "feedback",
      label: project.feedbackLabel || "玩家体验与反馈",
      kicker: "PLAYER FEEDBACK",
      icon: MessageSquareText,
      text: project.feedbackText || "整理试玩中出现的关键问题、玩家感受和后续迭代方向。",
    });
  }

  if (featuredAwards.length && !project.hideAwardPaper) {
    papers.push({
      id: "awards",
      label: "获得奖项",
      kicker: "AWARDS",
      icon: Award,
      text: project.featuredBadge,
      awards: featuredAwards,
    });
  }

  if (project.tag === "RECREATION") {
    papers.push({
      id: "notes",
      label: "复刻拆解笔记",
      kicker: "BREAKDOWN NOTES",
      icon: ScrollText,
      text: "查看视觉、操作或系统效果的拆解过程与关键实现思路。",
    });
  }

  return papers;
}

export default function ProjectPaperStack({ project }) {
  const papers = getProjectPapers(project);

  const [activeId, setActiveId] = useState(papers[0].id);
  const [loadedDemo, setLoadedDemo] = useState(null);
  const [expandedImage, setExpandedImage] = useState(null);
  const videoRef = useRef(null);
  const lightboxRef = useRef(null);
  const imageTriggerRef = useRef(null);
  const activeIndex = Math.max(0, papers.findIndex((paper) => paper.id === activeId));

  useEffect(() => {
    setActiveId(papers[0].id);
    setLoadedDemo(null);
    setExpandedImage(null);
  }, [project.slug]);

  useEffect(() => {
    if (!expandedImage) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const dialog = lightboxRef.current;
    dialog.showModal();
    return () => {
      dialog.close();
      document.body.style.overflow = previousOverflow;
      imageTriggerRef.current?.focus({ preventScroll: true });
    };
  }, [expandedImage]);

  function previewImage(trigger, src, title) {
    imageTriggerRef.current = trigger;
    setExpandedImage({ src, title });
  }

  function playDemo() {
    setLoadedDemo(project.slug);
    const player = videoRef.current;
    if (player) player.play().catch(() => {});
  }

  function selectPaper(paper) {
    setActiveId(paper.id);
    if (paper.id === "demo" && project.demoVideo) playDemo();
  }

  return (
    <aside className={`projectPaperArchive${project.slug === "balatro-shader" ? " isBalatroArchive" : ""}`} aria-label="项目资料档案">
      <div className="projectPaperHeading">
        {papers.length > 1 ? (
          <SakugaTabs
            key={project.slug}
            label="项目档案切换"
            selectedIndex={activeIndex}
            options={papers.map((paper) => ({ value: paper.id, label: paper.label }))}
            onChange={({ index }) => {
              const target = papers[index];
              if (target) selectPaper(target);
            }}
          />
        ) : (
          <span>PROJECT FILES</span>
        )}
        <strong>{String(activeIndex + 1).padStart(2, "0")} / {String(papers.length).padStart(2, "0")}</strong>
      </div>
      <div className="projectPaperStack">
        {papers.map((paper, index) => {
          const Icon = paper.icon;
          const isActive = index === activeIndex;
          const isDemoPaper = paper.id === "demo";
          const isPlayablePaper = paper.id === "playable";
          const feedbackGallery = Array.isArray(project.feedbackGallery) ? project.feedbackGallery : [];
          const isGameplayPaper = paper.id === "gameplay";
          const gallery = isGameplayPaper ? project.gameplayGallery : feedbackGallery;
          const isImagePaper = isGameplayPaper || (paper.id === "feedback" && Boolean(project.feedbackImage || gallery.length));
          const imagePaperText = isGameplayPaper ? paper.text : project.feedbackText || paper.text;
          const paperExternalLink = paper.id === "notes" ? project.breakdownLink : null;
          const demoVideo = isDemoPaper ? project.demoVideo : null;
          const isVideoLoaded = Boolean(demoVideo && loadedDemo === project.slug);
          const offset = (index - activeIndex + papers.length) % papers.length;

          return (
            <article
              className={`projectPaper${isActive ? " isActive" : ""}${isDemoPaper ? " projectPaper--media" : ""}${isPlayablePaper ? " projectPaper--playable" : ""}${isImagePaper ? " projectPaper--feedbackImage" : ""}${paper.id === "awards" ? " projectPaper--awards" : ""}${gallery.length ? " projectPaper--feedbackGallery" : ""}`}
              style={{ "--paper-offset": offset }}
              key={`${project.slug}:${paper.id}`}
              aria-label={paper.label}
            >
              {!isActive ? (
                <button className="projectPaperPull" type="button" tabIndex={-1}
                  aria-label={`切换到${paper.label}`} onClick={() => selectPaper(paper)} />
              ) : <>
                <div className="projectPaperTop">
                  <span>{paper.kicker}</span>
                  <b>{String(index + 1).padStart(2, "0")}</b>
                </div>
                {paper.id === "editors" ? (
                  <div className="projectEditorShowcase">
                    <h3>游戏内编辑器与调试工具</h3>
                    <p>围绕高频迭代需求设计，借助 AI 实现。点击截图查看大图。</p>
                    <div className="projectEditorGrid">
                      {project.editorGallery.map((editor) => (
                        <SakugaButton variant="secondary" className="projectEditorCard" key={editor.key}
                          ariaLabel={`查看${editor.title}大图`}
                          onClick={(event) => previewImage(event.currentTarget, editor.image, editor.title)}>
                          <img src={editor.image} alt={editor.title} loading="lazy" />
                          <strong><kbd>小键盘 {editor.key}</kbd> {editor.title}</strong>
                          <span>{editor.text}</span>
                        </SakugaButton>
                      ))}
                    </div>
                  </div>
                ) : isPlayablePaper ? (
                  <div className="projectPaperPlayable">
                    <UnityGameEmbed autoStart active compact />
                  </div>
                ) : isImagePaper ? (
                  <>
                    <div className="projectPaperMediaTitle">
                      <Icon size={24} strokeWidth={1.8} aria-hidden="true" />
                      <h3>{isGameplayPaper ? paper.label : project.feedbackMetric || paper.label}</h3>
                    </div>
                    {imagePaperText && <p className="projectPaperFeedbackText">{imagePaperText}</p>}
                    {gallery.length ? (
                      <div className={`projectPaperFeedbackGallery projectPaperFeedbackGallery--count${gallery.length}`}>
                        {gallery.map((image, galleryIndex) => {
                          const label = `${project.title} ${isGameplayPaper ? "实机截图" : "现场反馈"} ${galleryIndex + 1}`;
                          return (
                            <figure className={galleryIndex === 0 ? "isLarge" : ""} key={image}>
                              <SakugaButton
                                variant="secondary"
                                className="projectPaperGalleryButton"
                                ariaLabel={`查看${label}大图`}
                                onClick={(event) => previewImage(event.currentTarget, image, label)}
                              >
                                <img src={image} alt={label} loading="lazy" />
                                <span>
                                  <Maximize2 size={14} aria-hidden="true" />
                                  查看大图
                                </span>
                              </SakugaButton>
                            </figure>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="projectPaperFeedbackFrame">
                        <img src={project.feedbackImage} alt={`${project.title} 玩家反馈截图`} loading="lazy" />
                      </div>
                    )}
                  </>
                ) : demoVideo ? (
                  <>
                    <div className="projectPaperMediaTitle">
                      <Icon size={24} strokeWidth={1.8} aria-hidden="true" />
                      <h3>{paper.label}</h3>
                    </div>
                    <div className="projectPaperVideoFrame">
                      <video
                        ref={videoRef}
                        className="projectPaperVideo"
                        controls
                        loop
                        playsInline
                        autoPlay={isVideoLoaded}
                        preload="none"
                        poster={project.image}
                        onPlay={() => setLoadedDemo(project.slug)}
                        onLoadedMetadata={(event) => {
                          event.currentTarget.muted = false;
                          event.currentTarget.volume = 1;
                        }}
                      >
                        <source src={demoVideo} type="video/mp4" />
                      </video>
                      {!isVideoLoaded && (
                        <SakugaButton className="projectPaperPlayPrompt" size="sm" onClick={playDemo}>
                          <Play size={18} fill="currentColor" aria-hidden="true" />
                          点击播放
                        </SakugaButton>
                      )}
                    </div>
                  </>
                ) : (
                  <>
                    <Icon size={30} strokeWidth={1.8} aria-hidden="true" />
                    <h3>{paper.label}</h3>
                    {paper.id === "awards" && paper.awards?.length ? (
                      <ol className="projectPaperAwardList">
                        {paper.awards.map((award, awardIndex) => (
                          <li className="projectPaperAwardItem" key={award}>
                            <span aria-hidden="true">{String(awardIndex + 1).padStart(2, "0")}</span>
                            <strong>{award}</strong>
                          </li>
                        ))}
                      </ol>
                    ) : (
                      <p>{paper.text}</p>
                    )}
                    {paper.id === "awards" && project.awardImage && (
                      <div className="projectAwardCertificate">
                        <a href={project.awardImage} target="_blank" rel="noreferrer">
                          <img src={project.awardImage} alt={`${project.title}获奖证书`} loading="lazy" />
                        </a>
                        <SakugaButton size="sm" variant="secondary" href={project.awardImage} target="_blank" rel="noreferrer">
                          查看完整获奖证书 <ArrowUpRight size={15} aria-hidden="true" />
                        </SakugaButton>
                      </div>
                    )}
                    {paperExternalLink && (
                      <SakugaButton size="sm" variant="secondary"
                        className="projectPaperExternalLink"
                        href={paperExternalLink}
                        target="_blank"
                        rel="noreferrer"
                      >
                        打开飞书拆解文档 <ArrowUpRight size={15} aria-hidden="true" />
                      </SakugaButton>
                    )}
                  </>
                )}
                {demoVideo && !isVideoLoaded && <small>点击播放后才会加载视频</small>}
                {isPlayablePaper && <small>WebGL 会在进入后自动加载</small>}
              </>}
            </article>
          );
        })}
      </div>
      {expandedImage && createPortal((
        <dialog ref={lightboxRef} className="projectImageLightbox" aria-label={expandedImage.title}
          onCancel={(event) => { event.preventDefault(); setExpandedImage(null); }}
          onClick={() => setExpandedImage(null)}>
          <div className="projectImageLightboxPanel" onClick={(event) => event.stopPropagation()}>
            <div className="projectVideoLightboxTop">
              <span>{expandedImage.title}</span>
              <SakugaButton size="sm" variant="secondary" onClick={() => setExpandedImage(null)}>
                <X size={16} aria-hidden="true" />关闭
              </SakugaButton>
            </div>
            <img className="projectImageLightboxPicture" src={expandedImage.src} alt={expandedImage.title} />
          </div>
        </dialog>
      ), document.body)}
    </aside>
  );
}
