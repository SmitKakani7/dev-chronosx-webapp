UPDATE public.social_links AS links
SET url = updated.new_url,
    updated_at = now()
FROM (VALUES
    ('x', 'https://x.com/ChronosX_Official', 'https://x.com/Lunarwolf_ai'),
    ('telegram', 'https://t.me/chronosxofficial', 'https://t.me/lunarwolfai'),
    ('youtube', 'https://www.youtube.com/@Chronosx_Official', 'https://www.youtube.com/@Lunarwolf_ai'),
    ('instagram', 'https://www.instagram.com/chronosx_official/', 'https://www.instagram.com/lunarwolf.ai/')
) AS updated(platform, old_url, new_url)
WHERE links.platform = updated.platform
  AND links.url = updated.old_url;
