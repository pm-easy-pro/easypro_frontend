/**
 * Free map tile sources (no API key, no billing).
 * - Streets: OpenStreetMap standard tiles
 * - Satellite: Esri World Imagery + Esri place labels on top
 */
export const STREET_TILES = {
  url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
  attribution:
    '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
  maxZoom: 19,
};

export const SATELLITE_TILES = {
  url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
  attribution: "Tiles &copy; Esri, Maxar, Earthstar Geographics",
  maxZoom: 19,
};

export const SATELLITE_LABELS = {
  url: "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}",
  attribution: "",
  maxZoom: 19,
};

export const UB_CENTER = { lat: 47.9184, lng: 106.9177 };
