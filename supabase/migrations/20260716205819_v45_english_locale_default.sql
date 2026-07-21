-- New accounts and locale-bearing records start in English unless the user
-- explicitly selected another supported locale. Existing rows are untouched.
alter table if exists public.profiles alter column locale set default 'en';
alter table if exists public.settings alter column locale set default 'en';
alter table if exists public.food_scan_sessions alter column locale set default 'en';
alter table if exists public.user_recipes alter column locale set default 'en';
