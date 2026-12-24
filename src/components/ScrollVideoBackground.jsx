import { useEffect, useRef } from "react";

/** Scrubs the supplied background clip from the first to last frame by page scroll. */
export default function ScrollVideoBackground() {
  const videoRef = useRef(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return undefined;
    let frame = 0;
    let targetTime = 0;
    let renderedTime = 0;
    let lastSeekTime = 0;
    let lastSeekAt = 0;
    let lastFrameTime = 0;

    const animateSeek = (now) => {
      const elapsed = Math.min(.05, Math.max(1 / 120, (now - lastFrameTime) / 1000));
      lastFrameTime = now;
      const remaining = targetTime - renderedTime;
      renderedTime += remaining * (1 - Math.exp(-elapsed * 17));

      // Limit seek commands to 30fps and ease toward the latest scroll target,
      // avoiding a burst of competing decodes on high-refresh displays.
      if (Math.abs(renderedTime - lastSeekTime) >= 1 / 30 && now - lastSeekAt >= 32) {
        try {
          video.currentTime = renderedTime;
          lastSeekTime = renderedTime;
          lastSeekAt = now;
        } catch { /* wait for the next animation frame */ }
      }

      if (Math.abs(targetTime - renderedTime) < .012) {
        renderedTime = targetTime;
        try { video.currentTime = targetTime; } catch { /* retain the nearest decoded frame */ }
        lastSeekTime = targetTime;
        frame = 0;
        return;
      }
      frame = window.requestAnimationFrame(animateSeek);
    };

    const scheduleSeek = () => {
      if (!video.readyState || !Number.isFinite(video.duration)) return;
      const root = document.documentElement;
      const maxScroll = Math.max(root.scrollHeight - window.innerHeight, 1);
      targetTime = Math.max(0, video.duration - 0.04) * Math.min(1, Math.max(0, window.scrollY / maxScroll));
      if (!frame) {
        lastFrameTime = performance.now();
        frame = window.requestAnimationFrame(animateSeek);
      }
    };
    const onVisibilityChange = () => {
      video.pause();
      if (!document.hidden) scheduleSeek();
    };

    video.pause();
    renderedTime = video.currentTime || 0;
    lastSeekTime = renderedTime;
    video.addEventListener("loadedmetadata", scheduleSeek);
    video.addEventListener("durationchange", scheduleSeek);
    window.addEventListener("scroll", scheduleSeek, { passive: true });
    window.addEventListener("resize", scheduleSeek, { passive: true });
    document.addEventListener("visibilitychange", onVisibilityChange);
    scheduleSeek();

    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      video.removeEventListener("loadedmetadata", scheduleSeek);
      video.removeEventListener("durationchange", scheduleSeek);
      window.removeEventListener("scroll", scheduleSeek);
      window.removeEventListener("resize", scheduleSeek);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      video.pause();
    };
  }, []);

  return (
    <div className="page-scroll-video" aria-hidden="true">
      <video ref={videoRef} muted playsInline preload="auto" poster="/assets/hero-background-poster.webp">
        <source src="/assets/portfolio-scroll-background.mp4" type="video/mp4" />
      </video>
      <div className="page-scroll-video-shade" />
    </div>
  );
}
