-- Cricket Champs: public bucket for player photos and the Team A / Team B pictures.
--
-- You normally do not need to run this: the app creates the bucket itself the first time an admin
-- uploads a photo. It is here for anyone who prefers to set the project up in SQL.
--
-- Anyone can READ the images (they are shown on public match pages). Nobody can write with the public
-- key: uploads go through the server with the service role, and the server checks the admin login first.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('images', 'images', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;
