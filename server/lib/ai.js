import { config } from '../config.js'
import { all } from '../db/repository.js'

const DICTIONARY = {
  serenity: {
    word: 'Serenity', pronunciation: '/səˈrenɪti/', partOfSpeech: 'noun',
    meaning: 'A state of calm, peacefulness, and untroubled stillness.',
    synonyms: ['tranquillity', 'calm', 'stillness', 'composure', 'peace'],
    antonyms: ['turmoil', 'agitation', 'restlessness'],
    simple: 'When your mind is quiet and nothing feels rushed or worried.',
    hindi: 'शांति, प्रशांतता, मन की शांतता',
    context: 'In the poem, “Serenity is not the absence of noise”, it means inner calm even when the world is busy.',
    translation: { hi: 'प्रशांतता', ur: 'سکون', en: 'Serenity' },
  },
  monsoon: {
    word: 'Monsoon', pronunciation: '/mɒnˈsuːn/', partOfSpeech: 'noun',
    meaning: 'A seasonal wind bringing heavy rains, especially in South Asia.',
    synonyms: ['rainy season', 'rain', 'downpour', 'seasonal rain'],
    simple: 'The yearly rainy season that washes over India and neighbouring regions.',
    hindi: 'मानसून, वर्षा ऋतु, बारिश का मौसम',
    context: 'Often used in poetry as a symbol of longing, renewal, and nostalgia.',
    translation: { hi: 'वर्षा ऋतु', ur: 'مانسون / برسات', en: 'Monsoon' },
  },
  longing: {
    word: 'Longing', pronunciation: '/ˈlɒŋɪŋ/', partOfSpeech: 'noun',
    meaning: 'A deep, persistent desire or yearning for someone or something.',
    synonyms: ['yearning', 'wistfulness', 'desire', 'craving', 'nostalgia'],
    simple: 'Missing something so much that it quietly aches.',
    hindi: 'लालसा, विरह, तड़प, याद',
    context: 'In shayari, longing frequently describes the pain of separation (विरह).',
    translation: { hi: 'लालसा', ur: 'تڑپ / اشتیاق', en: 'Longing' },
  },
  ghazal: {
    word: 'Ghazal', pronunciation: '/ˈɡʌzəl/', partOfSpeech: 'noun',
    meaning: 'A classical Urdu/Hindi lyric poem of couplets with a recurring refrain (radif) and rhyme (qafia).',
    synonyms: ['lyric', 'couplet poem', 'oda'],
    simple: 'A traditional poem made of independent two-line verses linked by rhyme and a repeated ending phrase.',
    hindi: 'ग़ज़ल',
    context: 'Often performed with music; each sher (couplet) can stand on its own.',
    translation: { hi: 'ग़ज़ल', ur: 'غزل', en: 'Ghazal' },
  },
  shayari: {
    word: 'Shayari', pronunciation: '/ʃəˈjɑːri/', partOfSpeech: 'noun',
    meaning: 'The art of composing or reciting short, expressive verse, usually in Hindi or Urdu.',
    synonyms: ['poetry', 'verse', 'couplets'],
    simple: 'Short, heartfelt poems or couplets shared in Hindi/Urdu.',
    hindi: 'शायरी',
    context: 'KALASPHERE’s Poetry & Shayari category features Hindi, Urdu, English and Sanskrit verse.',
    translation: { hi: 'शायरी', ur: 'شاعری', en: 'Poetry' },
  },
  serenity2: null,
  सन्नाटा: {
    word: 'सन्नाटा', pronunciation: 'sannāṭā', partOfSpeech: 'noun',
    meaning: 'Deep silence; a hush in which even small sounds become noticeable.',
    synonyms: ['खामोशी', 'मौन', 'शांति'],
    simple: 'A silence so complete that you can almost hear the air.',
    hindi: 'गहरा सन्नाटा, पूर्ण मौन',
    context: 'In “Barish Ka Intezaar”, the line “सन्नाटा भी तो एक तरह का गीत है” turns silence into a song.',
    translation: { hi: 'सन्नाटा', ur: 'خاموشی', en: 'Silence' },
  },
  ख़ुशबू: {
    word: 'ख़ुशबू', pronunciation: 'khuśbū', partOfSpeech: 'noun',
    meaning: 'A pleasant fragrance or scent, often tied to memory.',
    synonyms: ['सुगंध', 'महक', 'खुशबू'],
    simple: 'A lovely smell that reminds you of a person or place.',
    hindi: 'सुगंध, मनभावनी महक',
    context: 'Used in “Tere Naam Ki Khushboo” to make a memory feel physically present.',
    translation: { hi: 'सुगंध', ur: 'خوشبو', en: 'Fragrance' },
  },
  विरह: {
    word: 'विरह', pronunciation: 'virah', partOfSpeech: 'noun',
    meaning: 'Separation from a loved one; the ache of being apart.',
    synonyms: ['बिछड़न', 'अलगाव', 'वियोग'],
    simple: 'The feeling of being separated from someone you love.',
    hindi: 'बिछड़न, वियोग',
    context: 'A central emotion in Hindi and Urdu shayari.',
    translation: { hi: 'विरह', ur: 'جدائی / ہجر', en: 'Separation' },
  },
}

async function callGemini(system, prompt) {
  if (!config.gemini.configured) return null
  try {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 12000)
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${config.gemini.model}:generateContent?key=${config.gemini.apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
        }),
        signal: controller.signal,
      }
    )
    clearTimeout(timer)
    if (!res.ok) return null
    const data = await res.json()
    return data?.candidates?.[0]?.content?.parts?.[0]?.text || null
  } catch {
    return null
  }
}

export async function getWordMeaning(rawWord, poemText = '') {
  const word = String(rawWord || '').trim().replace(/[.,!?;:"'()[\]{}।॥،؟]/g, '')
  if (!word) return { error: 'Select a word first.' }
  const key = word.toLowerCase()
  const entry = DICTIONARY[key] || DICTIONARY[word]
  if (entry) return { ...entry, source: 'dictionary' }

  const aiText = await callGemini(
    'You are a literary lexicographer for KALASPHERE, an art platform. Return concise valid JSON only with keys: word, pronunciation, partOfSpeech, meaning, synonyms (array), simple, hindi, context, translation (object with hi, ur, en).',
    `Explain the word "${word}" as used in this poem excerpt: "${String(poemText).slice(0, 600)}"`
  )
  if (aiText) {
    try {
      const json = JSON.parse(aiText.replace(/^```json\s*/i, '').replace(/```$/i, '').trim())
      return { word, ...json, source: 'gemini' }
    } catch { /* fall through to demo fallback */ }
  }

  const isDevanagari = /[\u0900-\u097F]/.test(word)
  return {
    word,
    pronunciation: isDevanagari ? 'Hindi / Devanagari' : `/${key}/`,
    partOfSpeech: 'word',
    meaning: `A word appearing in this poem${isDevanagari ? ' (Hindi/Sanskrit script)' : ''}. Tap another word to explore more.`,
    synonyms: [],
    simple: 'Use the surrounding lines and the poet’s recitation to feel its shade of meaning in context.',
    hindi: 'कविता के संदर्भ में अर्थ समझें',
    context: `Appears in the selected poem. In demo mode, only curated words have full dictionary entries (try “Serenity”, “monsoon”, “longing”, “ghazal”, “सन्नाटा”, “ख़ुशबू”).`,
    translation: { hi: '—', ur: '—', en: word },
    source: 'demo-fallback',
  }
}

export async function translateText(text, targetLanguage) {
  const ai = await callGemini(
    'You are a literary translator for KALASPHERE. Preserve tone and poetic imagery. Return only the translation.',
    `Translate the following into ${targetLanguage}: "${text}"`
  )
  if (ai) return { translation: ai, source: 'gemini' }

  const PHRASES = {
    'जब बारिश आएगी, खिड़की से पूछूँगा': 'When the rain comes, I will ask the window',
    'सन्नाटा भी तो एक तरह का गीत है': 'Even silence is a kind of song',
    'Serenity is not the absence of noise': 'शांति शोर की अनुपस्थिति नहीं है',
    'A cup of tea. A patient shaft of light.': 'एक कप चाय। रोशनी की एक धीमी किरण।',
  }
  const key = String(text || '').trim()
  if (PHRASES[key]) {
    return {
      translation: PHRASES[key],
      source: 'dictionary',
      note: targetLanguage === 'hi' ? 'Hindi translation' : 'English translation',
    }
  }
  return {
    translation: 'Full translation is available when a Gemini API key is configured. In demo mode, curated lines have instant translations.',
    source: 'demo-fallback',
  }
}

const KALA_RULES = [
  {
    test: /romantic|shayari|poem|poetry|kavita|ग़ज़ल|गजल|sher|कविता/,
    reply: 'For romantic Hindi & Urdu shayari, I love Ananya Sharma’s “Barish Ka Intezaar” and Zoya Farooqi’s “Ghazal: Shab-e-Intizar”. Both are free to read — open Poetry & Shayari and filter by language or mood.',
    suggestions: [{ label: 'Romantic Hindi shayari', to: '/category/poetry?language=Hindi' }, { label: 'Meet Ananya', to: '/creator/cr_ananya' }],
  },
  {
    test: /subscribe|subscription|premium|unlock|all.access|membership|plan|price|₹|rs\./,
    reply: 'There are three access levels: Free (browse and enjoy free art), Individual Creator Subscriptions (e.g. ₹49–₹99/month for one artist’s exclusives), and KALASPHERE All-Access (₹199/month or ₹1,499/year for eligible premium art across participating creators). You are never charged twice for content already included.',
    suggestions: [{ label: 'View membership plans', to: '/membership' }, { label: 'My subscriptions', to: '/dashboard?tab=subscriptions' }],
  },
  {
    test: /pay|payment|razorpay|checkout|refund|upi|card|failed/,
    reply: 'Checkout is currently a clearly labelled simulated payment flow in demo mode — no real money is charged. Once Razorpay credentials are added, payments are verified server-side with signature checks and webhooks.',
    suggestions: [{ label: 'Membership & billing', to: '/membership' }, { label: 'Payment history', to: '/dashboard?tab=payments' }],
  },
  {
    test: /creator|artist|become|upload|publish|studio|earn|monetis|monetiz/,
    reply: 'Artists can apply from “Become a Creator”, complete payment onboarding, then use Creator Studio to upload free or premium work, set a monthly price (₹29–₹299), and track followers, subscribers and earnings.',
    suggestions: [{ label: 'Become a Creator', to: '/signup?role=creator' }, { label: 'Explore creators', to: '/creators' }],
  },
  {
    test: /word|meaning|synonym|translate|definition|difficult|serenity|समझ|अर्थ/,
    reply: 'Open any poem and click or select a word to see its meaning, synonyms, simple English & Hindi explanation, contextual use, and translation. Try “Serenity” in Ananya’s “Serenity in Small Rooms”.',
    suggestions: [{ label: 'Read Serenity in Small Rooms', to: '/art/art_p2' }],
  },
  {
    test: /music|song|sing|audio|listen|playlist|mood/,
    reply: 'Devansh Rao’s acoustic sessions and lo-fi monsoon tracks are waiting in Music & Singing. Try “Kaash (Acoustic Session)” for a rainy evening.',
    suggestions: [{ label: 'Music & Singing', to: '/category/music' }, { label: 'Kaash (Acoustic Session)', to: '/art/art_m1' }],
  },
  {
    test: /paint|sketch|photo|camera|film|dance|craft|digital|story|stories/,
    reply: 'KALASPHERE has 10 dedicated categories — Paintings, Photography, Music, Stories, Dance, Digital Art, Short Films, Crafts, Poetry and More — each with its own viewing experience.',
    suggestions: [{ label: 'Explore categories', to: '/categories' }, { label: 'Explore all art', to: '/explore' }],
  },
  {
    test: /search|find|discover|trending|popular|recommend|new/,
    reply: 'Use Explore to filter by category, language, free/premium and popularity, or tap the search icon to look up artists, poems, songs and more. Trending This Week on the homepage is a great starting point.',
    suggestions: [{ label: 'Explore art', to: '/explore' }, { label: 'Home', to: '/' }],
  },
  {
    test: /login|sign in|signin|sign up|signup|account|password|profile/,
    reply: 'You can sign in or create a User or Creator account from the top navigation. In demo mode, try user@kalasphere.app / Demo@123, ananya@kalasphere.app / Creator@123, or admin@kalasphere.app / Admin@123.',
    suggestions: [{ label: 'Sign in', to: '/login' }, { label: 'Sign up', to: '/signup' }],
  },
  {
    test: /hello|hi|hey|namaste|help|what can you do|who are you/,
    reply: 'Namaste! I’m KALA, your art companion. I can help you discover artwork and poets, explain membership plans, guide you through subscriptions and payments, or clarify a tricky word in a poem. What shall we explore?',
    suggestions: [{ label: 'Romantic Hindi shayari', to: '/category/poetry?language=Hindi' }, { label: 'Membership plans', to: '/membership' }],
  },
]

export async function chatWithKala(message, user = null) {
  const text = String(message || '').trim()
  if (!text) return { reply: 'Tell me what kind of art or help you are looking for.', suggestions: [] }

  const ai = await callGemini(
    'You are KALA, the warm, concise art concierge of KALASPHERE (Where Every Art Finds Its Audience). Help users navigate the platform, discover artists and art, understand free/creator/all-access memberships, payments, becoming a creator, and poem word meanings. Mention that demo payments are simulated. Keep replies under 90 words. Never reveal premium poem text.',
    `User says: ${text}`
  )
  if (ai) return { reply: ai, suggestions: [], source: 'gemini' }

  const hit = KALA_RULES.find((r) => r.test.test(text.toLowerCase()))
  if (hit) return { ...hit, source: 'predefined' }

  // Dynamic artist lookup from real catalog data
  const catalog = all('creators')
  const matchingCreator = catalog.find((c) => c.approved && (c.stage_name.toLowerCase().includes(text.toLowerCase()) || c.bio.toLowerCase().includes(text.toLowerCase())))
  if (matchingCreator) {
    return {
      reply: `${matchingCreator.stage_name} — ${matchingCreator.bio} Followers: ${matchingCreator.followers_count.toLocaleString('en-IN')}, subscription ₹${matchingCreator.subscription_price}/month.`,
      suggestions: [{ label: `Visit ${matchingCreator.stage_name}`, to: `/creator/${matchingCreator.id}` }],
      source: 'catalog',
    }
  }

  return {
    reply: `I can guide you through ${text.includes('?') ? 'that' : 'KALASPHERE'} — try asking about romantic Hindi shayari, recommended artists, how subscriptions or All-Access work, becoming a creator, or the meaning of a word in a poem.`,
    suggestions: [{ label: 'Browse categories', to: '/categories' }, { label: 'See membership', to: '/membership' }],
    source: 'predefined',
  }
}
