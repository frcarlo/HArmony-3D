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
  const page = await browser.newPage({viewport: {width: 900, height: 650}, reducedMotion: 'reduce'});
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
  assert.deepEqual(errors, []);
});
