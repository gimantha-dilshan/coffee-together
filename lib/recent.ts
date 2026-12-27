const short = (name: string, max: number) => {
  const letters = [...name];
  return letters.length > max ? `${letters.slice(0, max - 1).join("").trimEnd()}…` : name;
};

/** "Sam", "Sam and Noor" or "Sam and 3 others", from the names a room was saved under. */
export function whoWith(label: unknown): string {
  const names = typeof label === "string" ? label.split(",").map((n) => n.replace(/\s+/g, " ").trim()).filter(Boolean) : [];
  if (!names.length) return "";
  if (names.length === 1) return short(names[0], 18);
  if (names.length === 2) return `${short(names[0], 11)} and ${short(names[1], 11)}`;
  return `${short(names[0], 11)} and ${names.length - 1} others`;
}
