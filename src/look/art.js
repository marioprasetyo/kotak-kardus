// Patterns and prints drawn in code: wood, tiles, cloth, book covers, the calendar.
import * as T from 'three'
let seed = 34
// A separate dice roll for new artwork, so it never reshuffles the room's layout.
const generator = (n) => () => (n = (Math.imul(1664525, n) + 1013904223) >>> 0) / 4294967296
export const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
export const pick = (a) => a[Math.floor(rand() * a.length)]
export function paint(w, h, fn, rx = 1, ry = 1) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const g = c.getContext('2d')
  g.lineJoin = 'round'
  g.lineCap = 'round'
  const rect = (x, y, w, h, c) => {
    g.fillStyle = c
    g.fillRect(x, y, w, h)
  }
  const oval = (x, y, a, b, c, r = 0) => {
    g.fillStyle = c
    g.beginPath()
    g.ellipse(x, y, a, b, r, 0, 7)
    g.fill()
  }
  const line = (points, c, t = 1, fill = false) => {
    g.beginPath()
    for (let i = 0; i < points.length; i += 2) g.lineTo(points[i], points[i + 1])
    if (fill) {
      g.fillStyle = c
      g.fill()
    } else {
      g.strokeStyle = c
      g.lineWidth = t
      g.stroke()
    }
  }
  const type = (s, x, y, size, c, f = 'sans-serif') => {
    g.fillStyle = c
    g.textAlign = 'center'
    g.font = 'bold ' + size + 'px ' + f
    g.fillText(s, x, y)
  }
  fn(g, rect, oval, line, type)
  const tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(rx, ry)
  return tex
}

export const timber = paint(512, 256, (g, r, o, l) => {
  r(0, 0, 512, 256, '#fff5e7')
  for (let i = 0; i < 210; i++) {
    let y = rand() * 256,
      x = rand() * 512
    g.beginPath()
    g.moveTo(x, y)
    g.bezierCurveTo(x + 92, y + 2, x + 127, y - 3, x + 220, y)
    g.strokeStyle = pick(['#96503113', '#fffcf954', '#bb6a3a10'])
    g.lineWidth = rand() * 4
    g.stroke()
  }
  // Painted grain on top: long bending lines, a few knots, then dry-brush highlights.
  const own = generator(77)
  for (let i = 0; i < 30; i++) {
    const y = i * 8.6 + own() * 5
    g.beginPath()
    for (let x = 0; x <= 512; x += 16) g.lineTo(x, y + 5 * Math.sin((x / 512) * 6.283 + i * 0.45) + 2.4 * Math.sin((x / 512) * 12.566 + i))
    g.strokeStyle = ['#8a452a26', '#a05a3420', '#fffdf348'][i % 3]
    g.lineWidth = 0.8 + own() * 2.6
    g.stroke()
  }
  for (const [x, y] of [[148, 74], [391, 183]])
    for (let k = 1; k < 5; k++) {
      g.beginPath()
      g.ellipse(x, y, k * 9, k * 3.6, 0, 0, 7)
      g.strokeStyle = '#8a452a22'
      g.lineWidth = 2
      g.stroke()
    }
  for (let i = 0; i < 90; i++) {
    const x = own() * 512, y = own() * 256, w = 30 + own() * 90
    l([x, y, x + w, y + own() * 2 - 1], own() > 0.45 ? '#fffdf52e' : '#96503118', 1 + own() * 3)
  }
})

// Loose brushwork for plain painted surfaces. Red is light and dark, green is a warm wash.
export const strokes = paint(512, 512, (g, r) => {
  const own = generator(1995)
  r(0, 0, 512, 512, 'rgb(150,90,0)')
  for (let i = 0; i < 620; i++) {
    const x = own() * 512, y = own() * 512, w = 34 + own() * 120, h = 5 + own() * 17, tilt = own() * 0.7 - 0.35
    g.strokeStyle = `rgba(${own() > 0.46 ? 225 : 70},${Math.floor(own() * 255)},0,${0.05 + own() * 0.11})`
    g.lineWidth = h
    // Drawn again past each edge, so the picture repeats without a seam.
    for (const ox of [-512, 0, 512])
      for (const oy of [-512, 0, 512]) {
        g.beginPath()
        g.moveTo(x + ox, y + oy)
        g.quadraticCurveTo(x + ox + w / 2, y + oy + tilt * w * 0.5 + 6, x + ox + w, y + oy + tilt * w)
        g.stroke()
      }
  }
})
strokes.colorSpace = T.NoColorSpace
// Rattan caning: pairs of straight strands crossed by diagonals, which leaves small eight-sided holes.
export const cane = paint(128, 128, (g, r, o, l) => {
  r(0, 0, 128, 128, '#b98152')
  const strand = (points, colour, light) => {
    l(points.map((p, i) => p + (i % 2 ? 2.5 : 0)), '#8f5c3866', 13)
    l(points, colour, 11)
    l(points.map((p, i) => p - (i % 2 ? 2.5 : 0)), light, 3)
  }
  for (const k of [-128, 0, 128]) {
    strand([k - 20, -20, k + 148, 148], '#e0ad72', '#f3cc97')
    strand([k - 20, 148, k + 148, -20], '#e6b57b', '#f5d1a0')
  }
  for (const x of [-10, 10, 118, 138]) strand([x, -20, x, 148], '#edc18a', '#fbdcae')
  for (const y of [-10, 10, 118, 138]) strand([-20, y, 148, y], '#f3ca95', '#ffe6bf')
})

export const mat = paint(1024, 768, (g, r, o, l) => {
  r(0, 0, 1024, 768, '#ebc486')
  for (let i = 0; i < 5; i++) {
    g.strokeStyle = ['#bd633a', '#e2a664', '#fbe0a4', '#bd633a', '#a45b39'][i]
    g.lineWidth = [12, 9, 7, 16, 4][i]
    g.strokeRect(6 + i * 10, 6 + i * 10, 1012 - i * 20, 756 - i * 20)
  }
  for (let i = 70; i < 970; i += 31)
    for (let y of [68, 700]) l([i - 13, y, i, y - 10, i + 13, y, i, y + 10, i - 13, y], '#c47f49', 4)
  for (let y = 0; y < 768; y += 5)
    for (let x = (y % 2) * 6; x < 1024; x += 12)
      r(x, y, 11, 4, pick(['#a6733535', '#fff3b844', '#82402526']))
})

function flowers(bg, fg, a, b, times) {
  return paint(
    512,
    512,
    (g, r, o, l) => {
      r(0, 0, 512, 512, bg)
      for (let x = 0; x <= 512; x += 256)
        for (let y = 0; y <= 512; y += 256) {
          g.save()
          g.translate(x, y)
          for (let j = 0; j < 4; j++) {
            g.rotate(Math.PI / 2)
            g.beginPath()
            g.moveTo(0, -52)
            g.quadraticCurveTo(15, -112, 99, -103)
            g.lineWidth = 3
            g.strokeStyle = fg
            g.stroke()
            o(32, -74, 25, 9, a, -0.32)
            o(30, -105, 22, 9, fg, -1.02)
            for (let k = 0; k < 9; k++) o(k * 9 + 10, -119 + Math.cos(k * 0.59) * 8, 3, 3, a)
          }
          for (let j = 0; j < 8; j++) {
            g.rotate(Math.PI / 4)
            o(0, -37, 14, 27, fg)
            o(0, -38, 4, 12, b)
            o(0, -74, 4, 4, fg)
          }
          o(0, 0, 18, 18, b)
          o(0, 0, 8, 8, fg)
          for (let j = 0; j < 5; j++)
            o(128 + Math.cos(j * 1.257) * 16, 128 + Math.sin(j * 1.257) * 16, 12, 12, fg)
          o(128, 128, 9, 9, b)
          g.restore()
        }
    },
    times,
    times * 1.5,
  )
}

export const batik = flowers('#526fa0', '#fff1c9', '#a6c9d4', '#edaa76', 2)
export const bloom = flowers('#efa691', '#fff8e1', '#f6cf99', '#d15a48', 1)
export const sky = paint(2048, 1024, (g, r, o, l) => {
  const grad = g.createLinearGradient(0, 0, 0, 780)
  grad.addColorStop(0, '#73c6ec')
  grad.addColorStop(1, '#fff9d7')
  r(0, 0, 2048, 1024, grad)
  for (let i = 0; i < 32; i++) {
    let x = rand() * 2048,
      y = 130 + rand() * 350
    for (let j = 0; j < 10; j++) o(x + j * 23, y, 65, 10 + rand() * 38, '#fffdf0')
  }
  for (let i = 0; i < 3; i++) {
    let p = [0, 980]
    for (let x = 0; x <= 2050; x += 5)
      p.push(
        x,
        666 +
          i * 52 -
          295 * Math.exp(-(((x - 1120 + i * 200) / 370) ** 2)) +
          Math.sin(x / 30) * 6 +
          rand() * 10,
      )
    l([...p, 2048, 1024], ['#96bdce', '#86b7b4', '#73a897'][i], 0, true)
  }
  const tree = (x, y, size, colors) => {
    for (let k = 0; k < 95; k++) {
      let a = rand() * 6.28,
        b = rand() * size,
        u = x + Math.sin(a) * b,
        v = y + Math.cos(a) * b * 0.77
      o(u, v, 33, 39, colors[v < y ? 1 : 0])
      for (let j = 0; j < 10; j++)
        o(u + rand() * 55 - 28, v - 33 + rand() * 20, 8, 5, pick(colors), rand() * 4)
    }
  }
  for (let i = 0; i < 17; i++) tree(i * 140, 738 + rand() * 120, 160, ['#519780', '#7faf78', '#b0ca70'])
  function roof(x, y, w) {
    r(x, y, w, 440, '#ffdfa9')
    l([x - 50, y, x + 90, y - w * 0.32, x + w - 100, y - w * 0.32, x + w + 50, y], '#d8734d', 0, true)
    for (let i = 0; i < w * 0.32; i += 14)
      l(
        [x - 49 + (i * 140) / (w * 0.32), y - i, x + w + 49 - (i * 150) / (w * 0.32), y - i],
        '#a94c3a',
        3,
      )
    for (let i = 0; i < w + 100; i += 13)
      l([x - 50 + i, y, x + 90 + (i * (w - 190)) / (w + 100), y - w * 0.32], '#f9a96c', 5)
    r(x - 55, y, w + 110, 17, '#824c40')
    r(x + 77, y - w * 0.32 - 7, w - 164, 13, '#a85742')
    for (let u = 0; u < 3; u++) r(x + 42 + (u * w) / 3, y + 46, w * 0.2, 105, '#548884')
  }
  roof(350, 825, 460)
  roof(1040, 853, 640)
  for (let i of [0, 23]) {
    g.beginPath()
    g.moveTo(0, 310 + i)
    g.quadraticCurveTo(900, 740 + i, 2048, 387 + i)
    g.strokeStyle = '#66546088'
    g.lineWidth = 3
    g.stroke()
  }
  for (let [x, y] of [
    [906, 280],
    [963, 243],
    [1003, 300],
  ])
    l([x - 15, y - 6, x - 5, y - 4, x, y + 3, x + 7, y - 5, x + 17, y - 7], '#4a777f', 4)
  for (let x of [430, 670, 1450, 1730, 1200, 843]) tree(x, 983, 153, ['#498467', '#5eaa57', '#bed358'])
})

export const calendar = paint(384, 512, (g, r, o, l, type) => {
  r(0, 0, 384, 512, '#fff6d8')
  r(0, 0, 384, 218, '#85c5d8')
  o(98, 92, 51, 51, '#ffe198')
  l([0, 178, 98, 117, 126, 140, 243, 37, 384, 159, 384, 218, 0, 218], '#527e91', 0, true)
  l([0, 166, 127, 182, 312, 129, 384, 148, 384, 218, 0, 218], '#5c9168', 0, true)
  for (let j = 0; j < 5; j++) l([0, 176 + j * 8, 134, 195 + j * 6, 384, 154 + j * 14], '#c1ce69', 5)
  r(0, 218, 384, 64, '#bf4630')
  type('JULY   1995', 192, 267, 48, '#fffae9', 'Georgia')
  for (let n = 1; n <= 31; n++) {
    let d = (n + 5) % 7
    type(n, 33 + d * 53, 318 + Math.floor((n + 5) / 7) * 35, 29, d ? '#785047' : '#d34631')
  }
})

export const stamp = paint(512, 210, (g, r, o, l, type) => {
  r(0, 0, 512, 210, '#ffedc9')
  g.lineWidth = 6
  g.strokeStyle = '#b95737'
  g.strokeRect(10, 10, 492, 190)
  type('ROOM', 206, 135, 78, '#794630', 'Georgia')
  for (let x of [395, 455]) {
    l([x, 143, x, 73], '#bb5032', 12)
    l([x - 17, 90, x, 70, x + 17, 90], '#bb5032', 12)
  }
})

export const soft = paint(128, 128, (g, r) => {
  let f = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  f.addColorStop(0, '#fff')
  f.addColorStop(0.55, '#ffffff77')
  f.addColorStop(1, '#ffffff00')
  r(0, 0, 128, 128, f)
})
