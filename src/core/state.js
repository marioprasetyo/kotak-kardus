// What is going on right now. Every part of the game may read this. Things that only one part needs stay in that part.
import * as T from 'three'

export const play = {
  changed: false,
  // The item in your hand, the one under the mouse, and the press that is going on (hand/input.js says what is in it).
  active: null, hovered: null, drag: null,
  // The loose item that the help window pointed out (camera/find.js). Any other view forgets it.
  found: null,
  // Two fingers that move the camera, and a second finger while the first one carries something.
  steer: null, second: null,
  // The box that is being cut, opened or emptied, and the box or flat pack the camera is close to.
  opening: null, closeBox: null, closePack: null,
  // Whether the button is tearing that pack, when the camera goes back from it, and whether the letter was read.
  tearing: 0, leaveAt: Infinity, read: false,
}

// What the hand is doing. The item stays on the line from your eye through the pointer: `depth` is how
// far along that line it is, and `off` is how much a surface or a neighbour nudges it aside.
export const motion = {
  pointerX: 0, pointerY: 0, following: false, zone: -1, on: null, refused: '',
  inHand: false, lift: 0, raise: [0, 0], depth: [2, 0], goalDepth: 2, goalOff: new T.Vector3(),
  off: [[0, 0], [0, 0], [0, 0]], tilt: [[0, 0], [0, 0]], yaw: [0, 0], goalYaw: 0, last: new T.Vector3(),
  waits: -1, since: 0, place: '', near: '',
  // What a cover would go over if you let go now.
  dress: null,
  // The books that slide aside for the held one, with how far. Where the held one stood in a row before (hand/parting.js).
  parting: null, home: { slot: -1, x: 0 }, pull: null,
}

// Where on the item you hold it, measured from its base. Where it would land now. Where the held point is in the room.
export const grip = new T.Vector3(),
  dest = new T.Vector3(),
  held = new T.Vector3()
