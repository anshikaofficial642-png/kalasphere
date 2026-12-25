-- Minimal Supabase seed (categories + platform settings).
-- Demo users/artworks are provided by the app's JSON seed (server/db/seed.js) for local/demo mode.
-- For Supabase production, create auth users first, then insert matching profiles/creators/artworks.

insert into public.categories (id, name, slug, icon, tagline, description, accent, sort_order, banner) values
('poetry','Poetry & Shayari','poetry','Feather','Words that breathe.','Poems, shayari and spoken verse in Hindi, English, Urdu and Sanskrit.','#f0c987',1,'/art/cat-poetry.svg'),
('paintings','Paintings & Sketches','paintings','Palette','Colour, texture, emotion.','Original paintings, sketches and visual stories.','#c084fc',2,'/art/cat-paintings.svg'),
('photography','Photography','photography','Camera','Moments, held still.','Photography collections and visual journals.','#f472b6',3,'/art/cat-photography.svg'),
('music','Music & Singing','music','Music2','Sound that stays.','Original music, vocals and sonic moods.','#a78bfa',4,'/art/cat-music.svg'),
('stories','Creative Writing & Stories','stories','BookOpen','Worlds in sentences.','Short stories, serial fiction and prose.','#f9a8d4',5,'/art/cat-stories.svg'),
('dance','Dance & Performance','dance','Sparkles','Motion as language.','Dance, theatre and performance art.','#fb7185',6,'/art/cat-dance.svg'),
('digital','Digital Art','digital','Monitor','Imagination, rendered.','Digital illustration, 3D and mixed media.','#818cf8',7,'/art/cat-digital.svg'),
('films','Short Films & Cinema','films','Clapperboard','Stories in frames.','Short films, documentaries and cinematic art.','#e879f9',8,'/art/cat-films.svg'),
('crafts','Crafts & DIY','crafts','Hammer','Made by hand.','Handmade craft, DIY and maker culture.','#fbbf24',9,'/art/cat-crafts.svg'),
('other','Other Creative Arts','other','Shapes','Every form belongs.','Mixed and emerging art forms.','#d4d4d8',10,'/art/cat-other.svg')
on conflict (id) do nothing;

insert into public.platform_settings (key, value) values
('core', '{"allAccessMonthly":199,"allAccessYearly":1499,"creatorMin":29,"creatorMax":299,"platformFeePercent":20}'::jsonb)
on conflict (key) do nothing;
