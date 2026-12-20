import Image, { type ImageProps } from "next/image";
import type { FeedPhotoCrop } from "@/lib/feed";

type Props = Omit<ImageProps, "fill" | "width" | "height" | "style" | "className"> & {
  crop?: FeedPhotoCrop | null;
};

export function FeedPhotoImage({ crop, alt, ...props }: Props) {
  const position = crop ? `${crop.x}% ${crop.y}%` : undefined;

  return (
    <Image
      {...props}
      alt={alt}
      fill
      draggable={false}
      className={crop ? "object-cover" : "object-contain"}
      style={crop ? { objectPosition: position, transform: `scale(${crop.zoom})`, transformOrigin: position } : undefined}
    />
  );
}
