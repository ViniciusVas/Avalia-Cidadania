BEGIN;

-- Os valores antigos do catálogo continham bytes UTF-8 interpretados como Latin-1.
UPDATE "Edition"
SET "institution" = catalog.label
FROM (VALUES ('CEF 01 de Brasília'), ('CED 07 de Ceilândia'), ('CEF 03 do Guará')) AS catalog(label)
WHERE "institution" = convert_from(convert_to(catalog.label, 'UTF8'), 'LATIN1');

UPDATE "Response"
SET "enjoyed" = catalog.label
FROM (VALUES ('Visita ao plenário'), ('Dinâmica em grupo'), ('Simulação legislativa')) AS catalog(label)
WHERE "enjoyed" = convert_from(convert_to(catalog.label, 'UTF8'), 'LATIN1');

COMMIT;
