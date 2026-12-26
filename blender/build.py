"""Make the objects:  Blender -b -P blender/build.py -- stool
Add --portrait <folder> to also save a picture of each one."""
import sys, os, importlib
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit

args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
folder = args[args.index('--portrait') + 1] if '--portrait' in args else None
names = [a for a in args if not a.startswith('--') and a != folder]
VIEWS = {}
for name in names:
    kit.reset()
    kit._paints.clear()
    module = importlib.import_module(name)
    getattr(module, name)()
    kit.export(name)
    if folder:
        # Objects in one file share an origin, so spread them out for the portrait.
        for o, x in zip([o for o in kit.bpy.data.objects if o.type == 'MESH'], getattr(module, 'SPREAD', [])):
            o.location += kit.g(*x)
        if hasattr(module, 'POSE'):
            module.POSE([o for o in kit.bpy.data.objects if o.type == 'MESH'])
        kit.studio(os.path.join(folder, name + '.png'), **getattr(module, 'VIEW', {}))
