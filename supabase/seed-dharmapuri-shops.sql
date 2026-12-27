-- Run after schema.sql, nearby-search.sql, and the imported-shop migration.
-- Coordinates are populated by scripts/geocode-dharmapuri-shops.mjs. Rows needing
-- a manual pin remain searchable only after an administrator sets coordinates.
insert into public.shops (
  owner_id, name, address, city, pincode, phone, latitude, longitude,
  opening_hours, status, accepting_orders, is_open, services, keywords,
  listing_status, source, claimed_by, imported_at, is_hidden, needs_manual_pin
)
values
  (null, 'SUN XEROX', '26/56, opp. A V Theater, Dharmapuri, Tamil Nadu 636701', 'Dharmapuri', '636701', '+91 98942 17196', null, null, '{}'::jsonb, 'pending', false, false, '{}', '{}', 'unclaimed', 'manual_import', null, now(), false, true),
  (null, 'Naveen Mobiles & Xerox Shop', 'CK Srinivasa Rao St, Dharmapuri, Tamil Nadu 636701', 'Dharmapuri', '636701', '+91 63696 65410', null, null, '{}'::jsonb, 'pending', false, false, '{}', '{}', 'unclaimed', 'manual_import', null, now(), false, true),
  (null, 'I Print Xerox', 'Kandasamy Vathiyar St, Dharmapuri, Tamil Nadu 636701', 'Dharmapuri', '636701', '+91 94439 01994', null, null, '{}'::jsonb, 'pending', false, false, '{}', '{}', 'unclaimed', 'manual_import', null, now(), false, true),
  (null, 'KRISH XEROX & STATIONERY', '3/295A, Krishnagiri Main Road (Pachamuthu College Bus Stop), Muthupatti, Nallanahalli, Tamil Nadu 636801', 'Nallanahalli', '636801', '+91 97882 77233', null, null, '{}'::jsonb, 'pending', false, false, '{}', '{}', 'unclaimed', 'manual_import', null, now(), false, true),
  (null, 'RAJESH XEROX', 'No. 1, Basement, P.N. Towers, Kandasamy Vathiyar St, opp. Canara Bank, Dharmapuri, Tamil Nadu 636701', 'Dharmapuri', '636701', null, null, null, '{}'::jsonb, 'pending', false, false, '{}', '{}', 'unclaimed', 'manual_import', null, now(), false, true),
  (null, 'Devi Sri Xerox', 'Erikarai Road, Pidamaneri Rd, V G Palayam, Dharmapuri, Tamil Nadu 636701', 'Dharmapuri', '636701', '+91 99947 40287', null, null, '{}'::jsonb, 'pending', false, false, '{}', '{}', 'unclaimed', 'manual_import', null, now(), false, true),
  (null, 'Sri Sivasakthi Xerox', 'Broker Office, Santhai Pettai Road, Dharmapuri, Tamil Nadu 636701', 'Dharmapuri', '636701', '+91 95857 53583', null, null, '{}'::jsonb, 'pending', false, false, '{}', '{}', 'unclaimed', 'manual_import', null, now(), false, true),
  (null, 'VEL STUDIO', 'Opp. Collectorate, Dharmapuri, Virupakshipuram, Tamil Nadu 636705', 'Dharmapuri', '636705', '+91 88704 24649', null, null, '{}'::jsonb, 'pending', false, false, '{}', '{}', 'unclaimed', 'manual_import', null, now(), false, true),
  (null, 'Surya Press', '1st Floor, 14A, P.R. Sundaram Street, opp. Town School, Dharmapuri, Tamil Nadu 636701', 'Dharmapuri', '636701', '+91 99441 19486', null, null, '{}'::jsonb, 'pending', false, false, '{}', '{}', 'unclaimed', 'manual_import', null, now(), false, true),
  (null, 'ishwarya graphics', '5-A Narasimma, Arumuga Achari St, near Town BSNL Office Back Side, Dharmapuri, Tamil Nadu 636701', 'Dharmapuri', '636701', '+91 94436 36300', null, null, '{}'::jsonb, 'pending', false, false, '{}', '{}', 'unclaimed', 'manual_import', null, now(), false, true)
on conflict (name, pincode)
  where source = 'manual_import' and pincode is not null
do nothing;
