-- CreateTable
CREATE TABLE "SeminarRegistration" (
    "id" TEXT NOT NULL,
    "edition" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "whatsapp" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "childName" TEXT,
    "city" TEXT,
    "countries" TEXT[],
    "intake" TEXT NOT NULL,
    "level" TEXT NOT NULL,
    "stage" TEXT NOT NULL,
    "interest" TEXT NOT NULL,
    "question" TEXT,
    "consultation" TEXT NOT NULL,
    "channel" TEXT NOT NULL,
    "source" TEXT NOT NULL DEFAULT 'website',
    "consentAt" TIMESTAMP(3) NOT NULL,
    "zohoLeadId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SeminarRegistration_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "SeminarRegistration_edition_createdAt_idx" ON "SeminarRegistration"("edition", "createdAt");
