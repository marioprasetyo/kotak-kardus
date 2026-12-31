// Check the deployed game's real sign-in handoff without selecting an account.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const origin = 'https://lifeinalbums.lol'
const auth = new URL('/auth/v1/', process.env.VITE_SUPABASE_URL)
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({ reducedMotion: 'reduce' })
  page.setDefaultTimeout(20000)
  const authorizing = page.waitForResponse(r =>
    r.url().startsWith(new URL('authorize?', auth).href))
  await page.goto(origin + '/')
  await page.locator('#googleLogin').click({ noWaitAfter: true })
  const redirect = await authorizing
  const query = new URL(redirect.url()).searchParams
  assert.equal(query.get('provider'), 'google')
  assert.equal(query.get('redirect_to'), origin + '/')
  assert.ok(query.get('code_challenge'))
  assert.equal(redirect.status(), 302)
  const target = new URL(await redirect.headerValue('location'))
  assert.equal(target.origin, 'https://accounts.google.com')
  assert.equal(target.searchParams.get('redirect_uri'), new URL('callback', auth).href)
  await page.waitForURL('https://accounts.google.com/**', { waitUntil: 'domcontentloaded' })
  assert.doesNotMatch(new URL(page.url()).pathname, /error/i)
  assert.doesNotMatch(await page.locator('body').innerText(), /redirect_uri_mismatch|invalid_client|access blocked/i)
  console.log('OK production sign-in button, return address, PKCE, Supabase callback and Google sign-in page')
} finally {
  await browser.close()
}
