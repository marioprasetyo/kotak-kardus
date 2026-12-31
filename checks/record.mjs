// Read by node before a check starts, only by checks/coverage.mjs. Notes which lines of the game the check uses.
// The graphics card paints nothing: the game thinks, moves and sounds as always, but no picture is made. So this runs
// on a computer without a graphics card, like GitHub's. What it looks like is for `npm run quality`, on a real screen.
import { writeFileSync } from 'fs'
import { chromium } from 'playwright'

const paintNothing = () => {
  const names = ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements', 'clear', 'blitFramebuffer', 'generateMipmap', 'readPixels']
  for (const n of names) WebGL2RenderingContext.prototype[n] = () => {}
}
// Chrome says this about itself when there is no graphics card. It is not about the game.
const NOISE = /GPU stall due to ReadPixels/
let count = 0
async function watch(page) {
  const on = page.on.bind(page)
  page.on = (what, then) => on(what, what === 'console' ? (m) => { if (!NOISE.test(m.text())) then(m) } : then)
  // Loading takes longer without a graphics card. Waiting longer changes nothing about what is checked.
  page.setDefaultTimeout(60000)
  page.setDefaultTimeout = () => {}
  await page.addInitScript(paintNothing)
  await page.coverage.startJSCoverage({ resetOnNavigation: false })
  let noted = false
  const note = async () => {
    if (noted || page.isClosed()) return
    noted = true
    const used = await page.coverage.stopJSCoverage()
    writeFileSync(`${process.env.RECORD}/${process.pid}-${count++}.json`, JSON.stringify(used.filter((e) => e.url.includes('/assets/'))))
  }
  // Chrome may discard the old document's script counters on reload. Save
  // each visit while its JS context is still alive, then trace the next one.
  // The report unions the executed lines across all visits.
  before(page, 'reload', async () => {
    await note()
    await page.coverage.startJSCoverage({ resetOnNavigation: false })
    noted = false
  })
  before(page, 'close', note)
  return note
}
// Does something first, then what was asked.
const before = (it, name, first) => { const go = it[name].bind(it); it[name] = async (...a) => { await first(); return go(...a) } }
// Every page of a visit is watched. Notes are taken when the visit ends, too.
function follow(visit) {
  const open = visit.newPage.bind(visit), notes = []
  visit.newPage = async (...a) => { const page = await open(...a); notes.push(await watch(page)); return page }
  before(visit, 'close', () => Promise.all(notes.map((note) => note())))
  return visit
}
const launch = chromium.launch.bind(chromium)
chromium.launch = async (options = {}) => {
  const browser = await launch({ ...options, args: [...(options.args || []), '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), open = browser.newContext.bind(browser), all = []
  // A page that is opened straight from the browser goes through here as well.
  browser.newContext = async (...a) => { const visit = follow(await open(...a)); all.push(visit); return visit }
  before(browser, 'close', () => Promise.all(all.map((visit) => visit.close().catch(() => {}))))
  return browser
}
