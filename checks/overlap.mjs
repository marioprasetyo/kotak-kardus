// node checks/overlap.mjs: opens each box step by step and measures, in millimetres, whether anything passes through anything else:
// the letter, the flaps, the things inside (also against each other), the other boxes, and the furniture around them. Needs the dev server. Takes a few seconds.
import { chromium } from 'playwright'
// The check needs the boxes themselves, so it adds one line to the game's main file, only inside this test browser.
const hook = page => page.route(/\/main\.js(\?|$)/, async route => {
  const answer = await route.fetch()
  await route.fulfill({ response: answer, body: await answer.text() + '\n;window.__room={boxes,items,poseBox}' })
})
const b = await chromium.launch({ channel: 'chrome' })
const p = await b.newPage({ viewport: { width: 1000, height: 600 } })
p.on('pageerror', e => { console.log('PAGEERROR', e.message); process.exitCode = 1 })
await hook(p)
await p.goto(process.env.URL || 'http://localhost:5173/')
await p.waitForFunction(() => window.__room && window.roomStats?.().samples.length > 5)
const found = await p.evaluate(() => {
  const { boxes, items, poseBox } = window.__room
  const V = boxes[0].root.position.constructor, M = boxes[0].root.matrixWorld.constructor
  // Points spread over the surface of an object, no more than 7 mm apart, in the space of `home`.
  const cover = (obj, home) => {
    obj.updateWorldMatrix(true, true); home.updateWorldMatrix(true, false)
    const into = new M().copy(home.matrixWorld).invert(), out = []
    obj.traverse(m => {
      if (!m.isMesh || m.material.transparent || m.material.visible === false) return
      for (let o = m; o && o !== obj; o = o.parent) if (!o.visible) return
      const g = m.geometry, at = g.attributes.position, n = g.index ? g.index.count : at.count
      const pose = new M().multiplyMatrices(into, m.matrixWorld), q = [new V(), new V(), new V()]
      for (let i = 0; i < n; i += 3) {
        q.forEach((v, k) => v.fromBufferAttribute(at, g.index ? g.index.getX(i + k) : i + k).applyMatrix4(pose))
        const cut = Math.max(1, Math.ceil(Math.max(q[0].distanceTo(q[1]), q[1].distanceTo(q[2]), q[2].distanceTo(q[0])) / .007))
        for (let s = 0; s <= cut; s++) for (let t = 0; t <= cut - s; t++) out.push(new V().addScaledVector(q[0], s / cut).addScaledVector(q[1], t / cut).addScaledVector(q[2], (cut - s - t) / cut))
      }
    })
    return out
  }
  const edges = pts => pts.reduce((e, v) => [e[0].min(v), e[1].max(v)], [new V(9, 9, 9), new V(-9, -9, -9)])
  // How deep the points, given in the space of `from`, reach into the solid block lo..hi in the space of `into`.
  const depth = (pts, from, into, [lo, hi]) => {
    const pose = new M().copy(into.matrixWorld).invert().multiply(from.matrixWorld), v = new V(); let most = 0
    for (const w of pts) { v.copy(w).applyMatrix4(pose); const d = Math.min(v.x - lo.x, hi.x - v.x, v.y - lo.y, hi.y - v.y, v.z - lo.z, hi.z - v.z); if (d > most) most = d }
    return most * 1000
  }
  // Everything around the boxes: furniture, bedding, walls. Only the triangles near one box, in the space of the world.
  const scene = boxes[0].root.parent, moving = new Set([...boxes.map(o => o.root), ...items.map(t => t.obj)])
  const around = box => {
    const near = [], c = box.root.position, q = [new V(), new V(), new V()]
    const walk = o => {
      if (!o.visible || moving.has(o)) return
      if (o.isMesh && !o.material.transparent && !o.isInstancedMesh && !o.isBatchedMesh) {
        const at = o.geometry.attributes.position, ix = o.geometry.index, n = ix ? ix.count : at.count
        for (let i = 0; i < n; i += 3) {
          q.forEach((v, k) => v.fromBufferAttribute(at, ix ? ix.getX(i + k) : i + k).applyMatrix4(o.matrixWorld))
          const lo = q[0].clone().min(q[1]).min(q[2]), hi = q[0].clone().max(q[1]).max(q[2])
          if (hi.x > c.x - .7 && lo.x < c.x + .7 && hi.z > c.z - .75 && lo.z < c.z + .75 && hi.y > box.y + .017 && lo.y < box.y + .8) near.push(q.map(v => v.clone()))
        }
      }
      for (const k of o.children) walk(k)
    }
    walk(scene)
    return near
  }
  // Where the line from a to b first meets one of the triangles: how many millimetres of the line stick out beyond it.
  const beyond = (a, b, near) => {
    const d = b.clone().sub(a), length = d.length(), e = new V(), f = new V(), h = new V(), w = new V(), k = new V(); let first = 1
    for (const [A, B, C] of near) {
      e.subVectors(B, A); f.subVectors(C, A); h.crossVectors(d, f); const det = e.dot(h); if (Math.abs(det) < 1e-12) continue
      w.subVectors(a, A); const u = w.dot(h) / det; if (u < 0 || u > 1) continue
      k.crossVectors(w, e); const v = d.dot(k) / det; if (v < 0 || u + v > 1) continue
      const t = f.dot(k) / det; if (t >= 0 && t < first) first = t
    }
    return (1 - first) * length * 1000
  }
  const report = []
  for (const box of boxes) {
    const worst = {}, note = (what, mm, at) => { if (!(worst[what]?.mm >= mm)) worst[what] = { mm, at } }
    const cargo = items.filter(t => t.boxId === box.id)
    for (const t of cargo) t.obj.visible = true
    const things = cargo.map(t => ({ name: t.name, pts: cover(t.obj, box.root) }))
    const flaps = [...box.sides, ...box.lids].map((f, i) => { const pts = cover(f, f); return { f, pts, edge: edges(pts), name: ['left flap', 'right flap', 'back flap', 'front flap'][i] } })
    box.letter.visible = true
    const near = around(box)
    // The walls of the box, as lines from the middle outward at several heights.
    for (let y = .04; y < .36; y += .04) for (let i = 0; i <= 12; i++) for (const [x, z] of [[-.366, i / 12 * .54 - .27], [.366, i / 12 * .54 - .27], [i / 12 * .73 - .365, -.273], [i / 12 * .73 - .365, .273]])
      note('box / furniture', beyond(box.root.localToWorld(new V(x * .3, y, z * .3)), box.root.localToWorld(new V(x, y, z)), near), 0)
    const letter = cover(box.letter, box.letter), paper = edges(letter)
    for (let i = 0; i <= 60; i++) {
      box.state = 'opening'; box.cut = 1; box.opening = i / 60; poseBox(box); box.root.updateMatrixWorld(true)
      for (const t of things) {
        note(`letter / ${t.name}`, depth(t.pts, box.root, box.letter, paper), i)
        for (const f of flaps) note(`${f.name} / ${t.name}`, depth(t.pts, box.root, f.f, f.edge), i)
      }
      for (const [k, f] of flaps.entries()) {
        // Lines over the flap, from its fold to its free edge.
        if (i % 4 === 0) for (let u = 0; u <= 12; u++) {
          const [lo, hi] = f.edge, m = u / 12, far = k === 0 ? hi.x : k === 1 ? lo.x : k === 2 ? hi.z : lo.z
          const from = k < 2 ? new V(0, 0, lo.z + (hi.z - lo.z) * m) : new V(lo.x + (hi.x - lo.x) * m, 0, 0), to = from.clone()
          if (k < 2) to.x = far; else to.z = far
          note(`${f.name} / furniture`, beyond(f.f.localToWorld(from), f.f.localToWorld(to), near), i)
        }
        note(`letter / ${f.name}`, Math.max(depth(f.pts, f.f, box.letter, paper), depth(letter, box.letter, f.f, f.edge)), i)
        if (k < 2) for (const g of flaps.slice(2)) note(`${f.name} / ${g.name}`, depth(f.pts, f.f, g.f, g.edge), i)
        for (const other of boxes) if (other !== box) note(`${f.name} / box ${other.id}`, depth(f.pts, f.f, other.root, [new V(-.365, 0, -.272), new V(.365, .371, .272)]), i)
      }
    }
    // Things in the same box: how far the space one takes up reaches into the space of another, along the easiest way out.
    // Leaning things may share a corner of that space without touching, so 5 mm is allowed.
    const inside = []
    for (const [i, t] of things.entries()) for (const o of things.slice(i + 1)) {
      const [a, c] = edges(t.pts), [d, e] = edges(o.pts), mm = Math.min(...['x', 'y', 'z'].map(k => Math.min(c[k], e[k]) - Math.max(a[k], d[k]))) * 1000
      if (mm > 1) inside.push([`${t.name} / ${o.name}`, mm])
    }
    for (const t of cargo) t.obj.visible = false
    box.letter.visible = false; box.state = 'sealed'; box.opening = box.cut = 0; poseBox(box); box.root.updateMatrixWorld(true)
    report.push({ inside, box: box.id, highest: Math.max(...things.map(t => edges(t.pts)[1].y)) * 1000, worst: Object.entries(worst).filter(([, w]) => w.mm > .05).sort((a, b) => b[1].mm - a[1].mm).slice(0, 8) })
  }
  return report
})
const allowed = 1.5
for (const { box, highest, worst, inside } of found) {
  for (const [what, mm] of inside) { console.log(`  ${mm > 5 ? 'OVERLAP' : 'touches'} ${what}: ${mm.toFixed(0)} mm`); if (mm > 5) process.exitCode = 1 }
  console.log(`box ${box}: things reach ${highest.toFixed(0)} mm`)
  for (const [what, { mm, at }] of worst) { console.log(`  ${mm > allowed ? 'OVERLAP' : 'touches'} ${what}: ${mm.toFixed(1)} mm at ${Math.round(at / .6)}%`); if (mm > allowed) process.exitCode = 1 }
}
await p.close()
// Then empty each box for real while the others are still shut: nothing may land inside a neighbour.
const spots = [[.222, .3, 1.81], [-.72, .3, 1.866], [1.166, .3, 1.875], [2.11, .3, 1.735], [-1.95, .8, 1.05]]
await Promise.all(spots.map(async (place, i) => {
  const q = await b.newPage({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' })
  await hook(q); await q.goto(process.env.URL || 'http://localhost:5173/'); await q.waitForFunction(() => window.__room && window.roomStats?.().samples.length > 5); await q.waitForTimeout(400)
  await q.mouse.click(...await q.evaluate(a => roomPoint(...a), place)); await q.waitForTimeout(700); await q.locator('#cut').click()
  await q.waitForSelector('#letter[open]'); await q.locator('#saveLetter').click()
  await q.waitForFunction(i => roomStats().cartons[i] === 'gone', i); await q.waitForTimeout(300)
  const hits = await q.evaluate(i => {
    const { boxes, items } = window.__room, V = boxes[0].root.position.constructor, v = new V(), worst = []
    for (const t of items) if (t.boxId === i) for (const o of boxes) if (o.id !== i) {
      let most = 0; const into = o.root.matrixWorld.clone().invert()
      t.obj.updateWorldMatrix(true, true)
      t.obj.traverseVisible(m => { if (m.isMesh && !m.material.transparent) { const at = m.geometry.attributes.position; for (let k = 0; k < at.count; k++) { v.fromBufferAttribute(at, k).applyMatrix4(m.matrixWorld).applyMatrix4(into); most = Math.max(most, Math.min(.365 - Math.abs(v.x), .272 - Math.abs(v.z), .371 - v.y)) } } })
      if (most > .0005) worst.push(`${t.name} lands ${(most * 1000).toFixed(0)} mm inside box ${o.id}`)
    }
    return worst
  }, i)
  for (const h of hits) { console.log('OVERLAP', h); process.exitCode = 1 }
}))
console.log(process.exitCode ? 'something overlaps' : 'all ok')
await b.close()
