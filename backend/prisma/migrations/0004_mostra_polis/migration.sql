ALTER TABLE "Edition" DROP CONSTRAINT "Edition_formType_check",
  ADD CONSTRAINT "Edition_formType_check" CHECK ("formType" IN ('traditional', 'pic2026', 'mostraPolis'));
