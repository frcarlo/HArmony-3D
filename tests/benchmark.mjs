// Build a standalone, offline device test from the public files only.
import {readFileSync, writeFileSync} from 'node:fs';
const component = new URL('../custom_components/harmony_3d/', import.meta.url);
const read = file => readFileSync(new URL(file, component), 'utf8');
const data = {
  floors: JSON.parse(read('example.json')),
  version: JSON.parse(read('manifest.json')).version,
  three: read('frontend/three.js'),
  language: read('frontend/language.js'),
  editor: read('frontend/editor.js'),
  tour: read('frontend/tour.js'),
  panel: read('frontend/panel.js')
};

async function run(data) {
  const button = document.querySelector('button'), output = document.querySelector('output');
  const source = code => URL.createObjectURL(new Blob([code], {type:'text/javascript'}));
  const results = [];
  let changes = 0, demo;
  const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
  const cancel = () => { changes++; };
  window.addEventListener('resize', cancel);
  document.addEventListener('visibilitychange', () => {
    cancel();
    if (!document.hidden && !button.disabled) {
      demo?.redraw();
      output.textContent += '\nZurück im Vordergrund. Ansicht prüfen.';
    }
  });
  const urls = {three:source(data.three), editor:source(data.editor), language:source(data.language), tour:source(data.tour)};
  const code = data.panel.replace(/'\.\/(three|editor|language|tour)\.js[^']*'/g, (_,name) => "'"+urls[name]+"'");
  await import(source(code));
  button.disabled = false;
  button.onclick = async () => {
    button.disabled = true;
    results.length = 0;
    const token = changes;
    try {
      for (let n=1; n<=3; n++) {
        output.textContent = 'Durchlauf '+n+' von 3';
        demo?.remove();
        await frame();
        const start = performance.now();
        demo = await makeDemo(data.floors);
        const load = Math.round(performance.now()-start);
        demo.$('#heatmap').click();
        const angle = demo.angle, times = [];
        let last = await frame();
        for (let i=1; i<=60; i++) {
          demo.angle = angle + Math.sin(i*Math.PI/30)*.7;
          demo.drawMovingCamera(last,true);
          const now = await frame();
          if (token !== changes || document.hidden) throw Error('Ansicht geändert. Bitte erneut starten.');
          times.push(now-last);
          last = now;
        }
        times.sort((a,b)=>a-b);
        results.push(n+'. Aufbau '+load+' ms · Median '+((times[29]+times[30])/2).toFixed(1)+
          ' ms · P95 '+times[56].toFixed(1)+' ms · über 50 ms: '+times.filter(t=>t>50).length+'/60');
      }
      output.textContent = [data.version+' · '+innerWidth+' × '+innerHeight+' · DPR '+devicePixelRatio,
        ...results, navigator.userAgent].join('\n');
    } catch (error) {
      output.textContent = error.message;
    } finally {
      if(demo?.motion)demo.finishMotion();
      button.disabled = false;
    }
  };
}

const html = `<!doctype html><html lang="de"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>HArmony 3D · Gerätetest</title>
<style>
body{margin:0;font:14px system-ui;color:#183735;background:#edf3f1}
section{position:fixed;z-index:10;bottom:0;left:0;right:0;background:#fffc;padding:12px;max-height:42vh;overflow:auto}
button{color:white;background:#12695a;border:none;border-radius:20px;font:inherit;padding:12px 18px}
output{display:block;white-space:pre-wrap;overflow-wrap:anywhere;margin-top:8px;font-size:12px}
</style>
<body><section><button disabled>Gerätetest starten</button>
<output>Während der drei Durchläufe das Gerät nicht drehen und die Seite im Vordergrund lassen.</output></section>
<script>${readFileSync(new URL('fixture.js',import.meta.url),'utf8')}
(${run})(${JSON.stringify(data).replaceAll('<','\\u003c')}).catch(e=>document.querySelector('output').textContent=e.message);
</script></body></html>`;
writeFileSync(new URL('device-test.html',import.meta.url),html);
