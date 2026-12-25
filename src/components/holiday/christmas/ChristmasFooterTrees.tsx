'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

export default function ChristmasFooterTrees() {
  const [footerEl, setFooterEl] = useState<HTMLElement | null>(null);

  useEffect(() => {
    const findFooter = () => {
      const el = document.querySelector<HTMLElement>('.sapcod-footer-v2');
      setFooterEl((prev) => (prev === el ? prev : el));
    };

    findFooter();

    const observer = new MutationObserver(findFooter);
    observer.observe(document.body, { childList: true, subtree: true });

    return () => observer.disconnect();
  }, []);

  if (!footerEl) return null;

  return createPortal(
    <>
      {/* Layered Pine / Evergreen Silhouette Band across top edge of footer */}
      <div className="sapcod-christmas-footer-trees" aria-hidden="true">
        <svg
          viewBox="0 0 1440 60"
          preserveAspectRatio="none"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            className="sapcod-christmas-tree-back"
            d="M0 0H1440V14L1410 38L1382 12L1354 40L1324 14L1292 42L1260 15L1228 38L1196 10L1164 41L1132 14L1098 39L1066 12L1032 42L998 15L964 38L930 11L896 40L862 14L828 43L794 12L760 39L726 10L692 42L658 14L624 38L590 12L556 41L522 15L488 39L454 11L420 42L386 14L352 38L318 12L284 40L250 14L216 42L182 11L148 39L114 14L80 41L46 12L16 36L0 18V0Z"
          />
          <path
            className="sapcod-christmas-tree-mid"
            d="M0 0H1440V8L1422 28L1402 6L1378 30L1352 8L1326 28L1300 5L1272 31L1244 9L1216 27L1188 6L1158 30L1128 8L1098 28L1068 5L1038 31L1008 9L978 27L948 6L918 30L888 8L858 29L828 5L798 31L768 8L738 28L708 6L678 30L648 9L618 27L588 5L558 31L528 8L498 28L468 6L438 30L408 8L378 27L348 5L318 31L288 8L258 28L228 6L198 30L168 8L138 27L108 5L78 31L48 9L20 26L0 10V0Z"
          />
          <path
            className="sapcod-christmas-tree-front"
            d="M64 0L76 22L88 0H64ZM188 0L202 25L216 0H188ZM336 0L348 21L360 0H336ZM512 0L526 24L540 0H512ZM696 0L709 22L722 0H696ZM884 0L898 25L912 0H884ZM1064 0L1077 21L1090 0H1064ZM1248 0L1262 24L1276 0H1248ZM1368 0L1380 20L1392 0H1368Z"
          />
          <circle className="sapcod-christmas-tree-accent" cx="202" cy="28" r="1.8" />
          <circle className="sapcod-christmas-tree-accent" cx="526" cy="27" r="1.8" />
          <circle className="sapcod-christmas-tree-accent" cx="898" cy="28" r="1.8" />
          <circle className="sapcod-christmas-tree-accent" cx="1262" cy="27" r="1.8" />
        </svg>
      </div>

      {/* Centered 5-Tree Snowy Mound Cluster (outbid.lol inspired centerpiece) */}
      <div className="sapcod-footer-tree-cluster" aria-hidden="true">
        <svg viewBox="0 0 260 66" fill="none" xmlns="http://www.w3.org/2000/svg">
          <ellipse cx="130" cy="61" rx="115" ry="11" className="sapcod-tree-snow-base" />
          <polygon points="44,18 28,55 60,55" fill="#0F5132" opacity="0.88" />
          <polygon points="82,10 62,56 102,56" fill="#146C43" opacity="0.92" />
          <polygon points="130,4 104,57 156,57" fill="#198754" />
          <polygon points="178,11 158,56 198,56" fill="#0B5D6B" opacity="0.92" />
          <polygon points="216,19 200,55 232,55" fill="#0F766E" opacity="0.88" />
          <circle cx="130" cy="5" r="3" fill="#FBBF24" />
          <circle cx="122" cy="30" r="2.2" fill="#EF4444" />
          <circle cx="138" cy="40" r="2.2" fill="#FDE68A" />
          <circle cx="82" cy="34" r="2" fill="#FBBF24" />
          <circle cx="178" cy="35" r="2" fill="#EF4444" />
        </svg>
      </div>
    </>,
    footerEl
  );
}
