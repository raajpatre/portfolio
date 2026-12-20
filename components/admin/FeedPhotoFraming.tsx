"use client";

import { useEffect, useRef, type PointerEvent } from "react";
import { FeedPhotoImage } from "@/components/FeedPhotoImage";
import { Button } from "@/components/ui/button";
import { FEED_PHOTO_MAX_ZOOM, type FeedPhotoCrop } from "@/lib/feed";
import { cn } from "@/lib/utils";

type Props = {
  src: string;
  number: number;
  crop: FeedPhotoCrop | null;
  onChange: (crop: FeedPhotoCrop | null) => void;
  onDone: () => void;
};

const centeredCrop = { x: 50, y: 50, zoom: 1 };

type Drag = {
  pointerId: number;
  startX: number;
  startY: number;
  crop: FeedPhotoCrop;
  overflowX: number;
  overflowY: number;
};

function dragPosition(position: number, distance: number, overflow: number) {
  return overflow > 1 ? Math.round(Math.max(0, Math.min(100, position - 100 * distance / overflow))) : position;
}

export function FeedPhotoFraming({ src, number, crop, onChange, onDone }: Props) {
  const heading = useRef<HTMLHeadingElement>(null);
  const drag = useRef<Drag | null>(null);
  const lastCrop = useRef(crop ?? centeredCrop);

  useEffect(() => {
    heading.current?.focus();
  }, []);

  const startDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (!crop || event.button !== 0 || drag.current) return;
    const frame = event.currentTarget;
    const image = frame.querySelector("img");
    if (!image?.naturalWidth || !image.naturalHeight) return;

    const scale = Math.max(frame.clientWidth / image.naturalWidth, frame.clientHeight / image.naturalHeight) * crop.zoom;
    drag.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      crop,
      overflowX: image.naturalWidth * scale - frame.clientWidth,
      overflowY: image.naturalHeight * scale - frame.clientHeight,
    };
    frame.setPointerCapture(event.pointerId);
  };

  const moveDrag = (event: PointerEvent<HTMLDivElement>) => {
    const start = drag.current;
    if (!start || start.pointerId !== event.pointerId) return;

    onChange({
      ...start.crop,
      x: dragPosition(start.crop.x, event.clientX - start.startX, start.overflowX),
      y: dragPosition(start.crop.y, event.clientY - start.startY, start.overflowY),
    });
  };

  const endDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (drag.current?.pointerId === event.pointerId) drag.current = null;
  };

  const modeClass = "border border-border-pixel bg-transparent text-text-primary hover:bg-border-pixel/30 aria-pressed:border-accent-violet aria-pressed:bg-accent-violet/20";

  return (
    <section aria-labelledby="feed-photo-framing-title" className="space-y-3 rounded-md border border-border-pixel p-3">
      <div className="flex items-center justify-between gap-2">
        <h3 id="feed-photo-framing-title" ref={heading} tabIndex={-1} className="text-sm font-medium">
          Framing photo {number}
        </h3>
        <Button type="button" onClick={onDone} className="h-8 bg-border-pixel px-3 text-text-primary hover:bg-border-pixel/70">Done</Button>
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Photo framing">
        <Button
          type="button"
          aria-pressed={!crop}
          className={modeClass}
          onClick={() => {
            if (crop) lastCrop.current = crop;
            onChange(null);
          }}
        >
          Full photo
        </Button>
        <Button type="button" aria-pressed={!!crop} className={modeClass} onClick={() => onChange(crop ?? lastCrop.current)}>
          Crop to fill
        </Button>
      </div>

      <div className="grid items-start gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div
          className={cn("relative mx-auto aspect-[3/4] w-full max-w-48 select-none overflow-hidden rounded-sm bg-black", crop && "touch-none cursor-grab active:cursor-grabbing")}
          onPointerDown={startDrag}
          onPointerMove={moveDrag}
          onLostPointerCapture={endDrag}
        >
          <FeedPhotoImage src={src} crop={crop} alt="3:4 framing preview" sizes="192px" />
        </div>

        {crop && (
          <div className="space-y-3">
            <p className="text-xs text-text-muted">Drag the photo or use the sliders to position it.</p>
            <label className="block text-xs">
              Zoom
              <input type="range" min={1} max={FEED_PHOTO_MAX_ZOOM} step={0.05} value={crop.zoom} onChange={(event) => onChange({ ...crop, zoom: event.currentTarget.valueAsNumber })} className="mt-1 block w-full accent-accent-violet" />
            </label>
            <label className="block text-xs">
              Horizontal position
              <input type="range" min={0} max={100} value={crop.x} onChange={(event) => onChange({ ...crop, x: event.currentTarget.valueAsNumber })} className="mt-1 block w-full accent-accent-violet" />
            </label>
            <label className="block text-xs">
              Vertical position
              <input type="range" min={0} max={100} value={crop.y} onChange={(event) => onChange({ ...crop, y: event.currentTarget.valueAsNumber })} className="mt-1 block w-full accent-accent-violet" />
            </label>
            <button type="button" onClick={() => onChange(centeredCrop)} className="text-xs text-accent-violet hover:underline">Reset crop</button>
          </div>
        )}
      </div>
    </section>
  );
}
