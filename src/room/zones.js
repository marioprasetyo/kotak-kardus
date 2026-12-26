// The number of every place where something can be put. The table with their positions is in places.js, in the same order.

export const BED = 0, TABLE = 1, CLOSET = 2, MAT = 3, STOOL = 4, FLOOR = 5
export const RAIL=6,DRAWER=7,SHELF=8,LOW=11,DESK=12,BASKET=14,CASE=15,WALL=17
export const isShelf=i=>i>=SHELF&&i<LOW,isCase=i=>i===CASE||i===CASE+1,isWall=i=>i>=WALL,hangs=i=>i===RAIL||isWall(i),isDrawer=i=>i===DRAWER||i===LOW||i===DESK||i===DESK+1
export const onGround = (i) => i === MAT || i === FLOOR
