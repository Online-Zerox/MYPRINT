-- Create these accounts with the app's OTP sign-in first:
--   shopowner@example.test
--   student@example.test
-- Then run this script in the Supabase SQL editor.
do $$
declare
  owner_uuid uuid;
  customer_uuid uuid;
begin
  select id into owner_uuid from auth.users where email = 'shopowner@example.test';
  if owner_uuid is null then
    raise exception 'Sign up shopowner@example.test before applying this seed.';
  end if;
  select id into customer_uuid from auth.users where email = 'student@example.test';
  if customer_uuid is null then
    raise exception 'Sign up student@example.test before applying this seed.';
  end if;

  update public.profiles set role = 'shop_owner' where id = owner_uuid;
  update public.profiles set role = 'customer' where id = customer_uuid;

  insert into public.shops(
    owner_id, name, address, college_name, city, phone, latitude, longitude,
    opening_hours, status, accepting_orders, is_open, services, keywords, ready_in_minutes
  )
  select owner_uuid, seed.name, seed.address, seed.college_name, 'Bengaluru',
         '+91 90000 10001', seed.latitude, seed.longitude,
         jsonb_build_object('open', '09:00', 'close', seed.close_time),
         'approved', true, true, seed.services, seed.keywords, seed.ready_in_minutes
  from (values
    ('Campus Copy & Print', '1 Main Gate Road, Koramangala', 'Christ University',
      12.9345, 77.6051, '22:00', 15,
      array['Xerox','Photocopy','Black & White Print','Colour Print','Binding','Spiral Binding','Lamination','A3 Print','Passport Photo'],
      array['நகல்','ஜெராக்ஸ்','பிரிண்ட்']),
    ('Paper Plane Prints', '24 College Road, Koramangala', 'Jyoti Nivas College',
      12.9352, 77.6070, '21:00', 20,
      array['Xerox','Photocopy','Black & White Print','Colour Print','Binding','Spiral Binding','A3 Print','Project Printing'],
      array['நகல்','ஜெராக்ஸ்']),
    ('QuickCopy Centre', 'Forum Mall Junction, Koramangala', 'Christ University',
      12.9349, 77.6100, '23:00', 25,
      array['Xerox','Photocopy','Black & White Print','Colour Print','Lamination','A3 Print','Passport Photo'],
      array['பிரிண்ட்','நகல்']),
    ('Bright Pages Studio', '5th Cross, Koramangala', 'St. Johns Medical College',
      12.9288, 77.6285, '20:00', 20,
      array['Xerox','Photocopy','Black & White Print','Colour Print','Binding','Spiral Binding','Lamination','A3 Print','Project Printing'],
      array['ஜெராக்ஸ்','பிரிண்ட்']),
    ('City Print Hub', 'MG Road, Bengaluru', 'St. Joseph’s University',
      12.9755, 77.6068, '21:00', 30,
      array['Xerox','Photocopy','Black & White Print','Colour Print','Binding','Spiral Binding','Lamination','A3 Print','Passport Photo'],
      array['நகல்','பிரிண்ட்'])
  ) as seed(name, address, college_name, latitude, longitude, close_time, ready_in_minutes, services, keywords)
  where not exists (
    select 1 from public.shops existing
    where existing.owner_id = owner_uuid and existing.name = seed.name
  );

  update public.shops shop set
    latitude = seed.latitude,
    longitude = seed.longitude,
    opening_hours = jsonb_build_object('open', '09:00', 'close', seed.close_time),
    status = 'approved',
    accepting_orders = true,
    is_open = true,
    services = seed.services,
    keywords = seed.keywords,
    ready_in_minutes = seed.ready_in_minutes
  from (values
    ('Campus Copy & Print', 12.9345, 77.6051, '22:00', 15,
      array['Xerox','Photocopy','Black & White Print','Colour Print','Binding','Spiral Binding','Lamination','A3 Print','Passport Photo'],
      array['நகல்','ஜெராக்ஸ்','பிரிண்ட்']),
    ('Paper Plane Prints', 12.9352, 77.6070, '21:00', 20,
      array['Xerox','Photocopy','Black & White Print','Colour Print','Binding','Spiral Binding','A3 Print','Project Printing'],
      array['நகல்','ஜெராக்ஸ்']),
    ('QuickCopy Centre', 12.9349, 77.6100, '23:00', 25,
      array['Xerox','Photocopy','Black & White Print','Colour Print','Lamination','A3 Print','Passport Photo'],
      array['பிரிண்ட்','நகல்']),
    ('Bright Pages Studio', 12.9288, 77.6285, '20:00', 20,
      array['Xerox','Photocopy','Black & White Print','Colour Print','Binding','Spiral Binding','Lamination','A3 Print','Project Printing'],
      array['ஜெராக்ஸ்','பிரிண்ட்']),
    ('City Print Hub', 12.9755, 77.6068, '21:00', 30,
      array['Xerox','Photocopy','Black & White Print','Colour Print','Binding','Spiral Binding','Lamination','A3 Print','Passport Photo'],
      array['நகல்','பிரிண்ட்'])
  ) as seed(name, latitude, longitude, close_time, ready_in_minutes, services, keywords)
  where shop.owner_id = owner_uuid and shop.name = seed.name;

  insert into public.shop_prices(shop_id, bw_per_page, color_per_page, a3_multiplier, double_sided_discount, binding_price, lamination_price)
  select id,
         case name when 'Bright Pages Studio' then 1 when 'Paper Plane Prints' then 2.5 else 2 end,
         case name when 'Bright Pages Studio' then 7 when 'Paper Plane Prints' then 10 when 'QuickCopy Centre' then 7 else 8 end,
         2, 0.1, 25, 20
  from public.shops
  where owner_id = owner_uuid and name in ('Campus Copy & Print', 'Paper Plane Prints', 'QuickCopy Centre', 'Bright Pages Studio', 'City Print Hub')
    and not exists (select 1 from public.shop_prices p where p.shop_id = shops.id);
end $$;
