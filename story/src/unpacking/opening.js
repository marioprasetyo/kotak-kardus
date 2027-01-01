// Opening a box: come close, cut the tape, read the letter, empty it.
import * as T from 'three'
import { cutBtn, hover, reduced, note, modal, $ } from '../core/page.js'
import { play } from '../core/state.js'
import { redrawShadows } from '../core/stage.js'
import { footprint } from '../items/stacking.js'
import { form } from '../items/pose.js'
import { items } from '../world.js'
import { lying, surfaces } from '../room/places.js'
import { animateBox } from './cartons.js'
import { startPour, pour } from './packing.js'
import { settle, touchDown } from '../hand/resting.js'
import { drop } from '../hand/hold.js'
import { lookFrom, roomView, slideTo } from '../camera/camera.js'
import { sound } from '../sound/sounds.js'
import { teach, learned, hush } from '../screens/hint.js'
import { progress } from '../screens/score.js'

export function inspectBox(b){
 play.closeBox=b
 lookFrom(b.root.localToWorld(new T.Vector3(0,1.243,.274)),new T.Vector3(b.x,b.y+.197,b.z))
 cutBtn.querySelector('span').textContent='Cut tape'
 cutBtn.hidden=b.state!=='sealed'
 teach('tape','Swipe across the tape',6000)
}

export function cutTape(b){
 if(b.state!=='sealed')return
 b.state='unsealing'
 learned('tape')
 play.opening=b
 cutBtn.hidden=true;hush();hover.hidden=true
 sound(true,34,true)
}

function tipBox(b){
 roomView()
 slideTo(b.x)
 startPour(b,items)
 redrawShadows()
 sound(true,31,true)
}

function landed(t,{angle,slot,below,turn,spot}){
 t.loose=true
 t.slot=slot
 t.turn=below?turn:angle-lying(t,slot)
 t.on=below
 if(below)t.spot=spot
 footprint(t,surfaces[t.slot])
 settle(t)
 if(!reduced){
   touchDown(t,.8)
   sound(slot!==5||!!t.hung||t.kind==='socks',t.speed)
 }
}

export function tickBoxes(dt){
 const b=play.opening
 if(!b)return
 if(b.state==='pouring'){
   pour(b,dt,reduced,landed,t=>form(t,5))
   if(b.state==='gone'){
     play.opening=null
     progress()
     if(b.id===4)teach('pack','Tap a flat pack to tear it open',3700)
     else teach('pick','Pick up an item from the floor',3700)
     redrawShadows()
   }
   return
 }
 if(b.state==='open'){
   if(note.open||modal.open)return
   b.time+=dt
   if(b.time<(reduced?.13:.62))return
   if(!play.read){
    play.read=true
    $('#read').hidden=false
    note.showModal()
   }else tipBox(b)
   return
 }
 const before=b.state
 animateBox(b,dt,reduced)
 if(b.state!==before){
   if(b.state==='opening'){
    sound(true,26)
    for(const t of items)if(t.boxId===b.id){t.obj.visible=true;t.shadow.visible=true}
    b.letter.visible=!play.read
   }
   if(b.state==='open')b.time=0
   redrawShadows()
 }
}

export function handleBox(b){
 if(b.state!=='sealed')return
 if(play.closeBox!==b)inspectBox(b)
 else cutTape(b)
}
$('#saveLetter').onclick=()=>note.close()
$('#read').onclick=()=>{if(play.opening)return;drop(-1);note.showModal()}
note.onclose=()=>{if(play.opening?.state==='open')tipBox(play.opening)}
// Ignore a synthesized click that started on the room before the button appeared.
let startedOnButton = false
document.addEventListener('pointerdown',e=>{startedOnButton=cutBtn.contains(e.target)},true)
cutBtn.onclick=e=>{
 if(e.detail && !startedOnButton)return
 if(play.closeBox)cutTape(play.closeBox)
 else if(play.closePack?.sealed)play.tearing=1
}
