import { apiFetch } from "@/lib/admin/api/client";

export type SeminarRegistrationRow = {
  id: string;
  edition: string;
  name: string;
  email: string;
  whatsapp: string;
  role: string;
  childName: string | null;
  city: string | null;
  countries: string[];
  intake: string;
  level: string;
  stage: string;
  interest: string;
  question: string | null;
  consultation: string;
  channel: string;
  source: string;
  createdAt: string;
};

const BASE = "/api/admin/seminar-registrations";

export const listSeminarRegistrations = () => apiFetch<SeminarRegistrationRow[]>(BASE);

export const seminarCsvUrl = (filters: { edition?: string; consultation?: string }) => {
  const params = new URLSearchParams({ format: "csv" });
  if (filters.edition) params.set("edition", filters.edition);
  if (filters.consultation) params.set("consultation", filters.consultation);
  return `${BASE}?${params}`;
};

export const deleteSeminarRegistration = (id: string) =>
  apiFetch<{ ok: true }>(`${BASE}/${encodeURIComponent(id)}`, { method: "DELETE" });
