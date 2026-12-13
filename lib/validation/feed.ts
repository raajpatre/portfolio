import { z } from "zod";
import { FEED_CATEGORIES, FEED_CONTENT_LIMIT, FEED_PHOTO_FOLDER, FEED_PHOTO_LIMIT, FEED_TITLE_LIMIT } from "@/lib/feed";

const photoUrl = z.string().url().refine((value) => {
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  if (!cloudName || !URL.canParse(value)) return false;
  const url = new URL(value);
  const uploadPath = `/${cloudName}/image/upload/`;
  if (url.origin !== "https://res.cloudinary.com" || !url.pathname.startsWith(uploadPath)) return false;
  const assetPath = url.pathname.slice(uploadPath.length).replace(/^v\d+\//, "");
  return assetPath.startsWith(`${FEED_PHOTO_FOLDER}/`) && assetPath.length > FEED_PHOTO_FOLDER.length + 1;
}, "Choose photos uploaded through the Battle Log editor.");

const feedFields = z.object({
  title: z.string().trim().min(1).max(FEED_TITLE_LIMIT).nullable().optional(),
  content: z.string().trim().min(1).max(FEED_CONTENT_LIMIT),
  category: z.enum(FEED_CATEGORIES),
  entry_date: z.string().date(),
  link_url: z.string().url().optional().nullable(),
  photos: z.array(photoUrl).max(FEED_PHOTO_LIMIT).optional(),
});

const photoTitleMessage = "Add a title for an entry with photos.";

export const feedSchema = feedFields.refine(
  ({ photos, title }) => !photos?.length || !!title,
  { path: ["title"], message: photoTitleMessage },
);

export const feedUpdateSchema = feedFields.partial().refine(
  ({ photos, title }) => !photos?.length || title !== null,
  { path: ["title"], message: photoTitleMessage },
);
