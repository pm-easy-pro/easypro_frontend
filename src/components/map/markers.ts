import L from "leaflet";

function pinSvg(fill: string) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="30" height="40" viewBox="0 0 30 40"><path d="M15 0C6.7 0 0 6.6 0 14.8 0 25.9 15 40 15 40s15-14.1 15-25.2C30 6.6 23.3 0 15 0z" fill="${fill}" stroke="#fff" stroke-width="2"/><circle cx="15" cy="14.5" r="5.5" fill="#fff"/></svg>`;
}

function makePin(fill: string) {
  return L.divIcon({
    html: pinSvg(fill),
    className: "easypro-map-pin",
    iconSize: [30, 40],
    iconAnchor: [15, 40],
    popupAnchor: [0, -36],
  });
}

/** Brand-blue pin for listings / picked location */
export const propertyPin = makePin("#183E95");
/** Orange pin for nearby amenities */
export const amenityPin = makePin("#F97316");
