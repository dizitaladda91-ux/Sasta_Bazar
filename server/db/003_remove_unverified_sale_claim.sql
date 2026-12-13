UPDATE storefront_content
SET content=jsonb_set(
  content,
  '{hero,eyebrow}',
  to_jsonb('Festive Collection'::text),
  TRUE
)
WHERE content_key='home_copy'
  AND content #>> '{hero,eyebrow}' ILIKE '%up to 50% off%';

UPDATE storefront_content
SET content=jsonb_set(
  content,
  '{hero,description}',
  to_jsonb(regexp_replace(
    content #>> '{hero,description}',
    'Enjoy up to 50% off with our best price guarantee\.?\s*',
    '',
    'i'
  )),
  TRUE
)
WHERE content_key='home_copy'
  AND content #>> '{hero,description}' ILIKE '%up to 50% off%';
