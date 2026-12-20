/** Public detail URL of a listing: /properties/<slug>, where slug ends in a random public id. */
export function propertyPath(property: { id: number | string; slug?: string | null }) {
  return `/properties/${property.slug || property.id}`;
}
