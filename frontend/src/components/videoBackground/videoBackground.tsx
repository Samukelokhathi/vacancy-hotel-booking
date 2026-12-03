import { useRef, useState } from "react";
import styles from "./videoBackground.module.css";

type VideoBackgroundProps = {
  // public URL string, e.g. "/videos/hotel_promo.mp4"
  src: string;
  // optional still image shown while loading or if the video fails
  poster?: string;
};

// Fixed, full-screen, looping background video that sits behind the page.
// If the video can't load, the gradient fallback is shown instead.
export default function VideoBackground({ src, poster }: VideoBackgroundProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = useState(false);

  // visitors who ask their device for less motion start with the video paused
  const [paused, setPaused] = useState(
    () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches,
  );

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;

    if (paused) {
      video.play().catch(() => setFailed(true));
    } else {
      video.pause();
    }
    setPaused(!paused);
  };

  return (
    <>
      <div className={styles.wrapper} aria-hidden="true">
        {!failed && (
          <video
            ref={videoRef}
            className={styles.video}
            src={src}
            poster={poster}
            autoPlay={!paused}
            muted
            loop
            playsInline
            preload="auto"
            onError={() => setFailed(true)}
          />
        )}
        <div className={styles.overlay} />
      </div>

      {!failed && (
        <button
          type="button"
          className={styles.toggle}
          onClick={togglePlay}
          aria-label={paused ? "Play background video" : "Pause background video"}
        >
          {paused ? "▶" : "❚❚"}
        </button>
      )}
    </>
  );
}
