CREATE TABLE "FormTemplate" (
  "id" TEXT PRIMARY KEY,
  "definition" JSONB NOT NULL,
  "version" INTEGER NOT NULL DEFAULT 1
);

ALTER TABLE "Edition" ADD COLUMN "formDefinition" JSONB,
  DROP CONSTRAINT "Edition_formType_check",
  ADD CONSTRAINT "Edition_formType_check" CHECK (
    ("formType" IN ('traditional', 'pic2026', 'mostraPolis') AND "formDefinition" IS NULL)
    OR ("formType" = 'custom' AND "formDefinition" IS NOT NULL)
  );
