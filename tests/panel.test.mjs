import {fileURLToPath} from 'node:url';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';

const component = new URL('../custom_components/harmony_3d/', import.meta.url);
const floors = JSON.parse(await readFile(new URL('example.json', component)));
const version = JSON.parse(await readFile(new URL('manifest.json', component))).version;

test('public demo with simulated Home Assistant states', async t => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
    args: ['--enable-unsafe-swiftshader']
  });
  t.after(() => browser.close());
  const page = await browser.newPage({hasTouch:true, viewport: {width: 900, height: 650}, reducedMotion: 'reduce'});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.origin === 'http://demo.test') {
      if (url.pathname === '/') return route.fulfill({contentType: 'text/html', body:
        '<style>body{margin:0}</style><script type="module" src="/panel.js"></script>'});
      if (['/panel.js', '/three.js', '/editor.js', '/language.js', '/tour.js'].includes(url.pathname)) {
        if (url.pathname !== '/panel.js' && url.searchParams.get('v') !== version) errors.push(url.href);
        return route.fulfill({contentType: 'text/javascript', body:
          await readFile(new URL('frontend' + url.pathname, component))});
      }
    }
    errors.push('Unexpected request: ' + url.origin + url.pathname);
    return route.abort();
  });
  await page.goto('http://demo.test/');
  await page.addScriptTag({path: fileURLToPath(new URL('fixture.js', import.meta.url))});
  await page.evaluate(async data => { window.h = await makeDemo(data); }, floors);

  await t.test('glass and kiosk settings persist independently and kiosk keeps controls visible', async()=>{
    const click=id=>page.locator('#'+id).click({timeout:3000});
    await click('bookmark');await click('glass');await click('kiosk');
    const kioskState=()=>page.evaluate(()=>[
      h.$('main').matches(':popover-open'),h.$('#tools').getClientRects().length>0,
      h.$('#exitKiosk').getClientRects().length>0,h.classList.contains('glass'),
      h.$('main').clientWidth===innerWidth&&h.$('main').clientHeight===innerHeight
    ]);
    assert.deepEqual(await kioskState(),[true,true,true,true,true]);
    await click('heatmap');
    const glassStyles=await page.evaluate(()=>{
      const accent=getComputedStyle(h.$('#heatmap')).backgroundColor;
      const badge=getComputedStyle(h.$('figure button')).backdropFilter;
      return {heatmapActive:accent!=='rgba(0, 0, 0, 0)'&&!accent.includes('251, 254, 255')&&!accent.includes('20, 31, 45'),
        badgeGlass:badge.includes('blur(')};
    });
    assert.deepEqual(glassStyles,{heatmapActive:true,badgeGlass:true});
    await click('heatmap');
    await page.evaluate(async()=>{h.remove();document.body.append(h);await new Promise(requestAnimationFrame)});
    assert.deepEqual(await kioskState(),[true,true,true,true,true]);
    await click('bookmark');await page.keyboard.press('Escape');
    assert.equal((await kioskState())[0],true);
    await page.setViewportSize({width:390,height:844});
    await page.evaluate(()=>h.classList.add('narrow'));
    assert.equal(await page.locator('#menu').isVisible(),false);
    assert.equal(await page.locator('#tools').isVisible(),true);
    await click('exitKiosk');
    await page.evaluate(()=>h.classList.remove('narrow'));
    await page.setViewportSize({width:900,height:650});
    assert.deepEqual((await kioskState()).slice(0,4),[false,true,false,true]);
    await click('bookmark');await click('glass');await click('kiosk');
    await page.keyboard.press('Escape');
    assert.deepEqual((await kioskState()).slice(0,4),[false,true,false,false]);
  });

  await t.test('camera bursts and heatmap updates share a frame', async () => {
    const samples = await page.evaluate(async () => {
      h.$('#heatmap').click();
      const renderer = h.renderer, original = renderer.render, fig = h.$('figure');
      const samples = [];
      let draws, shadows;
      renderer.render = function (...args) {
        draws++;
        if (this.shadowMap.needsUpdate) shadows++;
        return original.apply(this, args);
      };
      try {
        const angle = h.angle, zoom = h.zoom;
        h.drag = [100, 100, angle, h.pitch];
        for (const kind of ['drag', 'zoom', 'sensor']) {
          draws = shadows = 0;
          for (let n = 1; n <= 6; n++) {
            if (kind === 'drag') fig.onpointermove({clientX: 100 + 4*n, clientY: 100 + n});
            if (kind === 'zoom') fig.dispatchEvent(new WheelEvent('wheel', {deltaY: -12}));
            if (kind === 'sensor') {
              h.h.states['sensor.studio'].state = String(20+n);
              h.update();
            }
          }
          await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
          samples.push({kind, draws, shadows});
        }
        return {samples, angle: h.angle-angle, zoom: h.zoom/zoom, label: h.parts[0].reading.textContent};
      } finally {
        renderer.render = original;
        h.drag = null;
      }
    });
    for (const sample of samples.samples) {
      assert.equal(sample.draws, 1, sample.kind);
      assert.equal(sample.shadows, 0, sample.kind);
    }
    assert.ok(Math.abs(samples.angle + .216) < 1e-6);
    assert.ok(Math.abs(samples.zoom - Math.exp(.072)) < 1e-6);
    assert.equal(samples.label, '26 °C');
  });

  await t.test('devices update and unavailable readings disappear', async () => {
    const result = await page.evaluate(() => {
      const states = h.h.states;
      const idle = h.$('#cards').textContent;
      states['sensor.studio'].state = 'unavailable';
      states['binary_sensor.window'].state = 'on';
      states['cover.studio'].attributes.current_position = 25;
      states['climate.atelier'].attributes.hvac_action = 'heating';
      states['light.studio'].state = 'off';
      h.update();
      const {leaf, curtain} = h.openings[0].piece.userData.opening;
      const result = [idle.includes('Heizung aktiv'), h.$('#cards').textContent.includes('Heizung aktiv'),
        h.parts[0].overlay.visible, h.parts[0].reading.textContent, Math.abs(leaf.rotation.y)>0,
        curtain.scale.y, h.placed[0].lights.every(light => light.intensity === 0)];
      h.$('#heatmap').click();
      return result;
    });
    assert.deepEqual(result, [false, true, false, '–', true, 87, true]);
  });

  await t.test('reconnect refreshes cards, heatmap and grouped lights without reloading', async () => {
    const result = await page.evaluate(async () => {
      const original=h.h, room=h.rooms[0], extra=room.extra;
      const states=structuredClone(original.states);
      states['light.group']={entity_id:'light.group',state:'on',attributes:{entity_id:['light.studio']}};
      states['light.studio'].state='on';
      states['sensor.studio'].state='21';
      states['climate.atelier'].attributes.hvac_action='idle';
      states['climate.other']={entity_id:'climate.other',state:'heat',attributes:{current_temperature:null}};
      room.extra=[...extra,'light.group','climate.other'];
      h.$('#heatmap').click();
      const toggle=()=>h.rows.get('light.studio').querySelector('.switch');
      h.hass={...original,connected:false};
      const offline=!h.$('#connection').hidden&&toggle().disabled;
      const ws=async ({type})=>type==='get_states'?Object.values(states):{};
      h.hass={...original,connected:true,callWS:ws};
      const waiting=!h.$('#connection').hidden;
      await new Promise(resolve=>setTimeout(resolve,0));
      h.hass={...original,connected:true,callWS:ws};
      h.update();
      const result=[offline,waiting,h.$('#connection').hidden,toggle().disabled,
        toggle().getAttribute('aria-checked'),h.parts[0].reading.textContent,h.roomStatus[0].found.light,
        h.$('#cards').textContent.includes('Heizung aktiv')];
      room.extra=[...extra,'climate.atelier','climate.other'];
      states['sensor.studio'].state='unknown';
      states['climate.atelier'].attributes.hvac_action='heating';
      states['climate.atelier'].attributes.current_temperature=22;
      h.update();
      result.push(h.roomClimate(room).t,h.roomStatus[0].found.climate);
      h.hass={...original,connected:false};
      h.hass={...original,connected:true,callWS:ws};
      room.extra=extra;
      h.hass={...original,connected:true,states:{...original.states}};
      await Promise.resolve();
      result.push(h.parts[0].reading.textContent);
      h.$('#heatmap').click();
      return result;
    });
    assert.deepEqual(result,[true,true,true,false,'true','21 °C',1,false,22,1,'–']);
  });

  await t.test('reconnect and edits retry automatically without another hass update', async () => {
    const result = await page.evaluate(async () => {
      const original=h.h, savedEdits=h.edits;
      const states=structuredClone(original.states);
      states['light.studio'].state='off';
      let stateCalls=0, editCalls=0, failEdit=false;
      const ws=async ({type})=>{
        if(type==='get_states'){
          stateCalls++;
          if(stateCalls===1)throw new Error('transient');
          if(stateCalls===2)return [null];
          return Object.values(states);
        }
        if(type==='harmony_3d/edits/get'){
          editCalls++;
          if(failEdit){failEdit=false;throw new Error('transient')}
          return savedEdits;
        }
        return {};
      };
      h.edits=null;
      h.hass={...original,connected:false};
      // Trigger one reconnect without sending any subsequent hass updates.
      h.hass={...original,connected:true,callWS:ws};
      await new Promise(resolve=>setTimeout(resolve,0));
      const waiting=!h.$('#connection').hidden&&stateCalls===1&&editCalls===0;
      await new Promise(resolve=>setTimeout(resolve,1150));
      await new Promise(resolve=>setTimeout(resolve,2100));
      const recovered=h.$('#connection').hidden&&stateCalls===3&&editCalls===1&&
        h.edits===savedEdits&&!h.rows.get('light.studio').querySelector('.switch').disabled&&
        h.rows.get('light.studio').querySelector('.switch').getAttribute('aria-checked')==='false';
      // Also verify loadEdits retries after a standalone transient failure.
      h.edits=null;
      editCalls=0;
      failEdit=true;
      h.loadEdits();
      await new Promise(resolve=>setTimeout(resolve,0));
      const editFailed=h.edits===null&&editCalls===1;
      await new Promise(resolve=>setTimeout(resolve,1150));
      const editRecovered=h.edits===savedEdits&&editCalls===2;
      h.hass={...original,connected:true};
      return {waiting,recovered,editFailed,editRecovered};
    });
    assert.deepEqual(result,{waiting:true,recovered:true,editFailed:true,editRecovered:true});
  });

  await t.test('energy ignores stale replies, backs off on errors and tolerates missing entities registry', async () => {
    const result = await page.evaluate(async () => {
      const original=h.h, room=h.rooms[0], extra=room.extra;
      const powerId='sensor.desk_power';
      const states={...original.states,[powerId]:{entity_id:powerId,state:'42',
        attributes:{friendly_name:'Desk',device_class:'power',unit_of_measurement:'W'}}};
      room.extra=[...extra,powerId];
      h.h={...original,states,entities:undefined};
      const consumersOk=h.consumers(room).some(e=>e.id===powerId&&e.w===42&&e.device===undefined);
      room.extra=extra;

      let calls=0, resolveOld;
      const oldReply=new Promise(resolve=>{resolveOld=resolve});
      h.energy=null;h.energyRequest=null;h.energyNext=0;h.energyRetries=0;
      h.h={...original,connected:true,callWS:async msg=>{
        if(msg.type==='energy/get_prefs'){
          calls++;
          if(calls===1)return oldReply;
          if(calls===2)return {energy_sources:[{type:'grid',stat_energy_from:'sensor.grid_new'}],device_consumption:[]};
          throw new Error('transient');
        }
        return {};
      }};
      const first=h.loadEnergy();
      // Simulate reconnect cancelling the in-flight request.
      h.energyNext=0;h.energyRetries=0;h.energyRequest=null;
      await h.loadEnergy();
      resolveOld({energy_sources:[{type:'grid',stat_energy_from:'sensor.grid_old'}],device_consumption:[]});
      await first;
      const keptNew=h.energy?.meters?.[0]?.id==='sensor.grid_new'&&h.energyNext>Date.now()+200000;

      // Transient failure sets a bounded retry delay instead of looping immediately.
      h.energyNext=0;h.energyRetries=0;h.energyRequest=null;
      await h.loadEnergy();
      const afterFailCalls=calls, failedBackoff=h.energyNext>Date.now()+5000&&h.energyNext<=Date.now()+15000;
      await h.loadEnergy();
      const throttled=calls===afterFailCalls;

      // Restore original hass state.
      h.energy=null;h.energyRequest=null;h.energyNext=0;h.energyRetries=0;
      h.h=original;
      return {consumersOk,keptNew,failedBackoff,throttled};
    });
    assert.deepEqual(result,{consumersOk:true,keptNew:true,failedBackoff:true,throttled:true});
  });

  await t.test('camera reduces WebGL pixels while preserving picking and restores full size', async () => {
    await page.setViewportSize({width:1600,height:1000});
    await page.waitForFunction(()=>h.width===1600);
    const sizes=await page.evaluate(()=>{
      const canvas=h.renderer.domElement;
      const pixels=()=>canvas.width*canvas.height;
      const initial=pixels(),projection=h.camera.projectionMatrix.clone();
      h.drawMovingCamera(0,true);
      const moving=pixels();
      for(let i=1;i<=4;i++)h.drawMovingCamera(i*60,true);
      const slow=pixels(),same=projection.equals(h.camera.projectionMatrix)&&canvas.clientWidth===h.width;
      h.finishMotion();
      const restored=pixels();
      h.$('#saver').click();
      h.$('figure').dispatchEvent(new WheelEvent('wheel',{deltaY:-10}));
      return {initial,moving,slow,same,restored};
    });
    assert.equal(sizes.initial,1600000);
    assert.ok(sizes.moving<=1500000&&sizes.moving>1490000);
    assert.ok(sizes.slow<=700000&&sizes.slow>690000);
    assert.ok(sizes.same);
    assert.equal(sizes.restored,sizes.initial);
    await page.waitForFunction(()=>h.motion&&h.renderer.domElement.width*h.renderer.domElement.height<=450000);
    await page.waitForFunction(()=>!h.motion&&h.renderer.domElement.width===1600);
    assert.equal(await page.evaluate(()=>localStorage.getItem('harmony3d.saver')),'on');
    await page.evaluate(()=>h.$('#saver').click());
    await page.setViewportSize({width:900,height:650});
    await page.waitForFunction(()=>h.width===900);
  });

  await t.test('device benchmark restores the view on cancel and completion', async () => {
    const angle=await page.evaluate(()=>{h.favorites();h.$('#testDevice').click();return h.angle});
    await page.waitForFunction(()=>h.angle!==0 && h.$('#testResult').textContent.includes('Durchlauf'));
    await page.evaluate(()=>h.$('#testDevice').click());
    assert.equal(await page.evaluate(()=>h.angle),angle);
    await page.evaluate(()=>h.$('#testDevice').click());
    await page.waitForFunction(()=>!h.stopTest,null,{timeout:90000});
    assert.equal(await page.evaluate(()=>h.angle),angle);
    assert.equal(await page.evaluate(()=>h.$('#testResult').textContent.split('P95').length),4);
    assert.equal(await page.evaluate(()=>h.motion===null&&h.renderer.getPixelRatio()===1&&h.$('#testResult').textContent.includes('Automatik')),true);
    await page.evaluate(()=>h.$('#favorites').close());
  });

  await t.test('toolbar stays in view on phone and tablet rotation', async () => {
    for (const [width, height] of [[320,680],[680,320],[768,1024],[1024,768]]) {
      await page.setViewportSize({width,height});
      const buttons = await page.evaluate(async () => {
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        return [...h.shadowRoot.querySelectorAll('#tools button')].filter(b => b.offsetWidth)
          .map(b => ({id:b.id, bounds:b.getBoundingClientRect().toJSON()}));
      });
      assert.ok(buttons.some(b => b.id === 'heatmap'));
      for (const {id,bounds:b} of buttons) {
        assert.ok(b.left>=0 && b.top>=0 && b.right<=width && b.bottom<=height, id+' at '+width);
      }
    }
  });
  await t.test('drag batches cuts, flushes on release and discards cancelled frames', async () => {
    const result=await page.evaluate(async()=>{
      const e=Object.create(Object.getPrototypeOf(h.editor)),item={type:'window',x:0,z:0};
      const cuts=[],draws=[],frame=()=>new Promise(requestAnimationFrame);
      e.house={furniture:{children:[]},lift(){},cutWalls(){cuts.push(item.x)},draw(){draws.push(item.x)}};
      e.members=()=>[item];e.placementCheck=()=>()=>true;e.floorPoint=event=>event;
      e.snapping=false;e.footer=e.refresh=()=>{};
      const grab=()=>{e.grab={item,dx:0,dz:0,origin:[[item,item.x,item.z]]}};
      grab();
      for(let x=1;x<=4;x++)e.move({x,z:0});
      await frame();
      e.move({x:5,z:0});e.up();
      const released=cuts.slice();
      grab();e.move({x:6,z:0});e.cancelGrab();
      await frame();
      return {cuts,draws,released,x:item.x}
    });
    assert.deepEqual(result,{cuts:[4,5],draws:[4,5],released:[4,5],x:5});
  });
  await t.test('strip textures survive rebuilds and unused maps are released once', async()=>{
    const result=await page.evaluate(()=>{
      const strip=h.edits.items.find(i=>i.type==='strip'),copy={...strip};
      h.edits.items.push(copy);
      try{
        h.furnish();
        const maps=[...h.glowMaps.values()],disposed=[];
        for(const map of maps)map.addEventListener('dispose',()=>disposed.push(map));
        h.furnish();
        const reused=maps.every(map=>[...h.glowMaps.values()].includes(map))&&!disposed.length;
        const height=strip.height;
        try{
          strip.height=copy.height=60;h.furnish();
          return [maps.length,reused,disposed.length,h.glowMaps.size]
        }finally{strip.height=height}
      }finally{h.edits.items.pop();h.furnish();h.update()}
    });
    assert.deepEqual(result,[2,true,1,1]);
  });
  await t.test('touch selection, pinch rollback, rotation and undo', async () => {
    const session = await page.context().newCDPSession(page);
    await session.send('Emulation.setTouchEmulationEnabled', {enabled:true, maxTouchPoints:5});
    await page.setViewportSize({width:390,height:844});
    const touch = (type,...points) => session.send('Input.dispatchTouchEvent', {
      type, touchPoints:points.map(([x,y],id)=>({x,y,id}))
    });
    const tap = selector => page.locator(selector).tap({timeout:3000});
    const center = () => page.evaluate(() => {
      const strip = h.draft.items.find(i=>i.type==='strip');
      const v = h.camera.position.clone().set(strip.x,strip.height,strip.z).project(h.camera);
      const box = h.$('figure').getBoundingClientRect();
      return [box.left+(v.x+1)*box.width/2, box.top+(1-v.y)*box.height/2];
    });
    await page.evaluate(async () => {
      h.edits.items.find(i=>i.type==='strip').z=310;
      h.select(0,true);
      await h.editor.open();
      h.$('[data-focus="tab-furniture"]').click();
      h.$('#top').click();
      h.editor.snapping=false;
    });
    const [x,y] = await center();
    await touch('touchStart',[x,y+9]);
    await touch('touchMove',[x+3,y+10]);
    await touch('touchEnd');
    assert.equal(await page.evaluate(()=>h.editor.dirty),false);
    const select = page.locator('#editor .overlap select');
    assert.equal(await select.locator('option').count(),2);
    await select.selectOption({index:1});
    assert.equal(await page.evaluate(()=>h.editor.selected.type),'strip');
    const before = await page.evaluate(()=>JSON.stringify(h.draft));
    const [u,v] = await center();
    await touch('touchStart',[u,v]);
    await touch('touchMove',[u+22,v]);
    // Pause before lifting so Chromium treats this as a drag, not a fling that consumes the next tap.
    await page.waitForTimeout(150);
    await touch('touchEnd');
    assert.equal(await page.evaluate(()=>h.editor.cursor),1);
    await tap('#editor [aria-label="Rückgängig"]');
    await page.waitForFunction(()=>h.editor.cursor===0,null,{timeout:2500});
    assert.equal(await page.evaluate(()=>JSON.stringify(h.draft)),before);
    await tap('#editor [data-focus="turn90"]');
    await page.waitForFunction(()=>h.editor.selected.turn===90,null,{timeout:2500});
    assert.equal(await page.evaluate(()=>h.editor.selected.turn),90);
    const rotated = await page.evaluate(()=>JSON.stringify(h.draft));
    await touch('touchStart',[u,v]);
    await touch('touchMove',[u+24,v]);
    assert.notEqual(await page.evaluate(()=>JSON.stringify(h.draft)),rotated);
    await touch('touchStart',[u+24,v],[u-24,v]);
    await touch('touchMove',[u+40,v],[u-40,v]);
    await touch('touchEnd');
    assert.equal(await page.evaluate(()=>JSON.stringify(h.draft)),rotated);
    assert.deepEqual(await page.evaluate(()=>[h.zoom>1,h.editor.cursor,!!h.editor.grab]),[true,1,false]);
    const pos = await center();
    await touch('touchStart',pos);
    await touch('touchMove',[pos[0]+22,pos[1]]);
    await touch('touchCancel');
    assert.equal(await page.evaluate(()=>JSON.stringify(h.draft)),rotated);
    assert.equal(await page.evaluate(()=>h.editor.cursor),1);
    for(const [width,height] of [[320,680],[680,320],[390,844]]){
      await page.setViewportSize({width,height});
      await page.evaluate(()=>{h.$('aside').scrollTop=0});
      const actions=await page.locator('#editor .finish button').evaluateAll(buttons=>
        buttons.map(b=>{
          const r=b.getBoundingClientRect();
          return r.width>0 && r.left>=0 && r.right<=innerWidth && r.top>=0 && r.bottom<=innerHeight &&
            b.getRootNode().elementFromPoint(r.left+r.width/2,r.top+r.height/2)===b;
        }));
      assert.deepEqual(actions,[true,true],'footer at '+width);
    }
    await page.evaluate(()=>h.editor.close());
    await session.detach();
  });

  await t.test('furnishing export, preview, cancel, conflict and restore', async () => {
    await page.setViewportSize({width:390,height:844});
    await page.evaluate(() => {
      h.edits.rooms['Demo|Studio'] = {flooring:'oak', extra:['sensor.missing']};
      h.edits.items[1].surfaces = {'#8397a0':['#baba00','fabric']};
      window.saved = structuredClone(h.edits);
      window.writes = 0;
      h.h.callWS = async msg => {
        if (msg.type === 'harmony_3d/edits/get') return structuredClone(saved);
        const {rooms, items, revision} = msg;
        if (msg.type === 'harmony_3d/edits/preview') {
          if (items.some(item => item.w < 5)) throw {code:'invalid_format'};
          return {revision:saved.revision, room_count:Object.keys(saved.rooms).length,
            item_count:saved.items.length, rooms, items};
        }
        if (msg.type === 'harmony_3d/edits/save') {
          if (revision !== saved.revision) throw {code:'conflict'};
          writes++;
          saved = {revision:revision+1, rooms, items};
          return structuredClone(saved);
        }
        return {};
      };
      h.favorites();
    });
    await page.locator('#furnishingTransfer summary').click();
    const download = page.waitForEvent('download');
    await page.locator('#exportFurnishing').click();
    const backup = JSON.parse(await readFile(await (await download).path(), 'utf8'));
    assert.equal(backup.version, 1);
    assert.ok(!('revision' in backup));
    await page.evaluate(() => { saved.items = []; saved.rooms = {}; saved.revision++; });
    const restore = page.locator('#restoreFurnishing');
    const status = page.locator('#furnishingStatus');
    const load = async data => {
      await page.locator('#furnishingFile').setInputFiles({
        name: 'test.json', mimeType:'application/json', buffer:Buffer.from(JSON.stringify(data))
      });
    };
    for (const bad of [{...backup,version:2}, {...backup,layout:[]},
      {...backup,rooms:{'Demo|Missing':{}}}, {...backup,items:[{...backup.items[0],w:-1}]}]) {
      await load(bad);
      await page.locator('#furnishingStatus').filter({hasText:/ungültig|passen nicht|Fehlende Räume|Sicherungsformat/}).waitFor();
      assert.equal(await restore.isVisible(), false);
    }
    await load(backup);
    await restore.waitFor();
    assert.match(await status.textContent(), /sensor.missing/);
    await page.locator('#cancelFurnishing').click();
    assert.equal(await page.evaluate(() => writes), 0);
    await load(backup);
    await restore.waitFor();
    await page.evaluate(() => saved.revision++);
    await restore.click();
    assert.match(await status.textContent(), /inzwischen geändert/);
    assert.equal(await page.evaluate(() => writes), 0);
    await load(backup);
    await restore.click();
    assert.match(await status.textContent(), /wiederhergestellt/);
    assert.deepEqual(await page.evaluate(() => [writes,h.edits.rooms,h.edits.items]), [1,backup.rooms,backup.items]);
    await page.evaluate(() => { h.$('#favorites').close(); h.h.user.is_admin = false; h.favorites(); });
    assert.equal(await page.locator('#furnishingTransfer').isVisible(), false);
  });
  for(const lang of ['en','de'])await t.test('first device link and keyboard navigation in '+lang,async()=>{
    const en=lang==='en';
    await page.evaluate(async ({floors,lang})=>{
      document.body.replaceChildren();
      window.h=document.createElement('harmony-house');
      document.body.append(h);
      const id='light.demo';
      window.db={rooms:{},items:[],revision:1};
      h.hass={language:lang,user:{is_admin:true},config:{},areas:{},devices:{},
        entities:{[id]:{entity_id:id}},states:{[id]:{entity_id:id,state:'on',attributes:{friendly_name:'Schatten'}}},
        callWS:async data=>{
          if(data.type==='harmony_3d/edits/save')window.db={...data,revision:2};
          return data.type.startsWith('harmony_3d/')?structuredClone(window.db):{}
        }};
      h.panel={config:{floors}};await h.loading;
    },{floors,lang});
    const fig=page.locator('figure');
    await fig.focus();
    const angle=await page.evaluate(()=>h.angle);
    await fig.press('ArrowRight');
    assert.ok(await page.evaluate(()=>h.angle)>angle);
    await fig.press('Home');
    assert.equal(await page.evaluate(()=>h.flight),null);
    assert.equal(await page.locator('#info').getAttribute('aria-label'),en?'Rooms and devices':'Räume und Geräte');
    await page.locator('#info').press('Enter');
    assert.equal(await page.locator('#firstLink strong').textContent(),en?'Link your first device':'Erstes Gerät verknüpfen');
    await page.locator('#edit').click({timeout:3000});
    assert.equal(await page.locator('[data-focus="tab-devices"]').textContent(),en?'Devices':'Geräte');
    await page.locator('[data-focus="tab-furniture"]').click({timeout:3000});
    assert.equal(await page.locator('[data-focus="add-bed"]').textContent().then(s=>s.replaceAll('\u00ad','')),en?'Double bed':'Doppelbett');
    await page.locator('[data-focus="tab-devices"]').click();
    await page.locator('[data-focus="search"]').fill('light.demo');
    await page.getByRole('button',{name:en?'Schatten add':'Schatten hinzufügen',exact:true}).click({timeout:3000});
    await page.locator('#editor .save').click({timeout:3000});
    assert.deepEqual(await page.evaluate(()=>Object.values(db.rooms)[0].extra),['light.demo']);
    assert.equal(await page.locator('#firstLink').count(),0);
    assert.equal(await page.locator('#devices .switch').getAttribute('aria-label'),'Schatten');
    await page.evaluate(()=>{h.hass={...h.h,language:h.h.language==='en'?'de':'en'}});
    assert.equal(await page.locator('#info').getAttribute('aria-label'),en?'Räume und Geräte':'Rooms and devices');
  });
  await t.test('device bubbles open a local panel and only explicit actions call HA',async()=>{
    await page.evaluate(async data=>{
      document.body.replaceChildren();window.h=await makeDemo(data);
      window.sent=[];window.popups=0;
      h.addEventListener('hass-more-info',()=>window.popups++);
      h.h.callService=async(...args)=>sent.push(args);
      h.h.states['cover.studio'].attributes.supported_features=11;
      h.hass={...h.h,language:'en'};
    },floors);
    assert.equal(await page.locator('#markers').isVisible(),false);
    await page.locator('#bookmark').click();
    await page.locator('#pins').check();
    await page.locator('#viewsClose').click();
    const lamp=page.locator('.devicePin[aria-label^="light.studio"]');
    await lamp.click({timeout:3000});
    assert.equal(await page.locator('#deviceName').textContent(),'light.studio');
    assert.equal(await page.locator('#deviceStatus').textContent(),'On · 63 %');
    assert.deepEqual(await page.evaluate(()=>[popups,sent]),[0,[]]);
    await page.locator('#deviceToggle').click({timeout:3000});
    assert.deepEqual(await page.evaluate(()=>sent),[['light','toggle',{entity_id:'light.studio'}]]);
    await page.evaluate(()=>{h.h.states['light.studio'].state='off';h.update()});
    assert.equal(await page.locator('#deviceStatus').textContent(),'Off');
    await page.evaluate(()=>h.hass={...h.h,connected:false});
    assert.ok(await page.locator('#deviceToggle').isDisabled());
    await page.evaluate(()=>h.hass={...h.h,connected:true,states:{...h.h.states}});
    await page.locator('#backRoom').click({timeout:3000});
    assert.ok(await page.locator('#devices').isVisible());
    await page.locator('#close').click();
    await page.locator('.devicePin[aria-label^="cover.studio"]').click({timeout:3000});
    await page.locator('[data-cover="8"]').click({timeout:3000});
    assert.deepEqual(await page.evaluate(()=>sent[1]),['cover','stop_cover',{entity_id:'cover.studio'}]);
    await page.locator('#close').click();
    await page.locator('.devicePin[aria-label^="binary_sensor.window"]').click({timeout:3000});
    assert.equal(await page.locator('#deviceStatus').textContent(),'Closed');
    assert.equal(await page.locator('#deviceToggle').isVisible(),false);
    await page.locator('#close').click();
    await page.evaluate(()=>{h.$('#pins').click()});
  });
  await t.test('lamps built into the model get bubbles at their own position',async()=>{
    const result=await page.evaluate(()=>{
      const old=h.plan[0].living,live=h.rooms[1].live;
      const lamp=(x,z)=>({isLight:true,visible:true,position:h.camera.position.clone().set(x,140,z)});
      h.plan[0].living=[['light.studio','A'],['light.second','B'],['cover.studio','C']];
      h.rooms[1].live=true;h.builtIn=[lamp(120,130),lamp(240,250),lamp(1,1)];h.rebuildMarkers();
      const found=h.markers.filter(m=>m.piece.isLight).map(m=>[m.id,m.kind,m.room,m.pos.toArray()]);
      h.plan[0].living=old;h.rooms[1].live=live;h.builtIn=[];h.rebuildMarkers();
      return found
    });
    assert.deepEqual(result,[['light.studio','light',1,[120,140,130]],['light.second','light',1,[240,140,250]]]);
  });
  await t.test('ceiling lamps drawn by the model can be linked, glow and get a bubble',async()=>{
    const result=await page.evaluate(()=>{
      const {fixtures,inRoom,h:hass}=h,room=h.rooms[0],old=room.ceilingLight;
      const fake=()=>({room:0,lit:false,shade:{visible:false,material:{emissive:{hex:0,setHex(v){this.hex=v;return this},multiplyScalar(){return this}}}},
        marker:{isLight:true,visible:true,position:h.camera.position.clone().set(100,150,100)}});
      const f=fake(),out=[];h.fixtures=[f];
      const state=(id,value)=>{h.h={...h.h,states:{...h.h.states,[id]:{entity_id:id,state:value,attributes:{friendly_name:id}}}}};
      const look=()=>{h.activity();out.push([f.lit,f.shade.visible,h.roomStatus[0].found.light||0,
        h.markers.filter(m=>m.piece===f.marker).map(m=>m.id+':'+m.kind)])};
      h.rebuildMarkers();look();
      state('switch.ceiling','on');room.ceilingLight='switch.ceiling';h.rebuildMarkers();look();
      state('switch.ceiling','off');look();
      h.inRoom=true;look();state('switch.ceiling','on');look();
      const box=document.createElement('div');h.editor.index=0;h.editor.entityField(box,{},'ceilingLight','Lamp');
      const choices=!!box.querySelector('.choices');
      Object.assign(h,{fixtures,inRoom,h:hass});room.ceilingLight=old;h.rebuildMarkers();h.activity(true);
      return {out,choices}
    });
    const base=result.out[0][2];
    assert.deepEqual(result.out,[
      [false,true,base,[]],
      [true,true,base+1,['switch.ceiling:light']],
      [false,true,base,['switch.ceiling:light']],
      [false,false,base,['switch.ceiling:light']],
      [true,true,base+1,['switch.ceiling:light']],
    ]);
    assert.ok(result.choices);
  });
  await t.test('editor explains when several lamps share one light',async()=>{
    const result=await page.evaluate(()=>{
      const ed=h.editor,[a,b]=h.rooms,draft=h.draft,old=[a.ceilingLight,b.ceilingLight],index=ed.index,add=ed.refresh,lights=ed.lights;
      const lamp={type:'pendant',floor:h.plan[0].key,entity:'light.studio'},other={...lamp},strip={...lamp,type:'strip'};
      const text=(id,self)=>{const box=document.createElement('div');ed.sharedHint(box,id,self);return box.textContent};
      h.draft={rooms:{},items:[lamp]};
      const out=[text('light.studio',lamp),text(undefined,lamp)];
      a.ceilingLight='light.studio';
      out.push(text('light.studio',lamp),text('light.studio',a));
      a.ceilingLight=undefined;h.draft.items=[strip,{...strip}];out.push(text('light.studio',strip));
      h.draft.items=[lamp,other];out.push(text('light.studio',lamp));
      // A new lamp skips lights that a ceiling lamp in the model already uses.
      a.ceilingLight='light.studio';h.draft.items=[];ed.index=0;ed.lights=()=>['light.studio','light.free'];ed.refresh=()=>{};
      ed.add('pendant');out.push(h.draft.items[0].entity);
      ed.lights=lights;ed.refresh=add;ed.index=index;ed.selected=null;h.draft=draft;[a.ceilingLight,b.ceilingLight]=old;h.furnish();
      return out
    });
    const [alone,none,placed,model,strips,twins,added]=result;
    assert.deepEqual([alone,none,strips],['','','']);
    assert.match(placed,/Studio/);assert.match(model,/Ceiling light/);assert.notEqual(twins,'');
    assert.equal(added,'light.free');
  });
  await t.test('editing shows a symbol for every object that can be linked',async()=>{
    const ids=await page.evaluate(async()=>{
      const old={h:h.h,edits:h.edits,index:h.index,area:h.rooms[0].area};window.linkOld=old;
      const base={floor:h.plan[0].key,turn:0},r=h.rooms[0];
      h.edits={revision:1,rooms:{[r.key]:{area:'studio'}},items:[
        {...base,type:'pendant',x:120,z:120,w:45,d:45},{...base,type:'window',x:200,z:8,w:100,d:8},{...base,type:'washer',x:300,z:300,w:60,d:60}]};
      const e=(id,area_id)=>[id,{entity_id:id,area_id}],s=(id,state,attributes={})=>[id,{entity_id:id,state,attributes:{friendly_name:id,...attributes}}];
      h.h={...old.h,user:{is_admin:true},callWS:undefined,areas:{studio:{area_id:'studio',name:'Studio'},attic:{area_id:'attic',name:'Attic'}},
        entities:Object.fromEntries([e('light.near','studio'),e('light.far','attic'),e('cover.near','studio')]),
        states:Object.fromEntries([s('light.near','on'),s('light.far','off'),s('cover.near','open',{device_class:'shutter'})])};
      h.applyEdits();h.select(0);h.editor.tab='devices';h.loadEdits=async()=>{};await h.editor.open();delete h.loadEdits;h.redraw();
      return h.markers.map(m=>m.button.className+' '+m.kind)
    });
    assert.deepEqual(ids,['light','open','blind','appliance'].map(k=>'devicePin unlinked '+k));
    assert.ok(await page.locator('#markers').isVisible());
    await page.evaluate(()=>h.markers[0].button.click());
    assert.deepEqual(await page.locator('.choices button small').allTextContents(),['Studio · light.near']);
    await page.locator('.choices button').click();
    assert.equal(await page.evaluate(()=>h.draft.items[0].entity),'light.near');
    assert.equal(await page.evaluate(()=>h.markers[0].button.className),'devicePin on');
    await page.locator('[data-focus="linkBack"]').click();
    await page.locator('[data-focus="link-2"]').click();
    await page.locator('.choices button').click();
    assert.equal(await page.evaluate(()=>h.draft.items[1].cover),'cover.near');
    await page.evaluate(()=>{h.editor.travel(-1)});
    assert.equal(await page.evaluate(()=>h.editor.linking),null);
    assert.equal(await page.evaluate(()=>h.draft.items[1].cover),undefined);
    await page.locator('[data-focus="tab-furniture"]').click();await page.evaluate(()=>h.redraw());
    assert.equal(await page.locator('#markers').isVisible(),false);
    await page.evaluate(()=>{h.editor.close();h.h=linkOld.h;h.edits=linkOld.edits;h.applyEdits();h.select(linkOld.index);h.setCard(false);h.reset();h.activity(true)});
  });
  await t.test('bubbles avoid labels without drifting away from their device',async()=>{
    const result=await page.evaluate(()=>{
      const {markers,pins,h:hass,positionMarkers}=h;h.pins=true;
      const at=(id,x,y)=>({id,room:0,piece:{visible:true},button:document.createElement('button'),
        pos:h.camera.position.clone().set(x/200-1,1-y/200,0)});
      const cam={matrixWorldInverse:h.camera.matrix.clone().identity(),projectionMatrix:h.camera.matrix.clone().identity()};
      const run=(list,labels)=>{
        h.markers=list;h.positionMarkers(cam,400,400,labels);
        return list.map(m=>m.button.hidden?null:m.button.style.transform.match(/-?\d+(?=px)/g).slice(0,2).map(v=>+v+22))
      };
      const index=h.index,card=h.card,eye=h.eye,frame=h.frame;h.index=0;h.card=h.eye=h.frame=null;
      const out=[
        run([at('a',200,200)],[]),
        run([at('a',200,200)],[[200,190,30]]),
        run([at('a',200,200)],[[200,200,200],[200,160,200],[200,240,200]]),
        run([at('a',150,200),at('b',200,220)],[[130,190,30]]),
      ];
      Object.assign(h,{markers,pins,index,card,eye,frame});h.redraw();return out
    });
    const [free,label,blocked,pair]=result;
    assert.deepEqual(free,[[200,180]]);
    assert.ok(Math.hypot(label[0][0]-200,label[0][1]-200)<60,JSON.stringify(label));
    assert.deepEqual(blocked,[null]);
    assert.deepEqual(pair[1],[200,200],'a bubble that fits at its device keeps that place');
    assert.ok(Math.hypot(pair[0][0]-150,pair[0][1]-200)<60,JSON.stringify(pair));
  });
  await t.test('glass pauses its blur while the camera moves in power-saving mode',async()=>{
    const states=await page.evaluate(()=>{
      const blur=()=>getComputedStyle(h.$('header')).backdropFilter,saver=h.saver,out=[];
      h.classList.add('glass');h.saver=true;
      out.push(blur());h.drawMovingCamera(performance.now(),true);
      out.push(blur());h.finishMotion();out.push(blur());
      h.classList.remove('glass');h.saver=saver;return out
    });
    assert.match(states[0],/blur/);assert.equal(states[1],'none');assert.equal(states[2],states[0])
  });
  await t.test('lamps without effect are skipped in the shader',async()=>{
    const result=await page.evaluate(()=>{
      h.redraw();const gl=h.renderer.getContext();
      const sources=h.renderer.info.programs.map(p=>gl.getShaderSource(p.fragmentShader)).filter(s=>s.includes('pointLights[ 0 ]'));
      return [sources.length>0,sources.every(s=>s.includes('if ( lampReaches )')),gl.getError()]
    });
    assert.deepEqual(result,[true,true,0])
  });
  await t.test('tour visits every room and restores the previous view',async()=>{
    const result=await page.evaluate(()=>{
      h.build(0);h.redraw();
      const before=JSON.stringify(h.currentView()),rooms=new Set();
      h.$('#tourStart').click();
      const hidden=getComputedStyle(h.$('header')).display,during=h.$('#tour').hidden;
      let time=1000,steps=0;
      while(h.tour&&steps++<2000){
        cancelAnimationFrame(h.tour.frame);h.tour.step(time+=50);
        if(h.tour){cancelAnimationFrame(h.tour.frame);const name=h.$('#tourRoom').textContent;if(name)rooms.add(name)}
      }
      const done=[!h.tour,JSON.stringify(h.currentView())===before,h.$('#tour').hidden];
      h.startTour();cancelAnimationFrame(h.tour.frame);
      for(let i=0;i<60;i++){h.tour.step(time+=50);cancelAnimationFrame(h.tour.frame)}
      window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));
      return {hidden,during,rooms:[...rooms],all:h.rooms.map(r=>r.label),done,
        aborted:[!h.tour,JSON.stringify(h.currentView())===before,getComputedStyle(h.$('header')).display!=='none']}
    });
    assert.equal(result.hidden,'none');assert.equal(result.during,false);
    assert.deepEqual(result.rooms,result.all);
    assert.deepEqual(result.done,[true,true,true]);assert.deepEqual(result.aborted,[true,true,true])
  });
  await t.test('tour walks through the door, around furniture and never through walls',async()=>{
    const result=await page.evaluate(async version=>{
      const T=await import('/three.js?v='+version),{planFloor}=await import('/tour.js?v='+version);
      const scene=new T.Scene(),box=(x,y,z,w,h,d)=>{
        const mesh=new T.Mesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial());
        mesh.position.set(x,y,z);mesh.scale.set(w,h,d);scene.add(mesh);return mesh
      };
      // Two rooms with a wall at x=400, a closed door at z=300 and a table in the first room.
      box(400,120,130,10,240,260);box(400,120,370,10,240,60);box(400,225,300,10,30,80);
      const door=box(400,100,300,4,200,76);box(394,100,328,6,3,12);box(200,40,200,120,75,120);
      const pts=(a,b)=>[[a,0],[b,0],[b,400],[a,400]];
      const house={scene,furniture:null,floor:0,plan:[{}],home:new T.Box3(new T.Vector3(0,0,0),new T.Vector3(800,0,400)),
        parts:[{pts:pts(0,400)},{pts:pts(400,800)}],wallViews:()=>[],rooms:[
          {label:'A',views:[['a',60,150,60,300,100,200]]},{label:'B',views:[['b',700,150,60,500,100,200]]}]};
      const {route}=planFloor(T,house),line=route[1].path.line;
      const cross=line.filter(p=>Math.abs(p[0]-400)<8).map(p=>p[1]);
      return {rooms:route.map(r=>r.index),doors:route[1].doors.length,parts:route[1].doors[0]?.parts.length,
        cross:cross.length>0&&cross.every(z=>z>270&&z<330),table:line.some(([x,z])=>x>140&&x<260&&z>140&&z<260),closed:door.visible}
    },version);
    assert.deepEqual(result,{rooms:[0,1],doors:1,parts:2,cross:true,table:false,closed:true})
  });
  await t.test('a wobbling finger still taps and a longer drag turns without a jump',async()=>{
    const result=await page.evaluate(async()=>{
      const f=h.$('figure'),old=h.pick,capture=f.setPointerCapture;let picks=0;
      h.pick=()=>picks++;f.setPointerCapture=()=>{};
      const base={target:f,button:0,pointerId:91,clientY:200},out=[];
      const run=(pointerType,...xs)=>{
        const start=h.angle,n=picks,event=clientX=>({...base,pointerType,clientX});
        f.onpointerdown(event(200));for(const x of xs)f.onpointermove(event(x));
        f.onpointerup(event(xs.at(-1)));h.drag=null;
        out.push([picks-n,Math.round((start-h.angle)/.009)]);h.angle=start
      };
      run('touch',210);run('touch',212,232);run('touch',212,200);run('mouse',210);run('mouse',203);
      h.pick=old;f.setPointerCapture=capture;h.redraw();return out
    });
    assert.deepEqual(result,[[1,0],[0,20],[0,-12],[0,10],[1,3]]);
  });
  await t.test('tree picker lists the room first and searches the whole house',async()=>{
    const result=await page.evaluate(()=>{
      const ids={'switch.plug':'studio','light.near':'studio','switch.lock':'studio','switch.far':'attic','sensor.near':'studio'};
      const old=h.h,area=h.rooms[0].area;
      const index=h.editor.index;h.editor.index=0;h.h={...old,areas:{studio:{area_id:'studio',name:'Studio'},attic:{area_id:'attic',name:'Attic'}},entities:{},states:{}};
      for(const [id,area_id] of Object.entries(ids)){
        h.h.entities[id]={entity_id:id,area_id,...(id==='switch.lock'?{entity_category:'config'}:{})};
        h.h.states[id]={entity_id:id,state:'on',attributes:{friendly_name:id.split('.')[1]}}
      }
      h.rooms[0].area='studio';
      const box=document.createElement('div'),picked=[],assign=h.editor.assign;
      h.editor.assign=(...args)=>picked.push(args);
      h.editor.entityField(box,{},'treeLight','Tree');
      const names=()=>[...box.querySelectorAll('button small')].map(e=>e.textContent);
      const first=names(),input=box.querySelector('input');
      input.value='far';input.oninput();const found=names();box.querySelector('button').click();
      const linked=document.createElement('div');h.editor.entityField(linked,{treeLight:'switch.far'},'treeLight','Tree');
      linked.querySelector('button').click();
      h.editor.assign=assign;h.editor.index=index;h.rooms[0].area=area;h.h=old;
      return {first,found,picked}
    });
    assert.deepEqual(result.first,['Studio · light.near','Studio · switch.plug']);
    assert.deepEqual(result.found,['Attic · switch.far']);
    assert.deepEqual(result.picked,[['treeLight','switch.far'],['treeLight',null]].map(([k,v])=>[k,v??undefined]));
  });
  await t.test('missing WebGL explains how to reach room controls',async()=>{
    const fallback=await page.evaluate(async data=>{
      document.body.replaceChildren();
      const get=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(type,...args){
        return type.startsWith('webgl')?null:get.call(this,type,...args)
      };
      try{
        window.h=document.createElement('harmony-house');document.body.append(h);
        h.hass={language:'en',states:{},entities:{},areas:{},devices:{},user:{}};
        h.panel={config:{floors:data}};await h.loading;
        h.$('#info').click();
        return [h.$('#webglError').textContent,h.$('aside').classList.contains('deviceOpen'),h.card,h.$('#edit').hidden];
      }finally{HTMLCanvasElement.prototype.getContext=get}
    },floors);
    assert.match(fallback[0],/WebGL 2.*Rooms and devices/);
    assert.deepEqual(fallback.slice(1),[false,true,true]);
    if(errors.at(-1)?.includes('Error creating WebGL context'))errors.pop();
  });
  assert.deepEqual(errors, []);
});
