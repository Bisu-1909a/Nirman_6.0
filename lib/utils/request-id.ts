export function formatRequestId(id: string): string {
  if (id.startsWith("GH-")) return id;
  return `GH-${id.toUpperCase().slice(0, 6)}`;
}

export function generateRequestId(): string {
  const randomNum = Math.floor(1000 + Math.random() * 9000);
  return `GH-${randomNum}`;
}
