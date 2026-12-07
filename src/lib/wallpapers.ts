export interface PhotoWallpaper {
  id: string;
  name: string;
  credit: string;
}

const base = import.meta.env.BASE_URL;

export const PHOTO_WALLPAPERS: PhotoWallpaper[] = [
  { id: 'milkyway', name: 'Milky Way', credit: 'Unsplash · Benjamin Voros' },
  { id: 'blue-ridge', name: 'Blue Ridge', credit: 'Unsplash · Daniel Leone' },
  { id: 'moon', name: 'Moon', credit: 'WallpaperFlare' },
  { id: 'night-sky', name: 'Night Sky', credit: 'Unsplash · Rafael Peier' },
  { id: 'orbit', name: 'Orbit', credit: 'WallpaperFlare' },
  { id: 'eclipse', name: 'Eclipse', credit: 'WallpaperFlare' },
  { id: 'horizon', name: 'Horizon', credit: 'WallpaperFlare' },
  { id: 'blue-hour', name: 'Blue Hour', credit: 'WallpaperFlare' },
  { id: 'moonlake', name: 'Moonlake', credit: 'WallpaperFlare' },
  { id: 'lavender', name: 'Lavender', credit: 'WallpaperFlare' },
  { id: 'pines', name: 'Pines', credit: 'WallpaperFlare' },
  { id: 'reflection', name: 'Reflection', credit: 'WallpaperFlare' },
];

export function photoUrl(id: string): string {
  return `${base}wallpapers/${id}.jpg`;
}

export function photoThumb(id: string): string {
  return `${base}wallpapers/thumbs/${id}.jpg`;
}

export function photoById(id: string | null | undefined): PhotoWallpaper | undefined {
  return PHOTO_WALLPAPERS.find((p) => p.id === id);
}
