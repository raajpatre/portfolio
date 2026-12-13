export const FEED_CATEGORIES = ["win", "launch", "event", "contribution", "life", "blogs"] as const;
export type FeedCategory = (typeof FEED_CATEGORIES)[number];

export const FEED_PHOTO_FOLDER = "raaj-portfolio/battle-log";
export const FEED_PHOTO_LIMIT = 6;
export const FEED_TITLE_LIMIT = 120;
export const FEED_CONTENT_LIMIT = 1000;

export function getFeedSchemaError(error: { code: string; message: string } | null) {
  if (
    error &&
    (error.code === "PGRST204" || error.code === "42703") &&
    /['"](?:title|photos)['"]/.test(error.message)
  ) {
    return "The database is missing Battle Log photo support. Apply supabase/migrations/battle_log_photos.sql in Supabase, then try saving again.";
  }

  return null;
}

const fullDate = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

export function formatFeedDate(date: string) {
  return fullDate.format(new Date(`${date}T00:00:00Z`));
}
