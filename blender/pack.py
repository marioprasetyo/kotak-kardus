"""Make .glb files smaller by storing points with fewer digits:  python3 blender/pack.py public/models/*.glb
Positions keep a sixteenth of a millimetre or better. Pictures are not touched. Safe to run twice."""
import json, os, struct, sys
from array import array


def pack(path):
    raw = open(path, 'rb').read()
    size = struct.unpack('<I', raw[12:16])[0]
    doc, data = json.loads(raw[20:20 + size]), raw[28 + size:]
    if 'KHR_mesh_quantization' not in doc.get('extensionsUsed', []):
        data = quantize(doc, data)
    data = tuck(doc, data)
    text = json.dumps(doc, separators=(',', ':')).encode()
    text += b' ' * (-len(text) % 4)
    whole = struct.pack('<4sII', b'glTF', 2, 28 + len(text) + len(data)) + struct.pack('<I4s', len(text), b'JSON') + text + struct.pack('<I4s', len(data), b'BIN\0') + data
    if whole == raw:
        return
    with open(path + '.new', 'wb') as f:
        f.write(whole)
    os.replace(path + '.new', path)
    print('PACKED', os.path.basename(path), len(raw) // 1024, 'to', len(whole) // 1024, 'KB')


def tuck(doc, data):
    """A direction takes three bytes and a finish takes one, but a row must fill four. So the finish moves into the
    empty byte beside its direction, which saves four bytes for every point. The game reads this well (src/core/models.js);
    a very strict glTF reader may complain, because a value usually starts at a multiple of four."""
    views, accs, moves = doc['bufferViews'], doc['accessors'], {}
    for mesh in doc['meshes']:
        for prim in mesh['primitives']:
            n, f = accs[prim['attributes']['NORMAL']], accs[prim['attributes']['_FINISH']]
            if n['bufferView'] != f['bufferView']:
                assert n['count'] == f['count'] and views[n['bufferView']]['byteStride'] == views[f['bufferView']]['byteStride'] == 4
                moves[n['bufferView']] = f['bufferView']
                f.update(bufferView=n['bufferView'], byteOffset=3)
    if not moves:
        return data
    out, kept, where = bytearray(), [], {}
    for i, v in enumerate(views):
        if i in moves.values():
            continue
        start = v.get('byteOffset', 0)
        rows = bytearray(data[start:start + v['byteLength']])
        if i in moves:
            from_ = views[moves[i]].get('byteOffset', 0)
            rows[3::4] = data[from_:from_ + len(rows)][0::4]
        out.extend(b'\0' * (-len(out) % 4))
        where[i] = len(kept)
        kept.append({**v, 'byteOffset': len(out)})
        out.extend(rows)
    for user in accs + doc.get('images', []):
        if 'bufferView' in user:
            user['bufferView'] = where[user['bufferView']]
    out.extend(b'\0' * (-len(out) % 4))
    doc['bufferViews'], doc['buffers'] = kept, [{'byteLength': len(out)}]
    return bytes(out)


def quantize(doc, data):
    views, accs = doc['bufferViews'], doc['accessors']
    out, new_views = bytearray(), []

    def view(blob, **extra):
        out.extend(b'\0' * (-len(out) % 4))
        new_views.append({'buffer': 0, 'byteOffset': len(out), 'byteLength': len(blob), **extra})
        out.extend(blob)
        return len(new_views) - 1

    def read(acc):
        v = views[acc['bufferView']]
        code, wide = {5126: ('f', 4), 5123: ('H', 2), 5125: ('I', 4)}[acc['componentType']]
        n = acc['count'] * {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[acc['type']]
        start = v.get('byteOffset', 0) + acc.get('byteOffset', 0)
        assert 'byteStride' not in v
        return array(code, data[start:start + n * wide])

    def store(acc, values, wide, code, kind, top):
        """Write rows of numbers in -1..1 (or 0..1), each row padded to four bytes."""
        row = struct.Struct('<%d%s' % (wide, code))
        pad = b'\0' * (-row.size % 4)
        blob = b''.join(row.pack(*(round(max(-1, min(1, x)) * top) for x in values[i:i + wide])) + pad for i in range(0, len(values), wide))
        acc.update(bufferView=view(blob, target=34962, byteStride=row.size + len(pad)), componentType=kind, normalized=True)
        acc.pop('byteOffset', None)

    fits = {}
    for i, mesh in enumerate(doc['meshes']):
        for prim in mesh['primitives']:
            a = {k: accs[v] for k, v in prim['attributes'].items()}
            p = read(a['POSITION'])
            lo, hi = [min(p[k::3]) for k in range(3)], [max(p[k::3]) for k in range(3)]
            mid, s = [(l + h) / 2 for l, h in zip(lo, hi)], max(h - l for l, h in zip(lo, hi)) / 2
            fits[i] = mid, s
            store(a['POSITION'], [(x - mid[k % 3]) / s for k, x in enumerate(p)], 3, 'h', 5122, 32767)
            a['POSITION'].update(min=[round((l - m) / s * 32767) for l, m in zip(lo, mid)], max=[round((h - m) / s * 32767) for h, m in zip(hi, mid)])
            store(a['NORMAL'], read(a['NORMAL']), 3, 'b', 5120, 127)
            store(a['TEXCOORD_0'], read(a['TEXCOORD_0']), 2, 'H', 5123, 65535)
            store(a['_FINISH'], read(a['_FINISH']), 1, 'b', 5120, 127)
            index = accs[prim['indices']]
            index['bufferView'] = view(read(index).tobytes(), target=34963)
            index.pop('byteOffset', None)
    for image in doc.get('images', []):
        v = views[image['bufferView']]
        image['bufferView'] = view(data[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']])
    # The size and middle of each shape go on a node of their own, so its real place in the room stays as it was.
    for node in list(doc['nodes']):
        if 'mesh' in node:
            mid, s = fits[node['mesh']]
            doc['nodes'].append({'name': node['name'], 'mesh': node.pop('mesh'), 'translation': mid, 'scale': [s] * 3})
            node['name'] += 'Place'
            node['children'] = node.get('children', []) + [len(doc['nodes']) - 1]
    for key in ('extensionsUsed', 'extensionsRequired'):
        doc[key] = doc.get(key, []) + ['KHR_mesh_quantization']
    out.extend(b'\0' * (-len(out) % 4))
    doc['bufferViews'], doc['buffers'] = new_views, [{'byteLength': len(out)}]
    return bytes(out)


for name in sys.argv[1:]:
    pack(name)
