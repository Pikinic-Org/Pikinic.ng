import { after } from "next/server";
import { subscribeCampaignsContact } from "@/lib/zoho-crm";
import { seminarRepository } from "@/server/modules/seminar/seminar.repository";
import type { ListSeminarQuery, RegisterSeminarInput } from "@/server/modules/seminar/seminar.schema";

/**
 * Adds the person to the seminar email list, which sends their confirmation.
 * Best-effort: the Zoho helper logs a failure instead of throwing.
 *
 * Registrations are deliberately not sent to a CRM. Admissions adds the serious
 * ones to crm.pikinic.ng by hand, from the Seminar tab in the dashboard.
 */
export async function addToEmailList(input: RegisterSeminarInput) {
  const listKey = process.env.ZOHO_CAMPAIGNS_LIST_KEY_SEMINAR;
  if (!listKey) return;

  await subscribeCampaignsContact({
    listKey,
    name: input.name,
    email: input.email,
    source: `Monthly Seminar ${input.edition} (${input.source})`,
  });
}

/**
 * Saves the registration, then updates the email list once the response has been
 * sent. The database write is the one step that must succeed.
 */
export async function registerForSeminar(input: RegisterSeminarInput) {
  await seminarRepository.create(input);
  after(() => addToEmailList(input));
}

export const listRegistrations = (query: ListSeminarQuery) => seminarRepository.list(query);

export const deleteRegistration = (id: string) => seminarRepository.deleteById(id);
