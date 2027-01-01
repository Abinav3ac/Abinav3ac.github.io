import { useEffect, useRef } from "react";

/**
 * Scrubs the background video from first to last frame based on page scroll.
 * Uses seeked-event gating so seeks never pile up on slow decodes, keeping
 * scrolling smooth across high-refresh and mobile devices.
 */
export default function ScrollVideoBackground() {
  const videoRef = useRef(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return undefined;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) {
      video.pause();
      return undefined;
    }

    let rafId = 0;
    let targetTime = 0;
    let renderedTime = 0;
    let lastSeekTime = -1;
    let lastSeekAt = 0;
    let lastFrameTime = 0;
    let isSeeking = false;
    let destroyed = false;

    const MIN_SEEK_DELTA = 1 / 30;
    const MIN_SEEK_INTERVAL_MS = 28;
    const SNAP_THRESHOLD = 0.008;

    const getScrollTarget = () => {
      if (!video.readyState || !Number.isFinite(video.duration) || video.duration <= 0) {
        return null;
      }
      const root = document.documentElement;
      const maxScroll = Math.max(root.scrollHeight - window.innerHeight, 1);
      const progress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      return Math.max(0, video.duration - 0.04) * progress;
    };

    const requestSeek = (time, now) => {
      if (isSeeking || video.seeking) return false;
      try {
        isSeeking = true;
        lastSeekTime = time;
        lastSeekAt = now;
        video.currentTime = time;
        return true;
      } catch {
        isSeeking = false;
        return false;
      }
    };

    const animateSeek = (now) => {
      rafId = 0;
      if (destroyed) return;

      const elapsed = Math.min(0.05, Math.max(1 / 120, (now - lastFrameTime) / 1000));
      lastFrameTime = now;

      const remaining = targetTime - renderedTime;
      // Exponential smoothing tuned for responsive, silky-smooth scrubbing
      renderedTime += remaining * (1 - Math.exp(-elapsed * 18));

      const settled = Math.abs(targetTime - renderedTime) < SNAP_THRESHOLD;
      if (settled) renderedTime = targetTime;

      const deltaFromLastSeek = Math.abs(renderedTime - lastSeekTime);
      const elapsedSinceSeek = now - lastSeekAt;

      if (
        !isSeeking &&
        !video.seeking &&
        (deltaFromLastSeek >= MIN_SEEK_DELTA || (settled && deltaFromLastSeek >= 0.004)) &&
        elapsedSinceSeek >= MIN_SEEK_INTERVAL_MS
      ) {
        requestSeek(renderedTime, now);
      }

      if (!settled || isSeeking) {
        rafId = window.requestAnimationFrame(animateSeek);
      }
    };

    const ensureLoop = () => {
      if (destroyed || rafId) return;
      lastFrameTime = performance.now();
      rafId = window.requestAnimationFrame(animateSeek);
    };

    const scheduleSeek = () => {
      const nextTarget = getScrollTarget();
      if (nextTarget === null) return;
      targetTime = nextTarget;
      ensureLoop();
    };

    const handleSeeked = () => {
      isSeeking = false;
      if (destroyed) return;
      if (Math.abs(targetTime - lastSeekTime) >= 0.006) {
        ensureLoop();
      }
    };

    const handleVisibilityChange = () => {
      video.pause();
      isSeeking = Boolean(video.seeking);
      if (!document.hidden) scheduleSeek();
    };

    const handleLoadedMetadata = () => {
      const initial = getScrollTarget();
      if (initial !== null) {
        targetTime = initial;
        renderedTime = initial;
        lastSeekTime = initial;
        if (initial > 0) requestSeek(initial, performance.now());
      }
    };

    video.pause();
    renderedTime = video.currentTime || 0;
    lastSeekTime = renderedTime;

    video.addEventListener("loadedmetadata", handleLoadedMetadata);
    video.addEventListener("durationchange", scheduleSeek);
    video.addEventListener("seeked", handleSeeked);
    window.addEventListener("scroll", scheduleSeek, { passive: true });
    window.addEventListener("resize", scheduleSeek, { passive: true });
    document.addEventListener("visibilitychange", handleVisibilityChange);

    if (video.readyState >= 1) handleLoadedMetadata();

    return () => {
      destroyed = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      video.removeEventListener("loadedmetadata", handleLoadedMetadata);
      video.removeEventListener("durationchange", scheduleSeek);
      video.removeEventListener("seeked", handleSeeked);
      window.removeEventListener("scroll", scheduleSeek);
      window.removeEventListener("resize", scheduleSeek);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      video.pause();
    };
  }, []);

  return (
    <div className="page-scroll-video" aria-hidden="true">
      <video
        ref={videoRef}
        muted
        playsInline
        preload="auto"
        disableRemotePlayback
        poster="/assets/hero-background-poster.webp"
      >
        <source src="/assets/portfolio-scroll-background.mp4" type="video/mp4" />
      </video>
      <div className="page-scroll-video-shade" />
    </div>
  );
}
