"use client";
import { useEffect, useState } from "react";
import styles from "./SplashVideo.module.css";

interface SplashVideoProps {
  onComplete: () => void;
}

export default function SplashVideo({ onComplete }: SplashVideoProps) {
  const [isFading, setIsFading] = useState(false);

  // Play the specific local cinematic vid provided by the user
  const videoUrl = "/160569-821431702-1.mp4";

  const handleSkip = () => {
    setIsFading(true);
    setTimeout(onComplete, 800); // Allow fade animation to finish
  };

  return (
    <div className={`${styles.container} ${isFading ? styles.fadeOut : ""}`}>
      <video
        autoPlay
        muted
        playsInline
        onEnded={handleSkip}
        className={styles.video}
      >
        <source src={videoUrl} type="video/mp4" />
      </video>
      
      <div className={styles.overlay}>
        <div className={styles.content}>
          <div className={styles.logo}>
            Divine<span>AI</span>
          </div>
          <p className={styles.tagline}>Wait for the sanctuary to unfold...</p>
        </div>
        
        <button className={styles.skipBtn} onClick={handleSkip}>
          Skip Intro 
          <span className="material-icons-outlined">arrow_forward</span>
        </button>
      </div>
      
      {/* Decorative grain texture on top of video */}
      <div className="texture-overlay"></div>
    </div>
  );
}
