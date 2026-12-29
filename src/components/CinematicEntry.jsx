import React from "react";
import "./CinematicEntry.css";

export default function CinematicEntry({ onEnter }) {
  return (
    <div className="cinematic-entry">
      <video
        className="cinematic-video"
        src="/videos/VaultSpace_Intro.mp4"
        autoPlay
        muted
        loop
        playsInline
      />

      <div className="cinematic-overlay" />

      <div className="entry-content">
        <p className="entry-subtitle">
          Welcome to Your Private Gallery
        </p>

        <button
          type="button"
          className="enter-gallery-btn"
          onClick={onEnter}
        >
          ENTER GALLERY →
        </button>
      </div>
    </div>
  );
}