'use client';

import { useEffect, useState } from 'react';

/**
 * Tracks which sidebar menu tabs have been checked by the user in localStorage.
 * Once a tab is opened, its badge clears (only reappearing for newly arrived items).
 */
export function useSeenTabBadges(
  portalKey: string,
  activeTab: string,
  counts: Record<string, number>
): (tabId: string) => number {
  const storageKey = `sapcod_seen_badges_${portalKey}`;
  const [seen, setSeen] = useState<Record<string, number>>({});

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') setSeen(parsed);
      }
    } catch {
      // ignore storage errors
    }
  }, [storageKey]);

  const activeCount = counts[activeTab] ?? 0;

  useEffect(() => {
    if (!activeTab) return;
    setSeen((prev) => {
      if (prev[activeTab] === activeCount) return prev;
      const next = { ...prev, [activeTab]: activeCount };
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, [activeTab, activeCount, storageKey]);

  return (tabId: string) => {
    if (tabId === activeTab) return 0;
    const total = counts[tabId] ?? 0;
    const alreadySeen = seen[tabId] ?? 0;
    return total > alreadySeen ? total - alreadySeen : 0;
  };
}
