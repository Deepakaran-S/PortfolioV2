import { useEffect, useRef, useState } from "react";
import { prefersReducedMotion } from "../../lib/motion";
import animationData from "../../assets/loader.json";

const MIN_MS = 2100;
const MAX_MS = 3200;
const EXIT_MS = 400;

function markBooted() {
  document.documentElement.classList.remove("booting");
  document.documentElement.classList.add("booted");
  window.dispatchEvent(new Event("portfolio:booted"));
}

export default function Loader() {
  const [skipIntro] = useState(prefersReducedMotion);
  const [phase, setPhase] = useState(skipIntro ? "done" : "show");
  const containerRef = useRef(null);

  useEffect(() => {
    document.getElementById("boot-splash")?.remove();

    if (skipIntro) {
      markBooted();
      return undefined;
    }

    document.body.style.overflow = "hidden";
    const timers = [];
    let finished = false;
    let cancelled = false;
    let animation = null;

    import("lottie-web/build/player/lottie_light")
      .then(({ default: lottie }) => {
        if (cancelled) return;
        animation = lottie.loadAnimation({
          container: containerRef.current,
          renderer: "svg",
          loop: true,
          autoplay: true,
          animationData: structuredClone(animationData),
        });
      })
      .catch((error) => console.error("Loader animation failed", error));

    const leave = () => {
      if (finished) return;
      finished = true;
      document.body.style.overflow = "";
      markBooted();
      setPhase("leaving");
      timers.push(setTimeout(() => {
        animation?.destroy();
        animation = null;
        setPhase("done");
      }, EXIT_MS));
    };

    const pageReady = new Promise((resolve) => {
      if (document.readyState === "complete") resolve();
      else window.addEventListener("load", resolve, { once: true });
    });
    const minWait = new Promise((resolve) => timers.push(setTimeout(resolve, MIN_MS)));

    Promise.all([document.fonts?.ready, pageReady, minWait]).then(leave);
    timers.push(setTimeout(leave, MAX_MS));

    window.addEventListener("keydown", leave);
    window.addEventListener("pointerdown", leave);

    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
      window.removeEventListener("keydown", leave);
      window.removeEventListener("pointerdown", leave);
      document.body.style.overflow = "";
      animation?.destroy();
    };
  }, [skipIntro]);

  if (phase === "done") return null;

  return (
    <div className={`boot-panel${phase === "leaving" ? " boot-leaving" : ""}`} role="status" aria-label="Loading">
      <div ref={containerRef} className="boot-lottie" aria-hidden="true" />
    </div>
  );
}
