export type MediaUsageView = { type: string; id: string; title: string; detail?: string };

export type MediaView = {
  id: string;
  originalName: string;
  url: string;
  mimeType: string;
  size: number;
  width: number | null;
  height: number | null;
  alt: string | null;
  title: string | null;
  createdAt: string;
  usages: MediaUsageView[];
};

export type UploadedAsset = {
  id: string;
  originalName: string;
  mimeType: string;
  size: number;
  width: number | null;
  height: number | null;
  alt: string | null;
  title: string | null;
  url: string;
  deduped?: boolean;
};

type AssetLike = {
  id: string;
  originalName: string;
  mimeType: string;
  size: number;
  width: number | null;
  height: number | null;
  alt: string | null;
  title: string | null;
  createdAt: Date | string;
};

export function mediaToBase(asset: AssetLike): Omit<MediaView, "usages"> {
  return {
    id: asset.id,
    originalName: asset.originalName,
    url: `/api/media/${asset.id}/file`,
    mimeType: asset.mimeType,
    size: asset.size,
    width: asset.width,
    height: asset.height,
    alt: asset.alt,
    title: asset.title,
    createdAt: typeof asset.createdAt === "string" ? asset.createdAt : asset.createdAt.toISOString(),
  };
}

export function isImageMime(mime: string | null | undefined): boolean {
  return Boolean(mime && mime.startsWith("image/"));
}
