ALTER TABLE "Edition" ADD COLUMN "formType" TEXT NOT NULL DEFAULT 'traditional' CHECK ("formType" IN ('traditional','pic2026'));
CREATE TABLE "PicResponse" ("id" UUID PRIMARY KEY, "editionId" TEXT NOT NULL REFERENCES "Edition"("id") ON UPDATE CASCADE, "answers" JSONB NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX "PicResponse_editionId_idx" ON "PicResponse"("editionId");
