import { z } from "zod";
import { FEED_CATEGORIES, FEED_CONTENT_LIMIT, FEED_PHOTO_FOLDER, FEED_PHOTO_LIMIT, FEED_PHOTO_MAX_ZOOM, FEED_TITLE_LIMIT, type FeedEntryPhotos } from "@/lib/feed";

const photoUrl = z.string().url().refine((value) => {
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  if (!cloudName || !URL.canParse(value)) return false;
  const url = new URL(value);
  const uploadPath = `/${cloudName}/image/upload/`;
  if (url.origin !== "https://res.cloudinary.com" || !url.pathname.startsWith(uploadPath)) return false;
  const assetPath = url.pathname.slice(uploadPath.length).replace(/^v\d+\//, "");
  return assetPath.startsWith(`${FEED_PHOTO_FOLDER}/`) && assetPath.length > FEED_PHOTO_FOLDER.length + 1;
}, "Choose photos uploaded through the Battle Log editor.");

const crop = z.object({
  x: z.number().int().min(0).max(100),
  y: z.number().int().min(0).max(100),
  zoom: z.number().min(1).max(FEED_PHOTO_MAX_ZOOM),
});

const feedFields = z.object({
  title: z.string().trim().min(1).max(FEED_TITLE_LIMIT).nullable().optional(),
  content: z.string().trim().min(1).max(FEED_CONTENT_LIMIT),
  category: z.enum(FEED_CATEGORIES),
  entry_date: z.string().date(),
  link_url: z.string().url().optional().nullable(),
  photos: z.array(photoUrl).max(FEED_PHOTO_LIMIT).optional(),
  photo_crops: z.array(crop.nullable()).max(FEED_PHOTO_LIMIT).optional(),
});

const photoTitleMessage = "Add a title for an entry with photos.";
const photoCropError = { path: ["photo_crops"], message: "Provide framing settings in the same order as the photos." };

function cropsMatchPhotos({ photos, photo_crops }: FeedEntryPhotos) {
  return !photo_crops?.length || photo_crops.length === photos?.length;
}

export const feedSchema = feedFields
  .refine(({ photos, title }) => !photos?.length || !!title, { path: ["title"], message: photoTitleMessage })
  .refine(cropsMatchPhotos, photoCropError);

export const feedUpdateSchema = feedFields.partial()
  .refine(({ photos, title }) => !photos?.length || title !== null, { path: ["title"], message: photoTitleMessage })
  .refine(cropsMatchPhotos, photoCropError);
