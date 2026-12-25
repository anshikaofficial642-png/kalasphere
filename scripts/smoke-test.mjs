const BASE = process.env.KALASPHERE_API || 'http://127.0.0.1:4000/api'
let passed = 0
let failed = 0

async function req(path, { method = 'GET', body, token } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = await res.json().catch(() => ({}))
  return { status: res.status, data }
}

function check(name, cond, detail = '') {
  if (cond) { passed++; console.log(`  ✓ ${name}`) }
  else { failed++; console.log(`  ✗ ${name} ${detail}`) }
}

async function main() {
  console.log(`KALASPHERE API smoke test — ${BASE}`)

  const health = await req('/health')
  check('health endpoint', health.status === 200 && health.data.service === 'kalasphere-api')

  const cats = await req('/categories')
  check('10 art categories', cats.status === 200 && cats.data.data.length === 10)
  const home = await req('/home')
  check('home rails', home.status === 200 && home.data.hero.length > 0 && home.data.categories.length === 10)

  // --- Premium content protection ---
  const anon = await req('/artworks/art_p3')
  check('premium poem hidden from anonymous', anon.data.data.locked === true && !anon.data.data.poem && !anon.data.data.content, JSON.stringify(anon.data.data))
  const anonRecite = await req('/poetry/recitation/art_p3')
  check('premium recitation 402 for anonymous', anonRecite.status === 402)
  const anonStory = await req('/artworks/art_s2')
  check('premium chapters stripped from anonymous', anonStory.data.data.locked === true && !anonStory.data.data.metadata?.chapters)
  const anonText = await req('/poetry/translate', { method: 'POST', body: { artworkId: 'art_p3', targetLanguage: 'English' } })
  check('premium poem cannot be translated by anonymous', anonText.status === 402)

  // --- Signup & auth ---
  const email = `smoke${Date.now()}@kalasphere.app`
  const reg = await req('/auth/signup', {
    method: 'POST',
    body: { email, password: 'Test@1234', fullName: 'Smoke Explorer', role: 'user' },
  })
  check('user signup', reg.status === 201 && Boolean(reg.data.token), JSON.stringify(reg.data))
  const token = reg.data.token

  const me = await req('/auth/me', { token })
  check('auth/me returns profile & entitlements', me.status === 200 && me.data.user.email === email && me.data.entitlements.allAccess === false)
  const lockedForNew = await req('/artworks/art_p3', { token })
  check('premium locked for free user', lockedForNew.data.data.locked === true)

  // --- Checkout: failed, successful, duplicate protection ---
  const order = await req('/payments/create-order', { method: 'POST', token, body: { purpose: 'creator_subscription', creatorId: 'cr_ananya' } })
  check('create simulated creator order', order.status === 201 && order.data.simulated === true && order.data.payment.amount_inr === 49, JSON.stringify(order.data))
  const idemKey = `smoke-idem-${Date.now()}`
  const idem = await req('/payments/create-order', { method: 'POST', token, body: { purpose: 'creator_subscription', creatorId: 'cr_ananya', idempotencyKey: idemKey } })
  const idem2 = await req('/payments/create-order', { method: 'POST', token, body: { purpose: 'creator_subscription', creatorId: 'cr_ananya', idempotencyKey: idemKey } })
  check('idempotency key reuses same order', idem.data.payment.id === idem2.data.payment.id && idem2.data.reused === true)

  const failedPay = await req('/payments/verify', { method: 'POST', token, body: { paymentId: order.data.payment.id, outcome: 'failed' } })
  check('failed payment grants no access', failedPay.data.activated === false)
  const stillLocked = await req('/artworks/art_p3', { token })
  check('premium still locked after failed payment', stillLocked.data.data.locked === true)

  const order2 = await req('/payments/create-order', { method: 'POST', token, body: { purpose: 'creator_subscription', creatorId: 'cr_ananya' } })
  const paid = await req('/payments/verify', { method: 'POST', token, body: { paymentId: order2.data.payment.id, outcome: 'success' } })
  check('successful payment unlocks creator', paid.data.activated === true)
  const unlocked = await req('/artworks/art_p3', { token })
  check('premium poem readable after subscription', unlocked.data.data.locked === false && Boolean(unlocked.data.data.poem))
  const recite = await req('/poetry/recitation/art_p3', { token })
  check('premium recitation readable after subscription', recite.status === 200 && Boolean(recite.data.data.url))

  const duplicate = await req('/payments/create-order', { method: 'POST', token, body: { purpose: 'creator_subscription', creatorId: 'cr_ananya' } })
  check('prevents duplicate subscription charge', duplicate.status === 409 && duplicate.data.code === 'ALREADY_ACTIVE')

  const allAccess = await req('/payments/create-order', { method: 'POST', token, body: { purpose: 'all_access', plan: 'yearly' } })
  const paidAll = await req('/payments/verify', { method: 'POST', token, body: { paymentId: allAccess.data.payment.id, outcome: 'success' } })
  check('all-access activation works', paidAll.data.activated === true && paidAll.data.entitlements.allAccess === true)
  const otherCreator = await req('/artworks/art_m2', { token })
  check('all-access unlocks other creator premium', otherCreator.data.data.locked === false)
  const duplicateAll = await req('/payments/create-order', { method: 'POST', token, body: { purpose: 'all_access', plan: 'monthly' } })
  check('prevents duplicate all-access charge', duplicateAll.status === 409)

  const subs = await req('/me/subscriptions', { token })
  check('me/subscriptions returns both types', subs.data.data.subscriptions.length >= 1 && subs.data.data.memberships.length >= 1)
  const payments = await req('/me/payments', { token })
  check('me/payments returns receipts', payments.data.data.length >= 3 && Boolean(payments.data.data[0].receipt_id))
  const entitlements = await req('/me/entitlements', { token })
  check('me/entitlements', entitlements.data.data.allAccess === true)

  // --- Social & personalization ---
  const like = await req('/artworks/art_p1/like', { method: 'POST', token })
  check('like toggles on', like.data.liked === true)
  const unlike = await req('/artworks/art_p1/like', { method: 'DELETE', token })
  check('unlike toggles off', unlike.data.liked === false)
  const bookmark = await req('/artworks/art_p2/bookmark', { method: 'POST', token })
  check('bookmark works', bookmark.data.bookmarked === true)
  const follow = await req('/creators/cr_zoya/follow', { method: 'POST', token })
  check('follow works', follow.data.followed === true)
  const comment = await req('/artworks/art_p1/comments', { method: 'POST', token, body: { body: 'A lovely verse for the monsoon.' } })
  check('comment works', comment.status === 201 && comment.data.data.author_name === 'Smoke Explorer')
  const reply = await req('/artworks/art_p1/comments', { method: 'POST', token, body: { body: 'Agreed!', parent_id: comment.data.data.id } })
  check('comment reply works', reply.status === 201 && reply.data.data.parent_id === comment.data.data.id)
  const progress = await req('/artworks/art_p1/progress', { method: 'PUT', token, body: { progress: 64, last_position: 5 } })
  check('reading progress saved', progress.status === 200 && progress.data.progress === 64)
  const library = await req('/me/library', { token })
  check('me/library aggregates bookmarks/history', library.data.bookmarks.length >= 1 && library.data.history.length >= 1)
  const notif = await req('/notifications', { token })
  check('notifications endpoint', notif.status === 200 && Array.isArray(notif.data.data))
  const readAll = await req('/notifications/read', { method: 'PATCH', token })
  check('mark all notifications read', readAll.data.ok === true)
  const playlist = await req('/playlists', { method: 'POST', token, body: { name: 'Rainy Evening', artwork_ids: ['art_p1', 'art_p2'] } })
  check('playlist creation', playlist.status === 201 && playlist.data.data.name === 'Rainy Evening')
  const report = await req('/reports', { method: 'POST', token, body: { artworkId: 'art_p1', reason: 'Test report', details: 'smoke' } })
  check('report submission', report.status === 201)

  // --- AI & language ---
  const chat = await req('/ai/kala', { method: 'POST', body: { message: 'I want romantic Hindi shayari' } })
  check('KALA chatbot responds', chat.status === 200 && String(chat.data.data.reply || '').length > 20, JSON.stringify(chat.data))
  const word = await req('/poetry/word-meaning', { method: 'POST', body: { word: 'Serenity' } })
  check('word meaning tool responds', word.status === 200 && word.data.data.synonyms.length > 0)
  const translate = await req('/poetry/translate', { method: 'POST', body: { text: 'Serenity is not the absence of noise', targetLanguage: 'Hindi' } })
  check('translation tool responds', translate.status === 200 && Boolean(translate.data.data.translation))

  // --- Creator Studio ---
  const creatorLogin = await req('/auth/login', { method: 'POST', body: { email: 'ananya@kalasphere.app', password: 'Creator@123' } })
  const ctoken = creatorLogin.data.token
  check('creator login', creatorLogin.status === 200 && creatorLogin.data.creator.stage_name === 'Ananya')
  const studio = await req('/studio/overview', { token: ctoken })
  check('creator studio overview', studio.status === 200 && studio.data.stats.followersCount > 0)
  const studioWorks = await req('/studio/artworks', { token: ctoken })
  check('creator studio artworks', studioWorks.status === 200 && studioWorks.data.data.length > 0)
  const newArt = await req('/studio/artworks', {
    method: 'POST', token: ctoken,
    body: { title: 'Test Premium Verse', category_id: 'poetry', access: 'premium', language: 'Hindi', poem: 'पहली पंक्ति\nदूसरी पंक्ति\nतीसरी पंक्ति', tags: ['test'] },
  })
  check('creator premium upload', newArt.status === 201 && Boolean(newArt.data.data.id), JSON.stringify(newArt.data))
  const anonNew = await req(`/artworks/${newArt.data.data.id}`)
  check('new premium upload protected publicly', anonNew.data.data.locked === true && !anonNew.data.data.poem)
  const delArt = await req(`/studio/artworks/${newArt.data.data.id}`, { method: 'DELETE', token: ctoken })
  check('creator delete own upload', delArt.status === 200)
  const studioForbidden = await req('/studio/overview', { token })
  check('studio protected from normal user', studioForbidden.status === 403)

  // --- Admin ---
  const adminLogin = await req('/auth/login', { method: 'POST', body: { email: 'admin@kalasphere.app', password: 'Admin@123' } })
  const atoken = adminLogin.data.token
  const over = await req('/admin/overview', { token: atoken })
  check('admin overview', over.status === 200 && over.data.stats.users > 0)
  const adminUsers = await req('/admin/users', { token: atoken })
  check('admin users', adminUsers.status === 200 && adminUsers.data.data.length > 0)
  const adminReports = await req('/admin/reports', { token: atoken })
  check('admin reports include submitted report', adminReports.status === 200 && adminReports.data.data.some((r) => r.reason === 'Test report'))
  const adminSettings = await req('/admin/settings', { token: atoken })
  check('admin settings', adminSettings.status === 200 && adminSettings.data.data.allAccessMonthly > 0)
  const forbidden = await req('/admin/overview', { token })
  check('admin route protected from normal user', forbidden.status === 403)

  console.log(`\nResult: ${passed} passed, ${failed} failed`)
  process.exit(failed ? 1 : 0)
}

main().catch((e) => { console.error(e); process.exit(1) })
