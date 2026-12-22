import { after } from "next/server";
import { createCrmLead, subscribeCampaignsContact } from "@/lib/zoho-crm";
import { seminarRepository } from "@/server/modules/seminar/seminar.repository";
import type { ListSeminarQuery, RegisterSeminarInput } from "@/server/modules/seminar/seminar.schema";

const LEAD_SOURCE = "Monthly Seminar";

function describe(input: RegisterSeminarInput) {
  return [
    `Registered for the monthly seminar (edition ${input.edition}).`,
    `Free consultation: ${input.consultation}`,
    `Role: ${input.role}`,
    input.childName && `Child's name: ${input.childName}`,
    input.city && `City: ${input.city}`,
    `Countries: ${input.countries.join(", ")}`,
    `Intake: ${input.intake}`,
    `Level: ${input.level}`,
    `Stage: ${input.stage}`,
    `Most interested in: ${input.interest}`,
    input.question && `Question: ${input.question}`,
    `Heard about us from: ${input.channel} (link: ${input.source})`,
  ]
    .filter(Boolean)
    .join("\n");
}

/** Best-effort: the Zoho helpers log failures instead of throwing. */
export async function pushToZoho(registrationId: string, input: RegisterSeminarInput) {
  const zohoLeadId = await createCrmLead({
    name: input.name,
    email: input.email,
    phone: input.whatsapp,
    leadSource: LEAD_SOURCE,
    description: describe(input),
  });
  if (zohoLeadId) {
    // A failure here must not stop the confirmation email below.
    await seminarRepository
      .setZohoLeadId(registrationId, zohoLeadId)
      .catch((error) => console.error("Could not save the Zoho lead id:", error));
  }

  const listKey = process.env.ZOHO_CAMPAIGNS_LIST_KEY_SEMINAR;
  if (listKey) {
    await subscribeCampaignsContact({
      listKey,
      name: input.name,
      email: input.email,
      source: `${LEAD_SOURCE} ${input.edition} (${input.source})`,
    });
  }
}

/**
 * Saves the registration, then tells Zoho once the response has been sent. The
 * database write is the one step that must succeed.
 */
export async function registerForSeminar(input: RegisterSeminarInput) {
  const registration = await seminarRepository.create(input);
  after(() => pushToZoho(registration.id, input));
}

export const listRegistrations = (query: ListSeminarQuery) => seminarRepository.list(query);

export const deleteRegistration = (id: string) => seminarRepository.deleteById(id);
