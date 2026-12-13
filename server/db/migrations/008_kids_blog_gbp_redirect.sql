INSERT INTO redirects (old_slug, new_slug, status_code)
VALUES ('kids-festive-outfit-ideas-under-1500', 'kids-festive-outfit-ideas-under-15-gbp', 301)
ON CONFLICT (old_slug) DO UPDATE
SET new_slug = EXCLUDED.new_slug,
    status_code = EXCLUDED.status_code;
