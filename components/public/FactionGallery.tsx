"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";

export function FactionGallery({ count, children }: { count: number; children: ReactNode }) {
  const galleryId = useId();
  const rowRef = useRef<HTMLUListElement>(null);
  const [edges, setEdges] = useState({ previous: false, next: false });

  const updateEdges = useCallback(() => {
    const row = rowRef.current;
    if (!row) return;
    const previous = row.scrollLeft > 1;
    const next = row.scrollLeft + row.clientWidth < row.scrollWidth - 1;
    setEdges((current) => current.previous === previous && current.next === next ? current : { previous, next });
  }, []);

  useEffect(() => {
    const row = rowRef.current;
    if (!row) return;
    updateEdges();
    const observer = new ResizeObserver(updateEdges);
    observer.observe(row);
    return () => observer.disconnect();
  }, [count, updateEdges]);

  const scroll = (direction: -1 | 1) => {
    const row = rowRef.current;
    const firstCard = row?.firstElementChild;
    const secondCard = firstCard?.nextElementSibling;
    if (!row || !firstCard || !secondCard) return;
    const step = secondCard.getBoundingClientRect().left - firstCard.getBoundingClientRect().left;
    row.scrollBy({ left: step * direction });
  };

  const scrollable = edges.previous || edges.next;

  return (
    <div className="cs-factions-gallery" data-scroll-desktop={count > 4 || undefined} data-scroll-mobile={count > 2 || undefined}>
      {scrollable && (
        <div className="cs-factions-controls" aria-label="Faction navigation" role="group">
          <button
            type="button"
            aria-label="Previous faction"
            aria-controls={galleryId}
            aria-disabled={!edges.previous}
            onClick={() => { if (edges.previous) scroll(-1); }}
          >
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Next faction"
            aria-controls={galleryId}
            aria-disabled={!edges.next}
            onClick={() => { if (edges.next) scroll(1); }}
          >
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        </div>
      )}
      <ul
        ref={rowRef}
        id={galleryId}
        className="cs-factions-row"
        role="list"
        aria-label="Factions"
        tabIndex={scrollable ? 0 : undefined}
        onScroll={updateEdges}
      >
        {children}
      </ul>
    </div>
  );
}
