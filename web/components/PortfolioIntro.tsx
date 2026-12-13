"use client";

import { useState } from "react";
import styles from "./PortfolioIntro.module.css";

export function PortfolioIntro() {
  const [open, setOpen] = useState(false);

  return (
    <details
      id="portfolio-intro"
      className={styles.intro}
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary className={styles.summary}>
        <span className={styles.icon} aria-hidden="true">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
            <path d="M8 5v14l11-7z" />
          </svg>
        </span>
        <span>Watch my portfolio intro</span>
        <span className={styles.duration}>10 sec</span>
        <span className={styles.indicator} aria-hidden="true" />
      </summary>
      <div className={styles.body}>
        {open && (
          <video
            className={styles.video}
            aria-label="Muzammil Patel’s portfolio intro video"
            aria-describedby="portfolio-intro-description"
            controls
            playsInline
            preload="none"
            width={1080}
            height={1920}
            poster="/media/portfolio-intro.webp"
          >
            <source src="/media/portfolio-intro.mp4" type="video/mp4" />
            <a href="/media/portfolio-intro.mp4">Open the portfolio intro video</a>
          </video>
        )}
        <div className={styles.copy}>
          <h2>QA in action</h2>
          <p id="portfolio-intro-description">
            In this 10-second intro, Muzammil Patel introduces his test automation
            work. The Barcode Designer example shows three sample labels being
            imported, a bad replacement file being rejected without losing the
            batch, and a PDF export preserving the leading zeros. The video has
            sound effects but no narration.
          </p>
          <a href="/media/portfolio-intro.mp4" download>Download the MP4</a>
        </div>
      </div>
    </details>
  );
}
