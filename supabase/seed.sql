-- Clearly labelled sample/demo civic issues for NammaFix hackathon demonstration.
-- Run after 001_initial_schema.sql if you want pre-populated neighborhood issues.

insert into public.issues (
  id,
  title,
  description,
  category,
  latitude,
  longitude,
  location_label,
  status,
  severity,
  created_at,
  updated_at,
  resolved_at,
  resolution_note,
  is_sample
) values
  (
    '11111111-1111-4111-8111-111111111101',
    'Deep pothole near 100 Feet Road junction',
    'Large pothole in the left lane near the bus stop approaching 12th Main. Two-wheelers are swerving into traffic to avoid it, especially after evening rain.',
    'pothole',
    12.971900,
    77.641200,
    'Indiranagar, 100 Feet Rd & 12th Main',
    'acknowledged',
    3,
    now() - interval '3 days',
    now() - interval '1 day',
    null,
    null,
    true
  ),
  (
    '11111111-1111-4111-8111-111111111102',
    'Overflowing garbage bin beside park gate',
    'Community waste bin at the north entrance of the park has not been cleared for four days and waste is spilling onto the footpath.',
    'waste',
    12.973200,
    77.639800,
    'Indiranagar, near Domlur Park North Gate',
    'reported',
    2,
    now() - interval '18 hours',
    now() - interval '18 hours',
    null,
    null,
    true
  ),
  (
    '11111111-1111-4111-8111-111111111103',
    'Three streetlights out along 80 Feet Road',
    'Three consecutive streetlamps are dark along the pedestrian crossing near the Metro feeder stop, making evening visibility poor.',
    'streetlight',
    12.935200,
    77.624500,
    'Koramangala 4th Block, 80 Feet Rd',
    'in_progress',
    2,
    now() - interval '5 days',
    now() - interval '12 hours',
    null,
    null,
    true
  ),
  (
    '11111111-1111-4111-8111-111111111104',
    'Blocked stormwater drain causing waterlogging',
    'Plastic debris and silt have clogged the corner storm drain, causing ankle-deep water accumulation whenever it rains.',
    'drainage',
    12.927900,
    77.583000,
    'Jayanagar 4th Block, 11th Main',
    'reported',
    3,
    now() - interval '2 days',
    now() - interval '2 days',
    null,
    null,
    true
  ),
  (
    '11111111-1111-4111-8111-111111111105',
    'Continuous water pipe leak near metro pillar',
    'Clean water has been seeping from an underground joint beside the footpath for two days, creating a slippery patch.',
    'water_leak',
    12.998200,
    77.571500,
    'Malleshwaram, Margosa Rd & 8th Cross',
    'resolved',
    2,
    now() - interval '7 days',
    now() - interval '1 day',
    now() - interval '1 day',
    'Sample update: Local maintenance team replaced the valve gasket.',
    true
  )
on conflict (id) do nothing;

-- Sample confirmations
insert into public.issue_confirmations (issue_id, client_token, created_at) values
  ('11111111-1111-4111-8111-111111111101', 'sample-seed-1', now() - interval '2 days'),
  ('11111111-1111-4111-8111-111111111101', 'sample-seed-2', now() - interval '1 day'),
  ('11111111-1111-4111-8111-111111111101', 'sample-seed-3', now() - interval '10 hours'),
  ('11111111-1111-4111-8111-111111111102', 'sample-seed-1', now() - interval '12 hours'),
  ('11111111-1111-4111-8111-111111111103', 'sample-seed-1', now() - interval '4 days'),
  ('11111111-1111-4111-8111-111111111103', 'sample-seed-2', now() - interval '3 days'),
  ('11111111-1111-4111-8111-111111111104', 'sample-seed-1', now() - interval '1 day')
on conflict do nothing;

-- Sample status history updates (beyond initial 'reported' trigger)
insert into public.issue_updates (issue_id, old_status, new_status, note, created_at) values
  (
    '11111111-1111-4111-8111-111111111101',
    'reported',
    'acknowledged',
    'Sample moderator note: Logged with ward road-maintenance queue.',
    now() - interval '1 day'
  ),
  (
    '11111111-1111-4111-8111-111111111103',
    'reported',
    'acknowledged',
    'Sample moderator note: Electrical team notified.',
    now() - interval '3 days'
  ),
  (
    '11111111-1111-4111-8111-111111111103',
    'acknowledged',
    'in_progress',
    'Sample moderator note: Crew scheduled for lamp ballast replacement.',
    now() - interval '12 hours'
  ),
  (
    '11111111-1111-4111-8111-111111111105',
    'reported',
    'resolved',
    'Sample update: Valve gasket replaced and seepage stopped.',
    now() - interval '1 day'
  );

-- Authorize a moderator account (requires 002_moderation_and_security.sql and an existing user in auth.users).
-- Step 1: Create the user in Supabase Dashboard -> Authentication -> Users (e.g., moderator@nammafix.local).
-- Step 2: Replace the email below if needed and run this query.
-- If the user does not exist yet in auth.users, this statement safely inserts 0 rows without error.
insert into public.moderators (user_id, role)
select id, 'moderator'
from auth.users
where email = 'admin@nammafix.com'
on conflict (user_id) do nothing;
