import { prisma } from "@/lib/db";
import type { ListSeminarQuery, RegisterSeminarInput } from "@/server/modules/seminar/seminar.schema";

// Thin data-access layer: the only file in this module that knows about Prisma.
export const seminarRepository = {
  list: ({ edition, consultation }: ListSeminarQuery) =>
    prisma.seminarRegistration.findMany({
      where: { edition, consultation },
      orderBy: { createdAt: "desc" },
    }),

  // Always a new row, never an update by email: a parent registers each child.
  create: ({ consent, ...input }: RegisterSeminarInput) => {
    void consent; // Always true here; the row records when it was given.
    return prisma.seminarRegistration.create({ data: { ...input, consentAt: new Date() } });
  },

  setZohoLeadId: async (id: string, zohoLeadId: string) => {
    await prisma.seminarRegistration.update({ where: { id }, data: { zohoLeadId } });
  },

  deleteById: async (id: string) => {
    await prisma.seminarRegistration.delete({ where: { id } });
  },
};
