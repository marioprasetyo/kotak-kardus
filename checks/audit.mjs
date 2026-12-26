// node checks/audit.mjs: reads the finished object files, without a browser, and holds them to the standard: not too heavy,
// sharp enough, painted with the shared toolkit, and listed everywhere they must be. Takes a second.
// node checks/audit.mjs list also prints every object: triangles, picture, sharpness, and width x height x depth.
import { readFileSync, readdirSync, statSync, existsSync } from 'fs'
import { fileURLToPath } from 'url'
const home = fileURLToPath(new URL('..', import.meta.url)), folder = home + 'public/models/'
let bad = 0
const fail = (t) => { bad++; console.log('FAIL ' + t) }
// Limits for one object: most triangles, and fewest picture dots per metre of surface (less looks blurry up close).
// A new file counts as a thing you hold, the strictest kind. Add it here only when it really is furniture or a hanging garment.
const LIMITS = { thing: [9000, 480], furniture: [9000, 200], garment: [8000, 300], drape: [12000, 280], soft: [3000, 200] }
const KIND = { bed: 'furniture', wardrobe: 'furniture', desk: 'furniture', stool: 'furniture', bookcase: 'furniture', carton: 'furniture', hanging: 'garment', curtains: 'drape', bedding: 'soft' }
const BIG = new Set(['bed', 'wardrobe']) // only these may use a 2048 picture
const width = { 5121: 1, 5120: 1, 5123: 2, 5122: 2, 5125: 4, 5126: 4 }, wide = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }
const top = { 5121: 255, 5120: 127, 5123: 65535, 5122: 32767 }
function open(path) {
  const raw = readFileSync(path), n = raw.readUInt32LE(12), doc = JSON.parse(raw.subarray(20, 20 + n)), data = raw.subarray(28 + n)
  const read = (id) => {
    const a = doc.accessors[id], v = doc.bufferViews[a.bufferView], size = width[a.componentType], k = wide[a.type], step = v.byteStride || size * k, out = []
    const get = { 5121: 'readUInt8', 5120: 'readInt8', 5123: 'readUInt16LE', 5122: 'readInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType]
    for (let i = 0; i < a.count; i++) out.push(Array.from({ length: k }, (_, j) => data[get]((v.byteOffset || 0) + (a.byteOffset || 0) + i * step + j * size) / (a.normalized ? top[a.componentType] : 1)))
    return out
  }
  const picture = (m) => {
    const t = doc.materials[m]?.pbrMetallicRoughness?.baseColorTexture
    if (!t) return 0
    const x = doc.textures[t.index], v = doc.bufferViews[doc.images[x.source ?? x.extensions?.EXT_texture_webp?.source].bufferView], b = data.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength), kind = b.toString('latin1', 12, 16)
    return kind === 'VP8 ' ? b.readUInt16LE(26) & 0x3fff : kind === 'VP8L' ? (b.readUInt32LE(21) & 0x3fff) + 1 : kind === 'VP8X' ? b.readUIntLE(24, 3) + 1 : 0
  }
  return { doc, read, picture }
}
const files = readdirSync(folder).filter((f) => f.endsWith('.glb')).map((f) => f.slice(0, -4)), rows = []
let all = 0
for (const file of files) {
  const { doc, read, picture } = open(folder + file + '.glb')
  if (!doc.extensionsUsed?.includes('KHR_mesh_quantization')) fail(`${file}.glb was not made smaller: run python3 blender/pack.py public/models/${file}.glb`)
  for (const node of doc.nodes) {
    if (node.mesh === undefined) continue
    const mesh = doc.meshes[node.mesh], big = node.scale || [1, 1, 1]
    let tris = 0, area = 0, dots = 0, px = 0
    const low = [9, 9, 9], high = [-9, -9, -9]
    for (const p of mesh.primitives) {
      const at = read(p.attributes.POSITION).map((v) => v.map((n, i) => n * big[i])), ix = read(p.indices).flat()
      for (const v of at) v.forEach((n, i) => { low[i] = Math.min(low[i], n); high[i] = Math.max(high[i], n) })
      if (!('_FINISH' in p.attributes)) fail(`${node.name} has no finish: make it with blender/kit.py`)
      if (!('TEXCOORD_0' in p.attributes)) { fail(`${node.name} has no painted picture`); continue }
      const uv = read(p.attributes.TEXCOORD_0), t = doc.materials[p.material]?.pbrMetallicRoughness?.baseColorTexture?.extensions?.KHR_texture_transform?.scale || [1, 1]
      px = picture(p.material); tris += ix.length / 3
      for (let i = 0; i < ix.length; i += 3) {
        const [a, b, c] = [at[ix[i]], at[ix[i + 1]], at[ix[i + 2]]], [u, v, w] = [uv[ix[i]], uv[ix[i + 1]], uv[ix[i + 2]]]
        const e = b.map((n, k) => n - a[k]), f = c.map((n, k) => n - a[k])
        area += Math.hypot(e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]) / 2
        dots += (Math.abs((v[0] - u[0]) * (w[1] - u[1]) - (w[0] - u[0]) * (v[1] - u[1])) / 2) * t[0] * t[1] * px * px
      }
    }
    const sharp = Math.sqrt(dots / area)
    all += tris
    rows.push([node.name, file, tris, px, Math.round(sharp), high.map((n, i) => ((n - low[i]) * 100).toFixed(0)).join(' x ')])
    const kind = KIND[file] || 'thing', [most, least] = LIMITS[kind]
    if (tris > most) fail(`${node.name} has ${tris} triangles, more than ${most} for a ${kind}`)
    if (sharp < least) fail(`${node.name} is blurry: ${sharp.toFixed(0)} dots a metre, at least ${least} for a ${kind}. Use a larger picture or fewer hidden surfaces`)
    if (px > (BIG.has(file) ? 2048 : 1024)) fail(`${file} uses a ${px} picture`)
  }
}
if (process.argv.includes('list')) for (const [n, f, t, p, s, size] of rows.sort((a, b) => a[4] - b[4])) console.log(`${n.padEnd(18)}${f.padEnd(11)}${String(t).padStart(6)} triangles ${String(p).padStart(5)} px ${String(s).padStart(5)} dots/m   ${size} cm`)
// Every object file must be listed in the loader and in the build script, with a Blender source.
const listed = readFileSync(home + 'src/core/models.js', 'utf8').match(/const names = \[([^\]]*)\]/)[1].match(/[\w]+/g), built = readFileSync(home + 'blender/all.sh', 'utf8').match(/set -- (.*)/)[1].split(/\s+/)
for (const f of files) {
  if (!listed.includes(f)) fail(`${f}.glb is in public/models but not in src/core/models.js`)
  if (!built.includes(f)) fail(`${f} is missing from blender/all.sh`)
  if (!existsSync(`${home}blender/${f}.py`)) fail(`${f} has no source in blender/`)
}
for (const f of listed) if (!files.includes(f)) fail(`src/core/models.js loads ${f}, but there is no such file`)
// The download: everything the built game sends.
const weigh = (d) => readdirSync(d, { withFileTypes: true }).reduce((n, e) => n + (e.isDirectory() ? weigh(d + e.name + '/') : statSync(d + e.name).size), 0)
if (existsSync(home + 'dist/')) {
  const mb = weigh(home + 'dist/') / 1e6
  if (mb > 10) fail(`the download is ${mb.toFixed(2)} MB, more than 10`)
  console.log(`download ${mb.toFixed(2)} of 10 MB`)
} else console.log('download not measured: run npx vite build first')
console.log(`${rows.length} objects, ${all} triangles in the files, least sharp ${Math.min(...rows.map((r) => r[4]))} dots a metre`)
console.log(bad ? bad + ' FAILED' : 'all ok')
if (bad) process.exitCode = 1
