// Everything that is in the room, built once: furniture, boxes and items.
// The place of an item in `items` is its number. New ones go at the end (see unpacking/packing.js).
import { scene } from './core/stage.js'
import { dust } from './look/dust.js'
import { toys } from './items/toys.js'
import { clothes } from './items/clothes.js'
import { study } from './items/study.js'
import { bedding } from './items/bedding.js'
import { fit } from './items/fit.js'
import { decor } from './items/decor.js'
import { makeRoom } from './room/bedroom.js'
import { cartons } from './unpacking/cartons.js'

export const { drawer, drawerLow, basket, deskDrawers, door, rightDoor } = makeRoom(scene)
export const boxes = cartons(scene)
export const bed = bedding(scene)
const objects = [...toys(scene), ...clothes(scene), ...study(scene), ...bed.items, ...decor(scene), ...fit(scene)]
// The keepsake joins the movable items only if the player frames it.
export const keepsake = objects.find(t => t.keepsake)
export const belongings = objects.filter(t => t !== keepsake)
export const items = belongings.slice()
export const lamp = items.find((t) => t.kind === 'lamp')
export const puffs = dust(scene)
