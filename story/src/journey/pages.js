const groups = [
  [1, 4],
  [5, 6],
  [7, 10],
  [11, 13],
  [14, 16],
  [17, 20],
  [21, 25],
  [26, 30],
]
const number = (n) => ('0' + n).slice(-2)
const lock =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/></svg>'
const path =
  '<svg class="thread" viewBox="0 0 100 100"><path d="M25 77C62 98 83 60 69 48S38 75 17 44C5 18 41 43 50 26S64 31 80 16"/></svg>'
const drawings = [
  'M17 62H84M24 60V28H76V60M24 47H76M43 47V28M55 47V28M24 28Q50 17 76 28M27 52H73M46 57H53M36 36V41M62 36V41',
  'M15 62H85M22 56V42Q16 19 38 22H63Q86 19 78 42V56ZM22 41Q14 32 17 50L22 56M78 41Q86 32 83 50L78 56M23 43H77M27 56V61M73 56V61M50 23V43M22 49H78',
  'M14 62H86M23 61V31L51 13L77 31V61ZM17 34L51 11L84 34M32 61V43H45V61M54 43H68V53H54ZM61 43V53M54 48H68M63 18V10H70V23',
  'M15 62H85M20 36H80V41H20ZM25 41V61M74 41V61M65 36V21H44V36M22 36L32 22L24 14L34 10L36 16L32 22M27 36L36 22M49 25H60M49 29H55',
  'M18 60H82M22 29H78V56H22ZM29 29V24H42V29M48 29L51 22H66L70 29M62 43a11 11 0 1 1-22 0 11 11 0 0 1 22 0M58 43a7 7 0 1 1-14 0 7 7 0 0 1 14 0M27 35H34',
  'M15 62H85M25 62V26H76V62M25 41H76M42 41V26M58 41V26M34 62V50H47V62M55 62V50H68V62M20 26L27 15H73L81 26ZM64 15V9H70V15',
  'M13 62H86M22 62V24H42V62M22 44H42M22 49H42M27 29V40M37 29V40M57 62V33H75V62M57 50H75M57 54H75M61 37V47M71 37V47',
]
// Each closed section offers a small question, never a picture of a future room.
const notes = [
  '',
  'Where do towels go when they’re still wet?',
  'How many people can fit on one sofa?',
  'Which way will the windows face?',
  'Can a desk be a dinner table, too?',
  'How do you keep a little bit of light?',
  'What makes a house feel like home?',
  'Who gets the chair by the window?',
]
const points = [
  [
    [25, 77],
    [69, 48],
    [17, 44],
    [80, 16],
  ],
  [
    [26, 66],
    [72, 28],
  ],
  [
    [18, 68],
    [39, 29],
    [64, 67],
    [81, 32],
  ],
  [
    [17, 69],
    [50, 24],
    [82, 66],
  ],
  [
    [20, 29],
    [47, 70],
    [79, 34],
  ],
  [
    [19, 65],
    [39, 26],
    [62, 69],
    [83, 31],
  ],
  [
    [14, 60],
    [29, 23],
    [52, 56],
    [71, 23],
    [84, 66],
  ],
  [
    [15, 26],
    [29, 70],
    [51, 35],
    [67, 71],
    [85, 29],
  ],
]
function pin(n, [x, y], done) {
  const attrs =
    n === 1
      ? 'data-play aria-label="Enter My First Room"'
      : 'aria-disabled="true" aria-label="Chapter ' + number(n) + ', locked"'
  return (
    '<button ' +
    attrs +
    ' class="pin" style="left:' +
    x +
    '%;top:' +
    y +
    '%"><b>' +
    number(n) +
    '</b><i>' +
    (n === 1 ? (done ? '✓' : '▶') : lock) +
    '</i></button>'
  )
}
export function pages(i, { done, started, photo }) {
  const [a, b] = groups[i]
  const sketch = i
    ? '<svg class="study" viewBox="0 0 100 76"><path d="M9 65H91M19 9V69M81 9V69M9 14H91"/><path d="' +
      drawings[i - 1] +
      '"/></svg>'
    : '<div class="print"><img alt="' +
      (photo ? 'My saved room' : 'Lia’s drawing of her empty room') +
      '" src="' +
      (photo || './story/sketch.webp') +
      '"></div>'
  const left =
    '<section class="left"><small>CHAPTER ' +
    number(a) +
    (i ? ' – ' + number(b) : ' &nbsp; ✦ &nbsp; JULY 1995') +
    '</small><h1>' +
    (i ? 'In pencil…' : 'My First Room') +
    '</h1>' +
    sketch +
    '<p>' +
    (i
      ? notes[i]
      : photo
        ? 'I drew it first. Now it’s ours.'
        : 'One window. Two wishes.<br> A desk for me, a view for Bunny.') +
    '</p>' +
    (i
      ? '<button id="today" class="green">← &nbsp; My First Room</button>'
      : '<button id="enterRoom" class="green">' +
        (done ? 'Visit room' : started ? 'Continue' : 'Enter room') +
        ' &nbsp; →</button>') +
    '<button id="showMap" class="leafLink">Chapter map &nbsp; →</button></section>'
  const trail = i
    ? '<svg class="thread" viewBox="0 0 100 100"><path d="M' +
      points[i]
        .map(([x, y], j) => {
          if (!j) return x + ' ' + y
          const [px, py] = points[i][j - 1],
            m = (x + px) * 0.5
          return 'C' + m + ' ' + py + ' ' + m + ' ' + y + ' ' + x + ' ' + y
        })
        .join(' ') +
      '"/></svg>'
    : path
  const right =
    '<section class="right"><div class="routeTitle">' +
    (i ? 'A little further…' : 'Yogyakarta') +
    '</div><div class="map ' +
    (i ? 'future' : '') +
    '">' +
    trail +
    points[i].map((v, j) => pin(a + j, v, done)).join('') +
    '</div><div class="pager"><button aria-label="Earlier chapters" id="previous" ' +
    (!i ? 'disabled' : '') +
    '>←</button><small>CHAPTERS &nbsp;' +
    number(a) +
    ' – ' +
    number(b) +
    '</small><button id="next" aria-label="Later chapters" ' +
    (i === groups.length - 1 ? 'disabled' : '') +
    '>→</button></div><button id="showSketch" class="leafLink">← &nbsp; Back to sketch</button></section>'
  return left + right
}
