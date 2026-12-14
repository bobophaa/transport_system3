import type { ApiLocation, ApiRoute } from "@/types/api";

export function buildLocationMap(locations: ApiLocation[]): Record<number, ApiLocation> {
  const map: Record<number, ApiLocation> = {};
  for (const loc of locations) {
    map[loc.location_id] = loc;
  }
  return map;
}

const KHMER_DIGITS = ["០", "១", "២", "៣", "៤", "៥", "៦", "៧", "៨", "៩"];

export function toKhmerDigits(value: number | string): string {
  return String(value).replace(/\d/g, (d) => KHMER_DIGITS[Number(d)] ?? d);
}

const STANDARD_PROVINCE_KM: Record<string, string> = {
  "phnom penh": "ភ្នំពេញ",
  "siem reap": "សៀមរាប",
  "battambang": "បាត់ដំបង",
  "kampong cham": "កំពង់ចាម",
  "kampong chhnang": "កំពង់ឆ្នាំង",
  "kampong speu": "កំពង់ស្ពឺ",
  "kampong thom": "កំពង់ធំ",
  "kampot": "កំពត",
  "kep": "កែប",
  "koh kong": "កោះកុង",
  "kratie": "ក្រចេះ",
  "mondulkiri": "មណ្ឌលគិរី",
  "oddar meanchey": "ឧត្តរមានជ័យ",
  "pailin": "ប៉ៃលិន",
  "preah sihanouk": "ព្រះសីហនុ",
  "sihanoukville": "ព្រះសីហនុ",
  "preah vihear": "ព្រះវិហារ",
  "prey veng": "ព្រៃវែង",
  "pursat": "ពោធិ៍សាត់",
  "ratanakiri": "រតនគិរី",
  "stung treng": "ស្ទឹងត្រែង",
  "svay rieng": "ស្វាយរៀង",
  "takeo": "តាកែវ",
  "tboung khmum": "ត្បូងឃ្មុំ",
  "banteay meanchey": "បន្ទាយមានជ័យ",
  "kandal": "កណ្តាល",
};

export function formatLocationName(loc?: ApiLocation): string {
  if (!loc) return "—";
  if (loc.name_km?.trim()) return loc.name_km.trim();
  const normalized = loc.name?.trim().toLowerCase();
  if (normalized && STANDARD_PROVINCE_KM[normalized]) {
    return STANDARD_PROVINCE_KM[normalized];
  }
  return loc.name || `#${loc.location_id}`;
}

export function formatRouteLabel(route: ApiRoute | undefined, locMap: Record<number, ApiLocation>): string {
  if (!route) return "—";
  const from = formatLocationName(locMap[route.origin_id]);
  const to = formatLocationName(locMap[route.destination_id]);
  return `${from} → ${to}`;
}

export function formatDateTime(iso?: string): { date: string; time: string } {
  if (!iso) return { date: "—", time: "" };
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return { date: iso, time: "" };
  return {
    date: d.toLocaleDateString("km-KH", { year: "numeric", month: "short", day: "numeric" }),
    time: d.toLocaleTimeString("km-KH", { hour: "2-digit", minute: "2-digit" }),
  };
}

export function getInitials(firstName?: string, lastName?: string, fallback = "U"): string {
  const a = (firstName || "").trim()[0] ?? "";
  const b = (lastName || "").trim()[0] ?? "";
  return (a + b).toUpperCase() || fallback;
}
