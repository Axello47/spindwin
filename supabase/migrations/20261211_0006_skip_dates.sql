-- Days removed from a repeating event (local yyyy-mm-dd).
alter table public.events add column if not exists skip_dates text[];
