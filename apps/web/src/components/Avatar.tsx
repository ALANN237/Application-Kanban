type AvatarProps = {
  name: string;
  url?: string | null;
  size?: "sm" | "md" | "lg";
};

const COLORS = ["#4f46e5", "#0891b2", "#16a34a", "#d97706", "#db2777", "#7c3aed", "#0f766e"];

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function colorFor(name: string): string {
  let hash = 0;
  for (let index = 0; index < name.length; index += 1) {
    hash = (hash * 31 + name.charCodeAt(index)) % COLORS.length;
  }
  return COLORS[hash];
}

export function Avatar({ name, url, size = "md" }: AvatarProps) {
  const className = `avatar avatar-${size}`;
  if (url) {
    return (
      <img className={className} src={url} alt={name} title={name} loading="lazy" />
    );
  }
  return (
    <span className={className} style={{ backgroundColor: colorFor(name) }} title={name} aria-label={name}>
      {initials(name)}
    </span>
  );
}
