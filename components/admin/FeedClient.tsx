"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ExternalLink, ImagePlus, Loader2, Plus, Edit2, Trash2, X } from "lucide-react";
import { FeedPhotoFraming } from "@/components/admin/FeedPhotoFraming";
import { FeedPhotoImage } from "@/components/FeedPhotoImage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { uploadImage, validateImageFile } from "@/lib/cloudinary-upload";
import { FEED_CATEGORIES, FEED_CONTENT_LIMIT, FEED_PHOTO_FOLDER, FEED_PHOTO_LIMIT, FEED_TITLE_LIMIT, type FeedCategory, type FeedEntryPhotos, type FeedPhotoCrop } from "@/lib/feed";

type FeedEntry = FeedEntryPhotos & {
  id: string;
  title?: string | null;
  content: string;
  category: FeedCategory;
  entry_date: string;
  link_url: string | null;
};

type DraftPhoto = {
  id: string;
  preview: string;
  crop: FeedPhotoCrop | null;
} & ({ url: string } | { file: File });

const emptyForm = { title: "", content: "", category: "win", entry_date: "", link_url: "" };

const categoryLabels: Record<FeedCategory, string> = {
  win: "Win 🏆",
  launch: "Launch 🚀",
  event: "Event 📅",
  contribution: "Contribution 💻",
  life: "Life",
  blogs: "Blogs",
};

const categoryColors: Record<FeedCategory, string> = {
  win: "bg-accent-gold/20 text-accent-gold",
  launch: "bg-accent-teal/20 text-accent-teal",
  event: "bg-accent-violet/20 text-accent-violet",
  contribution: "bg-text-primary/20 text-text-primary",
  life: "bg-pink-300/20 text-pink-300",
  blogs: "bg-sky-300/20 text-sky-300",
};

export default function FeedClient({ initialFeed }: { initialFeed: FeedEntry[] }) {
  const [feed, setFeed] = useState<FeedEntry[]>(initialFeed);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<FeedEntry | null>(null);
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const [formData, setFormData] = useState(emptyForm);
  const [photos, setPhotos] = useState<DraftPhoto[]>([]);
  const [framingPhotoId, setFramingPhotoId] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState("");
  const previewUrls = useRef(new Set<string>());
  const photoInput = useRef<HTMLInputElement>(null);
  const framingIndex = photos.findIndex((photo) => photo.id === framingPhotoId);
  const framingPhoto = photos[framingIndex];

  useEffect(() => {
    const urls = previewUrls.current;
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  const openModal = (entry?: FeedEntry) => {
    if (entry) {
      setEditingEntry(entry);
      setFormData({
        title: entry.title ?? "",
        content: entry.content,
        category: entry.category,
        entry_date: entry.entry_date,
        link_url: entry.link_url || ""
      });
    } else {
      setEditingEntry(null);
      setFormData(emptyForm);
    }
    setPhotos((entry?.photos ?? []).map((url, index) => ({
      id: `saved-${index}`,
      url,
      preview: url,
      crop: entry?.photo_crops?.[index] ?? null,
    })));
    setFramingPhotoId(null);
    setError(null);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    previewUrls.current.forEach((url) => URL.revokeObjectURL(url));
    previewUrls.current.clear();
    setPhotos([]);
    setIsModalOpen(false);
  };

  const addPhotos = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (files.length === 0) return;

    setError(null);
    try {
      if (photos.length + files.length > FEED_PHOTO_LIMIT) {
        throw new Error(`Choose up to ${FEED_PHOTO_LIMIT} photos per entry.`);
      }
      files.forEach(validateImageFile);
      const selected = files.map((file) => {
        const preview = URL.createObjectURL(file);
        previewUrls.current.add(preview);
        return { id: preview, file, preview, crop: null };
      });
      setPhotos((current) => [...current, ...selected]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add photos.");
    }
  };

  const movePhoto = (index: number, direction: -1 | 1) => {
    setPhotos((current) => {
      const reordered = [...current];
      const [photo] = reordered.splice(index, 1);
      reordered.splice(index + direction, 0, photo);
      return reordered;
    });
  };

  const removePhoto = (photo: DraftPhoto) => {
    if (previewUrls.current.delete(photo.preview)) URL.revokeObjectURL(photo.preview);
    setPhotos((current) => current.filter((item) => item !== photo));
  };

  const changeFraming = (id: string, crop: FeedPhotoCrop | null) => {
    if (loading) return;
    setPhotos((current) => current.map((photo) => photo.id === id ? { ...photo, crop } : photo));
  };

  const closeFraming = () => {
    setFramingPhotoId(null);
    requestAnimationFrame(() => document.getElementById(`feed-framing-button-${framingIndex}`)?.focus());
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    if (!formData.content.trim() || (photos.length > 0 && !formData.title.trim())) {
      setError("Enter a caption and add a title if your entry has photos.");
      return;
    }
    setLoading(true);
    setError(null);

    try {
      const photoUrls: string[] = [];
      const pendingUploads = photos.filter((photo) => "file" in photo).length;
      let completedUploads = 0;
      for (const photo of photos) {
        if ("url" in photo) {
          photoUrls.push(photo.url);
          continue;
        }
        setUploadProgress(`Uploading ${completedUploads + 1} of ${pendingUploads}…`);
        const url = await uploadImage(photo.file, FEED_PHOTO_FOLDER);
        completedUploads += 1;
        photoUrls.push(url);
        setPhotos((current) => current.map((item) => item === photo ? {
          id: photo.id,
          preview: photo.preview,
          crop: photo.crop,
          url,
        } : item));
      }

      setUploadProgress("");
      const payload = {
        ...formData,
        title: formData.title.trim() || null,
        content: formData.content.trim(),
        link_url: formData.link_url.trim() || null,
        photos: photoUrls,
        photo_crops: photos.some((photo) => photo.crop) ? photos.map((photo) => photo.crop) : [],
      };
      const url = editingEntry ? `/api/admin/feed/${editingEntry.id}` : "/api/admin/feed";
      const method = editingEntry ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save feed entry");

      setFeed((current) => [data, ...current.filter((entry) => entry.id !== data.id)]
        .sort((a, b) => b.entry_date.localeCompare(a.entry_date)));
      closeModal();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the entry.");
    } finally {
      setUploadProgress("");
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this feed entry? This action cannot be undone.")) return;
    
    try {
      const res = await fetch(`/api/admin/feed/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete feed entry");
      setFeed((current) => current.filter((entry) => entry.id !== id));
    } catch (err) {
      alert(err instanceof Error ? err.message : "Could not delete the entry.");
    }
  };

  return (
    <div className="p-4 sm:p-8 max-w-6xl mx-auto">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Battle Log</h1>
          <p className="text-text-primary/70 mt-1">Manage timeline updates and events</p>
        </div>
        <Button onClick={() => openModal()} className="bg-accent-violet text-bg-base hover:bg-accent-violet/90">
          <Plus className="mr-2 h-4 w-4" /> New Entry
        </Button>
      </div>

      <div className="rounded-xl border border-border-pixel bg-bg-base overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-border-pixel/30 border-b border-border-pixel text-text-primary/70">
            <tr>
              <th className="px-6 py-4 font-semibold">Date</th>
              <th className="px-6 py-4 font-semibold">Category</th>
              <th className="px-6 py-4 font-semibold">Entry</th>
              <th className="px-6 py-4 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-pixel">
            {feed.map(entry => (
              <tr key={entry.id} className="hover:bg-border-pixel/10 transition-colors">
                <td className="px-6 py-4 whitespace-nowrap text-text-primary/60">{entry.entry_date}</td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`px-2 py-1 rounded text-xs font-medium uppercase ${categoryColors[entry.category]}`}>
                    {entry.category}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3 min-w-40 max-w-lg">
                    {entry.photos?.[0] && (
                      <div className="relative aspect-[4/3] w-12 shrink-0 overflow-hidden rounded bg-black">
                        <FeedPhotoImage src={entry.photos[0]} crop={entry.photo_crops?.[0]} alt="" sizes="48px" />
                      </div>
                    )}
                    <div className="min-w-0">
                      {entry.title && <div className="font-semibold break-words">{entry.title}</div>}
                      <div className="line-clamp-2 break-words">{entry.content}</div>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4 text-right whitespace-nowrap">
                  {entry.link_url && (
                    <a href={entry.link_url} target="_blank" rel="noreferrer" aria-label="Open entry link" className="inline-block p-2 text-text-primary/60 hover:text-accent-violet">
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  )}
                  <Button onClick={() => openModal(entry)} aria-label="Edit entry" className="h-8 px-2 bg-transparent text-text-primary hover:bg-border-pixel/50">
                    <Edit2 className="h-4 w-4" />
                  </Button>
                  <Button onClick={() => handleDelete(entry.id)} aria-label="Delete entry" className="h-8 px-2 text-accent-red bg-transparent hover:bg-accent-red/10">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </td>
              </tr>
            ))}
            {feed.length === 0 && (
              <tr>
                <td colSpan={4} className="px-6 py-8 text-center text-text-primary/50">No feed entries found.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-bg-base/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div role="dialog" aria-modal="true" aria-labelledby="feed-editor-title" className="bg-bg-base border border-border-pixel rounded-xl w-full max-w-xl shadow-2xl max-h-[calc(100dvh-2rem)] flex flex-col overflow-hidden">
            <div className="flex shrink-0 justify-between items-center p-6 border-b border-border-pixel">
              <h2 id="feed-editor-title" className="text-xl font-bold">{editingEntry ? "Edit Entry" : "New Entry"}</h2>
              <button type="button" onClick={closeModal} disabled={loading} aria-label="Close editor" className="text-text-primary/50 hover:text-text-primary disabled:opacity-40"><X size={20} /></button>
            </div>
            
            <form onSubmit={handleSubmit} className="flex flex-col min-h-0">
              <div className="relative min-h-0 flex-auto overflow-y-auto overscroll-contain">
                <fieldset disabled={loading} className="min-w-0 p-6 space-y-4">
                  <div className="space-y-2">
                    <label htmlFor="feed-title" className="text-sm font-medium">Title{photos.length === 0 && " (optional)"}</label>
                    <Input id="feed-title" required={photos.length > 0} maxLength={FEED_TITLE_LIMIT} value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} />
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="feed-caption" className="text-sm font-medium">Caption</label>
                    <textarea
                      id="feed-caption"
                      required
                      maxLength={FEED_CONTENT_LIMIT}
                      className="flex min-h-[100px] w-full rounded-md border border-border-pixel bg-bg-base px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-violet disabled:cursor-not-allowed disabled:opacity-50 text-text-primary"
                      value={formData.content}
                      onChange={e => setFormData({...formData, content: e.target.value})}
                    />
                    <div className="text-xs text-text-primary/50 text-right">{formData.content.length}/{FEED_CONTENT_LIMIT}</div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label htmlFor="feed-category" className="text-sm font-medium">Category</label>
                      <select id="feed-category"
                        className="flex h-10 w-full rounded-md border border-border-pixel bg-bg-base px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-violet text-text-primary"
                        value={formData.category}
                        onChange={e => setFormData({...formData, category: e.target.value})}
                      >
                        {FEED_CATEGORIES.map((category) => (
                          <option key={category} value={category}>{categoryLabels[category]}</option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-2">
                      <label htmlFor="feed-date" className="text-sm font-medium">Entry Date</label>
                      <Input id="feed-date" required type="date" value={formData.entry_date} onChange={e => setFormData({...formData, entry_date: e.target.value})} />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="feed-link" className="text-sm font-medium">Link URL (optional)</label>
                    <Input id="feed-link" type="url" value={formData.link_url} onChange={e => setFormData({...formData, link_url: e.target.value})} />
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium">Photos <span className="text-text-muted">({photos.length}/{FEED_PHOTO_LIMIT})</span></span>
                      <Button type="button" className="h-8 border border-border-pixel bg-transparent px-2.5 text-text-primary hover:bg-border-pixel/30" disabled={photos.length >= FEED_PHOTO_LIMIT} onClick={() => photoInput.current?.click()}>
                        <ImagePlus className="mr-2 size-4" /> Add photos
                      </Button>
                      <input ref={photoInput} id="feed-photos" type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={addPhotos} />
                    </div>
                    <p className="text-xs text-text-muted">JPEG, PNG or WebP, up to 5 MB each. The first photo is the cover.</p>
                    {framingPhoto ? (
                      <FeedPhotoFraming
                        key={framingPhoto.id}
                        src={framingPhoto.preview}
                        number={framingIndex + 1}
                        crop={framingPhoto.crop}
                        onChange={(crop) => changeFraming(framingPhoto.id, crop)}
                        onDone={closeFraming}
                      />
                    ) : photos.length > 0 && (
                      <ol className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {photos.map((photo, index) => (
                          <li key={photo.id} className="min-w-0 overflow-hidden rounded border border-border-pixel">
                            <div className="relative aspect-[4/3] overflow-hidden bg-black">
                              <FeedPhotoImage src={photo.preview} crop={photo.crop} alt={`Preview of photo ${index + 1}`} sizes="160px" />
                              {index === 0 && <span className="absolute left-1 top-1 rounded bg-bg-base px-1.5 py-0.5 text-xs text-text-primary">Cover</span>}
                            </div>
                            <button
                              type="button"
                              id={`feed-framing-button-${index}`}
                              aria-label={`Edit framing for photo ${index + 1} (${photo.crop ? "cropped" : "full photo"})`}
                              onClick={() => setFramingPhotoId(photo.id)}
                              className="w-full border-b border-border-pixel px-1 py-1.5 text-xs text-text-primary hover:bg-border-pixel/30 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent-violet"
                            >
                              {photo.crop ? "Edit crop" : "Edit framing"}
                            </button>
                            <div className="flex items-center justify-between gap-1 p-1">
                              <button type="button" aria-label={`Move photo ${index + 1} earlier`} onClick={() => movePhoto(index, -1)} disabled={index === 0} className="p-1.5 text-text-muted hover:text-text-primary disabled:opacity-30"><ArrowLeft size={14} /></button>
                              <button type="button" aria-label={`Move photo ${index + 1} later`} onClick={() => movePhoto(index, 1)} disabled={index === photos.length - 1} className="p-1.5 text-text-muted hover:text-text-primary disabled:opacity-30"><ArrowRight size={14} /></button>
                              <button type="button" aria-label={`Remove photo ${index + 1}`} onClick={() => removePhoto(photo)} className="p-1.5 text-accent-red"><Trash2 size={14} /></button>
                            </div>
                          </li>
                        ))}
                      </ol>
                    )}
                  </div>
                </fieldset>
              </div>

              <div className="relative z-10 shrink-0 border-t border-border-pixel bg-bg-base px-6 py-4">
                {error && <p role="alert" className="mb-3 text-sm text-accent-red">{error}</p>}
                <div className="flex justify-end gap-3">
                  <Button type="button" onClick={closeModal} disabled={loading} className="border border-border-pixel bg-transparent text-text-primary hover:bg-border-pixel/30">Cancel</Button>
                  <Button type="submit" disabled={loading} className="bg-accent-violet text-bg-base hover:bg-accent-violet/90">
                    {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    <span aria-live="polite">{uploadProgress || (loading ? "Saving…" : editingEntry ? "Save Changes" : "Add Entry")}</span>
                  </Button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
