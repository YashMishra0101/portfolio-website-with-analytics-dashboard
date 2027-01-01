export const MEDIA_COLLECTION = "portfolio_media";
export const MEDIA_ID = /^[a-f0-9]{32}$/;

export function imagePath(id) {
  return `/api/portfolio-image?id=${id}`;
}

export function managedImageId(value) {
  return typeof value === "string"
    ? /^\/api\/portfolio-image\?id=([a-f0-9]{32})$/.exec(value.trim())?.[1]
    : undefined;
}

export function managedImagePath(value) {
  const id = managedImageId(value);
  return id ? imagePath(id) : "";
}

export function referencedImageIds(content) {
  const projects = Array.isArray(content?.projects) ? content.projects : [];
  return [...new Set([content?.profilePhotoUrl, ...projects.map((project) => project?.imageUrl)]
    .map(managedImageId).filter(Boolean))];
}
