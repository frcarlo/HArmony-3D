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
      if (['/panel.js', '/three.js', '/editor.js'].includes(url.pathname)) {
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
  assert.deepEqual(errors, []);
});
