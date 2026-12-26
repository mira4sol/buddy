import { execFileSync, spawn } from 'child_process'
import { readFileSync, readdirSync } from 'fs'
import net from 'net'
import path from 'path'
import { config } from 'dotenv'
import postgres from 'postgres'
import { startFakeGoogle } from './fake-google'
import type { FakeProfile } from './fake-google'

/*
 * npm run test:api
 *
 * Calls every endpoint over HTTP and checks the answers. It runs the real API
 * on a spare port against its own database (quad_test, rebuilt and dropped each
 * run), so your data is never touched. Sign-in goes through the real Google
 * callback with a stand-in for Google, which is how the seeded user gets their
 * JWT cookie. The run fails if any route in src/routes was never called.
 */

config({ quiet: true })
const root = path.resolve(__dirname, '..')
const TEST_DB = 'quad_test'
const CLIENT = 'http://localhost:3000'
const CLIENT_ID = 'test.apps.googleusercontent.com'
const SEEDED = 'seeded.moderator@miva.edu.ng'
const SEEDED_ADMIN = 'seeded.admin@gmail.com'

// ---- Small test kit ----

let passed = 0
const failures: Array<string> = []
const check = (name: string, ok: boolean, detail?: unknown) => {
  if (ok) {
    passed += 1
    console.log(`  ✓ ${name}`)
  } else {
    failures.push(name)
    console.log(`  ✗ ${name}${detail === undefined ? '' : `\n      ${JSON.stringify(detail)?.slice(0, 400)}`}`)
  }
}
const section = (name: string) => console.log(`\n${name}`)

// Assertions poke at JSON of many shapes, so this one script reads it untyped.
type Json = any
type Reply = { status: number; data: Json; code?: string; message: string; headers: Headers }

let api = ''
const called = new Set<string>()

const request = async (method: string, url: string, options: { cookie?: string; body?: unknown; origin?: string; raw?: string } = {}): Promise<Reply> => {
  called.add(`${method} ${url.split('?')[0]}`)
  const response = await fetch(`${api}${url}`, {
    method,
    redirect: 'manual',
    headers: {
      ...(options.cookie ? { cookie: options.cookie } : {}),
      ...(options.origin ? { origin: options.origin } : {}),
      ...(options.body !== undefined || options.raw !== undefined ? { 'content-type': 'application/json' } : {}),
    },
    body: options.raw ?? (options.body === undefined ? undefined : JSON.stringify(options.body)),
  })
  const text = await response.text()
  const json: Json = response.headers.get('content-type')?.includes('json') ? JSON.parse(text) : {}
  return { status: response.status, data: json.data, code: json.code, message: json.message, headers: response.headers }
}

/** A signed-in browser. */
const as = (cookie: string) => ({
  cookie,
  get: (url: string) => request('GET', url, { cookie }),
  post: (url: string, body?: unknown) => request('POST', url, { cookie, body }),
  put: (url: string, body?: unknown) => request('PUT', url, { cookie, body }),
  patch: (url: string, body?: unknown) => request('PATCH', url, { cookie, body }),
  del: (url: string) => request('DELETE', url, { cookie }),
})
type Person = ReturnType<typeof as>

const expect = (name: string, reply: Reply, status: number, code?: string) =>
  check(name, reply.status === status && (code === undefined || reply.code === code), { got: reply.status, code: reply.code, message: reply.message })

// ---- Environment ----

const freePort = () =>
  new Promise<number>((resolve, reject) => {
    const probe = net.createServer()
    probe.once('error', reject)
    probe.listen(0, '127.0.0.1', () => {
      const address = probe.address()
      probe.close(() => (address && typeof address === 'object' ? resolve(address.port) : reject(new Error('No port'))))
    })
  })

const main = async () => {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not set in server/.env')
  const adminUrl = new URL(process.env.DATABASE_URL)
  adminUrl.search = ''
  const testUrl = new URL(adminUrl)
  adminUrl.pathname = '/postgres'
  testUrl.pathname = `/${TEST_DB}`
  const maintenance = postgres(adminUrl.toString(), { max: 1, onnotice: () => undefined })
  await maintenance`drop database if exists ${maintenance(TEST_DB)} with (force)`

  const google = await startFakeGoogle(CLIENT_ID)
  const port = await freePort()
  const env = {
    ...process.env,
    NODE_ENV: 'test',
    PORT: String(port),
    DATABASE_URL: testUrl.toString(),
    FRONTEND_URL: CLIENT,
    CLIENT_ORIGINS: CLIENT,
    JWT_SECRET: 'only-for-the-endpoint-tests-0123456789abcdef',
    GOOGLE_CLIENT_ID: CLIENT_ID,
    GOOGLE_CLIENT_SECRET: 'test',
    GOOGLE_REDIRECT_URI: `http://localhost:${port}/api/v1/auth/google/callback`,
    GOOGLE_TEST_URL: google.url,
    SEED_ADMIN_EMAIL: SEEDED_ADMIN,
    SEED_MODERATOR_EMAIL: SEEDED,
  }
  const tsx = path.join(root, 'node_modules/.bin/tsx')
  const runScript = (...args: Array<string>) => execFileSync(tsx, args, { cwd: root, env, stdio: ['ignore', 'pipe', 'inherit'] }).toString()

  let server: ReturnType<typeof spawn> | undefined
  let sql: ReturnType<typeof postgres> | undefined
  try {
    section('Database')
    runScript('src/db/migrate.ts')
    check('migrations apply to an empty database', true)
    const firstSeed = runScript('src/db/seed/index.ts')
    const tokenMatch = firstSeed.match(/http:\/\/localhost:3000\/join\/([a-z0-9]+)/)
    const adminInviteToken = tokenMatch?.[1] ?? ''
    check('seed runs and prints full admin invite link', firstSeed.includes('8 courses') && adminInviteToken.length >= 6, firstSeed)
    const secondSeed = runScript('src/db/seed/index.ts')
    check(
      'seed can run twice without changing anything and reuses admin invite',
      secondSeed.includes('already there') && secondSeed.includes(`/join/${adminInviteToken}`),
      secondSeed
    )

    server = spawn(process.execPath, ['--import', 'tsx', 'src/index.ts'], { cwd: root, env, stdio: ['ignore', 'pipe', 'inherit'] })
    await new Promise<void>((resolve, reject) => {
      server?.stdout?.on('data', (chunk: Buffer) => chunk.toString().includes('listening') && resolve())
      server?.once('exit', (code) => reject(new Error(`The API exited early (${code})`)))
    })
    api = `http://localhost:${port}/api/v1`
    sql = postgres(testUrl.toString(), { max: 2 })

    await tests({ sql, issue: google.issue, makeAdmin: (email) => runScript('src/db/admin.ts', email), adminInviteToken })
    checkCoverage()
  } finally {
    server?.kill()
    if (server && server.exitCode === null) await new Promise((resolve) => server?.once('exit', resolve))
    await sql?.end()
    google.stop()
    await maintenance`drop database if exists ${maintenance(TEST_DB)} with (force)`
    await maintenance.end()
  }

  console.log(`\n${passed} checks passed, ${failures.length} failed`)
  for (const name of failures) console.log(`  ✗ ${name}`)
  if (failures.length > 0) process.exitCode = 1
}

// ---- Every route in src/routes must have been called ----

const mounts: Record<string, string> = { admin: '/admin', auth: '/auth', classes: '/classes/:classId', feed: '/posts', health: '/health', me: '' }

const checkCoverage = () => {
  section('Coverage')
  const routes = readdirSync(path.join(root, 'src/routes')).flatMap((file) => {
    const mount = mounts[file.split('.')[0]]
    if (mount === undefined) throw new Error(`Tell test-api.ts where ${file} is mounted`)
    const source = readFileSync(path.join(root, 'src/routes', file), 'utf8')
    return [...source.matchAll(/\.(get|post|put|patch|delete)\(\s*'([^']+)'/g)].map(
      ([, method, route]) => `${method.toUpperCase()} ${`${mount}${route}`.replace(/(.)\/$/, '$1')}`
    )
  })
  const missed = routes.filter((route) => {
    const pattern = new RegExp(`^${route.replace(/:\w+/g, '[^/]+')}$`)
    return ![...called].some((c) => pattern.test(c))
  })
  check(`all ${routes.length} routes were called`, routes.length > 0 && missed.length === 0, missed)
}

// ---- The tests ----

type Kit = {
  sql: ReturnType<typeof postgres>
  issue: (profile: FakeProfile, nonce: string) => string
  makeAdmin: (email: string) => string
  adminInviteToken: string
}

const cookieFrom = (reply: Reply, name: string) =>
  reply.headers.getSetCookie().find((c) => c.startsWith(`${name}=`) && !c.startsWith(`${name}=;`))

const tests = async ({ sql, issue, makeAdmin, adminInviteToken }: Kit) => {
  /** The whole Google round trip. Returns the callback's answer. */
  const signIn = async (profile: Partial<FakeProfile> & { email: string }, invite?: string, tamper?: { state?: string; nonce?: string }) => {
    const start = await request('GET', `/auth/google${invite ? `?invite=${invite}` : ''}`)
    const url = new URL(start.headers.get('location') ?? '')
    const full = { sub: `sub-${profile.email}`, name: 'Test Student', hd: 'miva.edu.ng', picture: 'https://example.com/a.png', ...profile }
    const code = issue(full, tamper?.nonce ?? url.searchParams.get('nonce') ?? '')
    const state = tamper?.state ?? url.searchParams.get('state') ?? ''
    const cookie = cookieFrom(start, 'quad_sign_in')?.split(';')[0]
    return { start, url, done: await request('GET', `/auth/google/callback?code=${code}&state=${state}`, { cookie }) }
  }
  const session = async (profile: Partial<FakeProfile> & { email: string }, invite?: string) => {
    const { done } = await signIn(profile, invite)
    const cookie = cookieFrom(done, 'quad_session')
    if (!cookie) throw new Error(`Sign-in failed: ${done.headers.get('location')}`)
    return as(cookie.split(';')[0])
  }
  const errorOf = (reply: Reply) => new URL(reply.headers.get('location') ?? '').searchParams.get('error')

  section('Public')
  expect('GET /health', await request('GET', '/health'), 200)
  expect('no cookie is a 401', await request('GET', '/me'), 401, 'UNAUTHENTICATED')
  expect('a made-up cookie is a 401', await as('quad_session=abc.def.ghi').get('/me'), 401, 'UNAUTHENTICATED')
  expect('broken JSON is a 400', await request('POST', '/auth/sign-out', { raw: '{oops' }), 400)
  expect('unknown invite is a 404', await request('GET', '/auth/invites/nosuchlink22'), 404)

  section('Google sign-in')
  const first = await signIn({ email: SEEDED, name: 'Seeded Moderator' })
  check('redirects to Google with state, nonce and PKCE', first.start.status === 302 && ['state', 'nonce', 'code_challenge'].every((k) => first.url.searchParams.get(k)))
  check('seeded user signs in and lands in the app', first.done.status === 302 && first.done.headers.get('location') === `${CLIENT}/`, first.done.headers.get('location'))
  const setCookie = cookieFrom(first.done, 'quad_session') ?? ''
  check('session cookie lasts 30 weeks', setCookie.includes(`Max-Age=${30 * 7 * 86_400}`), setCookie.replace(/=[^;]+/, '=…'))
  check('session cookie is httpOnly and SameSite=Lax', /HttpOnly/i.test(setCookie) && /SameSite=Lax/i.test(setCookie))
  const jwt = JSON.parse(Buffer.from(setCookie.split('=')[1].split('.')[1], 'base64url').toString())
  check('JWT itself expires after 30 weeks', Math.abs(jwt.exp - jwt.iat - 30 * 7 * 86_400) < 5)
  check('login without invite omits Google hd hint so admins and other unis can pick accounts', first.url.searchParams.get('hd') === null)
  check('a gmail account without an invite is refused', errorOf((await signIn({ email: 'someone@gmail.com', hd: undefined })).done) === 'INVITE_REQUIRED')
  check('a seeded Miva account not hosted by Miva is refused', errorOf((await signIn({ email: SEEDED, hd: undefined })).done) === 'DOMAIN_NOT_ALLOWED')
  check('an unverified address is refused', errorOf((await signIn({ email: 'x@miva.edu.ng', email_verified: false })).done) === 'EMAIL_UNVERIFIED')
  check('a new student without a link is refused', errorOf((await signIn({ email: 'new@miva.edu.ng' })).done) === 'INVITE_REQUIRED')
  check('a dead link is refused', errorOf((await signIn({ email: 'new@miva.edu.ng' }, 'nosuchlink22')).done) === 'INVITE_INVALID')
  check('a changed state is refused', errorOf((await signIn({ email: SEEDED }, undefined, { state: 'x' })).done) === 'SIGN_IN_EXPIRED')
  check('a changed nonce is refused', errorOf((await signIn({ email: SEEDED }, undefined, { nonce: 'x' })).done) === 'SIGN_IN_EXPIRED')
  check('another Google account with the same email is refused', errorOf((await signIn({ email: SEEDED, sub: 'other' })).done) === 'ACCOUNT_MISMATCH')
  check('cancelling at Google returns to login', errorOf(await request('GET', '/auth/google/callback?error=access_denied')) === 'CANCELLED')

  const mod: Person = as(setCookie.split(';')[0])
  expect('an unknown route is a 404', await mod.get('/nope'), 404, 'NOT_FOUND')
  section('Setup and profile')
  const me = await mod.get('/me')
  expect('GET /me', me, 200)
  check('name and photo come from Google', me.data.name === 'Seeded Moderator' && me.data.avatar === 'https://example.com/a.png')
  check('seeded as moderator in Study group 1', me.data.class.role === 'moderator' && me.data.class.group.name === 'Study group 1')
  check(
    'class is AI, 100L second semester starting 2027-01-11 (pre-semester currentWeek === 0)',
    me.data.class.department === 'Artificial Intelligence' &&
      me.data.class.term.level === 100 &&
      me.data.class.term.semester === 2 &&
      me.data.class.term.startsOn === '2027-01-11' &&
      me.data.class.term.endsOn === '2027-04-11' &&
      me.data.class.term.currentWeek === 0 &&
      me.data.class.term.status === 'upcoming',
    me.data.class.term
  )
  check('opening the app gives the daily XP', me.data.dailyXp === 5)
  check('only once a day', (await mod.get('/me')).data.dailyXp === 0)
  check('needs setup first', me.data.needsSetup === true)
  const setup = await mod.get('/me/setup')
  check('setup offers study groups 1 to 7 in order', setup.data.groups.map((g: Json) => g.name).join() === Array.from({ length: 7 }, (_, i) => `Study group ${i + 1}`).join())
  const group1 = setup.data.groups[0].id
  expect('setup rejects a bad number', await mod.post('/me/setup', { whatsapp: '12345', groupId: group1 }), 400, 'VALIDATION')
  expect('setup needs a group', await mod.post('/me/setup', { whatsapp: '08031234567', groupId: null }), 400, 'GROUP_REQUIRED')
  expect('setup works', await mod.post('/me/setup', { whatsapp: '0803 123 4567', groupId: group1 }), 200)
  check('number is stored in one format', (await mod.get('/me')).data.whatsapp === '+2348031234567')
  expect('setup only runs once', await mod.post('/me/setup', { whatsapp: '08031234567', groupId: group1 }), 409, 'SETUP_DONE')
  check('PATCH /me takes a foreign number', (await mod.patch('/me', { whatsapp: '+44 7911 123456' })).data.whatsapp === '+447911123456')
  expect('PATCH /me rejects a landline', await mod.patch('/me', { whatsapp: '0123 456 7890' }), 400)

  const classId: string = me.data.class.id
  const klass = `/classes/${classId}`
  section('Courses (seeded)')
  const list = (await mod.get('/courses')).data
  check('8 courses, 18 units, 12 weeks each', list.length === 8 && list.reduce((s: number, c: Json) => s + c.units, 0) === 18 && list.every((c: Json) => c.weeks.length === 12))
  const lectures = list.flatMap((c: Json) => c.weeks.flatMap((w: Json) => w.lectures))
  check('171 lectures plus one title-only week', lectures.length === 172 && lectures.filter((l: Json) => l.title === null).length === 1, lectures.length)
  check('links from both folders', lectures.some((l: Json) => l.url && l.pdfUrl && l.pdfFileUrl))
  check('COS 102 has two assessments after week 4', list.find((c: Json) => c.code === 'COS 102').weeks[3].assessments.length === 2)

  section('Class invite links')
  const made = await mod.post(`${klass}/invites`, { label: 'Test link', expiresOn: null })
  expect('moderator makes a link', made, 201)
  expect('a past expiry is refused', await mod.post(`${klass}/invites`, { label: 'Old link', expiresOn: '2020-01-01' }), 400)
  const preview = await request('GET', `/auth/invites/${made.data.token}`)
  check(
    'public preview shows the class and university domain rule',
    preview.data.kind === 'class' &&
      preview.data.department === 'Artificial Intelligence' &&
      preview.data.status === 'active' &&
      preview.data.emailDomain === 'miva.edu.ng' &&
      preview.data.strictDomain === true
  )
  const mivaAttempt = await signIn({ email: 'someone@gmail.com', hd: undefined }, made.data.token)
  check('strict Miva class link hints hd=miva.edu.ng to Google', mivaAttempt.url.searchParams.get('hd') === 'miva.edu.ng')
  check('a gmail account is refused on Miva strict class link', errorOf(mivaAttempt.done) === 'DOMAIN_NOT_ALLOWED')
  check('a miva address without Workspace hd is refused on Miva link', errorOf((await signIn({ email: 'x@miva.edu.ng', hd: undefined }, made.data.token)).done) === 'DOMAIN_NOT_ALLOWED')
  check('a look-alike domain is refused on Miva link', errorOf((await signIn({ email: 'x@evilmiva.edu.ng' }, made.data.token)).done) === 'DOMAIN_NOT_ALLOWED')
  const ada = await session({ email: 'ada@miva.edu.ng', name: 'Ada Student' }, made.data.token)
  const bola = await session({ email: 'bola@miva.edu.ng', name: 'Bola Student' }, made.data.token)
  const adaMe = (await ada.get('/me')).data
  const bolaMe = (await bola.get('/me')).data
  check('a new student joins the class and needs setup', adaMe.class.id === classId && adaMe.class.role === 'student' && adaMe.needsSetup)
  await ada.post('/me/setup', { whatsapp: '+2348031234568', groupId: setup.data.groups[1].id })
  const links = (await mod.get(`${klass}/invites`)).data
  check('uses are counted', links[0].uses === 2, links)
  expect('students can’t see class links', await ada.get(`${klass}/invites`), 403)
  expect('revoke', await mod.post(`${klass}/invites/${made.data.id}/revoke`), 200)
  check('revoked link stops sign-ups', errorOf((await signIn({ email: 'late@miva.edu.ng' }, made.data.token)).done) === 'INVITE_INVALID')
  check('existing accounts still sign in', (await signIn({ email: 'ada@miva.edu.ng', name: 'Ada Student' })).done.headers.get('location') === `${CLIENT}/`)

  section('Ticks, XP and the week read')
  const week = (c: Json, n: number) => c.weeks[n - 1]
  const tickWeek = async (who: Person, c: Json, n: number) => {
    let last: Json
    for (const l of week(c, n).lectures) last = (await who.put(`/progress/${l.id}`)).data
    return last
  }
  const multi = list.find((c: Json) => week(c, 1).lectures.length > 1)
  const [l1, ...rest] = week(multi, 1).lectures
  const one = await ada.put(`/progress/${l1.id}`)
  check('one lecture of several gives no week XP yet', one.status === 200 && one.data.xp === 0 && !one.data.weekDone)
  const answers = await Promise.all(rest.map((l: Json) => ada.put(`/progress/${l.id}`)))
  check('finishing the week gives 50 XP once, even with parallel ticks', answers.reduce((s, a) => s + a.data.xp, 0) === 50, answers.map((a) => a.data))
  check('ticking again gives nothing', (await ada.put(`/progress/${l1.id}`)).data.xp === 0)
  check('unticking takes the week XP back', (await ada.del(`/progress/${l1.id}`)).data.xp === -50)
  check('unticking again changes nothing', (await ada.del(`/progress/${l1.id}`)).data.xp === 0)
  check('reticking gives it again', (await ada.put(`/progress/${l1.id}`)).data.xp === 50)
  const exam = list.flatMap((c: Json) => c.weeks).find((w: Json) => w.assessments.length).assessments[0]
  check('an assessment gives more: 100 XP', (await ada.put(`/progress/${exam.id}`)).data.xp === 100)
  check('read week is 0 until every course’s week 1 is done', (await ada.get('/progress')).data.readWeek === 0)
  for (const c of list) for (const n of [1, 2]) await tickWeek(ada, c, n)
  await tickWeek(ada, list[0], 4)
  check('week 2 everywhere plus week 4 of one course is still week 2', (await ada.get('/progress')).data.readWeek === 2)
  expect('someone else’s item id is a 404', await ada.put('/progress/00000000-0000-4000-8000-000000000000'), 404)
  expect('a bad id is a 400', await ada.put('/progress/nope'), 400)
  await tickWeek(bola, list[0], 1)

  section('Ranks, stars and stats')
  const board = (await mod.get('/leaderboard?sort=xp&period=all')).data
  check('sorted by XP', board.length === 3 && board[0].name === 'Ada Student' && board.every((r: Json, i: number) => i === 0 || board[i - 1].xp >= r.xp), board)
  check('Ada: 17 weeks x 50 + 100 + 5 = 955 XP', board[0].xp === 955, board[0])
  const byWeek = (await mod.get('/leaderboard?sort=week&period=week')).data
  check('sorted by week, with everyone’s week read', byWeek[0].readWeek === 2 && byWeek.slice(1).every((r: Json) => r.readWeek === 0))
  expect('a bad sort is a 400', await mod.get('/leaderboard?sort=nope'), 400)
  const groups = (await mod.get('/leaderboard/groups')).data
  check('study groups ranked by weekly XP', groups[0].name === 'Study group 2' && groups[0].xp === 955 && groups[0].readToday === 1, groups)
  const stars = (await ada.get('/leaderboard/stars')).data
  check('star readers', stars[0].name === 'Ada Student' && stars[0].points > 0 && stars.length === 3)
  const stats = (await ada.get('/me/stats')).data
  check('level, coins, streak, badges and team', stats.level === 4 && stats.coins === 95 && stats.streak.current === 1 && stats.badges.some((b: Json) => b.id === 'rocket' && b.earned) && stats.team.name === 'Study group 2' && stats.weekRank === 1, stats)
  check('stars have five factors', stats.stars.factors.length === 5)
  // Tie-break check: Moderator ("Mod Leader") and Bola ("Bola Student") — if Mod reached the same XP earlier, Mod stays ahead of Bola despite 'M' > 'B'.
  const todayLagos = new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Lagos' })
  const earlier = new Date(Date.now() - 60_000)
  await sql`update xp_events set created_at = ${earlier} where user_id = ${me.data.id}`
  const modTieXp = (await mod.get('/leaderboard?sort=xp&period=week')).data
  const bolaRow = modTieXp.find((r: Json) => r.userId === bolaMe.id)
  const modRow = modTieXp.find((r: Json) => r.userId === me.data.id)
  if (bolaRow && modRow && bolaRow.xp > modRow.xp) {
    await sql`insert into xp_events (user_id, kind, xp, day, created_at) values (${me.data.id}, 'assessment', ${bolaRow.xp - modRow.xp}, ${todayLagos}::date, ${earlier})`
    const tiedBoard = (await mod.get('/leaderboard?sort=xp&period=week')).data
    const modPos = tiedBoard.findIndex((r: Json) => r.userId === me.data.id)
    const bolaPos = tiedBoard.findIndex((r: Json) => r.userId === bolaMe.id)
    check('first person to reach a tied XP stays ranked above later arrivals', modPos !== -1 && bolaPos !== -1 && modPos < bolaPos, tiedBoard)
    await sql`delete from xp_events where user_id = ${me.data.id} and kind = 'assessment'`
  }
  const yesterday = new Date(Date.now() - 86_400_000).toLocaleDateString('en-CA', { timeZone: 'Africa/Lagos' })
  await sql`insert into xp_events (user_id, kind, xp, day) values (${me.data.id}, 'daily_login', 5, ${yesterday}::date) on conflict do nothing`
  const modStats = (await mod.get('/me/stats')).data
  const boardAfterLogin = (await mod.get('/leaderboard?sort=xp&period=all')).data
  check(
    'daily check-ins count toward streak and activeDays even with zero ticks',
    modStats.streak.current === 2 &&
      modStats.streak.best === 2 &&
      modStats.activeDays.includes(yesterday) &&
      boardAfterLogin.find((r: Json) => r.userId === me.data.id)?.streak === 2,
    { modStats, boardAfterLogin }
  )
  const modViewsAda = (await mod.get(`/users/${adaMe.id}/profile`)).data
  check(
    'moderator sees student profile with full courses progress and contact info',
    modViewsAda.name === 'Ada Student' &&
      modViewsAda.email === 'ada@miva.edu.ng' &&
      modViewsAda.whatsapp === '+2348031234568' &&
      modViewsAda.readWeek === 2 &&
      modViewsAda.courses.length === 8 &&
      modViewsAda.stats.xp === 955,
    modViewsAda
  )
  const bolaViewsAda = (await bola.get(`/users/${adaMe.id}/profile`)).data
  check(
    'signed-in student with profile link sees courses progress but not private contact details',
    bolaViewsAda.name === 'Ada Student' &&
      bolaViewsAda.email === null &&
      bolaViewsAda.whatsapp === null &&
      bolaViewsAda.courses.length === 8 &&
      bolaViewsAda.readWeek === 2,
    bolaViewsAda
  )
  expect('unknown profile id is a 404', await mod.get('/users/00000000-0000-4000-8000-000000000000/profile'), 404)
  expect('bad profile id is a 400', await mod.get('/users/not-a-uuid/profile'), 400)

  section('Nudges and notifications')
  await sql`update item_ticks set completed_at = now() - interval '9 days' where user_id = ${bolaMe.id}`
  const quiet = (await ada.get('/classmates/quiet')).data
  check('quiet classmates are listed', quiet.length === 1 && quiet[0].userId === bolaMe.id && !quiet[0].nudgedToday, quiet)
  expect('nudge', await ada.post(`/classmates/${bolaMe.id}/nudge`), 200)
  expect('one nudge a day', await ada.post(`/classmates/${bolaMe.id}/nudge`), 409, 'NUDGE_LIMIT')
  expect('not yourself', await ada.post(`/classmates/${adaMe.id}/nudge`), 400)
  check('the list remembers', (await ada.get('/classmates/quiet')).data[0].nudgedToday === true)
  const bell = (await bola.get('/me/notifications')).data
  check('Bola sees it', bell.length === 1 && bell[0].type === 'nudge' && bell[0].actor === 'Ada Student' && !bell[0].read)
  check('unread count', (await bola.get('/me')).data.unread === 1)
  expect('mark read', await bola.post('/me/notifications/read'), 200)
  check('count clears', (await bola.get('/me')).data.unread === 0)

  section('Feed')
  check('wins stay out of the default feed', (await mod.get('/posts')).data.items.length === 0)
  const feed = (await mod.get('/posts?filter=wins&limit=5')).data
  check('finished weeks post themselves, newest first, in pages', feed.items.length === 5 && feed.items[0].kind === 'win' && feed.nextCursor)
  const seen = new Set<string>(feed.items.map((p: Json) => p.id))
  for (let cursor = feed.nextCursor; cursor; ) {
    const page = (await mod.get(`/posts?filter=wins&limit=5&cursor=${encodeURIComponent(cursor)}`)).data
    for (const p of page.items) seen.add(p.id)
    cursor = page.nextCursor
  }
  check('paging reaches all 18 wins without repeats', seen.size === 18, seen.size)
  expect('a bad cursor is a 400', await mod.get('/posts?cursor=zzz'), 400)
  const note = await ada.post('/posts', { body: 'Week 4 formulas, 100% useful' })
  expect('post a note', note, 201)
  expect('empty notes are refused', await ada.post('/posts', { body: '  ' }), 400)
  check('my group only', (await mod.get('/posts?scope=group')).data.items.length === 0 && (await ada.get('/posts?scope=group')).data.items[0].id === note.data.id)
  expect('react', await mod.put(`/posts/${note.data.id}/reaction`), 200)
  await mod.put(`/posts/${note.data.id}/reaction`)
  check('a reaction counts once', (await mod.get('/posts')).data.items[0].reactions === 1 && (await mod.get('/posts')).data.items[0].reacted)
  expect('take it back', await mod.del(`/posts/${note.data.id}/reaction`), 200)
  const reply = await bola.post(`/posts/${note.data.id}/replies`, { body: 'Thank you!' })
  expect('reply', reply, 201)
  const replied = (await ada.get('/me/notifications')).data[0]
  check('author is notified, with the kind of post', replied.type === 'reply' && replied.postKind === 'note', replied)
  check('replies list', (await ada.get(`/posts/${note.data.id}/replies`)).data[0].body === 'Thank you!')
  expect('others can’t delete a reply', await ada.del(`/posts/replies/${reply.data.id}`), 403)
  expect('its author can', await bola.del(`/posts/replies/${reply.data.id}`), 200)
  await sql`update class_members set feed_seen_at = now() - interval '1 day' where user_id = ${bolaMe.id}`
  check('new notes are counted until seen, wins are not', (await bola.get('/me')).data.feedNew === 1)
  expect('mark seen', await bola.post('/posts/seen'), 200)
  check('then zero', (await bola.get('/me')).data.feedNew === 0)
  expect('students can’t delete others’ notes', await bola.del(`/posts/${note.data.id}`), 403)
  expect('students can’t post announcements', await ada.post('/posts', { body: 'Fake alert', tag: 'announcement' }), 403)
  const cos102 = list[0]
  const qPost = await ada.post('/posts', { body: 'How does $O(n \\log n)$ compare here?', tag: 'question', courseId: cos102.id })
  expect('post a course-tagged question', qPost, 201)
  check('new note is not marked edited', (await mod.get('/posts?filter=questions')).data.items[0].editedAt === null)
  expect('others can’t edit your note', await bola.patch(`/posts/${qPost.data.id}`, { body: 'Hijack', tag: 'question', courseId: cos102.id }), 403)
  expect('author can edit own note', await ada.patch(`/posts/${qPost.data.id}`, { body: 'Updated: $$O(n \\log n)$$', tag: 'question', courseId: cos102.id }), 200)
  const filteredQ = (await mod.get(`/posts?filter=questions&courseId=${cos102.id}`)).data
  check(
    'filter by questions and courseId returns the updated post with editedAt and author metadata',
    filteredQ.items.length === 1 &&
      filteredQ.items[0].id === qPost.data.id &&
      filteredQ.items[0].tag === 'question' &&
      filteredQ.items[0].courseId === cos102.id &&
      filteredQ.items[0].authorGroup === 'Study group 2' &&
      filteredQ.items[0].editedAt !== null &&
      filteredQ.items[0].body === 'Updated: $$O(n \\log n)$$',
    filteredQ
  )
  check('all excludes wins', (await mod.get('/posts?filter=all')).data.items.every((p: Json) => p.kind === 'note'))
  check('filter by notes excludes wins', (await mod.get('/posts?filter=notes')).data.items.every((p: Json) => p.kind === 'note'))
  check('filter by wins excludes notes', (await mod.get('/posts?filter=wins')).data.items.every((p: Json) => p.kind === 'win'))
  const announcement = await mod.post('/posts', { body: 'Exam starts Monday', tag: 'announcement' })
  expect('moderator can post announcement', announcement, 201)
  expect('students can’t pin posts', await ada.put(`/posts/${announcement.data.id}/pin`), 403)
  expect('moderator can pin a note', await mod.put(`/posts/${announcement.data.id}/pin`), 200)
  const withPin = (await mod.get('/posts?limit=1')).data
  check('pinned post sorts first and paginates with pinned cursor', withPin.items[0].id === announcement.data.id && withPin.items[0].pinned === true && withPin.nextCursor?.startsWith('p:'), withPin)
  const afterPin = (await mod.get(`/posts?limit=5&cursor=${encodeURIComponent(withPin.nextCursor)}`)).data
  check('page after pinned post contains unpinned posts without repeating the pinned one', afterPin.items.every((p: Json) => p.id !== announcement.data.id), afterPin)
  expect('moderator can unpin a note', await mod.del(`/posts/${announcement.data.id}/pin`), 200)
  expect('cleanup extra feed posts', await mod.del(`/posts/${qPost.data.id}`), 200)
  expect('cleanup announcement', await mod.del(`/posts/${announcement.data.id}`), 200)

  section('Search')
  const found = (await mod.get('/search?q=physics')).data
  check('courses', found.courses.length === 2)
  check('people', (await mod.get('/search?q=bola')).data.people.length === 1)
  check('notes, with % taken literally', (await mod.get(`/search?q=${encodeURIComponent('100%')}`)).data.notes.length === 1 && (await mod.get(`/search?q=${encodeURIComponent('%%')}`)).data.notes.length === 0)
  expect('moderators can delete notes', await mod.del(`/posts/${note.data.id}`), 200)

  section('Class console: courses')
  expect('students are kept out', await ada.get(klass), 403)
  expect('GET class', await mod.get(klass), 200)
  expect('console courses', await mod.get(`${klass}/courses`), 200)
  const course = await mod.post(`${klass}/courses`, { code: 'tst 101', title: 'Test course', units: 2, kind: 'ELECTIVE' })
  check('a new course gets weeks 1 to 12, untitled', course.status === 201 && course.data.code === 'TST 101' && course.data.weeks.length === 12 && course.data.weeks.every((w: Json) => w.title === null))
  check('empty weeks don’t lower anyone’s week', (await ada.get('/progress')).data.readWeek === 2)
  expect('an empty week can’t be ticked', await ada.put(`/progress/${course.data.weeks[0].lectures[0].id}`), 409, 'WEEK_NOT_READY')
  expect('same code twice is refused', await mod.post(`${klass}/courses`, { code: 'TST 101', title: 'Again', units: 2, kind: 'CORE' }), 409, 'COURSE_EXISTS')
  expect('a bad code is refused', await mod.post(`${klass}/courses`, { code: 'maths', title: 'Maths', units: 2, kind: 'CORE' }), 400)
  const coursePath = `${klass}/courses/${course.data.id}`
  check('edit details', (await mod.patch(coursePath, { code: 'TST 102', title: 'Renamed', units: 3, kind: 'CORE' })).data.title === 'Renamed')
  const blank = { url: null, pdfUrl: null, pdfFileUrl: null }
  const lecture = (title: string | null, id?: string) => ({ ...(id ? { id } : {}), title, kind: 'video_lecture', ...blank })
  const own = course.data.weeks[0].lectures[0].id
  const saved = await mod.put(`${coursePath}/weeks/1`, {
    title: 'Getting started', xp: 80,
    lectures: [{ ...lecture('Intro', own), url: 'https://lms.example.com/1' }, lecture('Second')],
    assessments: [{ title: 'Quiz', url: null, xp: 30 }],
  })
  const w1 = saved.data?.weeks[0]
  check('save a week with lectures, XP and an assessment', saved.status === 200 && w1.lectures.length === 2 && w1.lectures[0].id === own && w1.xp === 80 && w1.assessments[0].xp === 30, saved)
  check('a new unread week lowers the week read', (await ada.get('/progress')).data.readWeek === 0)
  await ada.put(`/progress/${own}`)
  check('a week can have its own XP', (await ada.put(`/progress/${w1.lectures[1].id}`)).data.xp === 80)
  check('and so can an assessment', (await ada.put(`/progress/${w1.assessments[0].id}`)).data.xp === 30)
  await bola.put(`/progress/${own}`)
  const bolaXp = async () => (await bola.get('/me/stats')).data.xp
  const before = await bolaXp()
  await mod.put(`${coursePath}/weeks/1`, { title: 'Getting started', xp: 80, lectures: [lecture('Intro', own)], assessments: [] })
  check('removing a lecture finishes the week for those who read the rest', (await bolaXp()) === before + 80)
  expect('a javascript: link is refused', await mod.put(`${coursePath}/weeks/2`, { title: 'X', xp: null, lectures: [{ ...lecture(null), url: 'javascript:alert(1)' }], assessments: [] }), 400)
  expect('two lectures need topics', await mod.put(`${coursePath}/weeks/2`, { title: 'X', xp: null, lectures: [lecture(null), lecture('B')], assessments: [] }), 400)
  expect('another week’s lecture id is refused', await mod.put(`${coursePath}/weeks/2`, { title: 'X', xp: null, lectures: [lecture(null, own)], assessments: [] }), 400, 'STALE_WEEK')
  expect('week 13 doesn’t exist', await mod.put(`${coursePath}/weeks/13`, { title: 'X', xp: null, lectures: [lecture(null)], assessments: [] }), 404)
  const adaXp = (await ada.get('/me/stats')).data.xp
  expect('delete a course', await mod.del(coursePath), 200)
  check('XP already earned stays', (await ada.get('/me/stats')).data.xp === adaXp)
  expect('deleted course is a 404', await mod.del(coursePath), 404)

  section('Class console: XP, groups and people')
  check('change class XP', (await mod.put(`${klass}/xp`, { weekXp: 60, assessmentXp: 150, dailyLoginXp: 10 })).data.weekXp === 60)
  check('new weeks use it', (await tickWeek(ada, list[1], 3)).xp === 60)
  check('old XP is unchanged', (await ada.get('/me/stats')).data.xp === adaXp + 60)
  expect('negative XP is refused', await mod.put(`${klass}/xp`, { weekXp: -1, assessmentXp: 1, dailyLoginXp: 1 }), 400)
  expect('list groups', await mod.get(`${klass}/groups`), 200)
  const g8 = await mod.post(`${klass}/groups`, {})
  check('next group is Study group 8', g8.status === 201 && g8.data.name === 'Study group 8')
  check('rename it', (await mod.patch(`${klass}/groups/${g8.data.id}`, { name: 'Night readers' })).data.name === 'Night readers')
  expect('a taken name is refused', await mod.patch(`${klass}/groups/${g8.data.id}`, { name: 'Study group 1' }), 409, 'DUPLICATE')
  expect('a group with members can’t be deleted', await mod.del(`${klass}/groups/${group1}`), 409, 'GROUP_NOT_EMPTY')
  expect('an empty one can', await mod.del(`${klass}/groups/${g8.data.id}`), 200)
  check('members', (await mod.get(`${klass}/members`)).data.length === 3)
  expect('a moderator can’t appoint moderators', await mod.put(`${klass}/members/${adaMe.id}/role`, { role: 'moderator' }), 403)
  expect('a moderator can’t change the semester', await mod.post(`${klass}/terms`, { level: 200, calendarId: me.data.class.term.calendarId }), 403)
  expect('students can’t move classmates between groups', await ada.put(`${klass}/members/${adaMe.id}/group`, { groupId: group1 }), 403)
  expect('a moderator can’t assign a student who has no group yet', await mod.put(`${klass}/members/${bolaMe.id}/group`, { groupId: group1 }), 409, 'SETUP_PENDING')
  expect('a moderator can’t remove a student from their group', await mod.put(`${klass}/members/${adaMe.id}/group`, { groupId: null }), 403)
  expect('a moderator moves a grouped student to another group', await mod.put(`${klass}/members/${adaMe.id}/group`, { groupId: group1 }), 200)
  check('the moved student sees the new group', (await ada.get('/me')).data.class.group.name === 'Study group 1')
  expect('a moderator moves them back', await mod.put(`${klass}/members/${adaMe.id}/group`, { groupId: setup.data.groups[1].id }), 200)
  expect('admin pages are closed to moderators', await mod.get('/admin/overview'), 403)

  section('App admin & standalone admin invite')
  const adminPreview = await request('GET', `/auth/invites/${adminInviteToken}`)
  check(
    'admin invite preview shows admin kind without leaking email',
    adminPreview.status === 200 && adminPreview.data.kind === 'admin' && adminPreview.data.status === 'active' && adminPreview.data.email === undefined
  )
  const wrongAdmin = await signIn({ email: 'not.invited@gmail.com', hd: undefined }, adminInviteToken)
  check('admin invite omits Google hd hint', wrongAdmin.url.searchParams.get('hd') === null)
  check('wrong email is refused on admin invite', errorOf(wrongAdmin.done) === 'INVITE_EMAIL_MISMATCH')
  const rootAdmin = await session({ email: SEEDED_ADMIN, name: 'Standalone Admin', hd: undefined }, adminInviteToken)
  const rootAdminMe = (await rootAdmin.get('/me')).data
  check(
    'invited Gmail admin signs up standalone (no university/class, no setup)',
    rootAdminMe.isAdmin === true && rootAdminMe.class === null && rootAdminMe.needsSetup === false
  )
  check('claimed admin invite preview is marked used', (await request('GET', `/auth/invites/${adminInviteToken}`)).data.status === 'used')
  check('claimed admin invite cannot be reused', errorOf((await signIn({ email: SEEDED_ADMIN, hd: undefined }, adminInviteToken)).done) === 'INVITE_INVALID')
  check('returning Gmail admin signs in via /login', (await signIn({ email: SEEDED_ADMIN, name: 'Standalone Admin', hd: undefined })).done.headers.get('location') === `${CLIENT}/`)

  const boss = await session({ email: 'boss@miva.edu.ng', name: 'App Admin' }, (await mod.post(`${klass}/invites`, { label: 'Admin link', expiresOn: null })).data.token)
  makeAdmin('boss@miva.edu.ng')
  check('db:admin makes an admin at once', (await boss.get('/me')).data.isAdmin === true)
  const overview = (await boss.get('/admin/overview')).data
  check('overview', overview.users === 5 && overview.activeToday === 5 && overview.daily.length === 14 && overview.daily[13].students === 5 && overview.signups.at(-1).users === 5, overview)
  check(
    'recent sign-ups are ordered newest first (last-in at the top)',
    overview.recent[0].name === 'App Admin' &&
      overview.recent.every((u: Json, i: number) => i === 0 || overview.recent[i - 1].joinedAt >= u.joinedAt),
    overview.recent
  )
  const people = (await boss.get('/admin/users')).data
  check('users, with XP and last active day', people.length === 5 && people.find((u: Json) => u.id === adaMe.id).xp > 900 && people.every((u: Json) => u.lastActiveDay))
  const allInvites = await boss.get('/admin/invites')
  expect('all invite links', allInvites, 200)
  check('all invite links includes admin invites', allInvites.data.some((i: Json) => i.kind === 'admin' && i.email === SEEDED_ADMIN && i.status === 'used'))

  const extraAdminInvite = await rootAdmin.post('/admin/invites', { label: 'Second admin', email: 'ops@gmail.com', expiresOn: null })
  expect('create an admin invite', extraAdminInvite, 201)
  expect('revoke an admin invite', await rootAdmin.post(`/admin/invites/${extraAdminInvite.data.id}/revoke`), 200)
  check('revoked admin invite cannot be claimed', errorOf((await signIn({ email: 'ops@gmail.com', hd: undefined }, extraAdminInvite.data.token)).done) === 'INVITE_INVALID')

  section('Universities, academic calendars & multi-university domain policies')
  const unis = await rootAdmin.get('/admin/universities')
  expect('list universities', unis, 200)
  const mivaUni = unis.data.find((u: Json) => u.name === 'Miva University')
  check(
    'Miva has strict miva.edu.ng domain and upcoming 2027-01-11 calendar',
    mivaUni?.emailDomain === 'miva.edu.ng' &&
      mivaUni?.strictDomain === true &&
      mivaUni?.calendars.some((c: Json) => c.startsOn === '2027-01-11' && c.endsOn === '2027-04-11' && c.status === 'upcoming'),
    mivaUni
  )
  const mivaPastCal = await rootAdmin.post(`/admin/universities/${mivaUni.id}/calendars`, {
    name: '2025/2026 First Semester',
    semester: 1,
    session: '2025/2026',
    startsOn: '2025-09-01',
    endsOn: '2025-12-01',
    weeks: 12,
  })
  expect('admin can add a historical calendar', mivaPastCal, 201)
  const mivaNextCal = await rootAdmin.post(`/admin/universities/${mivaUni.id}/calendars`, {
    name: '2027/2028 First Semester',
    semester: 1,
    session: '2027/2028',
    startsOn: '2027-05-03',
    endsOn: '2027-08-01',
    weeks: 12,
  })
  expect('admin can add an upcoming calendar', mivaNextCal, 201)
  expect(
    'calendar end date before start date is refused',
    await rootAdmin.post(`/admin/universities/${mivaUni.id}/calendars`, {
      name: 'Bad dates',
      semester: 2,
      session: '2027/2028',
      startsOn: '2027-09-10',
      endsOn: '2027-09-01',
      weeks: 12,
    }),
    400
  )
  const patchedCal = await rootAdmin.patch(`/admin/universities/${mivaUni.id}/calendars/${mivaNextCal.data.id}`, {
    name: '2027/2028 First Semester',
    semester: 1,
    session: '2027/2028',
    startsOn: '2027-05-10',
    endsOn: '2027-08-08',
    weeks: 12,
  })
  check('admin can update a university calendar', patchedCal.status === 200 && patchedCal.data.startsOn === '2027-05-10')
  const availCals = await mod.get(`${klass}/calendars`)
  check(
    'class calendar picker returns only current & upcoming calendars (hides past ones)',
    availCals.status === 200 &&
      availCals.data.some((c: Json) => c.id === mivaNextCal.data.id) &&
      !availCals.data.some((c: Json) => c.id === mivaPastCal.data.id),
    availCals.data
  )

  expect('strict university without emailDomain is refused', await rootAdmin.post('/admin/universities', { name: 'Bad Uni', emailDomain: null, strictDomain: true }), 400)
  const openUni = await rootAdmin.post('/admin/universities', { name: 'Open Institute', emailDomain: null, strictDomain: false })
  expect('create an open-domain university', openUni, 201)
  const openCal = await rootAdmin.post(`/admin/universities/${openUni.data.id}/calendars`, {
    name: '2026/2027 First Semester',
    semester: 1,
    session: '2026/2027',
    startsOn: '2026-11-16',
    endsOn: '2027-02-14',
    weeks: 12,
  })
  expect('create calendar for second university', openCal, 201)
  const openSchool = await rootAdmin.post('/admin/schools', { name: 'School of Science', universityId: openUni.data.id })
  const openDept = await rootAdmin.post('/admin/departments', { schoolId: openSchool.data.id, name: 'Physics', programme: 'BSc Physics' })
  const openClass = await rootAdmin.post('/admin/classes', {
    departmentId: openDept.data.id,
    name: '2026 Cohort',
    term: { level: 100, calendarId: openCal.data.id },
  })
  const openInvite = await rootAdmin.post(`/classes/${openClass.data.id}/invites`, { label: 'Open link', expiresOn: null })
  const openStudentAttempt = await signIn({ email: 'open.student@gmail.com', name: 'Open Student', hd: undefined }, openInvite.data.token)
  check('open university omits Google hd hint', openStudentAttempt.url.searchParams.get('hd') === null)
  check('open university allows Gmail student sign-up', openStudentAttempt.done.headers.get('location') === `${CLIENT}/`)

  const strictUpdate = await rootAdmin.patch(`/admin/universities/${openUni.data.id}`, {
    name: 'Open Institute',
    emailDomain: '@openuni.edu',
    strictDomain: true,
  })
  check('PATCH university normalizes domain and turns on strict mode', strictUpdate.status === 200 && strictUpdate.data.emailDomain === 'openuni.edu' && strictUpdate.data.strictDomain === true)
  check('strict second university refuses Gmail', errorOf((await signIn({ email: 'another@gmail.com', hd: undefined }, openInvite.data.token)).done) === 'DOMAIN_NOT_ALLOWED')
  check('strict second university refuses Miva email', errorOf((await signIn({ email: 'miva.person@miva.edu.ng', hd: 'miva.edu.ng' }, openInvite.data.token)).done) === 'DOMAIN_NOT_ALLOWED')
  const strictStudentAttempt = await signIn({ email: 'student@openuni.edu', name: 'Strict Student', hd: 'openuni.edu' }, openInvite.data.token)
  check('strict second university hints its own domain and accepts matching Workspace account', strictStudentAttempt.url.searchParams.get('hd') === 'openuni.edu' && strictStudentAttempt.done.headers.get('location') === `${CLIENT}/`)
  expect('calendar in use by a class cannot be deleted', await rootAdmin.del(`/admin/universities/${openUni.data.id}/calendars/${openCal.data.id}`), 409, 'IN_USE')
  const tree = (await boss.get('/admin/academic')).data
  check('schools > departments > classes', tree[0].departments[0].classes[0].students === 4 && tree[0].departments[0].classes[0].courses === 8, tree)
  expect('only an admin sets the class rep', await boss.put(`${klass}/members/${adaMe.id}/role`, { role: 'rep' }), 200)
  expect('move a student to another group', await boss.put(`${klass}/members/${bolaMe.id}/group`, { groupId: group1 }), 200)
  check('it shows for them', (await bola.get('/me')).data.class.group.name === 'Study group 1')
  expect('a group of no class is a 404', await boss.put(`${klass}/members/${bolaMe.id}/group`, { groupId: adaMe.id }), 404)
  const school = await boss.post('/admin/schools', { name: 'School of Tests' })
  expect('add a school', school, 201)
  expect('rename it', await boss.patch(`/admin/schools/${school.data.id}`, { name: 'School of Testing' }), 200)
  expect('a taken school name is refused', await boss.post('/admin/schools', { name: 'School of Computing' }), 409, 'DUPLICATE')
  const dept = await boss.post('/admin/departments', { schoolId: school.data.id, name: 'Quality', programme: 'BSc Quality' })
  expect('add a department', dept, 201)
  expect('edit it', await boss.patch(`/admin/departments/${dept.data.id}`, { name: 'Quality', programme: 'BSc Quality Assurance' }), 200)
  expect('a school with departments can’t go', await boss.del(`/admin/schools/${school.data.id}`), 409, 'IN_USE')
  const other = await boss.post('/admin/classes', { departmentId: dept.data.id, name: 'Set A', term: { level: 100, calendarId: me.data.class.term.calendarId } })
  expect('add a class', other, 201)
  expect('two sets can run in one department', await boss.post('/admin/classes', { departmentId: dept.data.id, name: 'Set B', term: { level: 100, calendarId: mivaNextCal.data.id } }), 201)
  expect('rename a class', await boss.patch(`/admin/classes/${other.data.id}`, { name: 'Set C' }), 200)
  expect('a class with students can’t go', await boss.del(`/admin/classes/${classId}`), 409, 'CLASS_NOT_EMPTY')
  expect('a moderator can’t open another class', await mod.get(`/classes/${other.data.id}`), 403)
  expect('an admin can', await boss.get(`/classes/${other.data.id}`), 200)
  expect('a course of another class is a 404', await boss.del(`/classes/${other.data.id}/courses/${list[0].id}`), 404)
  expect('a department with classes can’t go', await boss.del(`/admin/departments/${dept.data.id}`), 409, 'IN_USE')
  for (const c of (await boss.get('/admin/academic')).data.find((s: Json) => s.id === school.data.id).departments[0].classes) {
    expect(`delete empty class ${c.name}`, await boss.del(`/admin/classes/${c.id}`), 200)
  }
  expect('then the department', await boss.del(`/admin/departments/${dept.data.id}`), 200)
  expect('then the school', await boss.del(`/admin/schools/${school.data.id}`), 200)

  section('Class rep: moderators and semesters')
  expect('a rep appoints a moderator', await ada.put(`${klass}/members/${bolaMe.id}/role`, { role: 'moderator' }), 200)
  expect('who can open the console', await bola.get(klass), 200)
  expect('and removes them', await ada.put(`${klass}/members/${bolaMe.id}/role`, { role: 'student' }), 200)
  expect('a rep can’t appoint another rep', await ada.put(`${klass}/members/${bolaMe.id}/role`, { role: 'rep' }), 403)
  expect('a rep can’t change a rep', await ada.put(`${klass}/members/${adaMe.id}/role`, { role: 'student' }), 403)
  expect('a rep moves a grouped student to another group', await ada.put(`${klass}/members/${bolaMe.id}/group`, { groupId: setup.data.groups[1].id }), 200)
  check('the student sees their group changed by the rep', (await bola.get('/me')).data.class.group.name === 'Study group 2')
  const next = await ada.post(`${klass}/terms`, { level: 200, calendarId: mivaNextCal.data.id })
  check('add 200L first semester from upcoming calendar; it waits', next.status === 201 && next.data.isActive === false && next.data.startsOn === '2027-05-10')
  expect('a past calendar is refused for a new semester', await ada.post(`${klass}/terms`, { level: 200, calendarId: mivaPastCal.data.id }), 400, 'CALENDAR_PAST')
  expect('another university’s calendar is refused', await ada.post(`${klass}/terms`, { level: 200, calendarId: openCal.data.id }), 404)
  expect('the same calendar twice is refused', await ada.post(`${klass}/terms`, { level: 200, calendarId: mivaNextCal.data.id }), 409)
  check('change its level', (await ada.patch(`${klass}/terms/${next.data.id}`, { level: 300, calendarId: mivaNextCal.data.id })).data.level === 300)
  check('restore level 200', (await ada.patch(`${klass}/terms/${next.data.id}`, { level: 200, calendarId: mivaNextCal.data.id })).data.level === 200)
  expect('unused past calendar can be deleted', await rootAdmin.del(`/admin/universities/${mivaUni.id}/calendars/${mivaPastCal.data.id}`), 200)
  expect('set it active', await ada.post(`${klass}/terms/${next.data.id}/activate`), 200)
  check('the whole class is now 200L with no courses yet', (await bola.get('/me')).data.class.term.level === 200 && (await bola.get('/courses')).data.length === 0 && (await bola.get('/progress')).data.readWeek === 0)
  expect('last semester’s lectures can’t be ticked', await bola.put(`/progress/${l1.id}`), 404)
  expect('a course goes into the new semester', await ada.post(`${klass}/courses`, { code: 'MTH 201', title: 'Mathematical Methods', units: 2, kind: 'CORE' }), 201)
  check('and everyone sees it', (await bola.get('/courses')).data.length === 1)
  const terms = (await mod.get(`${klass}/terms`)).data
  check('both semesters are listed with one active', terms.length === 2 && terms.filter((t: Json) => t.isActive).length === 1 && terms[0].isActive)
  expect('switch back', await ada.post(`${klass}/terms/${terms[1].id}/activate`), 200)
  check('the old courses and ticks are still there', (await bola.get('/courses')).data.length === 8 && Object.keys((await ada.get('/progress')).data.ticks).length > 20)

  section('Safety')
  expect('writes from another site are refused', await request('POST', '/posts', { cookie: ada.cookie, body: { body: 'hi' }, origin: 'https://evil.example' }), 403, 'BAD_ORIGIN')
  expect('writes from our site work', await request('POST', '/posts', { cookie: ada.cookie, body: { body: 'hi' }, origin: CLIENT }), 201)
  const oops = await request('GET', '/me', { cookie: 'quad_session=x' })
  check('errors carry no stack trace', !JSON.stringify(oops).includes('at '), oops)
  expect('sign out', await bola.post('/auth/sign-out'), 200)
  expect('the old cookie is dead', await bola.get('/me'), 401)
}

main().catch((error: unknown) => {
  console.error(error)
  process.exitCode = 1
})
