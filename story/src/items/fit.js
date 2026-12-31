// All 22 additional belongings have individual meshes. Tops also have a matching hanging form.
import { group, model, batch } from '../look/shapes.js'
import { shade } from '../look/shades.js'
import { pairTarget } from './clothes.js'
import { favorites } from './kinds.js'
const data=[
 ['Red striped shirt',1,'redStripe',.145,.122,'clothes','redStripeHung'],
 ['Round collar blouse',1,'peterPan',.14,.126,'clothes','peterPanHung'],
 ['Batik skirt',1,'batikSkirt',.15,.118],['Blue shorts',1,'patchShorts',.126,.11],
 ['Jeans',5,'blueJeans',.144,.133],['Pajama top',5,'pjTop',.14,.12,'clothes','pjTopHung'],
 ['Pajama pants',5,'pjBottom',.12,.12],['Sports shirt',6,'teamTop',.14,.12,'clothes','teamTopHung'],
 ['Sports shorts',6,'teamShorts',.12,.11],['School cap',6,'schoolCap',.11,.127,'cap'],
 ['School socks',2,'whitePair',.088,.112,'socks'],['Black shoes',6,'schoolShoes',.135,.145,'shoes'],
 ['White undershirt',5,'undershirt',.108,.104],['Yellow undershirt',5,'sunnyVest',.104,.10],
 ['White briefs',5,'foldedWhite',.095,.076],['Peach briefs',5,'foldedPeach',.09,.075],
 ['Mint briefs',5,'foldedMint',.09,.075],['Handkerchief',2,'kerchief',.08,.08,'socks'],
 ['Sketchbook',6,'sketchbook',.116,.145,'book'],['Crayons',6,'crayons',.098,.075,'stationery'],
 ['Pencil case',6,'pencilCase',.112,.053,'stationery'],['Hair tie tin',6,'ribbonTin',.069,.069,'stationery']
]
export function fit(scene){
 return data.map(([name,boxId,part,w,d,k='folded',hanger])=>{
  const obj=group(scene),flat=hanger?group(obj):obj
  model(flat,part)
  batch(flat)
  const kind=['book','stationery','cap'].includes(k)?'study':k==='folded'?'clothes':k
  // Keep both the soft contact patch and a shared directional shadow for flat items.
  const sharedShade = !['shoes', 'cap'].includes(k) && part !== 'ribbonTin'
  const item={name,obj,boxId,kind,sharedShade,size:[w,d,k==='shoes'?.06:k==='cap'?.061:.023,36],slot:-1,shadow:shade(scene,0,0,0,.5,.4),likes:favorites[k]}
  if(k==='shoes'||part==='whitePair')pairTarget(item)
  if(hanger){
   const hung=group(obj)
   model(hung,hanger);batch(hung);hung.visible=false
   Object.assign(item,{flat,hung})
  }
  return item
 })
}
