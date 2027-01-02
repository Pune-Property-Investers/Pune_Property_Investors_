-- Enable public visibility, search indexing, and XML sitemap inclusion
-- for the 5 specified property pages (idempotent).

UPDATE properties
SET is_visible = 1
WHERE slug IN (
    'belmont-skyverse-lohegaon',
    'riswadkar-element-77-wagholi',
    'elite-platinum-lohegaon',
    'gagan-micasaa-wagholi',
    'ganga-sampatti-wanowrie'
);

UPDATE seo_pages
SET indexability = 'index',
    follow_directive = 'follow',
    sitemap_included = 1
WHERE url_path IN (
    '/properties/belmont-skyverse-lohegaon',
    '/properties/riswadkar-element-77-wagholi',
    '/properties/elite-platinum-lohegaon',
    '/properties/gagan-micasaa-wagholi',
    '/properties/ganga-sampatti-wanowrie'
);
