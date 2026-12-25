import { hashPassword } from '../lib/auth.js'

const daysAgo = (n) => new Date(Date.now() - n * 86400000).toISOString()
const daysAhead = (n) => new Date(Date.now() + n * 86400000).toISOString()

const CATEGORIES = [
  { id: 'poetry', name: 'Poetry & Shayari', tagline: 'Verses that linger', description: 'Hindi, Urdu, English, Sanskrit and more — recited, annotated and set to voice.', banner: '/art/cat-poetry.svg', accent: '#c084fc', icon: 'Feather', sort_order: 1 },
  { id: 'paintings', name: 'Paintings & Sketches', tagline: 'Colour, line & soul', description: 'Original paintings, charcoal studies and sketchbook pages in high resolution.', banner: '/art/cat-paintings.svg', accent: '#f0c987', icon: 'Palette', sort_order: 2 },
  { id: 'photography', name: 'Photography', tagline: 'Frozen light', description: 'Editorial, street, portrait and nature galleries with full-screen viewing.', banner: '/art/cat-photography.svg', accent: '#7dd3fc', icon: 'Camera', sort_order: 3 },
  { id: 'music', name: 'Music & Singing', tagline: 'Soundscapes & melodies', description: 'Independent compositions, acoustic sessions, lyrics and mood playlists.', banner: '/art/cat-music.svg', accent: '#f472b6', icon: 'Music2', sort_order: 4 },
  { id: 'stories', name: 'Creative Writing & Stories', tagline: 'Worlds in words', description: 'Short fiction, essays, memoirs and serialized chapters with reading progress.', banner: '/art/cat-stories.svg', accent: '#a78bfa', icon: 'BookOpen', sort_order: 5 },
  { id: 'dance', name: 'Dance & Performance', tagline: 'Movement as language', description: 'Classical, contemporary and street performance films from working artists.', banner: '/art/cat-dance.svg', accent: '#fb7185', icon: 'Sparkles', sort_order: 6 },
  { id: 'digital', name: 'Digital Art', tagline: 'Imagined realities', description: 'Illustration, 3D, concept art and generative collections with zoomable detail.', banner: '/art/cat-digital.svg', accent: '#38bdf8', icon: 'Monitor', sort_order: 7 },
  { id: 'films', name: 'Short Films & Cinematography', tagline: 'Stories in frames', description: 'Independent short films, visual essays and behind-the-lens breakdowns.', banner: '/art/cat-films.svg', accent: '#fbbf24', icon: 'Clapperboard', sort_order: 8 },
  { id: 'crafts', name: 'Crafts & DIY', tagline: 'Made by hand', description: 'Step-by-step tutorials, material lists and studio demonstrations.', banner: '/art/cat-crafts.svg', accent: '#86efac', icon: 'Hammer', sort_order: 9 },
  { id: 'other', name: 'Other Creative Arts', tagline: 'Beyond definition', description: 'Calligraphy, installation, mixed media and everything that defies a box.', banner: '/art/cat-other.svg', accent: '#d8b4fe', icon: 'Shapes', sort_order: 10 },
]

const CREATOR_DEFS = [
  { id: 'cr_ananya', name: 'Ananya Sharma', stage: 'Ananya', email: 'ananya@kalasphere.app', price: 49, categories: ['poetry'], location: 'Jaipur, India', bio: 'Hindi poet & lyricist writing about monsoon light, quiet longing, and the small mercies of ordinary days.', portfolio: 'https://ananya.example.com', socials: { instagram: '@ananya.verses', youtube: 'Ananya Reads' }, cover: '/art/cover-1.svg', avatar: '/art/av-1.svg', approved: true, followers: 18400, monthlyViews: 96400 },
  { id: 'cr_zoya', name: 'Zoya Farooqi', stage: 'Zoya', email: 'zoya@kalasphere.app', price: 59, categories: ['poetry', 'stories'], location: 'Lucknow, India', bio: 'Urdu shayari, ghazal and prose poetry. Reciting with tabla and sitar accompaniment.', portfolio: 'https://zoya.example.com', socials: { instagram: '@zoya.ghazal' }, cover: '/art/cover-2.svg', avatar: '/art/av-2.svg', approved: true, followers: 14200, monthlyViews: 71200 },
  { id: 'cr_devansh', name: 'Devansh Rao', stage: 'Dev', email: 'devansh@kalasphere.app', price: 99, categories: ['music'], location: 'Bengaluru, India', bio: 'Indie singer-songwriter blending folk, lo-fi and Hindustani melodies.', portfolio: 'https://devansh.example.com', socials: { spotify: 'Devansh Rao', instagram: '@devsings' }, cover: '/art/cover-3.svg', avatar: '/art/av-3.svg', approved: true, followers: 22600, monthlyViews: 138000 },
  { id: 'cr_meera', name: 'Meera Iyer', stage: 'Meera', email: 'meera@kalasphere.app', price: 79, categories: ['paintings'], location: 'Chennai, India', bio: 'Oil and watercolour painter exploring memory, botanical forms and coastal light.', portfolio: 'https://meera.example.com', socials: { instagram: '@meera.paints' }, cover: '/art/cover-4.svg', avatar: '/art/av-4.svg', approved: true, followers: 11800, monthlyViews: 58300 },
  { id: 'cr_rohan', name: 'Rohan Sen', stage: 'Rohan', email: 'rohan@kalasphere.app', price: 69, categories: ['photography'], location: 'Kolkata, India', bio: 'Street and documentary photographer chasing monsoon silhouettes and night markets.', portfolio: 'https://rohan.example.com', socials: { instagram: '@rohan.frames' }, cover: '/art/cover-5.svg', avatar: '/art/av-5.svg', approved: true, followers: 9600, monthlyViews: 44100 },
  { id: 'cr_isha', name: 'Isha Kulkarni', stage: 'Isha', email: 'isha@kalasphere.app', price: 79, categories: ['stories'], location: 'Pune, India', bio: 'Fiction writer of speculative realism, magical trains and cities that remember.', portfolio: 'https://isha.example.com', socials: { instagram: '@isha.writes' }, cover: '/art/cover-6.svg', avatar: '/art/av-6.svg', approved: true, followers: 13100, monthlyViews: 62400 },
  { id: 'cr_kabir', name: 'Kabir Verma', stage: 'Kabir', email: 'kabir@kalasphere.app', price: 89, categories: ['dance'], location: 'Mumbai, India', bio: 'Contemporary dancer and choreographer fusing Kathak with urban movement.', portfolio: 'https://kabir.example.com', socials: { youtube: 'Kabir Moves' }, cover: '/art/cover-7.svg', avatar: '/art/av-7.svg', approved: true, followers: 8700, monthlyViews: 39800 },
  { id: 'cr_tara', name: 'Tara Nair', stage: 'Tara', email: 'tara@kalasphere.app', price: 69, categories: ['digital'], location: 'Kochi, India', bio: 'Digital illustrator and 3D artist building luminous dreamscapes.', portfolio: 'https://tara.example.com', socials: { behance: 'taranair' }, cover: '/art/cover-8.svg', avatar: '/art/av-8.svg', approved: true, followers: 16400, monthlyViews: 87900 },
  { id: 'cr_arjun', name: 'Arjun Malhotra', stage: 'Arjun', email: 'arjun@kalasphere.app', price: 99, categories: ['films'], location: 'Delhi, India', bio: 'Independent filmmaker & cinematographer telling intimate human stories.', portfolio: 'https://arjun.example.com', socials: { vimeo: 'arjunfilms' }, cover: '/art/cover-9.svg', avatar: '/art/av-9.svg', approved: true, followers: 6900, monthlyViews: 31500 },
  { id: 'cr_priya', name: 'Priya Das', stage: 'Priya', email: 'priya@kalasphere.app', price: 49, categories: ['crafts'], location: 'Ahmedabad, India', bio: 'Textile artist teaching block printing, natural dyeing and slow craft.', portfolio: 'https://priya.example.com', socials: { instagram: '@priya.makes' }, cover: '/art/cover-10.svg', avatar: '/art/av-10.svg', approved: true, followers: 7400, monthlyViews: 28900 },
  { id: 'cr_sanskriti', name: 'Sanskriti Joshi', stage: 'Sanskriti', email: 'sanskriti@kalasphere.app', price: 49, categories: ['poetry'], location: 'Varanasi, India', bio: 'Sanskrit and English poet reviving classical metres for contemporary readers.', portfolio: 'https://sanskriti.example.com', socials: { instagram: '@sanskriti.shloka' }, cover: '/art/cover-11.svg', avatar: '/art/av-11.svg', approved: true, followers: 6300, monthlyViews: 27400 },
  { id: 'cr_neil', name: 'Neil Fernandes', stage: 'Neil', email: 'neil@kalasphere.app', price: 59, categories: ['other'], location: 'Goa, India', bio: 'Calligrapher and mixed-media maker working with ink, shell and salt.', portfolio: 'https://neil.example.com', socials: { instagram: '@neil.ink' }, cover: '/art/cover-12.svg', avatar: '/art/av-12.svg', approved: true, followers: 5200, monthlyViews: 19800 },
  { id: 'cr_pending', name: 'Kavya Menon', stage: 'Kavya', email: 'kavya@kalasphere.app', price: 59, categories: ['poetry', 'paintings'], location: 'Thiruvananthapuram, India', bio: 'Emerging poet-painter awaiting review.', portfolio: '', socials: {}, cover: '/art/cover-2.svg', avatar: '/art/av-2.svg', approved: false, followers: 0, monthlyViews: 0 },
]

const ART_DEFS = [
  // ---------- POETRY (feature-rich, 18 pieces, 5 languages) ----------
  { id: 'art_p1', creator_id: 'cr_ananya', category_id: 'poetry', title: 'Barish Ka Intezaar', language: 'Hindi', access: 'free', tags: ['monsoon', 'romantic', 'shayari', 'hindi'], featured: true, editor_pick: true, views: 18420, likes: 2410, cover: '/art/art-1.svg', duration: '1:42', poem: 'जब बारिश आएगी, खिड़की से पूछूँगा\nक्या तुम भी उसी बादल के पीछे थे?\n\nपीली पत्तियाँ रास्ते पर लिख देंगी\nजो मैंने कभी कहने की हिम्मत नहीं की\n\nसन्नाटा भी तो एक तरह का गीत है\nजिसे हम सिर्फ़ तब सुनते हैं जब कोई याद आए' },
  { id: 'art_p2', creator_id: 'cr_ananya', category_id: 'poetry', title: 'Serenity in Small Rooms', language: 'English', access: 'free', tags: ['serenity', 'quiet', 'english', 'healing'], featured: true, views: 15900, likes: 1980, cover: '/art/art-2.svg', duration: '2:08', poem: 'Serenity is not the absence of noise,\nbut the gentle folding of a restless day\ninto the linen of an open window.\n\nA cup of tea. A patient shaft of light.\nThe world can wait a little while\nwhile we remember how to breathe.' },
  { id: 'art_p3', creator_id: 'cr_ananya', category_id: 'poetry', title: 'Tere Naam Ki Khushboo', language: 'Hindi', access: 'premium', tags: ['romantic', 'shayari', 'hindi'], featured: true, editor_pick: true, views: 12800, likes: 1870, cover: '/art/art-3.svg', duration: '2:31', poem: 'तेरे नाम की ख़ुशबू अब भी दराज़ में है\nजैसे कोई पत्र जो कभी भेजा ही न गया\n\nहवा जब भी मोड़ लेती है गली से\nमुझे लगता है तू अभी भी आने वाला है\n\nऔर मैं हर रोज़ वही कुर्सी सजाता हूँ\nउस उम्मीद के कि शाम को कोई बैठे' },
  { id: 'art_p4', creator_id: 'cr_zoya', category_id: 'poetry', title: 'Ghazal: Shab-e-Intizar', language: 'Urdu', access: 'free', tags: ['ghazal', 'urdu', 'shayari', 'romantic'], featured: true, editor_pick: true, views: 21100, likes: 3120, cover: '/art/art-4.svg', duration: '3:14', poem: 'شبِ انتظار میں چاند بھی شرما گیا\nجو در پہ آئے تھے وہ بھی ٹھہر گئے\n\nہم پرورشِ لوح و قلم کرتے رہیں گے\nجو دل پہ گزرتی ہے رقم کرتے رہیں گے\n\nتم آؤ تو گلشن میں بہار آئے گی\nورنہ ہم خزانے کی بھی خوشبو سمیٹ لیں گے' },
  { id: 'art_p5', creator_id: 'cr_zoya', category_id: 'poetry', title: 'Two Lines at Dusk', language: 'Urdu', access: 'premium', tags: ['urdu', 'shayari', 'dusk'], views: 9400, likes: 1320, cover: '/art/art-5.svg', duration: '1:19', poem: 'شام ڈھلی تو یادِ ہم سفر آ گئی\nچاند نے بھی ہماری سمت نظر کر دی\n\nکاش کوئی راستہ ایسا ملے جس میں\nہم بغیر کسی بات کے ایک دوسرے کو سمجھ لیں' },
  { id: 'art_p6', creator_id: 'cr_sanskriti', category_id: 'poetry', title: 'अग्निमीळे पूर्वम् — A Morning Hymn', language: 'Sanskrit', access: 'free', tags: ['sanskrit', 'classical', 'vedic'], editor_pick: true, views: 7800, likes: 1140, cover: '/art/art-6.svg', duration: '2:45', poem: 'अग्निमीळे पुरोहितं यज्ञस्य देवमृत्विजम्।\nहोतारं रत्नधातमम्॥\n\nअग्ने त्वं पारयासि नो वसूनि च वसूयवे।\nअस्माकं चित्तमादधे॥\n\nTranslation: O Agni, luminous herald of the sacred,\nwe kindle you at the break of day —\ncarry our offerings, and awaken our clarified mind.' },
  { id: 'art_p7', creator_id: 'cr_sanskriti', category_id: 'poetry', title: 'Śloka on Impermanence', language: 'Sanskrit', access: 'premium', tags: ['sanskrit', 'philosophy'], views: 4200, likes: 660, cover: '/art/art-7.svg', duration: '1:56', poem: 'क्षणभङ्गुरं जीवितमेतदुक्तम्\nतथापि सत्यं प्रेम तदेव नश्यति॥\n\nThis life is said to be a fleeting moment,\nand yet love — even in passing — does not perish.\nIt folds itself into the light of another morning.' },
  { id: 'art_p8', creator_id: 'cr_ananya', category_id: 'poetry', title: 'Chai at 4 AM', language: 'English', access: 'premium', tags: ['english', 'night', 'nostalgia'], views: 8300, likes: 1210, cover: '/art/art-8.svg', duration: '1:34', poem: 'At four in the morning the kettle sings\nin a key no one has taught it,\nand the streetlights keep their patient vigil\nover a city that has finally exhaled.\n\nI think of all the versions of myself\nwho sat at this same table, certain\nthat certainty was the point.' },
  { id: 'art_p9', creator_id: 'cr_zoya', category_id: 'poetry', title: 'Ishq Ka Safar', language: 'Hindi', access: 'premium', tags: ['romantic', 'hindi', 'shayari'], views: 14100, likes: 2030, cover: '/art/art-9.svg', duration: '2:22', poem: 'इश्क़ का सफ़र कोई मंज़िल नहीं जानता\nये रास्तों की ख़ातिर ही रास्ता बनाता है\n\nतू मिले तो लगता है वक़्त थम सा गया\nऔर तू चला जाए तो घड़ियाँ भागने लगती हैं' },
  { id: 'art_p10', creator_id: 'cr_sanskriti', category_id: 'poetry', title: 'Rain on the Tamarind', language: 'English', access: 'free', tags: ['english', 'nature'], views: 5600, likes: 790, cover: '/art/art-10.svg', duration: '1:48', poem: 'The rain writes cursive on the tamarind leaves,\na letter nobody mailed, everybody read.\nEven the stones, usually so certain,\nlook briefly softer in the afternoon.' },
  { id: 'art_p11', creator_id: 'cr_ananya', category_id: 'poetry', title: 'Ek Chhoti Si Khushi', language: 'Hindi', access: 'free', tags: ['hindi', 'joy', 'shayari'], views: 10200, likes: 1620, cover: '/art/art-11.svg', duration: '1:11', poem: 'आज की छोटी-सी ख़ुशी ये है\nकि किसी ने बिना पूछे पूछा — "कैसे हो?"\n\nऔर बरसात ने, बिना कोई वादा किए,\nपूरे शहर को धो दिया' },
  { id: 'art_p12', creator_id: 'cr_zoya', category_id: 'poetry', title: 'Aadhi Raat ka Sawaal', language: 'Hindi', access: 'free', tags: ['hindi', 'shayari', 'night'], views: 8800, likes: 1290, cover: '/art/art-12.svg', duration: '1:38', poem: 'आधी रात को जो सवाल आता है\nसुबह तक उसका जवाब नहीं मिलता\n\nशायद इसलिए लिखती हूँ इसे\nताकि काग़ज़ पर कम-से-कम रह जाए' },
  { id: 'art_p13', creator_id: 'cr_ananya', category_id: 'poetry', title: 'The Geography of Missing You', language: 'English', access: 'premium', tags: ['english', 'romantic'], views: 7600, likes: 1090, cover: '/art/art-13.svg', duration: '2:05', poem: 'I have mapped the distance between our cities\nin cups of tea and unanswered messages,\nin the exact shade the sky turns\njust before you used to call.\n\nSome places are not on any atlas.\nThey are simply where you are not.' },
  { id: 'art_p14', creator_id: 'cr_zoya', category_id: 'poetry', title: 'Mehfil-e-Shaam', language: 'Urdu', access: 'premium', tags: ['urdu', 'ghazal', 'mehfil'], views: 6100, likes: 940, cover: '/art/art-14.svg', duration: '2:57', poem: 'محفلِ شام میں ایک دیا جل گیا\nہر طرف رنگِ گلاب اُڑ گیا\n\nجو گئے واپس نہ آئے لیکن ان کے نام\nاب بھی ہر نغمے کے درمیان چھپے ہیں' },
  { id: 'art_p15', creator_id: 'cr_sanskriti', category_id: 'poetry', title: 'Surya Vandana', language: 'Sanskrit', access: 'free', tags: ['sanskrit', 'devotional'], views: 4900, likes: 720, cover: '/art/art-15.svg', duration: '2:12', poem: 'उदयति सूर्यो वह्निरिव प्रदीप्तः\nदिशः प्रकाशयति प्रभया॥\n\nThe sun rises like a kindled flame,\nilluminating every quarter with quiet gold.' },
  { id: 'art_p16', creator_id: 'cr_ananya', category_id: 'poetry', title: 'Letter to My Younger Self', language: 'English', access: 'free', tags: ['english', 'healing', 'letter'], views: 11300, likes: 1740, cover: '/art/art-16.svg', duration: '2:29', poem: 'Dear one who counted every stumble\nas proof of some grand failure:\nthe road did not narrow.\nYou simply learned to walk it slowly.\n\nKeep the notebook. Keep the bruises.\nThey are the rough draft of a beautiful book.' },
  { id: 'art_p17', creator_id: 'cr_zoya', category_id: 'poetry', title: 'Khamoshi Ka Matlab', language: 'Hindi', access: 'premium', tags: ['hindi', 'shayari', 'philosophy'], views: 7200, likes: 1080, cover: '/art/art-3.svg', duration: '1:52', poem: 'ख़ामोशी का मतलब हर बार सहना नहीं होता\nकभी-कभी ये सिर्फ़ इंतज़ार होता है\nकि कोई सवाल ही इतना सच्चा हो\nजिसका जवाब देने की ज़रूरत न पड़े' },
  { id: 'art_p18', creator_id: 'cr_ananya', category_id: 'poetry', title: 'Dhoop Aur Yaadein', language: 'Hindi', access: 'premium', tags: ['hindi', 'nostalgia', 'shayari'], views: 9800, likes: 1450, cover: '/art/art-5.svg', duration: '2:17', poem: 'दोपहर की धूप दीवार पर जैसे चिपकी रह गई\nऔर उसमें वो पुरानी कुर्सी अब भी है\nजिस पर बैठकर तूने कहा था —\n"सब कुछ बदल जाएगा, पर ये शाम नहीं"' },

  // ---------- PAINTINGS ----------
  { id: 'art_pa1', creator_id: 'cr_meera', category_id: 'paintings', title: 'Monsoon Over the Backwaters', access: 'free', tags: ['watercolour', 'landscape'], medium: 'Watercolour on cotton paper', dimensions: '56 × 76 cm', year: '2025', views: 9120, likes: 1430, cover: '/art/art-4.svg' },
  { id: 'art_pa2', creator_id: 'cr_meera', category_id: 'paintings', title: 'The Blue Courtyard', access: 'premium', tags: ['oil', 'architecture'], medium: 'Oil on linen', dimensions: '90 × 120 cm', year: '2026', views: 6800, likes: 1020, cover: '/art/art-8.svg' },
  { id: 'art_pa3', creator_id: 'cr_meera', category_id: 'paintings', title: 'Study of a Marigold', access: 'free', tags: ['botanical', 'sketch'], medium: 'Graphite & pastel', dimensions: '30 × 40 cm', year: '2025', views: 5400, likes: 880, cover: '/art/art-2.svg' },
  { id: 'art_pa4', creator_id: 'cr_meera', category_id: 'paintings', title: 'Salt, Light, Silence', access: 'premium', tags: ['abstract', 'oil'], medium: 'Acrylic & salt on board', dimensions: '80 × 80 cm', year: '2026', views: 4900, likes: 740, cover: '/art/art-11.svg' },
  { id: 'art_pa5', creator_id: 'cr_meera', category_id: 'paintings', title: 'Sketchbook Pages, Vol. III', access: 'premium', tags: ['sketchbook', 'process'], medium: 'Ink & pencil', dimensions: 'A5 sketchbook', year: '2026', views: 3800, likes: 610, cover: '/art/art-14.svg' },

  // ---------- PHOTOGRAPHY ----------
  { id: 'art_ph1', creator_id: 'cr_rohan', category_id: 'photography', title: 'Calcutta After Rain', access: 'free', tags: ['street', 'monsoon'], camera: 'Leica Q2 · 28mm · f/2 · 1/125s', location: 'Kolkata', views: 11200, likes: 1760, cover: '/art/art-6.svg' },
  { id: 'art_ph2', creator_id: 'cr_rohan', category_id: 'photography', title: 'Night Market Portraits', access: 'premium', tags: ['portrait', 'night'], camera: 'Sony A7 IV · 50mm · f/1.4', location: 'Kolkata', views: 8400, likes: 1290, cover: '/art/art-12.svg' },
  { id: 'art_ph3', creator_id: 'cr_rohan', category_id: 'photography', title: 'The Last Tram', access: 'free', tags: ['documentary', 'black-and-white'], camera: 'Fujifilm X-Pro3 · 35mm', location: 'Kolkata', views: 6300, likes: 960, cover: '/art/art-9.svg' },
  { id: 'art_ph4', creator_id: 'cr_rohan', category_id: 'photography', title: 'Monsoon Collection (24 Frames)', access: 'premium', tags: ['collection', 'monsoon'], camera: 'Mixed · 2024–2026', location: 'West Bengal', views: 5200, likes: 830, cover: '/art/art-1.svg' },

  // ---------- MUSIC ----------
  { id: 'art_m1', creator_id: 'cr_devansh', category_id: 'music', title: 'Kaash (Acoustic Session)', access: 'free', tags: ['acoustic', 'hindi', 'folk'], duration: '3:48', album: 'Room Recordings', lyrics: 'Kaash koi raasta hota\nJo wapas le aata sab kuch...', views: 26400, likes: 4210, cover: '/art/cover-3.svg' },
  { id: 'art_m2', creator_id: 'cr_devansh', category_id: 'music', title: 'Neon Monsoon', access: 'premium', tags: ['lo-fi', 'instrumental'], duration: '4:12', album: 'City Rains', views: 15300, likes: 2380, cover: '/art/art-10.svg' },
  { id: 'art_m3', creator_id: 'cr_devansh', category_id: 'music', title: 'Sitar & Rain (Live)', access: 'premium', tags: ['live', 'hindustani'], duration: '6:24', album: 'Room Recordings', views: 9800, likes: 1590, cover: '/art/art-7.svg' },
  { id: 'art_m4', creator_id: 'cr_devansh', category_id: 'music', title: 'Tere Liye, Reprise', access: 'free', tags: ['romantic', 'hindi'], duration: '3:21', album: 'City Rains', lyrics: 'Tere liye likha ye sur\nHawa ne sun liya...', views: 18900, likes: 2940, cover: '/art/art-3.svg' },
  { id: 'art_m5', creator_id: 'cr_devansh', category_id: 'music', title: 'Midnight Raga EP', access: 'premium', tags: ['ep', 'fusion'], duration: '14:50', album: 'Midnight Raga', views: 7400, likes: 1180, cover: '/art/cover-2.svg' },

  // ---------- STORIES ----------
  { id: 'art_s1', creator_id: 'cr_isha', category_id: 'stories', title: 'The City That Kept Its Secrets', access: 'free', tags: ['fiction', 'magical-realism'], chapters: [{ title: 'Chapter 1: The Ticket', text: 'The train arrived at 11:47 every evening, though no timetable admitted it existed. Meera bought a ticket with a date from last April and stepped into a carriage that smelt of cardamom and wet paper.' }, { title: 'Chapter 2: The Platform', text: 'Nobody on the platform looked up. That was the first rule of the city: never acknowledge what you came here to forget.' }], views: 13400, likes: 1980, cover: '/art/art-5.svg' },
  { id: 'art_s2', creator_id: 'cr_isha', category_id: 'stories', title: 'The Cartographer of Lost Afternoons', access: 'premium', tags: ['fiction', 'literary'], chapters: [{ title: 'Chapter 1: Ink', text: 'He drew maps not of places, but of the hours in which people had been happiest. Some were no bigger than a coin; others swallowed entire neighbourhoods.' }, { title: 'Chapter 2: The Unmapped', text: 'One afternoon remained stubbornly blank. He had lived it himself, and still could not find the colour for it.' }], views: 8900, likes: 1340, cover: '/art/art-13.svg' },
  { id: 'art_s3', creator_id: 'cr_isha', category_id: 'stories', title: 'Letters From a Borrowed House', access: 'free', tags: ['essay', 'memoir'], chapters: [{ title: 'Part I', text: 'Every house we rent lends us a version of ourselves. In the one on Hill Road, I learned to cook dal without salt and to be happy about it.' }], views: 6400, likes: 910, cover: '/art/art-15.svg' },
  { id: 'art_s4', creator_id: 'cr_isha', category_id: 'stories', title: 'A Field Guide to Small Goodbyes', access: 'premium', tags: ['prose', 'reflection'], chapters: [{ title: 'I. The Station', text: 'Goodbyes at stations are honest. There is a departure board, an announcement, a door that closes. The ones in ordinary rooms have no such mercy.' }], views: 5100, likes: 780, cover: '/art/art-8.svg' },

  // ---------- DANCE ----------
  { id: 'art_d1', creator_id: 'cr_kabir', category_id: 'dance', title: 'Monsoon Kathak — First Movement', access: 'free', tags: ['kathak', 'contemporary'], duration: '2:18', views: 10700, likes: 1640, cover: '/art/cover-7.svg' },
  { id: 'art_d2', creator_id: 'cr_kabir', category_id: 'dance', title: 'Fragments of a City (Full Performance)', access: 'premium', tags: ['contemporary', 'stage'], duration: '8:42', views: 6300, likes: 980, cover: '/art/art-12.svg' },
  { id: 'art_d3', creator_id: 'cr_kabir', category_id: 'dance', title: 'Footwork Study No. 4', access: 'premium', tags: ['tutorial', 'kathak'], duration: '5:10', views: 4100, likes: 670, cover: '/art/art-14.svg' },

  // ---------- DIGITAL ART ----------
  { id: 'art_di1', creator_id: 'cr_tara', category_id: 'digital', title: 'Luminous Archipelago', access: 'free', tags: ['3d', 'surreal'], software: 'Blender · Photoshop', views: 14800, likes: 2310, cover: '/art/cover-8.svg' },
  { id: 'art_di2', creator_id: 'cr_tara', category_id: 'digital', title: 'The Glass Conservatory', access: 'premium', tags: ['illustration', 'surreal'], software: 'Procreate', views: 11200, likes: 1750, cover: '/art/art-2.svg' },
  { id: 'art_di3', creator_id: 'cr_tara', category_id: 'digital', title: 'Chromatic Drift Series', access: 'premium', tags: ['generative', 'collection'], software: 'TouchDesigner', views: 7900, likes: 1220, cover: '/art/art-10.svg' },
  { id: 'art_di4', creator_id: 'cr_tara', category_id: 'digital', title: 'Botanical Futures', access: 'free', tags: ['concept-art'], software: 'Procreate', views: 6800, likes: 1040, cover: '/art/art-11.svg' },

  // ---------- FILMS ----------
  { id: 'art_f1', creator_id: 'cr_arjun', category_id: 'films', title: 'Two Stations, One Rain — Short Film', access: 'free', tags: ['short-film', 'drama'], duration: '11:24', views: 12100, likes: 1860, cover: '/art/cover-9.svg' },
  { id: 'art_f2', creator_id: 'cr_arjun', category_id: 'films', title: 'Light Through Old Glass', access: 'premium', tags: ['cinematography', 'essay'], duration: '7:05', views: 5800, likes: 910, cover: '/art/art-9.svg' },
  { id: 'art_f3', creator_id: 'cr_arjun', category_id: 'films', title: 'The Rooftop Conversation', access: 'premium', tags: ['short-film', 'dialogue'], duration: '16:40', views: 4400, likes: 690, cover: '/art/art-6.svg' },

  // ---------- CRAFTS ----------
  { id: 'art_c1', creator_id: 'cr_priya', category_id: 'crafts', title: 'Indigo Block Printing — Beginner Guide', access: 'free', tags: ['textile', 'tutorial'], duration: '9:15', materials: ['Cotton fabric', 'Indigo dye vat', 'Wooden block', 'Salt', 'Gloves'], steps: ['Wash and sun-dry the fabric', 'Dip the block evenly in dye', 'Press firmly in repeating rows', 'Air-dry, then rinse in salt water'], views: 9200, likes: 1410, cover: '/art/cover-10.svg' },
  { id: 'art_c2', creator_id: 'cr_priya', category_id: 'crafts', title: 'Natural Dyes From Kitchen Scraps', access: 'premium', tags: ['natural-dye', 'sustainable'], duration: '14:22', materials: ['Onion skins', 'Turmeric', 'Alum mordant', 'Silk'], steps: ['Simmer skins for 45 minutes', 'Strain and cool the bath', 'Mordant the fabric', 'Dye slowly and rinse'], views: 6100, likes: 960, cover: '/art/art-4.svg' },
  { id: 'art_c3', creator_id: 'cr_priya', category_id: 'crafts', title: 'Hand-Stitched Journal Binding', access: 'premium', tags: ['bookbinding', 'stationery'], duration: '18:03', materials: ['A4 sheets', 'Linen thread', 'Bone folder', 'Cover board'], steps: ['Fold signatures', 'Pierce stations', 'Sew with coptic stitch', 'Glue to cover board'], views: 4700, likes: 730, cover: '/art/art-15.svg' },

  // ---------- OTHER ----------
  { id: 'art_o1', creator_id: 'cr_neil', category_id: 'other', title: 'Ink & Salt: Coastal Calligraphy', access: 'free', tags: ['calligraphy', 'mixed-media'], views: 5900, likes: 890, cover: '/art/art-16.svg' },
  { id: 'art_o2', creator_id: 'cr_neil', category_id: 'other', title: 'Building a Small Installation', access: 'premium', tags: ['installation', 'process'], views: 3400, likes: 520, cover: '/art/art-7.svg' },
  { id: 'art_o3', creator_id: 'cr_neil', category_id: 'other', title: 'Botanical Ink Recipes', access: 'premium', tags: ['diy', 'ink'], views: 3900, likes: 610, cover: '/art/art-1.svg' },
]

export function buildSeed() {
  const pwUser = hashPassword('Demo@123')
  const pwCreator = hashPassword('Creator@123')
  const pwAdmin = hashPassword('Admin@123')

  const profiles = [
    { id: 'usr_admin', email: 'admin@kalasphere.app', password_hash: pwAdmin, full_name: 'Kala Admin', mobile: '+91 90000 00001', avatar: '/art/av-1.svg', role: 'admin', location: 'New Delhi', bio: 'Platform steward.', created_at: daysAgo(210) },
    { id: 'usr_aarav', email: 'user@kalasphere.app', password_hash: pwUser, full_name: 'Aarav Mehta', mobile: '+91 98765 43210', avatar: '/art/av-1.svg', role: 'user', location: 'Mumbai', bio: 'Collector of quiet verses and rainy photographs.', created_at: daysAgo(120) },
    { id: 'usr_meera', email: 'meera.u@kalasphere.app', password_hash: pwUser, full_name: 'Meera Nair', mobile: '+91 98765 43211', avatar: '/art/av-4.svg', role: 'user', location: 'Kochi', bio: '', created_at: daysAgo(90) },
    { id: 'usr_kabir', email: 'kabir.u@kalasphere.app', password_hash: pwUser, full_name: 'Kabir Shah', mobile: '+91 98765 43212', avatar: '/art/av-7.svg', role: 'user', location: 'Ahmedabad', bio: '', created_at: daysAgo(60) },
    ...CREATOR_DEFS.map((c, i) => ({
      id: c.id,
      email: c.email,
      password_hash: pwCreator,
      full_name: c.name,
      mobile: `+91 98${String(100 + i).padStart(2, '0')} 01${String(200 + i).padStart(3, '0')}`,
      avatar: c.avatar,
      role: 'creator',
      location: c.location,
      bio: c.bio,
      created_at: daysAgo(180 - i * 8),
    })),
  ]

  const creators = CREATOR_DEFS.map((c, i) => ({
    id: c.id,
    user_id: c.id,
    stage_name: c.stage,
    cover_image: c.cover,
    avatar: c.avatar,
    categories: c.categories,
    bio: c.bio,
    location: c.location,
    social_links: c.socials,
    portfolio: c.portfolio,
    subscription_price: c.price,
    approved: c.approved,
    onboarding_complete: c.approved,
    payout_details: c.approved ? { method: 'bank', bank: 'HDFC •••• 4412', account_holder: c.name } : null,
    followers_count: c.followers,
    subscribers_count: Math.round(c.followers * 0.085),
    monthly_views: c.monthlyViews,
    total_views: c.monthlyViews * 11,
    created_at: daysAgo(180 - i * 8),
  }))

  const artworks = ART_DEFS.map((a, i) => {
    const creator = CREATOR_DEFS.find((c) => c.id === a.creator_id)
    const isPoem = a.category_id === 'poetry'
    const lines = isPoem ? a.poem.split('\n').filter(Boolean) : []
    const preview = isPoem
      ? lines.slice(0, 2).join('\n') + (a.access === 'premium' ? '\n\n…' : '')
      : a.access === 'premium'
        ? 'Preview available — subscribe to experience the full work.'
        : ''
    return {
      id: a.id,
      creator_id: a.creator_id,
      creator_name: creator.stage,
      category_id: a.category_id,
      title: a.title,
      description: a.description || (isPoem ? `A ${a.language.toLowerCase()} poem by ${creator.stage}.` : `${a.tags.join(', ')} by ${creator.stage}.`),
      type: ({ poetry: 'poem', paintings: 'painting', photography: 'photo', music: 'music', stories: 'story', dance: 'video', digital: 'digital', films: 'video', crafts: 'tutorial', other: 'other' })[a.category_id],
      access: a.access,
      language: a.language || (a.category_id === 'poetry' ? 'English' : null),
      tags: a.tags || [],
      cover_image: a.cover,
      poem: isPoem ? a.poem : null,
      preview,
      content: isPoem ? a.poem : (a.chapters ? JSON.stringify(a.chapters) : (a.steps ? JSON.stringify(a.steps) : a.description)),
      media_url: isPoem ? `/audio/recitation-${(i % 4) + 1}.wav` : null,
      allow_download: a.access === 'free',
      metadata: {
        duration: a.duration || null,
        album: a.album || null,
        lyrics: a.lyrics || null,
        medium: a.medium || null,
        dimensions: a.dimensions || null,
        year: a.year || null,
        camera: a.camera || null,
        location: a.location || null,
        chapters: a.chapters || null,
        materials: a.materials || null,
        steps: a.steps || null,
        software: a.software || null,
      },
      views: a.views,
      likes_count: a.likes,
      comments_count: 0,
      featured: Boolean(a.featured),
      editor_pick: Boolean(a.editor_pick),
      status: 'published',
      published: true,
      created_at: daysAgo((i * 2) % 45 + 1),
      updated_at: daysAgo((i * 2) % 45 + 1),
    }
  })

  const artwork_media = artworks.map((a) => ({
    id: `med_${a.id}`,
    artwork_id: a.id,
    url: a.media_url || a.cover_image,
    kind: a.media_url ? 'audio' : 'image',
    mime: a.media_url ? 'audio/wav' : 'image/svg+xml',
    is_preview: a.access === 'premium',
    created_at: a.created_at,
  }))

  // Demo user (Aarav) has an active all-access membership and a creator subscription
  const subscriptions = [
    { id: 'sub_1', user_id: 'usr_aarav', creator_id: 'cr_ananya', price_inr: 49, status: 'active', current_period_end: daysAhead(18), created_at: daysAgo(12), auto_renew: true },
    { id: 'sub_2', user_id: 'usr_meera', creator_id: 'cr_devansh', price_inr: 99, status: 'active', current_period_end: daysAhead(9), created_at: daysAgo(21), auto_renew: true },
    { id: 'sub_3', user_id: 'usr_kabir', creator_id: 'cr_zoya', price_inr: 59, status: 'expired', current_period_end: daysAgo(4), created_at: daysAgo(34), auto_renew: false },
  ]

  const platform_memberships = [
    { id: 'pm_1', user_id: 'usr_aarav', plan: 'yearly', amount_inr: 1499, status: 'active', current_period_end: daysAhead(347), created_at: daysAgo(18), auto_renew: true },
  ]

  const payments = [
    { id: 'pay_1', user_id: 'usr_aarav', amount_inr: 1499, currency: 'INR', purpose: 'all_access', plan: 'yearly', creator_id: null, status: 'paid', provider: 'simulated', provider_order_id: 'order_demo_kala_001', provider_payment_id: 'pay_demo_kala_001', created_at: daysAgo(18), paid_at: daysAgo(18) },
    { id: 'pay_2', user_id: 'usr_aarav', amount_inr: 49, currency: 'INR', purpose: 'creator_subscription', plan: 'monthly', creator_id: 'cr_ananya', status: 'paid', provider: 'simulated', provider_order_id: 'order_demo_kala_002', provider_payment_id: 'pay_demo_kala_002', created_at: daysAgo(12), paid_at: daysAgo(12) },
    { id: 'pay_3', user_id: 'usr_meera', amount_inr: 99, currency: 'INR', purpose: 'creator_subscription', plan: 'monthly', creator_id: 'cr_devansh', status: 'paid', provider: 'simulated', provider_order_id: 'order_demo_kala_003', provider_payment_id: 'pay_demo_kala_003', created_at: daysAgo(21), paid_at: daysAgo(21) },
    { id: 'pay_4', user_id: 'usr_kabir', amount_inr: 59, currency: 'INR', purpose: 'creator_subscription', plan: 'monthly', creator_id: 'cr_zoya', status: 'paid', provider: 'simulated', provider_order_id: 'order_demo_kala_004', provider_payment_id: 'pay_demo_kala_004', created_at: daysAgo(34), paid_at: daysAgo(34) },
    { id: 'pay_5', user_id: 'usr_aarav', amount_inr: 199, currency: 'INR', purpose: 'all_access', plan: 'monthly', creator_id: null, status: 'failed', provider: 'simulated', provider_order_id: 'order_demo_kala_005', provider_payment_id: null, created_at: daysAgo(52), paid_at: null },
  ]

  const likes = [
    { id: 'lk_1', user_id: 'usr_aarav', artwork_id: 'art_p1', created_at: daysAgo(3) },
    { id: 'lk_2', user_id: 'usr_aarav', artwork_id: 'art_m1', created_at: daysAgo(5) },
    { id: 'lk_3', user_id: 'usr_aarav', artwork_id: 'art_pa1', created_at: daysAgo(8) },
    { id: 'lk_4', user_id: 'usr_meera', artwork_id: 'art_p4', created_at: daysAgo(2) },
    { id: 'lk_5', user_id: 'usr_kabir', artwork_id: 'art_p2', created_at: daysAgo(6) },
  ]

  const comments = [
    { id: 'cm_1', artwork_id: 'art_p1', user_id: 'usr_meera', parent_id: null, body: 'The second stanza felt like a photograph of my childhood verandah. Beautiful.', created_at: daysAgo(3) },
    { id: 'cm_2', artwork_id: 'art_p1', user_id: 'cr_ananya', parent_id: 'cm_1', body: 'Thank you so much, Meera — that is exactly what I hoped it would feel like.', created_at: daysAgo(3) },
    { id: 'cm_3', artwork_id: 'art_p2', user_id: 'usr_kabir', parent_id: null, body: '"The gentle folding of a restless day" — I will carry this line with me.', created_at: daysAgo(4) },
    { id: 'cm_4', artwork_id: 'art_p4', user_id: 'usr_aarav', parent_id: null, body: 'Zoya ji, your recitation gives me goosebumps every single time.', created_at: daysAgo(2) },
    { id: 'cm_5', artwork_id: 'art_m1', user_id: 'usr_aarav', parent_id: null, body: 'The room acoustics on this take are perfect. Please release more.', created_at: daysAgo(5) },
    { id: 'cm_6', artwork_id: 'art_pa1', user_id: 'usr_meera', parent_id: null, body: 'That wash of indigo in the sky is extraordinary.', created_at: daysAgo(1) },
  ]

  const follows = [
    { id: 'fl_1', follower_id: 'usr_aarav', creator_id: 'cr_ananya', created_at: daysAgo(40) },
    { id: 'fl_2', follower_id: 'usr_aarav', creator_id: 'cr_zoya', created_at: daysAgo(30) },
    { id: 'fl_3', follower_id: 'usr_aarav', creator_id: 'cr_devansh', created_at: daysAgo(25) },
    { id: 'fl_4', follower_id: 'usr_meera', creator_id: 'cr_ananya', created_at: daysAgo(12) },
    { id: 'fl_5', follower_id: 'usr_kabir', creator_id: 'cr_meera', created_at: daysAgo(9) },
  ]

  const bookmarks = [
    { id: 'bm_1', user_id: 'usr_aarav', artwork_id: 'art_p2', created_at: daysAgo(4) },
    { id: 'bm_2', user_id: 'usr_aarav', artwork_id: 'art_ph1', created_at: daysAgo(7) },
  ]

  const notifications = [
    { id: 'ntf_1', user_id: 'usr_aarav', type: 'content', title: 'New poem from Ananya', body: '“Dhoop Aur Yaadein” is now available for subscribers.', link: '/art/art_p18', read: false, created_at: daysAgo(1) },
    { id: 'ntf_2', user_id: 'usr_aarav', type: 'subscription', title: 'All-Access active', body: 'Your KALASPHERE All-Access membership renews in 347 days.', link: '/dashboard?tab=membership', read: false, created_at: daysAgo(18) },
    { id: 'ntf_3', user_id: 'usr_aarav', type: 'social', title: 'Meera liked your comment', body: 'On “Barish Ka Intezaar”.', link: '/art/art_p1', read: true, created_at: daysAgo(3) },
    { id: 'ntf_4', user_id: 'cr_ananya', type: 'earnings', title: 'New subscriber', body: 'Aarav Mehta subscribed for ₹49/month.', link: '/studio?tab=monetization', read: false, created_at: daysAgo(12) },
  ]

  const reading_history = [
    { id: 'rh_1', user_id: 'usr_aarav', artwork_id: 'art_p1', progress: 100, last_position: 0, updated_at: daysAgo(1) },
    { id: 'rh_2', user_id: 'usr_aarav', artwork_id: 'art_p2', progress: 65, last_position: 0, updated_at: daysAgo(2) },
    { id: 'rh_3', user_id: 'usr_aarav', artwork_id: 'art_m1', progress: 42, last_position: 0, updated_at: daysAgo(3) },
    { id: 'rh_4', user_id: 'usr_aarav', artwork_id: 'art_s1', progress: 50, last_position: 1, updated_at: daysAgo(5) },
  ]

  const playlists = [
    { id: 'pl_1', user_id: 'usr_aarav', name: 'Rainy Evening', description: 'Poetry and acoustic tracks for the monsoon.', artwork_ids: ['art_p1', 'art_m1', 'art_p2', 'art_m4'], created_at: daysAgo(14) },
    { id: 'pl_2', user_id: 'usr_aarav', name: 'Late Night Verses', description: '', artwork_ids: ['art_p3', 'art_p8', 'art_p12'], created_at: daysAgo(8) },
  ]

  const creator_earnings = payments.filter((p) => p.status === 'paid' && p.creator_id).map((p, i) => ({
    id: `ce_${p.id}`,
    creator_id: p.creator_id,
    payment_id: p.id,
    gross_inr: p.amount_inr,
    platform_fee_inr: Math.round(p.amount_inr * 0.2),
    net_inr: Math.round(p.amount_inr * 0.8),
    created_at: p.paid_at || daysAgo(i + 1),
  }))

  const payouts = [
    { id: 'po_1', creator_id: 'cr_ananya', amount_inr: 1960, status: 'processed', method: 'Bank transfer •••• 4412', created_at: daysAgo(30), processed_at: daysAgo(28) },
    { id: 'po_2', creator_id: 'cr_ananya', amount_inr: 2310, status: 'processed', method: 'Bank transfer •••• 4412', created_at: daysAgo(14), processed_at: daysAgo(12) },
    { id: 'po_3', creator_id: 'cr_devansh', amount_inr: 3180, status: 'pending', method: 'Bank transfer •••• 8821', created_at: daysAgo(3), processed_at: null },
  ]

  const reports = [
    { id: 'rp_1', artwork_id: 'art_o2', reporter_id: 'usr_kabir', reason: 'Copyright concern', details: 'Requested a source attribution check on the background texture.', status: 'open', resolution: '', created_at: daysAgo(2) },
    { id: 'rp_2', artwork_id: 'art_p17', reporter_id: 'usr_meera', reason: 'Inappropriate comment', details: 'Spammy link in a reply.', status: 'reviewing', resolution: '', created_at: daysAgo(4) },
  ]

  return {
    profiles, creators, categories: CATEGORIES, artworks, artwork_media,
    subscriptions, platform_memberships, payments, likes, comments, follows,
    bookmarks, notifications, reading_history, playlists, creator_earnings,
    payouts, reports,
    settings: { allAccessMonthly: 199, allAccessYearly: 1499, creatorMin: 29, creatorMax: 299, platformFeePercent: 20 },
  }
}

if (process.argv[1] && process.argv[1].endsWith('seed.js')) {
  const { resetStore } = await import('./store.js')
  const db = resetStore()
  console.log(`Seeded demo database: ${db.profiles.length} profiles, ${db.creators.length} creators, ${db.artworks.length} artworks.`)
}
