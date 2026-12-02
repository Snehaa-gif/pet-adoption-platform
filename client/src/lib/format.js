// Display helpers shared by the pages

export function ageLabel(months) {
  if (months === undefined || months === null) return "";
  if (months < 12) return `${months} month${months === 1 ? "" : "s"}`;
  const years = Math.floor(months / 12);
  const rest = months % 12;
  return `${years} yr${years === 1 ? "" : "s"}${rest ? ` ${rest} mo` : ""}`;
}

export function ageGroup(months) {
  if (months < 12) return "Baby";
  if (months < 36) return "Young";
  if (months < 96) return "Adult";
  return "Senior";
}

export const SPECIES_EMOJI = { dog: "🐶", cat: "🐱", rabbit: "🐰", bird: "🐦", other: "🐾" };

export const capitalize = (text = "") => text.charAt(0).toUpperCase() + text.slice(1).replace(/_/g, " ");

export function formatDate(value, withTime = false) {
  if (!value) return "";
  return new Date(value).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "numeric", minute: "2-digit" } : {}),
  });
}

export function timeAgo(value) {
  const seconds = Math.round((Date.now() - new Date(value).getTime()) / 1000);
  if (seconds < 60) return "just now";
  const units = [["year", 31536000], ["month", 2592000], ["week", 604800], ["day", 86400], ["hour", 3600], ["minute", 60]];
  const [unit, size] = units.find(([, s]) => seconds >= s);
  const n = Math.floor(seconds / size);
  return `${n} ${unit}${n === 1 ? "" : "s"} ago`;
}

/** Value for <input type="datetime-local"> from a date */
export function toLocalInput(date) {
  const d = new Date(date);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

export const APPLICATION_STATUS = {
  submitted: { label: "Submitted", color: "bg-sky-100 text-sky-700" },
  under_review: { label: "Under review", color: "bg-indigo-100 text-indigo-700" },
  info_requested: { label: "Info requested", color: "bg-amber-100 text-amber-800" },
  meet_scheduled: { label: "Meet scheduled", color: "bg-violet-100 text-violet-700" },
  approved: { label: "Approved", color: "bg-emerald-100 text-emerald-700" },
  rejected: { label: "Not successful", color: "bg-rose-100 text-rose-700" },
  withdrawn: { label: "Withdrawn", color: "bg-stone-200 text-stone-600" },
};

export const PET_STATUS = {
  available: { label: "Available", color: "bg-emerald-100 text-emerald-700" },
  pending: { label: "Adoption pending", color: "bg-amber-100 text-amber-800" },
  adopted: { label: "Adopted", color: "bg-stone-200 text-stone-600" },
};

export const VISIT_STATUS = {
  requested: { label: "Requested", color: "bg-sky-100 text-sky-700" },
  confirmed: { label: "Confirmed", color: "bg-emerald-100 text-emerald-700" },
  declined: { label: "Declined", color: "bg-rose-100 text-rose-700" },
  cancelled: { label: "Cancelled", color: "bg-stone-200 text-stone-600" },
  completed: { label: "Completed", color: "bg-violet-100 text-violet-700" },
};

export const HEALTH = {
  good: { label: "Doing well", color: "bg-emerald-100 text-emerald-700" },
  needs_attention: { label: "Needs attention", color: "bg-amber-100 text-amber-800" },
  vet_visit: { label: "Vet visit", color: "bg-sky-100 text-sky-700" },
};

export const ROLE_LABEL = { adopter: "Adopter", shelter: "Shelter", foster: "Foster parent" };
