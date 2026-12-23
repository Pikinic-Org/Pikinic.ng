"use client";

import { useEffect, useMemo, useState } from "react";
import { AdminTable, type AdminTableColumn } from "@/components/admin/admin-table";
import { ConfirmDeleteButton } from "@/components/admin/confirm-delete-button";
import { StatTile, StatTileGrid } from "@/components/admin/stat-tile";
import {
  deleteSeminarRegistration,
  listSeminarRegistrations,
  seminarCsvUrl,
  type SeminarRegistrationRow,
} from "@/lib/admin/api/seminar-registrations";
import { formatAdminDateTime } from "@/lib/admin/utils/format";
import { NOT_ASKED, SEMINAR_REGISTRATION_TARGET, WANTS_CONSULTATION, seminarConsultations } from "@/lib/seminar-options";

const selectClass = "h-9 rounded-[2px] border border-border-primary bg-transparent px-3 text-sm";

// "2027-01" reads as "January 2027".
const editionLabel = (edition: string) =>
  new Date(`${edition}-01T00:00:00Z`).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });

// The short form skips some questions; leave those out rather than repeat "Not asked".
const answered = (...values: string[]) => values.filter((value) => value && value !== NOT_ASKED).join(" · ");

const columns: AdminTableColumn<SeminarRegistrationRow>[] = [
  {
    key: "person",
    header: "Person",
    cell: (r) => (
      <div>
        <div className="font-semibold text-text-primary">{r.name}</div>
        <div className="text-xs text-text-tertiary">{r.email}</div>
        <a
          href={`https://wa.me/${r.whatsapp.replace(/\D/g, "")}`}
          target="_blank"
          rel="noreferrer noopener"
          className="text-xs text-green-700 underline underline-offset-2"
        >
          {r.whatsapp}
        </a>
      </div>
    ),
  },
  {
    key: "role",
    header: "Role",
    cell: (r) => (
      <div>
        {r.role}
        {r.childName && <div className="text-xs text-text-tertiary">Child: {r.childName}</div>}
        {r.city && <div className="text-xs text-text-tertiary">{r.city}</div>}
      </div>
    ),
  },
  {
    key: "plans",
    header: "Study plans",
    cell: (r) => (
      <div>
        {r.countries.join(", ") || answered(r.level, r.intake, r.stage) ? r.countries.join(", ") : NOT_ASKED}
        <div className="text-xs text-text-tertiary">
          {answered(r.level, r.intake)}
        </div>
        <div className="text-xs text-text-tertiary">{answered(r.stage)}</div>
      </div>
    ),
  },
  {
    key: "interest",
    header: "Interest and question",
    cell: (r) => (
      <div className="max-w-xs">
        {r.interest}
        {r.question && <div className="whitespace-pre-line text-xs text-text-tertiary">{r.question}</div>}
      </div>
    ),
  },
  {
    key: "consultation",
    header: "Consultation",
    cell: (r) => (
      <span className={r.consultation === WANTS_CONSULTATION ? "font-semibold text-green-700" : "text-text-tertiary"}>
        {r.consultation}
      </span>
    ),
  },
  {
    key: "channel",
    header: "Heard from",
    cell: (r) => (
      <div>
        {answered(r.channel)}
        <div className="text-xs text-text-tertiary">Link: {r.source}</div>
      </div>
    ),
  },
  { key: "registered", header: "Registered", cell: (r) => formatAdminDateTime(r.createdAt) },
];

export default function SeminarRegistrationsPage() {
  const [registrations, setRegistrations] = useState<SeminarRegistrationRow[] | null>(null);
  const [error, setError] = useState("");
  // Empty until chosen, which means the newest edition.
  const [chosenEdition, setChosenEdition] = useState("");
  const [consultation, setConsultation] = useState("");

  useEffect(() => {
    listSeminarRegistrations()
      .then(setRegistrations)
      .catch(() => setError("Could not load seminar registrations."));
  }, []);

  const editions = useMemo(
    () => [...new Set((registrations ?? []).map((r) => r.edition))].sort().reverse(),
    [registrations]
  );
  const edition = editions.includes(chosenEdition) ? chosenEdition : (editions[0] ?? "");

  const inEdition = useMemo(
    () => (registrations ?? []).filter((r) => r.edition === edition),
    [registrations, edition]
  );
  const rows = consultation ? inEdition.filter((r) => r.consultation === consultation) : inEdition;

  const handleDelete = async (id: string) => {
    setError("");
    try {
      await deleteSeminarRegistration(id);
      setRegistrations((current) => (current ? current.filter((r) => r.id !== id) : current));
    } catch {
      setError("Could not delete that registration.");
    }
  };

  const stat = (value: string | number) => (registrations ? String(value) : "…");

  return (
    <div>
      <p className="mb-6 max-w-2xl text-sm text-text-secondary">
        People who registered for the monthly seminar at webinar.pikinic.ng. A parent registering two children appears
        twice. To see who admissions should call, set Consultation to &ldquo;{WANTS_CONSULTATION}&rdquo;.
      </p>

      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}

      <StatTileGrid>
        <StatTile label="Registrations" value={stat(`${inEdition.length} / ${SEMINAR_REGISTRATION_TARGET}`)} accent />
        <StatTile label="Different people" value={stat(new Set(inEdition.map((r) => r.email)).size)} />
        <StatTile
          label="Want a consultation"
          value={stat(inEdition.filter((r) => r.consultation === WANTS_CONSULTATION).length)}
        />
        <StatTile label="Asked a question" value={stat(inEdition.filter((r) => r.question).length)} />
      </StatTileGrid>

      <div className="mb-4 mt-8 flex flex-wrap items-center gap-3">
        <label htmlFor="edition" className="text-sm text-text-secondary">
          Edition
        </label>
        <select
          id="edition"
          value={edition}
          onChange={(e) => setChosenEdition(e.target.value)}
          className={selectClass}
        >
          {editions.length === 0 && <option value="">None yet</option>}
          {editions.map((value) => (
            <option key={value} value={value}>
              {editionLabel(value)}
            </option>
          ))}
        </select>

        <label htmlFor="consultation" className="text-sm text-text-secondary">
          Consultation
        </label>
        <select
          id="consultation"
          value={consultation}
          onChange={(e) => setConsultation(e.target.value)}
          className={selectClass}
        >
          <option value="">All answers</option>
          {seminarConsultations.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </select>

        {/* Plain anchor: the CSV comes straight from the API with the session cookie. */}
        <a
          href={seminarCsvUrl({ edition, consultation })}
          className="ml-auto rounded-[2px] border border-border-primary px-4 py-2 text-xs font-semibold uppercase tracking-widest text-text-secondary transition-colors hover:bg-neutral-900/[0.04]"
        >
          Export this list as CSV
        </a>
      </div>

      {registrations === null && !error ? (
        <div className="rounded-[2px] border border-border-primary p-12 text-center text-sm text-text-tertiary">
          Loading…
        </div>
      ) : (
        <AdminTable
          columns={[
            ...columns,
            {
              key: "actions",
              header: "",
              cell: (r) => (
                <ConfirmDeleteButton confirmLabel="Delete registration?" onConfirm={() => handleDelete(r.id)} />
              ),
            },
          ]}
          rows={rows}
          rowKey={(r) => r.id}
          emptyMessage="No registrations to show yet."
        />
      )}
    </div>
  );
}
