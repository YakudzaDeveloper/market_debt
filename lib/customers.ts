import { bad } from "./api";
import { normPhone } from "./phone";
import { parseNum } from "./money";

export function customerFields(b: any) {
  const name = String(b.name || "").trim().slice(0, 80);
  if (name.length < 2) bad("bad_name");
  const trust = ["green", "yellow", "red"].includes(b.trust_manual) ? b.trust_manual : null;
  return {
    name,
    phone: normPhone(b.phone),
    village: String(b.village || "").trim().slice(0, 80) || null,
    landmark: String(b.landmark || "").trim().slice(0, 120) || null,
    note: String(b.note || "").trim().slice(0, 500) || null,
    photo_id: Number(b.photo_id) || null,
    credit_limit: parseNum(b.credit_limit) || null,
    lang: ["kaa", "uz", "ru", "en"].includes(b.lang) ? b.lang : "kaa",
    trust,
  };
}

