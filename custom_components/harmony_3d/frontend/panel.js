import * as T from './three.js?v=0.7.0';

// Only the installed integration supplies these modules, never the floor JSON.
async function loadModules(sources){
  const urls={},api={};
  try{
    for(const [name,source] of Object.entries(sources)){
      const code=source.replace(/from '([.][/][^']+)'/g,(_,path)=>{
        if(!urls[path])throw Error('Missing model dependency');
        return "from '"+urls[path]+"'";
      });
      urls['./'+name]=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
      Object.assign(api,await import(urls['./'+name]));
    }
    return api;
  }finally{Object.values(urls).forEach(url=>URL.revokeObjectURL(url))}
}
class House extends HTMLElement {
  constructor(){super();this.attachShadow({mode:'open'});this.floor=0}
  set panel(p){
    if(this.loading)return;
    this.loading=loadModules(p.config.modules||{}).then(api=>{
      this.api=api;this.plan=p.config.floors;this.start()
    }).catch(error=>{this.shadowRoot.textContent='Modell konnte nicht geladen werden.';console.error(error)})
  }
  set hass(h){this.h=h;if(this.ready)this.devices()}
  connectedCallback(){this.start()}
  disconnectedCallback(){
    this.observer?.disconnect();this.clearScene();this.renderer?.dispose();this.ready=false
  }
  clearScene(){this.scene?.traverse(m=>{if(m.isInstancedMesh)m.dispose();m.geometry?.dispose();m.material?.map?.dispose();m.material?.dispose()})}
  start(){
    if(!this.isConnected||!this.plan||this.ready)return;
    const root=this.shadowRoot,$=q=>root.querySelector(q);
    root.innerHTML=`<style>
    :host{display:block;color:#182f36;background:#f4f4ef;font:15px system-ui;height:100%;overflow:auto}
    *{box-sizing:border-box}main{max-width:1450px;margin:auto;padding:clamp(12px,3vw,42px)}
    header,nav,footer{display:flex;align-items:center;gap:7px;flex-wrap:wrap}
    header{justify-content:space-between;margin-bottom:20px}h1{font-size:26px;letter-spacing:-1px;margin:0}small{color:#567071;font-size:12px}
    button,select{background:white;border:1px solid #dce3db;border-radius:12px;padding:11px 15px;color:inherit;font:inherit;cursor:pointer;max-width:100%}
    button:hover{border-color:#238571}button.active{background:#154f47;color:white}
    section{display:grid;grid-template-columns:1fr 295px;gap:18px;margin-top:16px}
    article{background:radial-gradient(ellipse,#fdfcf8,#e0e6df);border-radius:24px;overflow:hidden;position:relative}
    figure{height:clamp(390px,63vh,840px);margin:0;position:relative;touch-action:none;cursor:grab}
    canvas{display:block;width:100%;height:100%}
    figure button{position:absolute;transform:translate(-50%,-50%);white-space:nowrap;box-shadow:0 2px 6px #18312824;border:none;padding:5px 9px;border-radius:8px;font-size:clamp(10px,1vw,14px)}
    aside{background:#fff;border-radius:24px;padding:22px;max-height:75vh;overflow:auto}h2{font-size:24px;margin:8px 0}
    p{line-height:1.55;color:#52686a}footer{padding:10px 14px}footer small{margin-left:auto}
    aside button,select{width:100%;margin-top:7px;text-align:left}aside button{display:flex;justify-content:space-between;gap:6px;overflow-wrap:anywhere}b{color:#106858}
    @media(max-width:850px){section{grid-template-columns:1fr}figure{height:min(75vw,55vh);min-height:290px}nav button{font-size:13px;padding:10px}aside{max-height:none}figure button{padding:4px}footer small{display:none}}
    #north{position:absolute;top:10px;right:10px;transform:none;width:52px;height:52px;border-radius:50%;font-weight:700;font-size:12px;display:grid;place-items:center}
    #north i{font-style:normal;color:#a8482f;line-height:15px;display:block;font-size:16px}
    #north span{display:inline-block}
    #north i{position:absolute;top:-11px;left:-5px;font-size:12px}
    #north span{position:relative;width:0;height:22px}
    .landmark{position:absolute;transform:translate(-50%,-50%);white-space:nowrap;pointer-events:none;background:#fffef5ea;color:#334537;padding:4px 8px;border-radius:8px;font-size:12px;box-shadow:0 2px 6px #18312824}
    article.site figure{height:clamp(470px,68vh,880px)}
    @media(max-width:600px){article.site figure{height:420px}}
    [hidden]{display:none!important}
    #angles{display:flex;flex-wrap:wrap;gap:6px;padding:12px 14px 0}
    #angles button,footer button{padding:9px 11px;font-size:14px}
    #inside{background:#154f47;color:white}#angles button:first-child{font-weight:bold}
    #inside,#tree{margin:8px 0 0}
    article{min-width:0}figure{overflow:hidden}
    @media(max-width:850px){section{grid-template-columns:minmax(0,1fr)}#angles button,footer button{font-size:12px;padding:9px}}
    </style><main><header><h1>HArmony <span style="color:#348876">3D</span></h1><small id="status"></small></header>
    <nav></nav><section><article><div id="angles" hidden></div><figure></figure><footer><button id="inside">Innenansicht</button><button id="reset">Zurücksetzen</button><button id="top">Draufsicht</button><button id="minus" aria-label="Verkleinern">−</button><button id="plus" aria-label="Vergrößern">+</button><small>Ziehen zum Drehen</small></footer></article>
    <aside><small id="level"></small><h2></h2><select aria-label="Raum"></select><button id="tree">Weihnachtsdeko</button><p></p><div id="live"></div><div id="devices" style="margin-top:16px"></div></aside></section></main>`;
    this.$=$;const fig=$('figure');
    this.plan.forEach(({name},i)=>{let b=document.createElement('button');b.textContent=name;b.onclick=()=>this.build(i);$('nav').append(b)});
    if(this.api.makeSite&&this.plan[0].site){
      const site=document.createElement('button');site.textContent='Grundstück';site.onclick=()=>this.showSite();$('nav').append(site);
    }
    const compass=document.createElement('button');compass.id='north';compass.title='Nach Norden ausrichten';
    compass.innerHTML='N<span style="position:absolute"><i>▲</i></span>';
    compass.onclick=()=>{this.angle=this.site?0:-(this.api.siteYaw||0);this.pitch=1.5707;this.draw()};fig.append(compass);
    try{this.renderer=new T.WebGLRenderer({alpha:true,antialias:true})}catch{fig.textContent='Für die 3D-Ansicht bitte WebGL 2 aktivieren.'}
    if(this.renderer){fig.append(this.renderer.domElement);this.renderer.setPixelRatio(Math.min(devicePixelRatio,2))}
    this.width=0;this.height=0;this.ready=true;
    $('select').onchange=e=>this.select(+e.target.value);
    $('#inside').onclick=()=>this.enter(0);
    $('#reset').onclick=()=>this.eye?(this.site?this.garden(this.viewIndex):this.enter(this.viewIndex)):this.reset();
    $('#top').onclick=()=>{this.angle=0;this.pitch=1.5707;this.draw()};
    const zoom=f=>{this.zoom=Math.max(.65,Math.min(2,this.zoom*f));this.draw()};
    $('#plus').onclick=()=>zoom(1.15);$('#minus').onclick=()=>zoom(1/1.15);
    fig.onpointerdown=e=>{if(e.target.closest('button'))return;fig.setPointerCapture(e.pointerId);this.drag=[e.clientX,e.clientY,this.angle,this.pitch]};
    fig.onpointermove=e=>{if(!this.drag)return;const [x,y,a,p]=this.drag;this.angle=a+(x-e.clientX)*.009;this.pitch=Math.max(this.eye?-1.35:.38,Math.min(1.5707,p+(e.clientY-y)*.007));this.draw()};
    fig.onlostpointercapture=()=>this.drag=null;
    this.observer=new ResizeObserver(()=>this.draw());this.observer.observe(fig);if(this.floor===-1)this.showSite();else this.build(this.floor)
  }
  reset(){this.angle=this.site?0:-.32;this.pitch=this.site?1.5707:.98;this.zoom=1;this.draw()}
  showSite(){
    const $=this.$;
    this.$('#live').replaceChildren();this.sync=null;this.clearScene();this.eye=null;this.model=null;this.parts=[];this.floor=-1;
    $('article').classList.add('site');
    $('figure').querySelectorAll('.landmark').forEach(e=>e.remove());
    this.parts=this.plan[0].markers.map(([name,x,z])=>{
      const label=document.createElement('span');label.className='landmark';label.textContent=name;
      $('figure').append(label);return {label,pos:new T.Vector3(x,5,z)}
    });
    this.site=this.api.makeSite(T,this.plan[0].site);
    this.scene=this.site.scene;this.camera=new T.OrthographicCamera(-1,1,1,-1,1,10000);
    $('figure').querySelectorAll('button:not(#north)').forEach(b=>b.remove());
    $('nav').querySelectorAll('button').forEach((b,k)=>b.classList.toggle('active',k===this.plan.length));
    const bar=$('#angles');bar.replaceChildren();bar.hidden=false;
    ['Lageplan',...this.site.cameras.map(c=>c[0])].forEach((caption,i)=>{
      const b=document.createElement('button');b.textContent=caption;b.onclick=()=>this.garden(i);bar.append(b)
    });
    $('#inside').hidden=true;$('#top').hidden=false;$('#north').hidden=false;
    $('select').hidden=true;$('#level').textContent='Lageplan';$('h2').textContent='Grundstück';
    $('p').textContent=this.plan[0].siteNote;
    $('#devices').textContent='';$('#tree').hidden=false;$('#tree').textContent='Bäume ausblenden';
    $('#tree').onclick=()=>{const l=this.site.leaves;l.visible=!l.visible;this.site.shrubs.visible=l.visible;$('#tree').textContent=l.visible?'Bäume ausblenden':'Bäume einblenden';this.draw()};
    $('#status').textContent='Luftbildskizze · ohne Vermessung';
    const go=document.createElement('button');go.textContent=this.plan[0].name+' nach Norden ausrichten';
    go.onclick=()=>{this.build(0);$('#north').click()};$('#devices').append(go);
    this.garden(0)
  }
  garden(i){
    const $=this.$;
    this.viewIndex=i;
    $('#angles').querySelectorAll('button').forEach((b,j)=>b.classList.toggle('active',i===j));
    $('#north').hidden=$('#top').hidden=!!i;
    this.parts.forEach(({label})=>label.hidden=!!i);
    this.scene.background=i?new T.Color(0xdcebfa):null;
    $('h2').textContent=i?this.site.cameras[i-1][0]:'Grundstück';
    $('#level').textContent=i?'Gartenseite':'Lageplan';
    if(!i){this.eye=null;this.reset();return}
    const [,x,y,z,u,v,w]=this.site.cameras[i-1];
    this.eye=new T.Vector3(x,y,z);
    this.angle=Math.atan2(u-x,z-w);this.pitch=Math.atan2(v-y,Math.hypot(u-x,w-z));
    this.zoom=1;this.lens=new T.PerspectiveCamera(70,1,.1,3000);this.draw()
  }
  build(i){
    this.site=null;
    this.$('article').classList.remove('site');
    this.$('figure').querySelectorAll('.landmark').forEach(e=>e.remove());
    this.$('select').hidden=false;
    this.$('#tree').onclick=()=>{this.noTree=!this.noTree;this.tree();this.draw()};
    this.floor=i;this.eye=null;this.model=null;this.clearScene();const $=this.$,level=this.plan[i];this.rooms=level.rooms;
    $('nav').querySelectorAll('button').forEach((b,k)=>b.classList.toggle('active',k===i));
    $('#level').textContent=level.name;$('select').replaceChildren();$('figure').querySelectorAll('button:not(#north)').forEach(b=>b.remove());
    const scene=this.scene=new T.Scene();this.camera=new T.OrthographicCamera(-1,1,1,-1,1,10000);
    scene.add(new T.HemisphereLight(0xfffaf1,0xc0cddb,1.85));
    const sun=new T.DirectionalLight(0xfff5e1,2.1);sun.position.set(6,10,4);scene.add(sun);this.sun=sun;
    if(i===0)this.model=this.api.groundFloor?.(T,scene);
    if(i===1||i===2)this.model=this.api.upper?.(T,scene,i===2);
    if(i===3)this.model=this.api.cellar?.(T,scene,this.rooms);
    const mesh=(geo,color,x,y,z)=>{let m=new T.Mesh(geo,new T.MeshStandardMaterial({color,side:T.DoubleSide}));m.position.set(x,y,z);scene.add(m);return m};
    const box=(x,z,w,d,h,c,y=0)=>mesh(new T.BoxGeometry(w,h,d),c,x,y+h/2,z);
    $('#live').replaceChildren();
    this.bounds=new T.Box3();this.sync=i===0&&level.living?this.api.living?.(T,scene,this.model,level.living):null;
    this.parts=this.rooms.map((r,j)=>{
      $('select').add(new Option(r.label,j));
      let label=document.createElement('button');label.textContent=r.label;label.onclick=()=>this.select(j);if(this.renderer)$('figure').append(label);
      const pts=r.points.split(' ').map(p=>p.split(',').map(Number)),shape=new T.Shape(pts.map(([x,z])=>new T.Vector2(x,-z)));
      const base=mesh(new T.ExtrudeGeometry(shape,{depth:22,bevelEnabled:false}),0xd8c6aa,0,-22,0);base.rotation.x=-Math.PI/2;
      pts.forEach(([x,z],k)=>{
        this.bounds.expandByPoint(new T.Vector3(x,0,z));
        if(this.model)return;
        const [u,v]=pts[(k+1)%pts.length];
        box((x+u)/2,(z+v)/2,Math.hypot(u-x,v-z),7,52,0x637b7b).rotation.y=-Math.atan2(v-z,u-x)
      });
      if(r.hideBase)base.visible=false;
      if(r.divider)box(...r.divider,0x829494);
      return {base,label,pos:new T.Vector3(r.x,72,r.y)}
    });
    this.reset();this.select(level.initial||0)
  }
  tree(){
    const b=this.$('#tree');b.hidden=!this.model?.festive;
    if(b.hidden)return;
    this.model.festive.visible=!this.noTree;
    b.textContent=this.noTree?'Weihnachtsdeko einblenden':'Weihnachtsdeko ausblenden'
  }
  mode(inRoom){
    const $=this.$;
    const available=this.model&&this.rooms[this.index].views&&this.renderer;
    $('#inside').hidden=inRoom||!available;$('#top').hidden=inRoom;
    $('#angles').hidden=!inRoom;$('#north').hidden=inRoom||!this.plan[0].site;
    this.parts.forEach(({label})=>label.hidden=inRoom);
    if(this.model){
      this.model.cut.visible=!inRoom;this.model.inside.visible=inRoom;
      this.sun.intensity=inRoom ? .42:2.1
    }
    this.tree()
  }
  enter(i){
    const list=this.rooms[this.index].views;
    if(!this.model||!list||!this.renderer)return;
    this.viewIndex=i;
    const [,x,y,z,tx,ty,tz]=list[i];
    this.eye=new T.Vector3(x,y,z);this.angle=Math.atan2(tx-x,z-tz);
    this.pitch=Math.atan2(ty-y,Math.hypot(tx-x,tz-z));this.zoom=1;
    this.lens=new T.PerspectiveCamera(70,1,1,4100);
    const bar=this.$('#angles');bar.replaceChildren();
    ['Etage',...list.map(v=>v[0])].forEach((caption,k)=>{
      const b=document.createElement('button');b.textContent=caption;
      b.classList.toggle('active',k===i+1);
      b.onclick=()=>k?this.enter(k-1):this.leave();bar.append(b)
    });
    this.mode(true);this.draw()
  }
  leave(){this.eye=null;this.mode(false);this.reset()}
  draw(){
    if(!this.renderer||!this.parts)return;
    const f=this.$('figure'),w=f.clientWidth,h=f.clientHeight;if(!w||!h)return;
    const cam=this.camera,a=this.angle,p=this.pitch,W=this.site?770:this.bounds.max.x-this.bounds.min.x,D=this.site?1020:this.bounds.max.z-this.bounds.min.z;
    if(this.width!==w||this.height!==h){this.renderer.setSize(w,h,false);this.width=w;this.height=h}
    if(this.eye){
      const lens=this.lens;lens.aspect=w/h;lens.fov=Math.max(40,Math.min(98,(this.site?85:78)/Math.sqrt(lens.aspect)/this.zoom));
      lens.position.copy(this.eye);lens.rotation.set(p,-a,0,'YXZ');lens.updateProjectionMatrix();
      this.renderer.render(this.scene,lens);return
    }
    const bearing=a+(this.site?0:(this.api.siteYaw||0));
    this.$('#north span').style.transform='rotate('+Math.atan2(Math.sin(bearing),Math.cos(bearing)*Math.sin(p))+'rad)';
    const c=this.site?new T.Vector3(0,30,0):this.bounds.getCenter(new T.Vector3()).setY(28);
    cam.position.set(Math.sin(a)*Math.cos(p),Math.sin(p),Math.cos(a)*Math.cos(p)).multiplyScalar(3000).add(c);cam.lookAt(c);
    const X=Math.abs(Math.cos(a)),Z=Math.abs(Math.sin(a)),scale=1.12*Math.max((W*X+D*Z)/w,((W*Z+D*X)*Math.sin(p)+130*Math.cos(p))/h)/this.zoom;
    Object.assign(cam,{left:-w*scale/2,right:w*scale/2,top:h*scale/2,bottom:-h*scale/2});cam.updateProjectionMatrix();
    this.renderer.render(this.scene,cam);
    const used=[];
    for(const {pos,label} of this.parts){
      let v=pos.clone().project(cam),x=(v.x+1)*w/2,y=(1-v.y)*h/2;
      const rw=label.offsetWidth/2+2,rh=label.offsetHeight/2+2;
      x=Math.max(rw,Math.min(w-rw,x));
      for(let step of [0,1,-1,2,-2,3,-3,4,-4]){
        const cy=y+step*rh*2;
        if(cy>rh&&cy<h-rh&&!used.some(([u,v,r])=>Math.abs(u-x)<rw+r&&Math.abs(v-cy)<2*rh)){y=cy;break}
      }
      used.push([x,y,rw]);label.style.left=x+'px';label.style.top=y+'px'
    }
  }
  select(j){
    this.index=j;const r=this.rooms[j];this.$('select').value=j;this.$('h2').textContent=r.label;this.$('p').textContent=r.detail||'';
    this.parts.forEach(({base,label},k)=>{label.classList.toggle('active',k===j);base.material.color.setHex(k===j?0x83cdbc:0xd8c6aa)});
    if(this.eye&&r.views)this.enter(0);
    else if(this.eye)this.leave();
    else {this.mode(false);this.draw()}
    this.last=null;this.devices()
  }
  devices(){
    if(this.site)return;
    const h=this.h,$=this.$,out=$('#devices'),r=this.rooms[this.index];
    $('#status').textContent=h?'Home Assistant · Bereiche':'Lokale Vorschau · Maße geschätzt';
    if(this.sync){
      const live=$('#live');
      const add=(id,name,state,enabled)=>{
        const b=document.createElement('button'),v=document.createElement('b');
        b.textContent=name;v.textContent=state;b.append(v);b.disabled=!h||!enabled;
        b.onclick=()=>this.dispatchEvent(new CustomEvent('hass-more-info',{detail:{entityId:id},bubbles:true,composed:true}));
        live.append(b)
      };
      if(this.sync(h?h.states:(this.snapshot||{}),add,live,r.live))this.draw();
      if(!h&&this.snapshot)$('#status').textContent='Momentaufnahme · offline';
    }
    if(!h){out.textContent=r.area?'Vorgesehener HA-Bereich · '+r.area:'Noch kein Bereich zugeordnet';return}
    const area=r.area;
    const entities=Object.values(h.entities||{}).filter(e=>area&&!e.hidden&&(e.area_id||h.devices?.[e.device_id]?.area_id)===area)
      .map(e=>h.states[e.entity_id]).filter(Boolean).filter(s=>/^(light|sensor|binary_sensor|switch|cover|climate|media_player|fan|vacuum|humidifier)\./.test(s.entity_id))
      .sort((a,b)=>Number(b.entity_id.startsWith('light.'))-Number(a.entity_id.startsWith('light.')));
    const rows=entities.filter(s=>!r.live||!this.plan[0].living?.some(([id])=>id===s.entity_id)).map(s=>[s.entity_id,s.attributes.friendly_name||s.entity_id,h.formatEntityState?.(s)??s.state]);
    const key=JSON.stringify([h.areas?.[area]?.name,rows]);if(key===this.last)return;this.last=key;
    out.textContent=area?(h.areas?.[area]?.name||area):'Kein Bereich zugeordnet';
    if(area&&!rows.length)out.append(' · Keine sichtbaren Geräte');
    for(const [id,name,state] of rows){
      const b=document.createElement('button'),v=document.createElement('b');b.textContent=name;v.textContent=state;b.append(v);
      b.onclick=()=>this.dispatchEvent(new CustomEvent('hass-more-info',{detail:{entityId:id},bubbles:true,composed:true}));out.append(b)
    }
  }
}
if(!customElements.get('harmony-house'))customElements.define('harmony-house',House);
