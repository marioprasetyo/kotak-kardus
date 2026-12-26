// Where things can stand, lie or hang: positions, sizes and heights, in metres.
import { SHELF, DRAWER, LOW, DESK, BASKET, CASE } from './zones.js'
import { deskDrawers, bed } from '../world.js'

// How far a drawer comes out.
export const OPEN = 1.192

// Surface bounds in metres. Each toy keeps its grip point and footprint.
export const surfaces = [
  { name: 'Bed', y: 0.572, x0: -2.5, x1: -1.41, z0: 0.41, z1: 2.27, angle: 0.59, soft: true },
  { name: 'Desk', y: 0.795, x0:-1.168,x1:.267, z0: 0.134, z1: 0.724, angle: 0.13 },
  { name: 'Wardrobe', y: 0.564, x0: 0.853, x1: 1.866, z0: 0.14, z1: 0.678, angle: -0.34 },
  { name: 'Mat', y: 0.014, x0: -0.94, x1: 1.06, z0: 1.182, z1: 2.674, angle: 0.06, soft: true },
  { name: 'Stool', y: 0.51, x0: -0.692, x1: -0.308, z0: 0.741, z1: 1.122, angle: 0.18, soft: true },
  { name: 'Floor', y: 0.002, x0: -1.28, x1: 2.59, z0: 0.79, z1: 2.95, angle: 0 },
 {name:'Hang on rail',y:1.947,z:.37,angle:.81},
 {name:'Drawer',y:.372,x0:.87,x1:2.49,z0:OPEN-.514,z1:OPEN-.04,angle:0,soft:true},
 ...[.977,1.43,1.874].map(y=>({name:'Side shelf',y,x0:1.948,x1:2.531,z0:.126,z1:.68,angle:0})),
 {name:'Bottom drawer',y:.179,x0:.87,x1:2.49,z0:OPEN-.514,z1:OPEN-.04,angle:0,soft:true},
 ...deskDrawers.map(({position:{x}})=>({name:'Desk drawer',y:.6455,x0:x-.246,x1:x+.246,z0:.525,z1:.947,angle:0,soft:true})),
 {name:'Basket',y:.58,x0:2.037,x1:2.443,z0:.682,z1:1.036,angle:0,soft:true},
 ...[1.245,1.561].map(y=>({name:'Bookcase',y,x0:-2.704,x1:-1.996,z0:.014,z1:.236,angle:0})),
 // Walls. `along` is the direction you slide a picture in, from a to b, and y0 to y1 is the free part.
 {name:'Wall',angle:Math.PI/2,x:-2.742,along:'z',a:.36,b:3.1,y0:1.02,y1:2.87},
 {name:'Wall',angle:-Math.PI/2,x:2.742,along:'z',a:.86,b:3.1,y0:.93,y1:2.87},
 {name:'Wall',angle:0,z:.034,along:'x',a:-2.72,b:-1.74,y0:1.97,y1:2.87},
]

// Bedding and folded cloth lie straight. Toys lie the way a child leaves them.
export const lying=(t,i)=>t.square?0:surfaces[i].angle

// The bare mattress is lower than the made bed, and the head end only has its thin sheet.
export const heightAt=(i,z,deep)=>i?surfaces[i].y:!bed.made?.572:z+deep*.5<.94?.586:.606

// Things that never move, as turned blocks: [surface, x, z, half width, half depth, turn, height].
// An item lower than the height passes underneath.
export const obstacles = [
  [5, -0.499, 0.93, 0.185, 0.185, 0.15, 0],
  // Room for the bottom drawer to slide open above.
  [5, 1.68, 1, 0.9, 0.28, 0, 0.15],
]

export const RUG = { x: 0.06, z: 1.925, w: 1.013, d: 0.765, a: 0 }
export const RUG_TOP = 0.014

// How high things may reach: up to the next shelf, or to where a drawer would no longer close.
export const ceilings = { [SHELF]: 1.389, [SHELF + 1]: 1.833, [SHELF + 2]: 2.27, [DRAWER]: 0.507, [LOW]: 0.282, [DESK]: 0.735, [DESK + 1]: 0.735, [BASKET]: 0.915, [CASE]: 1.536, [CASE + 1]: 1.864 }
