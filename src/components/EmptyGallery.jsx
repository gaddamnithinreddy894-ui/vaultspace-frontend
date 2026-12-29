import React from "react";

export default function EmptyGallery() {
  return (
    <div className="dashboard-empty">

      <svg
        className="empty-art"
        viewBox="0 0 400 250"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#fff1bd"/>
            <stop offset="50%" stopColor="#d49a48"/>
            <stop offset="100%" stopColor="#8c5428"/>
          </linearGradient>

          <linearGradient id="folder" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#403044"/>
            <stop offset="50%" stopColor="#110d1c"/>
            <stop offset="100%" stopColor="#241437"/>
          </linearGradient>

          <filter id="glow">
            <feGaussianBlur stdDeviation="4"/>
          </filter>
        </defs>

        <ellipse
          cx="200" cy="180" rx="175" ry="35"
          fill="none" stroke="#b64dff" strokeWidth="3"
        />

        <ellipse
          cx="200" cy="180" rx="175" ry="35"
          fill="none" stroke="#b64dff" strokeWidth="7"
          filter="url(#glow)"
        />

        <g transform="translate(75 25) rotate(-12)">
          <rect width="65" height="52" rx="6"
            fill="#211524" stroke="#efbd79" strokeWidth="3"/>
          <circle cx="18" cy="15" r="6" fill="#e9b56d"/>
          <path d="M7 43 L25 23 L38 36 L48 24 L59 43 Z"
            fill="url(#gold)"/>
        </g>

        <g transform="translate(175 12) rotate(10)">
          <rect width="58" height="48" rx="6"
            fill="#21112f" stroke="#bd72ff" strokeWidth="3"/>
          <path d="M22 11 L43 24 L22 37 Z" fill="#c573ff"/>
        </g>

        <g transform="translate(270 43) rotate(15)">
          <rect width="53" height="42" rx="5"
            fill="#251b28" stroke="#d9a968" strokeWidth="3"/>
          <path d="M20 9 L40 21 L20 33 Z" fill="#e7b578"/>
        </g>

        <path
          d="M110 102 Q110 88 125 88
             H170 L190 105 H278
             Q291 105 291 120
             L280 195 Q278 208 265 208
             H125 Q110 208 110 193 Z"
          fill="url(#folder)"
          stroke="url(#gold)"
          strokeWidth="4"
        />

        <path
          d="M200 133 L222 155 L200 177 L178 155 Z"
          fill="none" stroke="#f4bd70" strokeWidth="4"
        />

        <ellipse cx="200" cy="220" rx="110" ry="5"
          fill="#f3ad5d" filter="url(#glow)"/>
      </svg>

      <h2>No files here yet.</h2>

      <p>Upload your photos and videos to get started.</p>

      <div className="gold-divider" />

    </div>
  );
}