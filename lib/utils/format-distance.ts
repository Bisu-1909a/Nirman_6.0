export function formatDistance(km: number): string {
  if (km < 1) {
    return `${Math.round(km * 1000)} m`;
  }
  return `${km.toFixed(1)} km`;
}

export function formatEta(minutes: number): string {
  if (minutes <= 1) {
    return "< 1 min away";
  }
  return `~${Math.round(minutes)} mins away`;
}
