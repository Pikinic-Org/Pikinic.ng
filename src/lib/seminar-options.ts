// Answer choices for the monthly seminar form on webinar.pikinic.ng. That form
// lives in the pikinic-webinar repo (app/schemas/seminar.ts) and sends these
// exact labels, so a change here must be made there too. The form was shortened
// in December 2026 and now asks only for role and consultation from these lists.
export const seminarRoles = ["Student", "Parent / guardian", "Prospect (planning to apply)", "Other"] as const;
export const seminarCountries = ["UK", "USA", "Italy", "Thailand", "Not sure yet", "Other"] as const;
export const seminarIntakes = ["May 2027", "September 2027", "2028 or later", "Not sure yet"] as const;
export const seminarLevels = ["Undergraduate", "Master's", "PhD", "Other"] as const;
export const seminarStages = [
  "Haven't applied yet",
  "Applying now",
  "Got an admission offer",
  "Got my visa",
  "Already studying abroad",
] as const;
export const seminarInterests = ["Mind Ready", "Money Ready", "Mission Ready", "All three"] as const;
export const seminarConsultations = ["Yes, please contact me", "Maybe later", "No, thanks"] as const;
export const seminarChannels = [
  "Instagram",
  "TikTok",
  "Facebook",
  "WhatsApp",
  "Friend or family",
  "Pikinic team",
  "Other",
] as const;

// Saved for a question the form no longer asks, because those columns are required.
export const NOT_ASKED = "Not asked";

export const WANTS_CONSULTATION = seminarConsultations[0];

// Which seminar a registration is for: the year and month, e.g. 2027-01.
export const EDITION_PATTERN = /^20\d{2}-(0[1-9]|1[0-2])$/;

// Shown on the admin page next to each edition's numbers.
export const SEMINAR_REGISTRATION_TARGET = 100;
