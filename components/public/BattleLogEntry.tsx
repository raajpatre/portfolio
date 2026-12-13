"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import { ArrowUpRight, ChevronLeft, ChevronRight, Images } from "lucide-react";
import { useRef, useState } from "react";
import { formatFeedDate, type FeedCategory } from "@/lib/feed";
import { cn, optimizeCloudinaryUrl } from "@/lib/utils";
import { CATEGORY_META } from "./BattleLogIcons";

export interface FeedEntryData {
  id: string;
  title?: string | null;
  content: string;
  category: FeedCategory;
  entry_date: string;
  link_url: string | null;
  /** Ordered Cloudinary URLs. The first photo is the cover. */
  photos?: string[];
  /** Optional longer description shown in modal. */
  detail?: string;
}

interface BattleLogEntryProps {
  entry: FeedEntryData;
  index: number;
  onOpen?: (entry: FeedEntryData, photoIndex: number) => void;
}

const photoNavigationClass = "absolute top-1/2 z-10 flex size-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-sm border border-white/20 bg-bg-base/85 text-white transition-colors hover:border-[var(--cat)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--cat)] aria-disabled:cursor-default aria-disabled:opacity-40";

export function BattleLogEntry({ entry, index, onOpen }: BattleLogEntryProps) {
  const meta = CATEGORY_META[entry.category];
  const Icon = meta.Icon;
  const photos = entry.photos ?? [];
  const [photoIndex, setPhotoIndex] = useState(0);
  const photoStrip = useRef<HTMLDivElement>(null);

  const scrollToPhoto = (nextIndex: number) => {
    const strip = photoStrip.current;
    if (!strip || nextIndex < 0 || nextIndex >= photos.length) return;
    strip.scrollTo({ left: nextIndex * strip.clientWidth });
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -8 }}
      transition={{ duration: 0.38, delay: index * 0.06 }}
      className="relative pb-4 group"
      style={{ ["--cat" as string]: meta.color }}
    >
      {/* Diamond node with pulse on enter */}
      <motion.span
        aria-hidden="true"
        initial={{ scale: 1 }}
        animate={{ scale: [1, 1.4, 1] }}
        transition={{ duration: 0.7, delay: 0.2 + index * 0.06, ease: "easeOut" }}
        className={cn(
          "absolute top-[18px] left-[-49px] w-2.5 h-2.5 rotate-45 z-[1]",
          meta.nodeBg
        )}
        style={{
          color: meta.color, // for box-shadow currentColor
          boxShadow: "0 0 0 1px #0a0c1a, 0 0 0 2px #2a2d4a",
        }}
      />

      {/* Connector line from node → card */}
      <span
        aria-hidden="true"
        className="absolute top-[22px] left-[-38px] w-[38px] h-px bg-border-pixel"
      />

      {/* Card */}
      <div
        className={cn(
          "bg-bg-surface border-2 border-border-pixel border-l-[3px] rounded-sm px-4 py-3.5 transition-all duration-150 group-hover:bg-bg-elevated group-hover:brightness-105",
          meta.leftBorder
        )}
      >
        {/* Card header */}
        <div className="flex items-center justify-between gap-2 mb-2">
          <span
            className="font-pixel text-[7px] tracking-[0.12em] flex items-center gap-2"
            style={{ color: meta.color }}
          >
            <span aria-hidden="true"><Icon color={meta.color} className="size-3.5" /></span>
            {meta.label}
          </span>
          <time dateTime={entry.entry_date} className="font-pixel text-[8px] text-text-muted tracking-[0.1em] whitespace-nowrap uppercase">
            {formatFeedDate(entry.entry_date)}
          </time>
        </div>

        {entry.title && (
          <h2 className="mb-1.5 break-words font-mono text-base font-bold leading-relaxed text-text-primary sm:text-lg">{entry.title}</h2>
        )}
        <p className={cn("whitespace-pre-line break-words font-mono text-[13px] leading-[1.7]", entry.title ? "text-text-muted" : "text-text-primary", photos.length > 0 && "line-clamp-3")}>
          {entry.content}
        </p>

        {photos.length > 0 ? (
          <div className="relative mt-3 rounded-sm border border-border-pixel bg-bg-base" role="group" aria-label="Entry photos">
            <div
              ref={photoStrip}
              onScroll={({ currentTarget: strip }) => {
                if (!strip.clientWidth) return;
                const visibleIndex = Math.round(strip.scrollLeft / strip.clientWidth);
                setPhotoIndex(Math.max(0, Math.min(visibleIndex, photos.length - 1)));
              }}
              className="no-scrollbar flex aspect-[4/3] w-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain rounded-sm motion-safe:scroll-smooth sm:aspect-[16/9] sm:max-h-[320px]"
            >
              {photos.map((photo, i) => (
                <button
                  key={`${photo}-${i}`}
                  type="button"
                  tabIndex={i === photoIndex ? 0 : -1}
                  onClick={() => onOpen?.(entry, i)}
                  aria-label={`Open photo ${i + 1} of ${photos.length}${entry.title ? ` for ${entry.title}` : ""}`}
                  className="group/photo relative w-full shrink-0 snap-start snap-always cursor-pointer overflow-hidden focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--cat)] focus-visible:after:pointer-events-none focus-visible:after:absolute focus-visible:after:inset-0 focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-[var(--cat)]"
                >
                  <Image
                    src={optimizeCloudinaryUrl(photo)}
                    alt=""
                    fill
                    draggable={false}
                    sizes="(max-width: 639px) calc(100vw - 120px), (max-width: 879px) calc(100vw - 156px), 680px"
                    className="object-cover transition-transform duration-300 motion-safe:group-hover/photo:scale-[1.025]"
                  />
                </button>
              ))}
            </div>
            {photos.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Previous photo"
                  aria-disabled={photoIndex === 0}
                  onClick={() => scrollToPhoto(photoIndex - 1)}
                  className={cn(photoNavigationClass, "left-2.5")}
                >
                  <ChevronLeft className="size-5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Next photo"
                  aria-disabled={photoIndex === photos.length - 1}
                  onClick={() => scrollToPhoto(photoIndex + 1)}
                  className={cn(photoNavigationClass, "right-2.5")}
                >
                  <ChevronRight className="size-5" aria-hidden="true" />
                </button>
              </>
            )}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 rounded-b-sm bg-gradient-to-t from-bg-base/90 to-transparent px-3 pb-3 pt-10 sm:px-4 sm:pb-4">
              <span className="inline-flex items-center gap-2 rounded-sm border border-white/20 bg-bg-base/85 px-2.5 py-2 font-pixel text-[7px] tracking-wide text-text-primary">
                <Images className="size-3.5" style={{ color: meta.color }} aria-hidden="true" />
                {photos.length === 1 ? "VIEW PHOTO" : (
                  <span role="status" aria-label={`Photo ${photoIndex + 1} of ${photos.length}`}>
                    {photoIndex + 1} / {photos.length}
                  </span>
                )}
              </span>
              <ArrowUpRight className="size-4 text-white" aria-hidden="true" />
            </div>
          </div>
        ) : (
          <div className="mt-2.5">
          <button
            type="button"
            onClick={() => onOpen?.(entry, 0)}
            className="font-pixel text-[7px] text-text-muted tracking-[0.1em] inline-flex items-center gap-1.5 transition-colors duration-150 cursor-pointer hover:opacity-100"
            onMouseEnter={(e) => (e.currentTarget.style.color = meta.color)}
            onMouseLeave={(e) => (e.currentTarget.style.color = "")}
          >
            [ VIEW <span className="text-[9px]">→</span> ]
          </button>
          </div>
        )}
      </div>
    </motion.div>
  );
}
