"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Pause, Play, X } from "lucide-react";

const stories = [
  { id: "together", title: "A little time for two.", category: "Shared discoveries", src: "/videos/shared-discoveries.mp4", poster: "/assets/shared-discoveries.webp", description: "A couple sharing a conversation and exploring their camera outdoors." },
  { id: "conversation", title: "Ideas worth sharing.", category: "Good company", src: "/videos/good-company.mp4", poster: "/assets/good-company.webp", description: "Friends enjoying a lively conversation at an outdoor café." },
  { id: "moments", title: "The moments in between.", category: "A different perspective", src: "/videos/a-different-perspective.mp4", poster: "/assets/a-different-perspective.webp", description: "Two people taking a moment to talk together outdoors." },
] as const;
type Story = typeof stories[number];

function subscribeMotion(callback: () => void) {
  const query = window.matchMedia("(prefers-reduced-motion: reduce)");
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}
function motionSnapshot() { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; }
function serverMotionSnapshot() { return true; }

function StoryCard({ story, index, paused, duplicate, onOpen }: { story: Story; index: number; paused: boolean; duplicate: boolean; onOpen: (story: Story) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const element = video.current;
    if (!element) return;
    if (paused) { element.pause(); return; }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) void element.play().catch(() => { /* The poster remains visible when autoplay is unavailable. */ });
      else element.pause();
    }, { threshold: 0.05 });
    observer.observe(element);
    return () => { observer.disconnect(); element.pause(); };
  }, [paused]);
  return <article className={`travel-story-card story-${story.id}`}>
    <video ref={video} muted playsInline loop preload="none" poster={story.poster} aria-label={story.description}><source src={story.src} type="video/mp4" /></video>
    <div className="story-shade" />
    <span className="story-number">0{index + 1}<span>THE TRAVEL EDIT</span></span>
    <button className="story-play" type="button" onClick={() => onOpen(story)} tabIndex={duplicate ? -1 : 0} aria-label={`Watch ${story.title}`}><Play size={20} fill="currentColor" strokeWidth={1.5} /></button>
    <div className="story-caption"><span>{story.category}</span><h3>{story.title}</h3><span className="story-watch">Watch the moment <Play size={10} fill="currentColor" /></span></div>
  </article>;
}

export function TravelVideoStories() {
  const reducedMotion = useSyncExternalStore(subscribeMotion, motionSnapshot, serverMotionSnapshot);
  const [paused, setPaused] = useState(false);
  const [selected, setSelected] = useState<Story | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const railPaused = paused || reducedMotion || selected !== null;

  function openStory(story: Story) {
    opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setSelected(story);
  }
  useEffect(() => {
    const element = dialog.current;
    if (selected && element && !element.open) element.showModal();
  }, [selected]);

  return <section className="travel-video-stories" id="travel-stories" aria-labelledby="video-stories-title">
    <div className="wrap video-stories-heading"><div><p className="eyebrow">The travel edit</p><h2 id="video-stories-title">Good company.<br /><span>Great journeys.</span></h2><p className="section-description">The plans, the people, and the little moments<br className="desktop-break" /> that make a trip yours.</p></div><div className="video-stories-aside"><span>Made for moments like these.</span><button type="button" className="story-pause" onClick={() => setPaused((value) => !value)} disabled={reducedMotion} aria-pressed={paused || reducedMotion} aria-label={paused || reducedMotion ? "Resume video stories" : "Pause video stories"}>{paused || reducedMotion ? <Play size={14} fill="currentColor" /> : <Pause size={14} fill="currentColor" />}{paused || reducedMotion ? "Paused" : "Pause"}</button></div></div>
    <div className={`story-window${railPaused ? " is-paused" : ""}${reducedMotion ? " reduced-motion" : ""}`}>
      <div className="story-rail"><div className="story-group">{stories.map((story, index) => <StoryCard story={story} index={index} key={story.id} paused={railPaused} duplicate={false} onOpen={openStory} />)}</div><div className="story-group story-group-copy" aria-hidden="true">{stories.map((story, index) => <StoryCard story={story} index={index} key={story.id} paused={railPaused} duplicate onOpen={openStory} />)}</div></div>
    </div>
    <div className="wrap video-stories-bottom"><span>Every journey is a little more than the itinerary.</span><span className="story-moving-indicator" aria-hidden="true"><span /> A world worth sharing</span></div>
    <dialog ref={dialog} className="story-dialog" aria-labelledby="story-dialog-title" onClick={(event) => { if (event.target === event.currentTarget) dialog.current?.close(); }} onClose={() => { setSelected(null); opener.current?.focus(); }}>
      {selected && <div className="story-dialog-inner"><button type="button" className="story-dialog-close" onClick={() => dialog.current?.close()} aria-label="Close video"><X size={23} /></button><video key={selected.id} src={selected.src} poster={selected.poster} controls muted autoPlay playsInline loop aria-label={selected.description} /><div><p className="eyebrow">{selected.category}</p><h3 id="story-dialog-title">{selected.title}</h3></div></div>}
    </dialog>
  </section>;
}
