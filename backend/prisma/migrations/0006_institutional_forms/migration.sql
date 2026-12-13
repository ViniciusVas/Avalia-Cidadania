ALTER TABLE "Edition" DROP CONSTRAINT "Edition_formType_check",
  ADD CONSTRAINT "Edition_formType_check" CHECK (
    ("formType" = 'traditional' AND "formDefinition" IS NULL)
    OR "formType" IN ('pic2026', 'mostraPolis')
    OR ("formType" IN ('custom', 'conhecendoParlamento', 'polisPrimeiraInfancia', 'polisMulher')
        AND "formDefinition" IS NOT NULL)
  );
