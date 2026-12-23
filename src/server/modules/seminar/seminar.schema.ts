import { z } from "zod";
import { GUIDE_DEFAULT_SOURCE, GUIDE_SOURCE_PATTERN } from "@/lib/guide-options";
import {
  EDITION_PATTERN,
  NOT_ASKED,
  seminarChannels,
  seminarConsultations,
  seminarCountries,
  seminarIntakes,
  seminarInterests,
  seminarLevels,
  seminarRoles,
  seminarStages,
} from "@/lib/seminar-options";

const choose = (question: string) => ({ error: `Choose an answer for: ${question}.` });

// Questions dropped from the short form. An answer is still checked if one is sent.
const noLongerAsked = <const T extends readonly string[]>(options: T, question: string) =>
  z
    .enum(options, choose(question))
    .optional()
    .transform((value): string => value ?? NOT_ASKED);

// The form sends "" for a text box left empty; store nothing instead.
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((value) => value || undefined);

export const registerSeminarInputSchema = z.object({
  edition: z.string().regex(EDITION_PATTERN, "Unknown seminar edition."),
  name: z.string().trim().min(2, "Full name is required.").max(120),
  email: z.string().trim().toLowerCase().max(254).pipe(z.email("Enter a valid email address.")),
  // The form has already converted local numbers to +234.
  whatsapp: z.string().trim().regex(/^\+\d{10,15}$/, "Enter a valid WhatsApp number."),
  role: z.enum(seminarRoles, choose("which best describes you")),
  childName: optionalText(120),
  city: optionalText(120),
  countries: z
    .array(z.enum(seminarCountries), choose("countries"))
    .optional()
    .transform((values) => [...new Set(values ?? [])]),
  intake: noLongerAsked(seminarIntakes, "intake"),
  level: noLongerAsked(seminarLevels, "level of study"),
  stage: noLongerAsked(seminarStages, "current stage"),
  interest: noLongerAsked(seminarInterests, "what interests you most"),
  question: optionalText(1000),
  consultation: z.enum(seminarConsultations, choose("free consultation")),
  channel: noLongerAsked(seminarChannels, "how you heard about us"),
  consent: z.literal(true, { error: "We need your permission to contact you." }),
  // From ?src= in the link. A malformed tag must not cost us the registration.
  source: z
    .string()
    .trim()
    .optional()
    .transform((value) => (value && GUIDE_SOURCE_PATTERN.test(value) ? value.toLowerCase() : GUIDE_DEFAULT_SOURCE)),
});

export type RegisterSeminarInput = z.infer<typeof registerSeminarInputSchema>;

export const listSeminarQuerySchema = z.object({
  edition: z.string().regex(EDITION_PATTERN, "edition must look like 2027-01.").optional(),
  consultation: z.enum(seminarConsultations, { error: "Unknown consultation answer." }).optional(),
});

export type ListSeminarQuery = z.infer<typeof listSeminarQuerySchema>;
