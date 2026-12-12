/**
 * Formats an integer paise amount (1 INR = 100 paise) into a localized INR string.
 */
export function formatINRFromPaise(paise) {
  const safePaise = Number.isFinite(Number(paise)) ? Number(paise) : 0;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(safePaise / 100);
}

/**
 * Generates clean initials for vendor store avatars when no uploaded logo exists yet.
 */
export function getInitials(name = "") {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("") || "VS";
}
