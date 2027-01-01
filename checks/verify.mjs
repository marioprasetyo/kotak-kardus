import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const out=process.env.OUT||'/tmp'
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } })
  const errors = []
  page.on('console', (msg) => {
    if (msg.type() === 'error' || msg.type() === 'warning') console.log(msg.text().slice(0, 200))
  })
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(process.env.URL || "http://localhost:5173/")
  await page.waitForFunction(() => window.roomStats?.().samples.length > 5)
  console.log(
    await page.evaluate(() => {
      const gl = document.querySelector('canvas').getContext('webgl2')
      return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
    }),
  )
  const wait = (t) => page.waitForTimeout(t),
    click = (x, y) => page.mouse.click(x, y),
    key = (k) => page.keyboard.press(k)
  const stats = () => page.evaluate(() => window.roomStats())
 const bench=process.argv[2]==='bench'
 const action=id=>page.locator('#'+id).click()
 const snap=async name=>{if(!bench){await page.mouse.move(4,745);await wait(110);await page.screenshot({path:out+'/game-'+name+'.png'})}}
 const drag=async(x,y,X,Y)=>{
   await page.mouse.move(x,y);await page.mouse.down()
   await page.mouse.move(X,Y,{steps:17});await page.mouse.up()
 }
 const pick=async id=>{
   const [x,y]=(await stats()).screen[id]
   await click(x,y)
   assert.equal((await stats()).selected,id,'pick '+id)
 }
 const gone=async i=>{
   await page.waitForFunction(i=>roomStats().cartons[i]==='gone',i)
   await wait(320)
 }
 page.setDefaultTimeout(5500)
 try{
 await wait(810)
 await snap('bedroom')
 const noScore=async()=>{
   assert.equal(await page.locator('#count,#progress,#dots,#stars,.earned').count(),0,'no counters or rewards')
   assert(!await page.isVisible('#finish'))
   assert(!await page.isVisible('#rating'))
 }
 await noScore()
 assert(!(await stats()).visible.some(Boolean))
 for (const x of [618,652,681])for(const y of [550,565,580,595]){
   await page.mouse.move(x,y)
   assert.equal(await page.locator('#hover').innerText(),'Open box')
 }
 await click(658,563);await wait(810)
 assert.equal((await stats()).selected,undefined)
 await drag(392,340,978,340)
 await page.waitForSelector('#letter[open]')
 await wait(445);await snap('letter');await action('saveLetter')
 await gone(0)
 await pick(1)
 await wait(210);await key('Escape');await wait(580)
 assert((await stats()).loose[1])
 // The help window offers to find a loose item, but only once every box is empty.
 const offered=async()=>{await action('info');await wait(150);return page.isVisible('#findLoose')}
 assert(!await offered(),'no finder while boxes are closed');await action('close')
 if(bench){
   for(let i=0;i<6;i++){await key('c');await wait(770)}
   for(const [x,y] of [[917,261],[1110,264],[978,479],[1110,395],[512,392],[600,392]]){await click(x,y);await wait(765)}
   await pick(0);await wait(210)
   await page.mouse.move(248,447,{steps:30});await click(248,447);await wait(700)
   const {samples,width,height,draws,triangles,placed}=await stats()
   const v=samples.slice(60).sort((a,b)=>a-b)
   console.log({width,height,draws,triangles,count:v.length,avgFPS:1000*v.length/v.reduce((a,b)=>a+b,0),p95ms:v[Math.floor(v.length*.95)],p99ms:v[Math.floor(v.length*.99)],over25ms:v.filter(t=>t>25).length})
   assert.equal(placed[0],0)
 }else{
 for(let i=1;i<4;i++){
   await click([0,445,920,1161][i],572);await wait(795)
   await action('cut')
   if(i===1){
    await page.waitForFunction(()=>roomStats().cartons[1]==='open')
    await snap('inside')
   }
   await gone(i)
 }
 // The fifth box stands on the bare bed.
 const at=(...q)=>page.evaluate(q=>roomPoint(...q),q)
 await click(...await at(-1.95,.8,1.05));await wait(795);await action('cut');await gone(4)
 assert((await stats()).loose.every(Boolean))
 await noScore()
 assert(!await page.isVisible('#memory'))
 assert.equal((await stats()).stars,0)
 await snap('spilled')
 const home=(await stats()).eye,far=async()=>Math.hypot(...(await stats()).eye.map((n,i)=>n-home[i]))
 // A slow computer needs more time for the same move, so wait until the camera stands.
 const stands=async()=>{for(let was='',now;;was=now){await wait(300);now=JSON.stringify((await stats()).eye);if(now===was)return}}
 let before
 for(let i=0;i<2;i++){
   assert(await offered());await action('findLoose');await stands()
   const q=await stats(),[x,y]=q.screen[q.found]
   assert(q.loose[q.found]&&q.found!==before,'another loose item each time');before=q.found
   assert(await far()>1,'the camera comes close')
   assert(x>400&&x<960&&y>150&&y<620,'in the middle: '+[x,y])
   assert.match(await page.locator('#hint').innerText(),/ · Not placed yet$/)
 }
 await snap('found')
 await key('Escape');await stands()
 assert(await far()<.02&&(await stats()).found===undefined,'and back to the room')
 await noScore()
 const play=async list=>{
   for(let [id,to] of list){
    await pick(id);await wait(180)
    if(typeof to==='string')await action(to)
    else await click(...to)
    await wait(675)
    const q=await stats()
    console.log(id,'placed on',q.placed[id])
    assert(!q.loose[id],'place '+id)
   }
 }
 // Tear both packs, dress the pillow and the bolster, make the bed, then hang and place the rest.
 for(const id of [23,24]){
   const [x,y]=(await stats()).screen[id]
   await click(x,y);await wait(700);await action('cut')
   await page.waitForFunction(id=>!roomStats().sealed[id],id);await wait(2300)
 }
 for(const id of [27,26,25]){await pick(id);await wait(150);await action('shelve');await wait(1250)}
 assert.deepEqual((await stats()).worn.slice(23,28),[false,false,true,true,true])
 await play([[28,'hang'],[29,'hang'],[30,'shelve'],[23,'shelve'],[24,'shelve']])
 assert.deepEqual((await stats()).placed.slice(28,31),[18,17,1])
 await snap('bed')
 await play([[5,'hang'],[6,[911,270]],[7,'fold'],[8,[1024,481]]])
 assert.deepEqual((await stats()).placed.slice(5,9),[6,6,7,7])
 await pick(5);await key('f');await wait(670)
 assert.equal((await stats()).placed[5],7)
 await key('c');await key('c');await key('c');await key('c');await key('c');await wait(820)
 // The drawer closed by itself, so open it to take the shirt out again.
 await click(...await page.evaluate(()=>roomPoint(1.4,.42,.72)));await wait(765)
 await pick(5);await key('h');await wait(665)
 assert((await stats()).forms[5])
 await key('r');await wait(775)
 await play([[9,'shelve'],[10,'shelve'],[11,'fold'],[12,'fold']])
 await key('c');await key('c');await wait(805);await snap('wardrobe')
 await key('r');await wait(760)
 const [x,y]=(await stats()).screen[0]
 await drag(x,y,248,447);await wait(675)
 assert.equal((await stats()).placed[0],0)
 await play([[1,[403,626]],[2,[496,388]],[3,[900,641]],[4,[907,427]]])
 await play([[13,[637,381]],[14,[982,427]],[16,[560,380]],[31,await at(-.5,.53,.93)]])
 assert.equal((await stats()).placed[31],4)
 // The piles of books come apart from the top, one by one, into the bookcase.
 await play([21,19,17,15,22,20,18].map(i=>[i,'shelve']))
 const books=await stats()
 for(const i of [15,17,18,19,20,21,22])assert(books.placed[i]>=15&&books.upright[i],'book '+i+' stands in the bookcase')
 await page.waitForSelector('#memory:visible')
 await wait(1200)
 await noScore()
 assert.equal(await page.innerText('#memory'),'Finish decorating')
 const highScore = () => page.evaluate(()=>localStorage.getItem('kotak-best-1995-v1-32'))
 assert.equal(await highScore(),null)
 await snap('ready')
 await action('memory')
 await page.waitForSelector('#finish[open]');await wait(480);await snap('completion')
 assert.equal(await page.getAttribute('#rating','aria-label'),'5 out of 5 stars')
 assert.equal(await page.locator('#rating svg').count(),5)
 assert(!await page.isVisible('#askHint'))
 const done=await stats()
 assert(done.placed.every((x,i)=>x>=0||done.worn[i]))
 const savedNote=await page.textContent('#memoryText')
 const currentPhoto=await page.evaluate(()=>document.querySelector('#photo').toDataURL('image/jpeg',.9))
 await action('savePhoto')
 await page.waitForSelector('#album[open]')
 const savedPhoto=await page.locator('#roomPrint img').evaluate(async img=>{await img.decode();return img.src})
 assert.equal(savedPhoto===currentPhoto,true,'save the actual bedroom')
 await snap('album')
 await action('roomPrint')
 await page.waitForSelector('#albumPreview[open]')
 assert.equal(await page.locator('#roomPrint .tilt').count(),0)
 assert.equal(await page.locator('#previewPrint img').evaluate(async i=>{await i.decode();return i.src})===savedPhoto,true)
 assert.equal(await page.getAttribute('#previewPrint','aria-pressed'),'false')
 await wait(340);await snap('room-preview')
 await action('flipPreview')
 assert.equal(await page.getAttribute('#previewPrint .back','aria-hidden'),'false')
 assert((await page.innerText('#previewPrint')).includes(savedNote))
 await action('closePreview')
 assert(await page.isVisible('#album[open]'))
 await action('closeAlbum')
 await action('keep');await wait(260);await snap('decorated')
 await noScore()
 assert.equal(await highScore(),'32')
 await page.reload()
 await page.waitForFunction(()=>window.roomStats?.().samples.length>5)
 await wait(1300)
 const resumed=await stats()
 for(const k of ['placed','worn','cartons','forms','turns','sealed','on','upright','stars','loose','visible'])
   assert.deepEqual(resumed[k],done[k],'restored '+k)
 for(let i=0;i<done.visible.length;i++)if(done.visible[i]){
   assert(done.positions[i].every((v,k)=>Math.abs(v-resumed.positions[i][k])<.015),'restored position '+i)
 }
 assert(!(await page.isVisible('#finish')))
 await snap('restored')
 await noScore()
 // A visit to the bed cannot earn a permanent point for Bunny.
 await drag(...resumed.screen[0],...await at(.24,.014,2.36))
 await wait(1050)
 assert.equal((await stats()).placed[0],3)
 await noScore()
 await action('memory')
 await page.waitForSelector('#finish[open]')
 assert.equal(await page.getAttribute('#rating','aria-label'),'4.5 out of 5 stars')
 assert.equal(await page.getAttribute('#bestRating','aria-label'),'Chapter best: 5 out of 5 stars')
 assert.equal(await highScore(),'32')
 await action('askHint')
 assert.match(await page.innerText('#clue'),/Bunny/)
 await wait(380)
 await snap('second-try')
 await page.setViewportSize({width:568,height:320})
 assert(await page.locator('#finish').evaluate(el=>el.scrollWidth<=el.clientWidth&&el.scrollHeight<=el.clientHeight))
 await snap('small-result')
 await page.setViewportSize({width:1366,height:768})
 await action('keep')
 await action('undo')
 await wait(520)
 await action('memory')
 await page.waitForSelector('#finish[open]')
 assert.equal(await page.getAttribute('#rating','aria-label'),'5 out of 5 stars')
 assert.equal(await page.textContent('#savePhoto'),'Replace album photo')
 await action('repack');await wait(750)
 const repacked=await stats()
 assert(repacked.cartons.every(x=>x==='sealed'))
 assert(!repacked.visible.some(Boolean))
 assert.equal(repacked.stars,0)
 await page.reload()
 await page.waitForFunction(()=>window.roomStats?.().samples.length>5)
 await action('openAlbum')
 assert.equal((await page.locator('#roomPrint img').getAttribute('src'))===savedPhoto,true,'keep the bedroom after repacking and reloading')
 assert(!(await page.isVisible('#emptyPage')))
 await action('closeAlbum')
 }
 assert.deepEqual(errors,[])
 }catch(e){
 const {samples,positions,...state}=await stats()
 console.error(state,errors)
 await page.screenshot({path:out+'/game-failed.png'})
 throw e
 }
}finally{await browser.close()}
