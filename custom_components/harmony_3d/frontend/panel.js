import {language,translate,templateLabels} from './language.js?v=1.1.0';
import {Tour} from './tour.js?v=1.1.0';
import * as T from './three.js?v=1.1.0';
import {CATALOG,EDITOR_CSS,Editor,makePiece,movePiece,cushion,upholstery,bedding as bedLinen,finish,originalTint,surfaceMaterial} from './editor.js?v=1.1.0';

// Ceiling lamps drawn by extended model packages: floor, height and depth per shade.
// Home Assistant loads the panel with its version in the address.
const VERSION=new URL(import.meta.url).searchParams.get('v')||'';
const CEILING_LAMPS=[[[1072,164,155],[1094,164,155],[1116,164,155],[1138,164,155]],[[1045,158,316],[1105,158,316],[1165,158,316]]];
const PIN_SPOTS=[[0,-20],[0,28],[0,44],[0,-44],[-46,0],[46,0],[-40,40],[40,40],[-40,-40],[40,-40]];
const RAD=Math.PI/180,ease=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
const mix=(a,b,t)=>new T.Color(a).lerp(new T.Color(b),t);
// Low-precision solar position (about 0.5°), enough for light direction and shadows.
function solar(date,lat,lon){
  const d=date/864e5-10957.5,g=(357.529+.98560028*d)*RAD;
  const L=(280.459+.98564736*d+1.915*Math.sin(g)+.02*Math.sin(2*g))*RAD,e=(23.439-3.6e-7*d)*RAD;
  const ra=Math.atan2(Math.cos(e)*Math.sin(L),Math.cos(L)),dec=Math.asin(Math.sin(e)*Math.sin(L));
  const H=((18.697374558+24.06570982441908*d)*15+lon)*RAD-ra,f=lat*RAD;
  return {
    elevation:Math.asin(Math.sin(f)*Math.sin(dec)+Math.cos(f)*Math.cos(dec)*Math.cos(H)),
    azimuth:Math.atan2(Math.sin(H),Math.cos(H)*Math.sin(f)-Math.tan(dec)*Math.cos(f))+Math.PI
  }
}
const ICONS={
  tree:'<path d="M12 1 4 11h4l-6 8h8v4h4v-4h8l-6-8h4z"/>',
  appliance:'<path fill="none" stroke="currentColor" stroke-width="2" d="M4 3h16v18H4zM4 8h16M7 5.5h2M11 5.5h2"/><circle cx="12" cy="14" r="4" fill="none" stroke="currentColor" stroke-width="2"/>',
  blind:'<path d="M2 3h20v3H2zM4 7h16v3H4zm0 4h16v3H4zm0 4h16v2H4zm7 3h2v3h-2z"/>',
  light:'<path d="M12 2a7 7 0 0 0-4 12.7V17a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1v-2.3A7 7 0 0 0 12 2M9 21a1 1 0 0 0 1 1h4a1 1 0 0 0 1-1v-1H9z"/>',
  media:'<path d="M8 5v14l11-7z"/>',
  climate:'<path d="M12 2c1 4 5 5.5 5 10.5a5 5 0 0 1-10 0c0-2.6 1.4-4.2 2.6-5.3.2 2 1.1 3.2 2.4 3.6C11 8 11 5 12 2z"/>',
  cooling:'<path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M12 2v20M3.34 7l17.32 10M3.34 17 20.66 7M9 4l3 3 3-3M9 20l3-3 3 3M4 10l4-1-1-4M17 19l-1-4 4-1M4 14l4 1-1 4M17 5l-1 4 4 1"/>',
  drying:'<path d="M12 2C10 6 5 11 5 15a7 7 0 0 0 14 0c0-4-5-9-7-13zm-4 13h8v2H8z"/>',
  fan:'<g id="b"><path d="M12 10.5c-1.2-2.4-1.4-6 1.2-7.4 2.5-1.3 4.2 2 2 4.6z"/></g><use href="#b" transform="rotate(120 12 12)"/><use href="#b" transform="rotate(240 12 12)"/><circle cx="12" cy="12" r="2"/>',
  motion:'<path d="M3 5a13 13 0 0 1 13 13h-2A11 11 0 0 0 3 7zm0 5a8 8 0 0 1 8 8H9a6 6 0 0 0-6-6zm0 5a3 3 0 0 1 3 3H3zM3 1a17 17 0 0 1 17 17h-2A15 15 0 0 0 3 3z"/>',
  presence:'<circle cx="12" cy="6" r="3.5"/><path d="M5 21v-2a7 7 0 0 1 14 0v2z"/>',
  open:'<path d="M4 3h12v18H4zm2 2v14h8V5zm10 0 4 2v14l-4-2z"/>',
  vacuum:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3" fill="#fff"/>'
};
const WEATHER={
  sun:'<circle cx="12" cy="12" r="5"/><path d="M11 1h2v4h-2zm0 18h2v4h-2zM1 11h4v2H1zm18 0h4v2h-4zM3.5 5l1.500-1.500 2.800 2.800-1.400 1.400zm12.700 12.700 1.400-1.400 2.900 2.800-1.500 1.500zM3.500 19l2.900-2.900 1.400 1.400L5 20.500zM16.200 6.300 19 3.500 20.500 5l-2.900 2.800z"/>',
  moon:'<path d="M20 14.500A8.500 8.500 0 0 1 9.500 4 8.500 8.500 0 1 0 20 14.500"/>',
  cloud:'<path d="M7 19a5 5 0 0 1-.6-9.960A6 6 0 0 1 17.900 10.500 4.300 4.300 0 0 1 17.500 19z"/>',
  rain:'<path d="M7 15a4.500 4.500 0 0 1-.5-8.960A5.500 5.500 0 0 1 17 7.500 3.800 3.800 0 0 1 17 15zm1 2-1.500 4h2L10 17zm4 0-1.500 4h2L14 17zm4 0-1.500 4h2L18 17z"/>',
  snow:'<path d="M7 15a4.500 4.500 0 0 1-.5-8.960A5.500 5.500 0 0 1 17 7.500 3.800 3.800 0 0 1 17 15z"/><circle cx="8" cy="19" r="1.300"/><circle cx="12" cy="20.500" r="1.300"/><circle cx="16" cy="19" r="1.300"/>'
};
const weatherIcon=(state,night)=>/snow|hail/.test(state)?'snow':/rain|pour|lightning/.test(state)?'rain':state==='clear-night'||(night&&state==='sunny')?'moon':state==='sunny'?'sun':'cloud';
const DOMAINS=/^(light|sensor|binary_sensor|switch|cover|climate|media_player|fan|vacuum|humidifier)\./;
// Settings, diagnostics and single LED segments belong to a device page, not to a room.
const isDevice=(e,s)=>!e.hidden&&!e.entity_category&&DOMAINS.test(e.entity_id)&&
  !(e.entity_id.startsWith('light.')&&(/segment[ _]?\d+/i.test(e.entity_id+' '+(s?.attributes.friendly_name||''))||/(_screen|status_led|indicator_\d+|_dnd)$/.test(e.entity_id)));
// A light group counts only when none of its members is in the same room already.
function withoutGroups(states){
  const ids=new Set(states.map(s=>s.entity_id));
  return states.filter(s=>{const m=s.attributes.entity_id;return !(s.entity_id.startsWith('light.')&&Array.isArray(m)&&m.some(id=>ids.has(id)))})
}
const offline=s=>!s||['unavailable','unknown'].includes(s.state);
const CONTROLS=['light','cover','climate','media_player','fan','humidifier','vacuum'];
const CONTACTS=['door','window','opening','garage_door','occupancy','presence'];
// Position in the room list. Everything without a rank is folded away under "Weitere".
function rank(s){
  const domain=s.entity_id.split('.')[0],type=s.attributes.device_class,i=CONTROLS.indexOf(domain);
  if(offline(s)||(domain==='media_player'&&!['playing','buffering','on'].includes(s.state)))return -1;
  if(i>=0)return i;
  return domain==='binary_sensor'&&CONTACTS.includes(type)?10+CONTACTS.indexOf(type):-1
}
// Use the real clock for appliance deadlines even in the sunlight preview.
function remainingTime(sensor){
  if(!sensor||!sensor.state.trim())return '';
  const {state,attributes:a}=sensor,unit=a.unit_of_measurement;
  let minutes;
  if(a.device_class==='timestamp'||/^\d{4}-\d\d-\d\dT/.test(state)){
    minutes=(Date.parse(state)-Date.now())/60000
  }else if(/^\d+:\d{2}(:\d{2})?$/.test(state)){
    const [h,m,s=0]=state.split(':').map(Number);
    if(m>=60||s>=60)return '';
    minutes=h*60+m+s/60
  }else{
    const factor={s:1/60,min:1,h:60,ms:1/60000}[unit];
    if(typeof factor!=='number')return '';
    minutes=Number(state)*factor
  }
  if(!Number.isFinite(minutes)||minutes<=0)return '';
  const n=Math.ceil(minutes);
  return n<60?n+' min':Math.floor(n/60)+' h'+(n%60?' '+n%60+' min':'')
}

function applianceState(h,item){
  const state=h.states[item.status],raw=state?.state.toLowerCase().split('.operationstate.').pop();
  if(!state||raw==='unavailable'||raw==='unknown')return {text:raw==='unknown'?translate(h,'Unbekannt'):translate(h,'Nicht verfügbar'),active:false};
  const run=['run','running','in_progress','in progress','active','washing','drying','cleaning','rinsing','spinning','heating','läuft','läuft gerade'].includes(raw);
  const active=run||raw==='on',pause=['pause','paused','pausiert'].includes(raw);
  const idle=['off','idle','standby','ready','finished','complete','completed','done','end','docked','error','fault','aborted','inactive'].includes(raw);
  const time=idle||!item.remaining?'':remainingTime(h.states[item.remaining]);
  const formatted=h.formatEntityState?.(state);
  const finished=['finished','complete','completed','done','end'].includes(raw);
  const label=run?translate(h,'Läuft'):pause?translate(h,'Pausiert'):finished?translate(h,'Fertig'):formatted||state.state;
  return {text:time?label+' · '+time:label,active,time}
}

// A selected HVAC mode is not evidence that the thermostat is delivering heat.
function climateAction(s){
  if(offline(s)||s.state==='off')return null;
  switch(s.attributes.hvac_action){
    case 'heating':return 'climate';
    case 'cooling':return 'cooling';
    case 'drying':return 'drying';
    default:return null
  }
}
function temperature(h,value){
  return value.toLocaleString(translate(h,'de-DE'),{maximumFractionDigits:1})+' '+(h.config?.unit_system?.temperature||'°C')
}
// Keep the scale fixed across floors, even when only one sensor reports.
const thermalColors=[0x3985d5,0x43b9b1,0xf2c65c,0xe56b42,0xbd3244];
function thermalColor(celsius){
  const step=T.MathUtils.clamp((celsius-16)/2.5,0,4),i=Math.min(3,Math.floor(step));
  return new T.Color(thermalColors[i]).lerp(new T.Color(thermalColors[i+1]),step-i)
}
function thermostatReading(h,s){
  if(offline(s))return [s.state==='unknown'?translate(h,'Unbekannt'):translate(h,'Nicht verfügbar'),''];
  const a=s.attributes,action=climateAction(s);
  const status=action==='climate'?translate(h,'Heizt'):action==='cooling'?translate(h,'Kühlt'):action==='drying'?translate(h,'Entfeuchtet'):
    s.state==='off'||a.hvac_action==='off'?translate(h,'Aus'):a.hvac_action==='idle'?translate(h,'Bereit'):
    s.state==='heat'?translate(h,'Heizmodus'):h.formatEntityState?.(s)??s.state;
  const readings=[];
  if(Number.isFinite(a.current_temperature))readings.push(translate(h,'Ist ')+temperature(h,a.current_temperature));
  if(s.state!=='off'){
    if(Number.isFinite(a.temperature))readings.push(translate(h,'Soll ')+temperature(h,a.temperature));
    else if(Number.isFinite(a.target_temp_low)&&Number.isFinite(a.target_temp_high))
      readings.push(translate(h,'Soll ')+temperature(h,a.target_temp_low)+' – '+temperature(h,a.target_temp_high))
  }
  return [status,readings.join(' · ')]
}

// Which entity states count as an active device, and under which badge.
function activity(s){
  const [domain]=s.entity_id.split('.'),a=s.attributes||{},on=s.state==='on';
  if(isBlind(s)&&coverPosition(s)!==null&&coverPosition(s)<100)return 'blind';
  if(domain==='light')return on&&'light';
  if(domain==='media_player')return s.state==='playing'&&'media';
  if(domain==='climate')return climateAction(s);
  if(domain==='fan'||domain==='humidifier')return on&&'fan';
  if(domain==='vacuum')return s.state==='cleaning'&&'vacuum';
  if(domain==='binary_sensor'&&on){
    if(a.device_class==='motion')return 'motion';
    if(['occupancy','presence'].includes(a.device_class))return 'presence';
    if(['door','window','opening','garage_door'].includes(a.device_class))return 'open'
  }
  return false
}
// Current draw in watts, or null for everything that is not a readable power sensor.
function watts(s){
  const unit={W:1,kW:1000,MW:1e6}[s?.attributes.unit_of_measurement],v=parseFloat(s?.state);
  return s?.attributes.device_class==='power'&&unit&&!offline(s)&&Number.isFinite(v)&&v>=0?v*unit:null
}
const digits=(h,v,n)=>v.toLocaleString(language(h),{maximumFractionDigits:n});
const showPower=(h,w)=>w>=1000?digits(h,w/1000,1)+'\u00a0kW':digits(h,w,w<10?1:0)+'\u00a0W';
const showEnergy=(h,k)=>digits(h,k,k<10?1:0)+'\u00a0kWh';
const BOLT='<path d="M13 2 5 13.500h5.500L9.500 22 19 10h-6z"/>';
// Three.js shades every pixel with every point light, including lamps that are off, out of reach or behind
// the surface. Those add nothing, so skip them before the costly part. The image stays the same.
{
  const chunk=T.ShaderChunk,source=chunk.lights_fragment_begin;
  const start=source.indexOf('getPointLightInfo('),call=source.indexOf('RE_Direct(',start),end=source.indexOf(';',call)+1;
  if(start>0&&call>0)chunk.lights_fragment_begin=source.slice(0,start)+`{
    vec3 toLamp = pointLight.position - geometryPosition;
    bool lampReaches = pointLight.color != vec3( 0.0 ) && ( pointLight.distance <= 0.0 || dot( toLamp, toLamp ) < pointLight.distance * pointLight.distance );
    #ifndef USE_CLEARCOAT
    lampReaches = lampReaches && dot( toLamp, geometryNormal ) > 0.0;
    #endif
    if ( lampReaches ) {
    `+source.slice(start,end)+'\n}}'+source.slice(end)
}
const LAMPS=8; // Placed lamps per floor that light up their surroundings. Further ones only glow.
const lightColor=a=>Array.isArray(a.rgb_color)?new T.Color().setRGB(...a.rgb_color.map(v=>v/255),T.SRGBColorSpace):new T.Color(0xffd29a);
function coverPosition(s){
  if(!s||!['open','closed','opening','closing'].includes(s.state))return null;
  const pos=s.attributes.current_position;
  return Number.isFinite(pos)?T.MathUtils.clamp(pos,0,100):s.state==='closed'?0:s.state==='open'?100:null
}
function isBlind(s){
  if(!s.entity_id.startsWith('cover.'))return false;
  const type=s.attributes.device_class;
  return ['blind','shutter','shade','curtain'].includes(type)||
    (!type&&/roll[oaä]|jalous|shutter|blind|shade|plissee/i.test(s.entity_id+' '+s.attributes.friendly_name))
}
// The overview uses a low strip along the wall. Full-height leaves would hide
// furniture in the cutaway. The editor always shows the closed footprint.
function renderOpening(piece,states,inside,editing,house){
  const {item,opening}=piece.userData;
  const {plan,detail,leaf,sign,curtain}=opening;
  const contact=states[item.contact]?.state,open=contact==='on',position=coverPosition(states[item.cover]);
  const missing=(item.contact&&!['on','off'].includes(contact))||(item.cover&&position===null);
  plan.visible=!inside&&!editing;detail.visible=!plan.visible;
  plan.material.color.setHex(open?0xe18b35:missing?0x85898b:position!==null&&position<100?0x536e9a:item.contact?0x247966:0x58849a);
  const profile=item.type==='window'&&opening.windowProfile?.(item);
  if(opening.windowProfile&&item.type==='window'){
    detail.scale.y=profile?(profile.top-profile.bottom)/122:1;
    detail.position.y=profile?profile.bottom-84*detail.scale.y:0
  }
  house.moveOpening(leaf,open&&!editing?1:0,360,fraction=>{
    leaf.rotation.y=profile?.tilt?0:-sign*(item.type==='door'?68:34)*RAD*fraction;
    // Keep the pivot of a tilting sash on its sill throughout the motion.
    leaf.rotation.x=profile?.tilt?.12*fraction:0;
    leaf.position.z=-87*Math.sin(leaf.rotation.x);
    leaf.position.y=87*(1-Math.cos(leaf.rotation.x))
  },contact==='on'||contact==='off');
  if(curtain){
    const closed=position===null?(item.cover?0:.5):1-position/100;
    house.moveOpening(curtain,closed,480,value=>{
      curtain.visible=value>0;curtain.scale.y=116*value;
      curtain.position.y=200-curtain.scale.y/2;
      curtain.material.map.repeat.y=curtain.scale.y/5
    },position!==null)
  }
}

// Match by room, wall direction and distance in floor coordinates, never by
// the order of covers returned by Home Assistant.
function paneCover(pane,items){
  let nearest=Infinity,id;
  for(const item of items){
    if(!item.cover||item.floor!==pane.floor||!containsPoint(pane.points,item.x,item.z))continue;
    const dx=item.x-pane.localX,dz=item.z-pane.localZ;
    const along=Math.abs(pane.side?dz:dx),normal=Math.abs(pane.side?dx:dz);
    const side=Math.abs(Math.sin(item.turn*RAD))>.7;
    if(side!==pane.side||normal>35||along>(item.w+pane.width)/2-3)continue;
    const distance=Math.hypot(dx,dz);
    if(distance<nearest){nearest=distance;id=item.cover}
  }
  return id
}

function containsPoint(pts,x,z){
  let hit=false;
  for(let i=0,j=pts.length-1;i<pts.length;j=i++){
    const [a,b]=pts[i],[c,d]=pts[j];
    if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)hit=!hit
  }
  return hit
}

// The approved model batches glass and frames with the rest of the building.
// Read the local box transforms once, keeping the imported geometry untouched.
function windowSurfaces(root,site,plan,floor){
  if(!root)return [];
  const levels=plan.map(f=>f.rooms.map(r=>r.points.split(' ').map(p=>p.split(',').map(Number))));
  const extent=rooms=>Math.max(...rooms.flat().map(p=>p[0]));
  const right=extent(levels[0]),panes=[],frames=[];
  function register(parent,x,y,z,w,h,d){
    const level=site?Math.floor(y/266):floor,rooms=levels[level];
    if(!rooms)return;
    const side=w<d,width=side?d:w;
    const localX=x-(site&&level?right-extent(rooms):0);
    // Exterior panes sit a few centimetres outside the walls.
    const inset=site?12:0;
    const px=T.MathUtils.clamp(localX+(side?(localX>extent(rooms)/2?-inset:inset):0),1,extent(rooms)-1);
    const pz=T.MathUtils.clamp(z+(side?0:inset),1,Math.max(...rooms.flat().map(p=>p[1]))-1);
    const index=rooms.findIndex(pts=>containsPoint(pts,px,pz));
    if(index<0)return;
    const room=plan[level].rooms[index];
    // The original living-room module already draws its own interior blind.
    if(!site&&room.live&&plan[0].living)return;
    const sign=(side?px>extent(rooms)/2:pz>Math.max(...rooms.flat().map(p=>p[1]))/2)?1:-1;
    const offset=(site?1:-1)*sign*((side?w:d)/2+2);
    panes.push({room,parent,floor:plan[level].key,points:rooms[index],localX,localZ:z,x:x+(side?offset:0),y,z:z+(side?0:offset),side,width,h})
  }
  const matrix=new T.Matrix4(),color=new T.Color();
  root.traverse(o=>{
    if(o.geometry?.type!=='BoxGeometry')return;
    if(!o.isInstancedMesh){
      if(site&&o.material.color.getHex()===0x507279){
        const {width:w,height:h,depth:d}=o.geometry.parameters;
        // The entrance and stairwell have separate, detailed panes in front.
        if(w<d||h<200)register(o.parent,...o.position.toArray(),w,h,d)
      }
      return
    }
    if(!o.instanceColor)return;
    for(let i=0;i<o.count;i++){
      o.getColorAt(i,color);const tint=color.getHex();
      o.getMatrixAt(i,matrix);
      const m=matrix.elements,[x,y,z]=m.slice(12,15),w=m[0],h=m[5],d=m[10];
      if(site?[0x415159,0x79959b,0xb4ccd6,0xb9c9cd].includes(tint):
        [0xbadbe7,0x89b5d7].includes(tint)&&Math.abs(m[6])<.01){
        register(o.parent,x,y,z,w,h,d)
      }else if(!site&&floor===0&&tint===0x392b24&&h===5&&Math.min(w,d)===8){
        // Ground-floor openings have no glass. Pair the horizontal frame rails.
        const lower=frames.find(f=>f.x===x&&f.z===z&&f.w===w&&f.d===d);
        if(lower)register(o.parent,x,(y+lower.y)/2,z,w,Math.abs(y-lower.y)-5,d);
        else frames.push({x,y,z,w,d})
      }
    }
  });
  let glowMap;
  if(site){
    const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
    const ctx=canvas.getContext('2d'),gradient=ctx.createRadialGradient(32,26,3,32,26,49);
    gradient.addColorStop(0,'#ffffff');gradient.addColorStop(.7,'#ffe9c9');gradient.addColorStop(1,'#c79a70');
    ctx.fillStyle=gradient;ctx.fillRect(0,0,64,64);
    glowMap=new T.CanvasTexture(canvas);glowMap.colorSpace=T.SRGBColorSpace
  }
  for(const p of panes){
    const {parent,x,y,z,side,width,h}=p;
    const box=new T.BoxGeometry(side?1:width,1,side?width:1);
    if(site){
      p.glow=new T.Mesh(box,new T.MeshBasicMaterial({map:glowMap,toneMapped:false,transparent:true,depthWrite:false}));
      p.glow.position.set(x,y,z);p.glow.scale.y=h;p.glow.visible=false;parent.add(p.glow)
    }
    const texture=new T.DataTexture(new Uint8Array([135,138,139,255,225,222,210,255,214,211,199,255,202,199,189,255]),1,4);
    texture.wrapT=T.RepeatWrapping;texture.colorSpace=T.SRGBColorSpace;texture.needsUpdate=true;
    p.blind=new T.Mesh(box,new T.MeshStandardMaterial({map:texture,roughness:.8}));
    p.blind.position.set(x,y,z);p.blind.visible=false;parent.add(p.blind)
  }
  return panes
}

// Each sloping skylight in the imported upper floors has a tilted blue pane.
// Keep its timber reveal and pitch. The movable sash belongs to the interior only.
function skylights(model,parts,rooms){
  const roofs=[],matrix=new T.Matrix4(),color=new T.Color();
  for(const mesh of [...model.inside.children]){
    if(!mesh.isInstancedMesh||!mesh.instanceColor||mesh.geometry.type!=='BoxGeometry')continue;
    for(let i=0;i<mesh.count;i++){
      mesh.getColorAt(i,color);if(color.getHex()!==0xbadbe7)continue;
      mesh.getMatrixAt(i,matrix);
      const m=matrix.elements,[x,y,z]=m.slice(12,15),pitch=Math.atan2(-m[9],m[10]);
      if(pitch<.15||pitch>1.45)continue;
      // The landing window spans the stairwell and the end of the hall.
      let index=parts.findIndex(p=>containsPoint(p.pts,x,z));
      if(!rooms[index]?.views)index=parts.findIndex((p,j)=>rooms[j].views&&containsPoint(p.pts,x,z-110));
      if(index<0)continue;
      const room=rooms[index],w=m[0],d=Math.hypot(m[9],m[10]);
      const frame=new T.Group(),sash=new T.Group();
      frame.position.set(x,y,z);frame.rotation.x=pitch;frame.add(sash);model.inside.add(frame);
      const box=(parent,a,b,c,u,v,t,material)=>{
        const o=new T.Mesh(new T.BoxGeometry(a,b,c),material);o.position.set(u,v,t);parent.add(o);return o
      };
      const white=new T.MeshStandardMaterial({color:0xf4eee2}),sky=new T.MeshBasicMaterial();
      box(frame,w,1,d,0,2,0,sky);
      // Top hinge, with the bottom edge swinging down into the room.
      sash.position.set(0,-2,-d/2);
      for(const sign of [-1,1]){
        box(sash,4,5,d,sign*(w/2-2),0,d/2,white);
        box(sash,w-8,5,4,0,0,d/2+sign*(d/2-2),white)
      }
      const glass=surfaceMaterial(T,'glass');glass.color.setHex(0xa2cde1);
      box(sash,w-8,1,d-8,0,0,d/2,glass);
      box(sash,21,3,3,0,-4,d-4,new T.MeshStandardMaterial({color:0x615e55}));
      const marker=box(model.cut,w,3,9,x,73,z,new T.MeshBasicMaterial());
      roofs.push({room,frame,sash,sky,marker,x,y,z,w,d,pitch});
      mesh.setMatrixAt(i,new T.Matrix4().makeScale(0,0,0));mesh.instanceMatrix.needsUpdate=true
    }
  }
  return roofs
}

// Paint only the inward face along an actual room edge. Reuse the wall fragments
// after cutting windows and doors, so paint never bridges an opening.
function roomPaint(model,scene,parts){
  // Key each segment by its endpoints so reversing the polygon keeps its accents.
  const edges=parts.flatMap(({pts},j)=>pts.map(([x,z],k)=>{
    const [a,b]=pts[(k+1)%pts.length],len=Math.hypot(a-x,b-z);
    if(!len)return null;
    const u=(a-x)/len,v=(b-z)/len;
    const sign=containsPoint(pts,(x+a)/2-v,(z+b)/2+u)?1:-1;
    const key=(x<a||x===a&&z<b?[x,z,a,b]:[a,b,x,z]).join(',');
    return {x,z,a,b,len,u,v,nx:-v*sign,nz:u*sign,key,j}
  }).filter(Boolean));
  const layers=[];
  let previous;
  return (rooms,force=false)=>{
    const colors=edges.map(e=>rooms[e.j].accents?.[e.key]||rooms[e.j].wallColor);
    const key=JSON.stringify(colors);
    if(!force&&key===previous)return;
    previous=key;
    for(const layer of layers){
      layer.removeFromParent();layer.geometry.dispose();layer.material.dispose();layer.dispose()
    }
    layers.length=0;
    edges.forEach((e,i)=>{e.color=colors[i]?new T.Color(colors[i]):null;e.spans=[]});
    for(const group of model?[model.cut,model.inside]:[scene]){
      const faces=[];
      function face(edge,from,to,offset,y,height){
        edge.spans.push({from,to,offset,y,height,interior:group===model?.inside});
        if(!edge.color)return;
        const {x,z,u,v,nx,nz,color}=edge,t=(from+to)/2;
        const matrix=new T.Matrix4().makeRotationY(Math.atan2(nx,nz))
          .scale(new T.Vector3(to-from,height,1))
          .setPosition(x+u*t+nx*offset,y,z+v*t+nz*offset);
        faces.push({matrix,color})
      }
      if(!model)for(const e of edges)face(e,0,e.len,3.55,26,52);
      else for(const mesh of group.children){
        if(!mesh.isInstancedMesh||mesh.geometry.type!=='BoxGeometry')continue;
        const matrix=new T.Matrix4();
        for(let i=0;i<mesh.count;i++){
          mesh.getMatrixAt(i,matrix);
          const m=matrix.elements,w=m[0],h=m[5],d=m[10],x=m[12],y=m[13],z=m[14];
          const side=w<d,width=Math.max(w,d),depth=Math.min(w,d);
          if(!depth||width<1||depth>16||h<12||[1,2,4,6,8,9].some(k=>Math.abs(m[k])>.001))continue;
          // Thin, full-height accent panels can cover the structural wall.
          if(depth<8&&(h<180||width<30))continue;
          if(group===model.inside&&h<180&&y-h/2>1&&y+h/2<195)continue;
          for(const e of edges){
            if(side?e.u!==0:e.v!==0)continue;
            const distance=(x-e.x)*e.nx+(z-e.z)*e.nz;
            if(Math.abs(distance)>(depth<8?10:2)||distance+depth/2<=0)continue;
            const t=(x-e.x)*e.u+(z-e.z)*e.v;
            const from=Math.max(0,t-width/2),to=Math.min(e.len,t+width/2);
            if(to>from)face(e,from,to,distance+depth/2+.06,y,h)
          }
        }
      }
      if(!faces.length)continue;
      const paint=detailBatch(group,faces,new T.PlaneGeometry(),new T.MeshStandardMaterial({roughness:.92}));
      paint.raycast=()=>{};paint.receiveShadow=true;layers.push(paint)
    }
    parts.forEach((part,j)=>{part.walls=edges.filter(e=>e.j===j&&e.spans.length)})
  }
}

// Older mosaics can sit on the wall centerline. Move only the rendered group
// outward to the matching wall face, leaving saved coordinates untouched.
function mountMosaic(piece,parts){
  const {x,z,height}=piece.userData.item,angle=piece.rotation.y;
  let shift=0,wall;
  for(const part of parts)for(const e of part.walls||[]){
    if(e.nx*Math.sin(angle)+e.nz*Math.cos(angle)<.999)continue;
    const distance=(x-e.x)*e.nx+(z-e.z)*e.nz;
    if(distance<-.1||distance>16)continue;
    const t=(x-e.x)*e.u+(z-e.z)*e.v;
    for(const span of e.spans){
      if(t<span.from||t>span.to||Math.abs(height-span.y)>span.height/2)continue;
      const delta=span.offset+1.2-distance;
      if(delta>shift){shift=delta;wall=e}
    }
  }
  if(wall){piece.position.x=x+wall.nx*shift;piece.position.z=z+wall.nz*shift}
}

// Subtract rectangles from solid, axis-aligned wall panels. Keep the originals
// for undo and recompute from those same bounds on every committed placement.
function wallOpenings(model,paint){
  const walls=[],hidden=new T.Matrix4().makeScale(0,0,0);
  for(const group of [model.inside,model.cut])for(const mesh of group.children){
    if(!mesh.isInstancedMesh||!mesh.instanceColor||mesh.geometry.type!=='BoxGeometry')continue;
    for(let i=0;i<mesh.count;i++){
      const matrix=new T.Matrix4();mesh.getMatrixAt(i,matrix);
      const m=matrix.elements,[w,h,d,x,y,z]=[m[0],m[5],m[10],m[12],m[13],m[14]];
      if([1,2,4,6,8,9].some(k=>Math.abs(m[k])>.001))continue;
      const side=w<d,width=Math.max(w,d),depth=Math.min(w,d);
      if(width<15||depth<8||depth>16)continue;
      const bottom=y-h/2,top=y+h/2;
      if(group===model.cut?!(bottom===0||h===4&&top<=70):
        !(bottom===0&&[220,242,250,98,10].includes(h)||[6,11.4,98].some(v=>Math.abs(y-v)<.01)&&h<=10))continue;
      const color=new T.Color();mesh.getColorAt(i,color);
      walls.push({mesh,i,matrix,group,side,center:side?z:x,normal:side?x:z,width,depth,bottom,top,color})
    }
  }
  let batches=[],key;
  return (openings,rooms)=>{
    const cuts=openings.map(o=>o.item).filter(i=>i.type==='door'||i.type==='window');
    const next=JSON.stringify(cuts.map(i=>[i.type,i.x,i.z,i.w,i.d,i.turn]));
    if(next===key){paint(rooms);return}
    key=next;
    for(const batch of batches){batch.removeFromParent();batch.geometry.dispose();batch.material.dispose();batch.dispose()}
    batches=[];
    const fragments=new Map();
    for(const wall of walls){
      const {mesh,i,matrix,group,side,center,normal,width,depth,bottom,top,color}=wall;
      let pieces=[[center-width/2,center+width/2,bottom,top]],changed=false;
      for(const item of cuts){
        if(item.turn%180!==(side?90:0)||Math.abs((side?item.x:item.z)-normal)>item.d/2+depth/2+6)continue;
        const u=side?item.z:item.x,left=u-item.w/2,right=u+item.w/2;
        const profile=item.type==='window'?model.windowProfile?.(item):null;
        const low=item.type==='door'?0:profile?.bottom??84,high=item.type==='door'?210:profile?.top??206;
        pieces=pieces.flatMap(([a,b,c,d])=>{
          if(left>=b||right<=a||low>=d||high<=c)return [[a,b,c,d]];
          changed=true;
          const l=Math.max(a,left),r=Math.min(b,right);
          return [[a,l,c,d],[r,b,c,d],[l,r,c,low],[l,r,high,d]].filter(([x,X,y,Y])=>X-x>.01&&Y-y>.01)
        })
      }
      if(changed||wall.changed){
        mesh.setMatrixAt(i,changed?hidden:matrix);mesh.instanceMatrix.needsUpdate=true;
        mesh.boundingBox=mesh.boundingSphere=null;wall.changed=changed
      }
      if(!changed||!pieces.length)continue;
      if(!fragments.has(group))fragments.set(group,[]);
      for(const [a,b,c,d] of pieces){
        const mid=(a+b)/2;
        const part=new T.Matrix4().makeScale(side?depth:b-a,d-c,side?b-a:depth);
        part.setPosition(side?normal:mid,(c+d)/2,side?mid:normal);
        fragments.get(group).push({matrix:part,color})
      }
    }
    for(const [group,list] of fragments){
      const mesh=detailBatch(group,list,new T.BoxGeometry(),new T.MeshStandardMaterial());
      mesh.castShadow=mesh.receiveShadow=true;batches.push(mesh)
    }
    paint(rooms,true)
  }
}

// Furniture of the approved model. It arrives as loose blocks, so blocks that touch each other within
// a room count as one piece. The model files stay untouched, only the blocks in the scene are moved.
function modelPieces(roots,rooms){
  const parts=[],lights=[],room=(x,z)=>rooms.findIndex(pts=>containsPoint(pts,x,z)),centre=new T.Vector3();
  const add=(mesh,i,matrix,base)=>{
    mesh.geometry.computeBoundingBox();
    const box=mesh.geometry.boundingBox.clone().applyMatrix4(matrix),{x,z}=box.getCenter(centre);
    parts.push({mesh,i,matrix:base,box,room:room(x,z),rug:box.max.y-box.min.y<3&&box.min.y<5&&i===null,shade:i===null&&mesh.material.transparent})
  };
  for(const root of roots)for(const o of root.isGroup?root.children:[root]){
    o.updateMatrix();
    if(o.isInstancedMesh)for(let i=0;i<o.count;i++){const m=new T.Matrix4();o.getMatrixAt(i,m);add(o,i,m,m)}
    else if(o.isMesh)add(o,null,o.matrix,o.matrix.clone());
    else if(o.isPointLight)lights.push(o)
  }
  const up=parts.map((_,i)=>i),find=i=>up[i]===i?i:up[i]=find(up[i]),near=(a,b,k,gap)=>a.min[k]<=b.max[k]+gap&&b.min[k]<=a.max[k]+gap;
  const solid=p=>p.room>=0&&!p.rug;
  for(let i=0;i<parts.length;i++)for(let j=0;j<i;j++){
    const a=parts[i],b=parts[j];
    if(solid(a)&&solid(b)&&a.room===b.room&&near(a.box,b.box,'x',1)&&near(a.box,b.box,'z',1)&&near(a.box,b.box,'y',4))up[find(i)]=find(j)
  }
  const groups=new Map();
  parts.forEach((p,i)=>{if(p.room<0||p.shade&&p.rug)return;const k=find(i);groups.has(k)?groups.get(k).push(p):groups.set(k,[p])});
  const pieces=[...groups.values()].map(list=>{
    const box=list.reduce((b,p)=>b.union(p.box),new T.Box3()),c=box.getCenter(new T.Vector3()),rug=list.every(p=>p.rug);
    return {parts:list,lights:[],box,x:Math.round(c.x),z:Math.round(c.z),w:Math.max(5,Math.round(box.max.x-box.min.x)),d:Math.max(5,Math.round(box.max.z-box.min.z)),
      name:rug?'Teppich':box.min.y>45?'Wandstück oder Deko':'Möbelstück',flat:rug||box.min.y>45}
  });
  // Painted contact shadows and the light of a lamp follow the piece they belong to.
  const over=(x,z,list)=>list.filter(f=>x>=f.box.min.x-2&&x<=f.box.max.x+2&&z>=f.box.min.z-2&&z<=f.box.max.z+2).sort((a,b)=>a.w*a.d-b.w*b.d)[0];
  for(const p of parts)if(p.room>=0&&p.shade&&p.rug){const c=p.box.getCenter(centre);over(c.x,c.z,pieces.filter(f=>!f.flat&&f.w*f.d>1500))?.parts.push(p)}
  for(const light of lights)over(light.position.x,light.position.z,pieces.filter(f=>!f.flat))?.lights.push({light,position:light.position.clone()});
  for(const f of pieces)for(const {mesh,i} of f.parts)(mesh.userData.pieces??=[])[i??0]=f;
  return pieces
}

// The imported upper floors describe walls and lintels as instanced boxes.
// Only decorate the interior group. The low cutaway and editor remain unobstructed.
function interiorDetails(inside){
  const doors=[],walls=[],trim=[],wood=[],m=new T.Matrix4(),paint=0xeee9df,edge=0xc6b9a7,metal=0x494848;
  for(const mesh of inside.children){
    if(!mesh.isInstancedMesh||mesh.geometry.type!=='BoxGeometry')continue;
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,m);
      const {0:w,5:h,10:d,12:x,13:y,14:z}=m.elements;
      const side=w<d,width=Math.max(w,d),depth=Math.min(w,d);
      if(![9,10,13].includes(depth)||width<12)continue;
      const panel=(list,u,v,t,b,H,D,c)=>{
        const matrix=new T.Matrix4().makeScale(side?D:b,H,side?b:D);
        matrix.setPosition(x+(side?t:u),v,z+(side?u:t));
        list.push({matrix,color:new T.Color(c)})
      };
      if((h===242||h===220)&&y===h/2){
        walls.push({x,z,w:side?depth+26:w,d:side?d:depth+26});
        panel(trim,0,6,0,width,10,depth+3.4,paint);
        panel(trim,0,11.4,0,width,1,depth+3.8,edge);
        panel(trim,0,h-2,0,width,4,depth+2.4,paint);
        if(h===220)panel(trim,0,98,0,width,3,depth+2.5,edge);
        continue
      }
      const top=y-h/2;
      const lintel=([200,202,204].includes(top)&&y+h/2===242)||(top===196&&h===24);
      if(!lintel||width<65||width>125)continue;
      const leaf=width-9,start=trim.length;
      panel(wood,0,top/2,0,leaf,top-5,4,0xcda77e);
      panel(trim,0,top,0,width+10,7,16,paint);
      for(const s of [-1,1]){
        panel(trim,s*(width/2-.5),top/2,0,9,top,16,paint);
        panel(trim,s*(leaf/2-.6),top/2,0,1.2,top-3,5,0x64564b);
        for(const v of [36,72,125,161])panel(trim,0,v,s*2.1,leaf-2,.7,.35,0x926946);
        const latch=leaf/2-9;
        panel(trim,latch,98,s*2.7,4,14,1.5,metal);
        panel(trim,latch,102,s*5,2,2,5,metal);
        panel(trim,latch-5,102,s*7,12,2,2,metal)
      }
      doors.push({x,z,side,width,start,end:trim.length})
    }
  }
  if(walls.length){
    const edges=inside.userData.edges=contactShadows(walls);
    edges.material.opacity=.29;inside.add(edges)
  }
  if(!trim.length)return;
  const frames=detailBatch(inside,trim,new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.7}));
  if(!wood.length)return;
  const leaves=detailBatch(inside,wood,new T.BoxGeometry(),finish(T,'wood'));
  // An editable door takes the place of the decorative door at this opening.
  // Restoring the original matrices also handles cancelling or moving it away.
  const hidden=new T.Matrix4().makeScale(0,0,0);
  inside.userData.syncDoors=openings=>{
    doors.forEach(({x,z,side,width,start,end},i)=>{
      const replaced=openings.some(({item})=>item.type==='door'&&Math.abs(width-item.w)<30&&
        (Math.abs(Math.sin(item.turn*RAD))>.7)===side&&Math.hypot(item.x-x,item.z-z)<24);
      leaves.setMatrixAt(i,replaced?hidden:wood[i].matrix);
      for(let j=start;j<end;j++)frames.setMatrixAt(j,replaced?hidden:trim[j].matrix)
    });
    for(const mesh of [frames,leaves]){mesh.instanceMatrix.needsUpdate=true;mesh.boundingSphere=null}
  }
}

function detailBatch(parent,parts,geometry,material){
  const mesh=new T.InstancedMesh(geometry,material,parts.length);
  parts.forEach(({matrix,color},i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color)});
  parent.add(mesh);return mesh
}

// Replace only the visual instances after grouping. Preserve boxes, origins and
// the link from every replacement to its movable, selectable model piece.
// The imported lounge uses sized, rounded boxes with rotation in the instance
// matrix. Recognize matching seat and back pairs before replacing any parts.
function loungePart(part){
  const {width:w,height:h,depth:d,widthSegments:n}=part.mesh.geometry.parameters;
  if(n!==8)return null;
  if(w>=35&&w<=86&&h===15&&d===68)return 'seatPad';
  if(w>=35&&w<=86&&h===47&&d===19)return 'backPad';
  if(w===18&&h===57&&d===91)return 'armPad';
  if(w===36&&h===37&&d===15)return 'scatter';
  return null
}
function dressFurniture(scene,pieces,ground=false){
  const parts=[],zero=new T.Matrix4().makeScale(0,0,0);
  for(const piece of pieces){
    const panels=piece.parts.filter(p=>p.i!==null&&p.mesh.geometry.type==='BoxGeometry');
    const size=p=>p.box.getSize(new T.Vector3());
    if(ground){
      const pads=panels.map(part=>({part,kind:loungePart(part)})).filter(p=>p.kind);
      if(!pads.some(p=>p.kind==='seatPad')||!pads.some(p=>p.kind==='backPad'))continue;
      for(const {part,kind} of pads){
        const {mesh,i}=part,{width,height,depth}=mesh.geometry.parameters;
        const color=new T.Color();mesh.getColorAt(i,color);
        mesh.setMatrixAt(i,zero);mesh.instanceMatrix.needsUpdate=true;
        part.matrix=part.matrix.clone().scale(new T.Vector3(width,height,depth));
        parts.push({matrix:part.matrix,color,part,piece,kind,upholstered:true})
      }
      continue
    }
    const pillows=panels.filter(p=>{
      const {x,y,z}=size(p);
      return p.box.min.y>=50&&p.box.max.y<=76&&(y===18&&z===37||y===13&&x===42)
    });
    // A seat and upright back share a width. Avoid rounding tabletops or wall panels.
    const seat=panels.find(p=>{
      const {x,y,z}=size(p);
      return x>=45&&x<=95&&z>=40&&z<=95&&y>=24&&y<=65&&p.box.min.y<12
    });
    const back=seat&&panels.find(p=>{
      const {x,y,z}=size(p);
      return x===size(seat).x&&z<=20&&y>35&&p.box.min.y>35
    });
    if(!pillows.length&&!back)continue;
    const bedding=panels.filter(p=>{
      const {x,y,z}=size(p);
      return p.box.min.y>=30&&p.box.max.y<=65&&Math.max(x,z)>=150&&Math.min(x,z)>65&&y>=12&&y<=17
    });
    if(!back&&!bedding.length)continue;
    let duvet;
    // A folded blanket at the foot of the bed follows the same transform as the bedding.
    if(pillows.length&&bedding.length){
      const cover=bedding.reduce((a,b)=>a.box.max.y>b.box.max.y?a:b);
      duvet=cover;
      const {x:w,z:d}=size(cover),centre=cover.box.getCenter(new T.Vector3());
      const alongX=size(pillows[0]).z>size(pillows[0]).x;
      piece.bedAxis=alongX?'x':'z';
      for(const [offset,width,height,color] of [[0,41,4,0xb77455],[-14,2,4.4,0xf1d6b2],[-9,1,4.4,0xf1d6b2]]){
        const matrix=new T.Matrix4().makeScale(alongX?width:w+1,height,alongX?d+1:width)
          .setPosition(alongX?cover.box.max.x-34+offset:centre.x,cover.box.max.y+height/2-1.6,alongX?centre.z:cover.box.max.z-34+offset);
        const box=new T.Box3(new T.Vector3(-.5,-.5,-.5),new T.Vector3(.5,.5,.5)).applyMatrix4(matrix);
        const part={matrix,box};piece.parts.push(part);
        parts.push({matrix,color:new T.Color(color),part,piece})
      }
    }
    for(const part of back?[seat,back]:[...pillows,...bedding]){
      const color=new T.Color();
      part.mesh.getColorAt(part.i,color);
      part.mesh.setMatrixAt(part.i,zero);
      const kind=part===duvet?'duvet':pillows.includes(part)?'pillow':null;
      parts.push({matrix:part.matrix,color,part,piece,kind})
    }
  }
  const batches=new Map();
  for(const entry of parts){
    const key=entry.kind?entry.kind+(entry.piece.bedAxis||''):'cushion';
    if(!batches.has(key))batches.set(key,[]);
    batches.get(key).push(entry)
  }
  for(const group of batches.values()){
    const {kind,piece}=group[0];
    const geo=group[0].upholstered?upholstery(T,kind):kind?bedLinen(T,kind,piece.bedAxis==='x'):cushion(T);
    const material=finish(T,'fabric');material.vertexColors=!!kind;
    const mesh=detailBatch(scene,group,geo,material);
    mesh.userData.pieces=group.map(({part,piece},i)=>{part.mesh=mesh;part.i=i;return piece})
  }
}

// ExtrudeGeometry supplies top UVs in centimetres. Keep the pattern aligned across rooms.
function floorFinish(kind){
  const canvas=document.createElement('canvas'),size=512;
  canvas.width=canvas.height=size;
  const ctx=canvas.getContext('2d'),wood=kind==='oak'||kind==='ash';
  let seed=73;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  ctx.fillStyle=wood?'#947456':'#918d84';ctx.fillRect(0,0,size,size);
  const surface={oak:'#d2ad85',ash:'#d9bf9f',stone:'#b5b4ad',tile:'#ddd8ce'}[kind];
  const w=wood?256:128,h=wood?32:128;
  for(let y=0;y<size;y+=h){
    const offset=wood?Math.floor(random()*w):0;
    for(let x=0;x<size;x+=w){
      const tint=random();
      // Wrap staggered ends at the texture boundary.
      for(const u of [x-offset,x-offset+size]){
        if(u>=size)continue;
        ctx.fillStyle=surface;
        ctx.fillRect(u,y,w-1,h-1);
        ctx.fillStyle='rgba(70,43,22,'+tint*(wood?.12:.06)+')';
        ctx.fillRect(u,y,w-1,h-1)
      }
    }
  }
  if(wood)for(let k=0;k<1100;k++){
    const x=random()*size,y=random()*size,len=12+random()*150;
    ctx.strokeStyle=k%2?'#fff5da20':'#653a1614';
    for(const u of [x,x-size]){
      ctx.beginPath();ctx.moveTo(u,y);ctx.quadraticCurveTo(u+len/2,y+2,u+len,y);ctx.stroke()
    }
  }
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;
  map.repeat.setScalar(1/(wood?288:200));map.anisotropy=4;
  return map
}

// One transparent draw call per floor. These planes never participate in picking or sun shadows.
function contactShadows(items){
  // A rounded footprint with feathered edges, independent of canvas filter support.
  const size=64,pixels=new Uint8Array(size*size*4);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const dx=Math.abs(x-31.5),dz=Math.abs(y-31.5);
    pixels[(y*size+x)*4+3]=Math.round(255*(
      .58*(1-ease(16,26,Math.max(dx,dz)))+.42*(1-ease(9,32,Math.hypot(dx**4,dz**4)**.25))))
  }
  const map=new T.DataTexture(pixels,size,size);
  map.minFilter=map.magFilter=T.LinearFilter;map.needsUpdate=true;
  const material=new T.MeshBasicMaterial({map,transparent:true,opacity:.35,depthWrite:false,toneMapped:false});
  const mesh=new T.InstancedMesh(new T.PlaneGeometry().rotateX(-Math.PI/2),material,items.length);
  const matrix=new T.Matrix4(),scale=new T.Vector3();
  mesh.raycast=()=>{};mesh.renderOrder=-1;
  mesh.userData.sync=()=>{
    items.forEach((source,i)=>{
      const {x,z,w,d,turn=0,gone}=source.current||source;
      matrix.makeRotationY(-turn*RAD).scale(scale.set(gone?0:w*1.28+9,1,gone?0:d*1.28+9)).setPosition(x,1.35,z);
      mesh.setMatrixAt(i,matrix)
    });
    mesh.instanceMatrix.needsUpdate=true;mesh.boundingSphere=null
  };
  mesh.userData.sync();return mesh
}

const store=(key,value)=>{try{if(value===undefined)return localStorage.getItem('harmony3d.'+key);localStorage.setItem('harmony3d.'+key,value)}catch{return null}};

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
const GARDEN_LIGHTS={entrance:'Eingang',terrace:'Terrasse',path:'Gartenweg',beds:'Beete'};

// Both garden views use local centimetres, but the site scales the entire house.
function gardenDetails(root,plants,site){
  const stone=[],foliage=[],wood=[],metal=[],zones={},obj=new T.Object3D();
  let seed=217;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  function put(list,x,y,z,w,h,d,color,angle=0,tilt=0){
    obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(0,angle,tilt,'YXZ');obj.updateMatrix();
    list.push({matrix:obj.matrix.clone(),color:new T.Color(color)})
  }
  // An evergreen border with individual blade clusters, lavender and white flowers.
  function bed(x,z,length,angle){
    put(stone,x,3,z,length,13,72,0x806950,angle);
    put(stone,x,10,z,length-5,2,67,0x504033,angle);
    for(let i=0;i<length/13;i++){
      const u=(rand()-.5)*(length-26),v=(rand()-.5)*47;
      const a=x+Math.cos(angle)*u+Math.sin(angle)*v,b=z-Math.sin(angle)*u+Math.cos(angle)*v;
      const h=13+rand()*22;
      for(let j=0;j<7;j++){
        const yaw=j*2.4,r=7+rand()*5;
        put(foliage,a+r*Math.cos(yaw),13+h*.32,b-r*Math.sin(yaw),4,h*.58,4,[0x63833c,0x849b4e,0x43643c,0x91aa67][j%4],yaw,-.25-rand()*.7)
      }
      const tint=i%3?0x9c83d6:0xfff3d9;
      for(let j=0;j<4;j++)put(foliage,a+rand()*12-6,13+h*.8+rand()*7,b+rand()*12-6,2.4,i%3?6:3,2.4,tint,j*2,.24)
    }
  }
  bed(453,-384,266,0);bed(1160,-384,282,0);
  bed(762,925,136,0);bed(1458,588,360,Math.PI/2);
  // Multi-stemmed ornamental trees, set back from the terrace and paths.
  function tree(x,z,scale){
    const y=scale*100;
    put(wood,x,y*.48,z,4*scale,y+12,4*scale,0x69513f);
    for(let j=0;j<6;j++){
      const a=j*2.4,r=scale*(24+rand()*32);
      put(wood,x+r*.45*Math.cos(a),y*.94,z-r*.45*Math.sin(a),2.3*scale,y*.85,2.3*scale,0x725743,a,-.55);
      for(let k=0;k<6;k++){
        const u=r*Math.cos(a)+(rand()-.5)*40*scale,v=-r*Math.sin(a)+(rand()-.5)*40*scale;
        put(foliage,x+u,y*(1.55+rand()*.45)-r*.48,z+v,36*scale,32*scale,35*scale,[0x658442,0x85a854,0x54783b,0x789949][k%4],a)
      }
    }
  }
  tree(265,-662,1.14);tree(1210,-751,.89);
  if(site){tree(322,-1620,1.28);bed(1080,-1260,420,Math.PI/2)}
  const canvas=document.createElement('canvas');canvas.width=canvas.height=96;
  const ctx=canvas.getContext('2d'),fade=ctx.createRadialGradient(48,48,0,48,48,48);
  for(const [t,a] of [[0,1],[.32,.56],[.7,.12],[1,0]])fade.addColorStop(t,'rgba(255,255,255,'+a+')');
  ctx.fillStyle=fade;ctx.fillRect(0,0,96,96);
  const texture=new T.CanvasTexture(canvas);
  root.updateWorldMatrix(true,false);
  const scale=root.getWorldScale(new T.Vector3()).x;
  function zone(key,spots){
    const bulbs=[],pools=[];
    for(const [x,z,height] of spots){
      const wall=height>100;
      if(!wall)put(metal,x,height/2-3,z,7,height+4,7,0x333e40);
      put(metal,x,height+6,z,11,3,11,0x303a3c);
      put(metal,x,height-6,z,11,3,11,0x303a3c);
      put(bulbs,x,height,z,9,10,9,0xffffff);
      const size=wall?330:190;
      put(pools,x,4.2,z,size,1,size,0xffffff)
    }
    const lens=detailBatch(root,bulbs,new T.BoxGeometry(),new T.MeshStandardMaterial({color:0xb8b5a8}));
    const glow=detailBatch(root,pools,new T.PlaneGeometry().rotateX(-Math.PI/2),new T.MeshBasicMaterial({
      map:texture,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending
    }));
    glow.raycast=()=>{};glow.renderOrder=1;
    let light=null;
    const [x,z,height]=spots[0];
    if(height>100){
      light=new T.PointLight(0xffda99,0,390*scale,1.5);
      light.position.set(x,height-22,z+(z>0?32:-32));root.add(light)
    }
    zones[key]={lens,glow,light}
  }
  zone('entrance',[[851,872,185]]);
  zone('terrace',[[846,-24,205]]);
  zone('path',[[1426,130,54],[1426,352,54],[1426,823,54]]);
  zone('beds',[[321,-334,42],[589,-334,42],[1006,-334,42],[1308,-334,42]]);
  for(const [parent,list,geometry] of [[plants,stone,new T.BoxGeometry()],[plants,wood,new T.CylinderGeometry(.8,1,1,7)],
    [plants,foliage,new T.IcosahedronGeometry(1,0)],[root,metal,new T.BoxGeometry()]]){
    const mesh=detailBatch(parent,list,geometry,new T.MeshStandardMaterial({roughness:.88}));
    mesh.castShadow=mesh.receiveShadow=true
  }
  return {zones,scale}
}

// Garden around the ground-floor cutaway, in floor-plan centimetres. It reuses the approved
// site model but leaves out the closed house, and ends a few metres behind the terrace.
function gardenAround(api,outline,house){
  if(!api.makeSite||!api.landscape||!outline)return null;
  const EDGE=-900,site=api.makeSite(T,outline),group=site.scene.children.find(o=>o.isGroup);
  const local=site.shrubs.parent,garden=new T.Group(),plants=new T.Group();
  site.scene.updateMatrixWorld(true);
  const toPlan=local.matrixWorld.clone().invert().multiply(group.matrixWorld);
  let pts=outline.map(([x,z])=>new T.Vector3(x,0,z).applyMatrix4(toPlan));
  pts=pts.flatMap((a,i)=>{
    const b=pts[(i+1)%pts.length],out=a.z>=EDGE?[a]:[];
    if((a.z<EDGE)!==(b.z<EDGE))out.push(a.clone().lerp(b,(EDGE-a.z)/(b.z-a.z)));
    return out
  });
  const lawn=new T.Mesh(new T.ExtrudeGeometry(new T.Shape(pts.map(v=>new T.Vector2(v.x,-v.z))),{depth:45,bevelEnabled:false}),
    [new T.MeshStandardMaterial({color:0x7f9f62,roughness:1}),new T.MeshStandardMaterial({color:0x6e5a45,roughness:1})]);
  lawn.rotation.x=-Math.PI/2;lawn.position.y=-53;garden.add(lawn);
  // Driveway and paths are the only flat pieces of the site model.
  const flat=[...group.children.filter(o=>o.geometry?.type==='ShapeGeometry'),
    ...local.children.filter(o=>o.geometry?.type==='BoxGeometry'&&!o.isInstancedMesh&&o.geometry.parameters.height<=4&&o.position.y<=2)];
  for(const o of flat){if(o.parent===group)o.applyMatrix4(toPlan);garden.add(o)}
  const trees=[],matrix=new T.Matrix4(),color=new T.Color();
  site.leaves.updateMatrix();
  for(const mesh of [...site.leaves.children]){
    const trunk=mesh.geometry.type==='CylinderGeometry';
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,matrix);matrix.premultiply(toPlan);mesh.setMatrixAt(i,matrix);
      if(trunk)trees.push({x:matrix.elements[12],z:matrix.elements[14],top:0,reach:0,items:[]})
    }
    garden.add(mesh)
  }
  api.landscape(T,garden,plants,false);garden.add(plants);
  garden.traverse(mesh=>{
    if(!mesh.isInstancedMesh)return;
    let n=0;
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,matrix);if(matrix.elements[14]<EDGE+40)continue;
      mesh.getColorAt(i,color);mesh.setMatrixAt(n,matrix);mesh.setColorAt(n++,color)
    }
    mesh.count=n
  });
  // Remember which instances form a tree, so trees in front of the rooms can step aside.
  const size=new T.Vector3();
  for(const mesh of garden.children.filter(o=>o.isInstancedMesh&&o.material.flatShading))for(let i=0;i<mesh.count;i++){
    mesh.getMatrixAt(i,matrix);size.setFromMatrixScale(matrix);
    const [x,y,z]=matrix.elements.slice(12,15),tree=trees.reduce((a,b)=>Math.hypot(a.x-x,a.z-z)<Math.hypot(b.x-x,b.z-z)?a:b);
    tree.items.push({mesh,i,matrix:matrix.clone()});tree.top=Math.max(tree.top,y+size.y);
    if(y>100)tree.reach=Math.max(tree.reach,Math.hypot(tree.x-x,tree.z-z)+size.x)
  }
  const none=new T.Matrix4().makeScale(0,0,0);
  garden.userData.clearView=(angle,pitch)=>{
    let changed=false;
    for(const tree of trees){
      const length=tree.top/Math.tan(Math.max(.2,pitch)),r=tree.reach*.8;let hide=false;
      for(let k=0;k<=12&&!hide;k++){
        const x=tree.x-Math.sin(angle)*length*k/12,z=tree.z-Math.cos(angle)*length*k/12;
        hide=x>house.min.x-r&&x<house.max.x+r&&z>house.min.z-r&&z<house.max.z+r
      }
      if(hide===!!tree.hidden)continue;tree.hidden=hide;changed=true;
      for(const {mesh,i,matrix} of tree.items){mesh.setMatrixAt(i,hide?none:matrix);mesh.instanceMatrix.needsUpdate=true}
    }
    return changed
  };
  garden.userData.outdoor=gardenDetails(garden,plants,false);
  // Release the unused closed house.
  site.scene.traverse(o=>{if(o.isInstancedMesh)o.dispose();o.geometry?.dispose();o.material?.dispose()});
  return garden
}
// Stable names for floors and rooms. Edits refer to them, so they survive a new model import.
function withKeys(floors){
  const unique=list=>{const seen=new Map();return list.map(name=>{const n=(seen.get(name)||0)+1;seen.set(name,n);return n>1?name+'#'+n:name})};
  const names=unique(floors.map(f=>f.name));
  return floors.map((f,i)=>{
    const labels=unique(f.rooms.map(r=>r.label));
    return {...f,key:names[i],rooms:f.rooms.map((r,j)=>({...r,key:names[i]+'|'+labels[j],hide:new Set(),base:{area:r.area,extra:r.extra}}))}
  })
}
// Shared resources are released once per removed tree.
function disposeTree(root,seen=new Set()){
  const release=resource=>{
    if(!resource||seen.has(resource))return;
    seen.add(resource);resource.dispose()
  };
  root?.traverse(o=>{
    release(o.shadow);if(o.isInstancedMesh)release(o);release(o.geometry);
    for(const material of Array.isArray(o.material)?o.material:[o.material]){
      release(material?.map);release(material)
    }
  })
}
class House extends HTMLElement {
  constructor(){super();this.attachShadow({mode:'open'});this.floor=0}
  t(text){return translate(this.h,text)}
  set panel(p){
    if(this.loading)return;
    this.loading=loadModules(p.config.modules||{}).then(api=>{
      this.api=api;this.plan=withKeys(p.config.floors);this.start()
    }).catch(error=>{this.shadowRoot.textContent=this.t('Modell konnte nicht geladen werden.');console.error(error)})
  }
  set hass(h){
    const first=!this.h;
    // Other HA properties can change while the old state dictionary is still cached.
    if(this.recovered&&h.states===this.recovered.old&&h.connected!==false&&h.connection?.connected!==false)
      h={...h,states:this.recovered.states};
    else this.recovered=null;
    this.h=h;if(!this.ready)return;
    const changed=this.$('main').lang!==language(h);
    if(changed){
      this.localize();this.updateHeatmap(true);
      this.last=this.signature=this.overviewKey=this.usageKey=this.thermalKey=null;
      if(this.draft)this.editor.render()
    }
    const transition=this.connectionStatus();
    this.openStartView();
    if(first){this.update();this.sunlight();this.loadEdits();return}
    if(transition||changed){this.update();this.sunlight();return}
    // Large installations report changes many times a second.
    this.pending??=setTimeout(()=>this.update(),150)
  }
  connectionStatus(){
    const h=this.h,notice=this.$('#connection'),previous=this.connectionState;
    const disconnected=h.connected===false||h.connection?.connected===false;
    if(disconnected){
      this.staleStates=h.states;
      this.connectionState='offline';
      this.refreshRequest=null;
      clearTimeout(this.refreshTimer);this.refreshTimer=null;this.refreshRetries=0
    }else if(this.staleStates&&this.staleStates===h.states){
      // A transport reconnect can arrive before HA replaces its state cache.
      this.connectionState='waiting';
      if(h.callWS&&!this.refreshRequest&&!this.refreshTimer){
        const token=this.refreshRequest={};
        h.callWS({type:'get_states'}).then(states=>{
          if(this.refreshRequest!==token||!this.ready)return;
          if(!Array.isArray(states)||states.some(s=>typeof s?.entity_id!=='string'))throw new Error('Invalid states response');
          this.refreshRequest=null;
          this.recovered={old:this.staleStates,states:Object.fromEntries(states.map(s=>[s.entity_id,s]))};
          this.hass=this.h
        }).catch(()=>{
          if(this.refreshRequest!==token)return;
          this.refreshRequest=null;
          if(!this.ready||!this.isConnected||this.connectionState!=='waiting')return;
          const delay=Math.min(30000,1000*2**(this.refreshRetries||0));
          this.refreshRetries=(this.refreshRetries||0)+1;
          this.refreshTimer=setTimeout(()=>{
            this.refreshTimer=null;
            if(!this.ready||!this.isConnected||!this.h||this.connectionState!=='waiting')return;
            if(this.connectionStatus()){this.update();this.sunlight()}
          },delay)
        })
      }
    }else{
      this.connectionState='live';
      this.staleStates=this.refreshRequest=null;
      clearTimeout(this.refreshTimer);this.refreshTimer=null;this.refreshRetries=0
    }
    if(previous===this.connectionState)return false;
    notice.hidden=this.connectionState==='live';
    notice.textContent=disconnected?this.t('Verbindung unterbrochen · Letzter bekannter Stand'):
      notice.hidden?'':this.t('Verbindung wieder da · Daten werden aktualisiert');
    if(notice.hidden&&previous){
      this.areaIndex=this.last=this.signature=this.overviewKey=this.usageKey=null;
      this.energyNext=this.energyRetries=0;this.energyRequest=null;
      if(!this.edits)this.loadEdits()
    }
    return true
  }
  update(){
    clearTimeout(this.pending);this.pending=null;
    if(!this.ready||!this.h)return;
    this.devices();this.activity();this.overview();if(this.connectionState==='live')this.loadEnergy()
  }
  // Devices and meters of the Home Assistant energy dashboard with today's use. Optional: without the
  // dashboard only the current draw is shown.
  async loadEnergy(){
    const h=this.h,now=Date.now();
    if(!h?.callWS||this.energyRequest||now<(this.energyNext||0))return;
    const token=this.energyRequest={};
    try{
      const prefs=await h.callWS({type:'energy/get_prefs'}),sources=prefs.energy_sources||[],devices=prefs.device_consumption||[];
      // The grid used to be stored as a list of flows.
      const meters=sources.filter(s=>['grid','gas','water'].includes(s.type)).flatMap(s=>s.flow_from?s.flow_from.map(f=>({type:s.type,id:f.stat_energy_from,rate:f.stat_rate})):[{type:s.type,id:s.stat_energy_from,rate:s.stat_rate}]).filter(m=>m.id);
      const today={},ids=[...new Set([...devices.map(d=>d.stat_consumption),...meters.map(m=>m.id)])];
      if(ids.length){
        const start=new Date();start.setHours(0,0,0,0);
        const stats=await h.callWS({type:'recorder/statistics_during_period',start_time:start.toISOString(),statistic_ids:ids,period:'5minute',types:['change'],units:{energy:'kWh',volume:'m³'}});
        for(const [id,rows] of Object.entries(stats))if(rows.length)today[id]=Math.max(0,rows.reduce((sum,row)=>sum+(row.change||0),0))
      }
      if(this.energyRequest!==token)return;
      this.energy={devices,meters,today,sources:new Set(sources.filter(s=>['solar','battery'].includes(s.type)).map(s=>s.stat_rate).filter(Boolean))};
      this.energyRetries=0;this.energyNext=Date.now()+300000
    }catch(error){
      if(this.energyRequest!==token)return;
      // "not_found": the dashboard has never been set up.
      if(error?.code==='not_found'){
        this.energyRetries=0;this.energyNext=Date.now()+300000
      }else{
        console.warn('HArmony 3D: energy data not available',error);
        this.energyNext=Date.now()+Math.min(300000,10000*2**(this.energyRetries||0));
        this.energyRetries=(this.energyRetries||0)+1
      }
      return
    }finally{
      if(this.energyRequest===token)this.energyRequest=null
    }
    if(this.ready){this.devices();this.overview()}
  }
  // Power sensors of a room with their current draw and, if known, today's use.
  consumers(r){
    const states=this.entitiesOf(r),here=new Set(states.map(s=>s.entity_id)),energy=this.energy,list=new Map();
    for(const s of states){
      const w=watts(s);
      if(w!==null&&!energy?.sources.has(s.entity_id))list.set(s.entity_id,{id:s.entity_id,name:s.attributes.friendly_name||s.entity_id,w,device:this.h.entities?.[s.entity_id]?.device_id})
    }
    for(const d of energy?.devices||[]){
      const id=[d.stat_rate,d.stat_consumption].find(id=>here.has(id));if(!id)continue;
      const entry=list.get(id)||{id,name:this.h.states[id].attributes.friendly_name||id,w:null};
      list.set(id,Object.assign(entry,{name:d.name||entry.name,kwh:energy.today[d.stat_consumption],stat:d.stat_consumption,parent:d.included_in_stat}))
    }
    return [...list.values()]
  }
  // Totals without counting anything twice: sub-meters behind another listed meter, and the phases
  // of a device that also reports their sum.
  total(list){
    const stats=new Set(list.map(e=>e.stat).filter(Boolean)),top=list.filter(e=>!e.parent||!stats.has(e.parent)),devices=new Map();let w=0,kwh=null;
    for(const e of top){
      if(e.kwh!=null)kwh=(kwh||0)+e.kwh;
      if(e.w!=null){const key=e.device||e.id;devices.set(key,[...(devices.get(key)||[]),e.w])}
    }
    for(const values of devices.values()){
      const sum=values.reduce((a,b)=>a+b,0),max=Math.max(...values);
      w+=values.length>2&&Math.abs(sum-2*max)<=2+max*.03?max:sum
    }
    return {w,kwh,measured:devices.size>0}
  }
  // Consumption of the open room, or of the whole house on the site view.
  usage(){
    const box=this.$('#power'),h=this.h;if(!box)return;
    let entries=[],title='';
    if(h&&this.site){
      const {list,sum}=this.house(),e=this.energy,name={grid:this.t('Netzbezug'),gas:'Gas',water:this.t('Wasser')};
      if(list.length)entries.push({id:null,name:this.t('Strom, einzeln gemessen'),text:this.usageText(sum)});
      for(const m of e?.meters||[]){
        const v=e.today[m.id],s=h.states[m.id];if(v==null)continue;
        const power=/Wh$/.test(s?.attributes.unit_of_measurement||'')||m.type==='grid';
        entries.push({id:s?m.id:null,name:name[m.type],text:this.t('heute')+'\u00a0'+(power?showEnergy(this.h,v):m.type==='water'?digits(this.h,v*1000,0)+'\u00a0l':digits(this.h,v,2)+'\u00a0m³')})
      }
      title=this.t('Verbrauch im Haus')
    }else if(h&&this.rooms){
      const list=this.consumers(this.rooms[this.index]).sort((a,b)=>(b.w||0)-(a.w||0)||(b.kwh||0)-(a.kwh||0)||a.name.localeCompare(b.name,this.t('de-DE')));
      entries=list.map(e=>({id:e.id,name:e.name,text:this.usageText(e)}));
      if(list.length)title=this.t('Verbrauch ')+this.usageText(this.total(list))
    }
    box.hidden=!entries.length;if(box.hidden){this.usageKey=null;return}
    box.querySelector('summary').textContent=title;
    // Rows keep their order while the card is open, so nothing jumps away under a finger.
    const key=JSON.stringify([!!this.site,this.floor,this.index,entries.map(e=>e.id+e.name).sort()]);
    if(key!==this.usageKey){
      if(!this.usageKey||JSON.parse(this.usageKey).slice(0,3).join()!==[!!this.site,this.floor,this.index].join())box.open=!!this.site;
      this.usageKey=key;this.usageRows=new Map();box.querySelectorAll('.row').forEach(e=>e.remove());
      for(const e of entries){const row=this.row(e.id||'',e.name,'',false,!!e.id);this.usageRows.set(e.id+e.name,row);box.append(row)}
    }
    for(const e of entries)this.usageRows.get(e.id+e.name).update(e.text,false)
  }
  usageText({w,kwh,measured=true}){return [w!=null&&measured?showPower(this.h,w):'',kwh!=null?this.t('heute')+'\u00a0'+showEnergy(this.h,kwh):''].filter(Boolean).join(' · ')||'–'}
  // Everything measured in the house, each sensor once, with the room it belongs to.
  house(){
    const seen=new Set(),list=[],rooms=[];
    const add=(r,place)=>{
      const own=this.consumers(r).filter(e=>!seen.has(e.id)&&seen.add(e.id));
      list.push(...own);if(place&&own.length)rooms.push({...place,w:this.total(own).w})
    };
    this.plan.forEach((f,i)=>f.rooms.forEach((r,j)=>add(r,{i,j,room:r.label})));
    if(this.plan[0].outside)add({area:'',extra:this.plan[0].outside});
    return {list,rooms:rooms.sort((a,b)=>b.w-a.w),sum:this.total(list)}
  }
  // Assignments and furniture made in the editor. Without them the imported model is shown unchanged.
  async loadEdits(){
    if(!this.h?.callWS)return;
    clearTimeout(this.editsTimer);this.editsTimer=null;
    const token=this.editsRequest={};
    let data;
    try{
      data=await this.h.callWS({type:'harmony_3d/edits/get'});
      if(!data||typeof data!=='object'||!data.rooms||typeof data.rooms!=='object'||!Array.isArray(data.items))
        throw new Error('Invalid edits response')
    }catch(error){
      if(this.editsRequest!==token)return;
      this.editsRequest=null;
      console.warn('HArmony 3D: edits not available',error);
      const permanent=['unknown_command','unauthorized','invalid_storage','invalid_format'].includes(error?.code);
      if(!permanent&&!this.edits&&this.ready&&this.isConnected){
        const delay=Math.min(30000,1000*2**(this.editsRetries||0));
        this.editsRetries=(this.editsRetries||0)+1;
        this.editsTimer=setTimeout(()=>{
          this.editsTimer=null;
          if(this.ready&&this.isConnected&&!this.edits&&this.connectionState!=='offline')this.loadEdits()
        },delay)
      }
      return
    }
    if(this.editsRequest!==token)return;
    this.editsRequest=null;this.editsRetries=0;
    this.edits=data;
    if(this.ready&&!this.draft)this.applyEdits()
  }
  assignRooms(){
    const {rooms}=this.draft||this.edits||{rooms:{}};
    for(const f of this.plan)for(const r of f.rooms){
      const e=rooms[r.key]||{};
      r.entryView=e.entryView;r.entryFrame=e.entryFrame;
      r.wallNames=e.wallNames;r.wallColor=e.wallColor;r.accents=e.accents;r.flooring=e.flooring;
      r.skylight=e.skylight;r.treeLight=e.treeLight;r.ceilingLight=e.ceilingLight;
      r.area=e.area??r.base.area;r.extra=e.extra??r.base.extra;r.hide=new Set(e.hide)
    }
  }
  applyEdits(){
    this.assignRooms();
    this.last=this.signature=this.overviewKey=this.usageKey=null;
    if(!this.site)this.parts?.forEach((part,j)=>part.lamp??=this.roomLamp(this.rooms[j],part.pts));
    this.applyFlooring();this.furnish();this.update()
  }
  applyFlooring(){
    if(this.site||!this.parts)return;
    this.parts.forEach((part,j)=>{
      const {base,originalFloor}=part,kind=this.rooms[j].flooring;
      if(!base.visible||part.flooring===kind)return;
      part.flooring=kind;
      if(kind&&!this.floorMaps.has(kind))this.floorMaps.set(kind,floorFinish(kind));
      const mat=base.material;
      mat.map=kind?this.floorMaps.get(kind):originalFloor.map;
      mat.bumpMap=mat.map;mat.bumpScale=kind?(kind==='tile'?.24:.12):originalFloor.bumpScale;
      mat.roughness=kind?{tile:.42,stone:.88,ash:.68,oak:.62}[kind]:originalFloor.roughness;
      base.position.y=kind?-21:originalFloor.y;
      mat.needsUpdate=true
    });
    this.tintFloors()
  }
  // The piece of the imported model an entry refers to, and the entry it would have without any change.
  fixedOf(item){
    return item.type==='model'&&item.floor===this.plan[this.floor].key&&this.fixed?.find(f=>Math.abs(f.x-item.from[0])<3&&Math.abs(f.z-item.from[1])<3)||undefined
  }
  original({x,z,w,d}){return {floor:this.plan[this.floor].key,type:'model',x,z,turn:0,w,d,from:[x,z]}}
  // The model batches many pieces into a single mesh. Move only the styled
  // instances into separate batches and keep their original matrices for reset.
  stylePiece(piece,surfaces){
    const key=surfaces?JSON.stringify(surfaces):'';
    if((piece.styleKey||'')===key)return;
    for(const mesh of piece.styled||[]){
      mesh.removeFromParent();mesh.dispose();
      if(mesh.userData.ownMap)mesh.material.map?.dispose();
      mesh.material.dispose()
    }
    piece.styleKey=key;piece.styled=[];piece.key='restyle';
    const batches=new Map(),zero=new T.Matrix4().makeScale(0,0,0);
    for(const part of piece.parts){
      if(part.source){
        const {mesh,i}=part.source;
        part.mesh=mesh;part.i=i;delete part.source;
        if(i===null)mesh.visible=true
      }
      const {mesh,i}=part;
      if(!surfaces||part.shade||mesh.material.transparent)continue;
      const style=surfaces[originalTint(T,part)];if(!style)continue;
      const [hex,look]=style,id=mesh.id+':'+look;
      if(!batches.has(id))batches.set(id,{mesh,look,entries:[]});
      batches.get(id).entries.push({part,hex});
      part.source={mesh,i};
      if(i===null)mesh.visible=false;
      else{
        mesh.setMatrixAt(i,zero);mesh.instanceMatrix.needsUpdate=true;
        mesh.boundingBox=mesh.boundingSphere=null
      }
    }
    for(const {mesh,look,entries} of batches.values()){
      const material=look==='original'?mesh.material.clone():surfaceMaterial(T,look);
      material.color.setHex(0xffffff);
      material.vertexColors=!!mesh.geometry.attributes.color;
      const batch=new T.InstancedMesh(mesh.geometry,material,entries.length);
      batch.castShadow=mesh.castShadow;batch.receiveShadow=mesh.receiveShadow;
      batch.userData.ownMap=look!=='original';batch.userData.pieces=entries.map(()=>piece);
      entries.forEach(({part,hex},i)=>{
        part.mesh=batch;part.i=i;batch.setColorAt(i,new T.Color(hex))
      });
      piece.styled.push(batch);mesh.parent.add(batch)
    }
  }
  place(piece,item){
    this.stylePiece(piece,item?.surfaces);
    const {x,z,turn,w,d,gone}=item||piece,key=[x,z,turn||0,w,d,!!gone].join();
    if((piece.key??[piece.x,piece.z,0,piece.w,piece.d,false].join())===key)return;
    piece.key=key;piece.current=item;
    const move=new T.Matrix4().makeTranslation(x,0,z).multiply(new T.Matrix4().makeRotationY(-(turn||0)*RAD))
      .multiply(new T.Matrix4().makeScale(...(gone?[0,0,0]:[w/piece.w,1,d/piece.d]))).multiply(new T.Matrix4().makeTranslation(-piece.x,0,-piece.z)),to=new T.Matrix4();
    for(const {mesh,i,matrix} of piece.parts){
      to.multiplyMatrices(move,matrix);
      if(i===null){mesh.matrixAutoUpdate=false;mesh.matrix.copy(to);mesh.matrixWorldNeedsUpdate=true;continue}
      mesh.setMatrixAt(i,to);mesh.instanceMatrix.needsUpdate=true;mesh.boundingSphere=mesh.boundingBox=null
    }
    for(const {light,position} of piece.lights)light.position.copy(position).applyMatrix4(move)
  }
  // Boxes [x, x, z, z, y, y] of the blocks of a model piece at the position given by its entry.
  boxes(piece,item){
    const c=Math.cos(-item.turn*RAD),s=Math.sin(-item.turn*RAD),kx=item.w/piece.w,kz=item.d/piece.d;
    return piece.parts.filter(p=>p.box.max.y>=3).map(({box})=>{
      const pts=[box.min.x,box.max.x].flatMap(x=>[box.min.z,box.max.z].map(z=>{const u=(x-piece.x)*kx,v=(z-piece.z)*kz;return [item.x+u*c+v*s,item.z-u*s+v*c]})),xs=pts.map(q=>q[0]),zs=pts.map(q=>q[1]);
      return [Math.min(...xs),Math.max(...xs),Math.min(...zs),Math.max(...zs),box.min.y,box.max.y]
    })
  }
  // Height of the worktop, table or cabinet at a point of the current floor, 0 without one.
  support(x,z){
    let top=0;
    const items=((this.draft||this.edits)?.items||[]).filter(i=>i.floor===this.plan[this.floor].key),changed=new Map(items.map(i=>[this.fixedOf(i),i]));
    const at=({x:a,z:b,turn=0})=>{const c=Math.cos(-turn*RAD),s=Math.sin(-turn*RAD),u=x-a,v=z-b;return [u*c-v*s,u*s+v*c]};
    const take=(y,w,d)=>{if(y>top&&y>=30&&y<=135&&w>=20&&d>=20)top=y};
    for(const f of this.fixed||[]){
      const item=changed.get(f)||f;if(item.gone)continue;
      const [u,v]=at(item),px=f.x+u*f.w/item.w,pz=f.z+v*f.d/item.d;
      for(const {box:{min,max}} of f.parts)if(px>=min.x&&px<=max.x&&pz>=min.z&&pz<=max.z)take(max.y,max.x-min.x,max.z-min.z)
    }
    for(const item of items){
      const type=CATALOG[item.type];if(!type?.make||type.on||type.wall)continue;
      const [u,v]=at(item);if(Math.abs(u)>item.w/2||Math.abs(v)>item.d/2)continue;
      for(const [,a,y,b,w,h,d] of type.make(item.w,item.d,item))if(Math.abs(u-a)<=w/2&&Math.abs(v-b)<=d/2)take(y+h,w,d)
    }
    return top
  }
  // Table lamps and small appliances stand on whatever is below them.
  raise(item,x=item.x,z=item.z){const on=CATALOG[item.type]?.on;return on?this.support(x,z)-on:0}
  lift(){
    for(const group of this.furniture?.children||[]){
      const {item}=group.userData;if(CATALOG[item?.type]?.on)group.position.y=.6+(group.userData.raise=this.raise(item))
    }
  }
  // The user's own furniture on the current floor.
  furnish(){
    this.editor?.cancelMove();
    this.finishOpenings();
    const previous=this.glowMaps||new Map(),maps=this.glowMaps=new Map();
    if(this.furniture){
      this.furniture.removeFromParent();
      disposeTree(this.furniture,new Set(previous.values()))
    }
    this.coverItems=null;this.contacts=null;this.furniture=null;this.placed=[];this.appliances=[];this.openings=[];
    if(this.site||!this.scene||!this.rooms){previous.forEach(map=>map.dispose());return;}
    const group=this.furniture=new T.Group(),level=this.plan[this.floor],changed=new Map(),finishes={};
    for(const item of (this.draft||this.edits)?.items||[]){const piece=this.fixedOf(item);if(piece)changed.set(piece,item)}
    for(const piece of this.fixed||[])this.place(piece,changed.get(piece));
    for(const item of (this.draft||this.edits)?.items||[]){
      const piece=item.floor===level.key&&makePiece(T,item,finishes,maps,previous);if(!piece)continue;
      group.add(piece);
      if(piece.userData.opening){
        piece.userData.opening.windowProfile=this.model?.windowProfile;
        const room=this.parts.findIndex(p=>containsPoint(p.pts,item.x,item.z));
        this.openings.push({item,piece,room});
        renderOpening(piece,this.h?.states||{},this.inRoom,!!this.draft,this)
      }
      if(item.status){
        const room=this.parts.findIndex(p=>containsPoint(p.pts,item.x,item.z));
        this.appliances.push({item,piece,room})
      }
      if(piece.userData.hideInOverview)piece.visible=this.inRoom||!!this.draft;
      if(!piece.userData.bulb)continue;
      const {bulb,cord,halo,wash}=piece.userData;
      if(cord)cord.visible=this.inRoom;
      const room=this.rooms[this.parts.findIndex(p=>containsPoint(p.pts,item.x,item.z))];
      this.placed.push({entity:item.entity,bulb,cord,halo,wash,room,lights:[]})
    }
    // Direct light takes priority. Use remaining slots for reflected colour
    // from the floor under low strips and the wall behind active mosaic tiles.
    let budget=LAMPS;
    const eligible=this.placed.filter(p=>p.entity||this.draft&&(p.halo||p.bulb.parent.userData.spill));
    const add=(p,reach,decay,y,z=0)=>{
      const light=new T.PointLight(0xffd29a,0,reach,decay);
      light.position.set(0,y,z);p.bulb.parent.add(light);p.lights.push(light);budget--;
      return light
    };
    for(const p of eligible){
      if(!budget)break;
      if(p.wash)continue;
      const item=p.bulb.parent.userData.item;
      add(p,p.halo?185:420,p.halo?1.05:1.4,item.height??CATALOG[item.type].lamp,item.type==='mosaic'?15:0)
    }
    for(let pass=0;pass<4&&budget;pass++)for(const p of eligible){
      if(!budget)break;
      const item=p.bulb.parent.userData.item;
      if(p.halo&&p.lights.length<Math.min(4,Math.ceil(item.w/85))){
        if(p.wash){
          // Place the diffuse source over the lit floor, away from the plinth.
          const angle=p.bulb.parent.rotation.y;
          const side=p.room&&(p.room.x-item.x)*Math.sin(angle)+(p.room.y-item.z)*Math.cos(angle);
          add(p,130,1.1,-.6,side<0?-36:36)
        }else add(p,185,1.05,item.height)
      }else if(!pass&&p.bulb.parent.userData.spill&&p.bulb.count){
        const center=new T.Vector3(),matrix=new T.Matrix4(),point=new T.Vector3();
        for(let i=0;i<p.bulb.count;i++){
          p.bulb.getMatrixAt(i,matrix);center.add(point.setFromMatrixPosition(matrix))
        }
        center.divideScalar(p.bulb.count);
        const reflected=add(p,285,1.15,center.y,42);
        reflected.position.x=center.x
      }
    }
    for(const {lights,halo,bulb} of eligible)if(halo){
      lights.forEach((light,i)=>light.position.x=bulb.scale.x*((i+.5)/lights.length-.5))
    }
    const contacts=(this.fixed||[]).filter(f=>!f.flat&&f.box.min.y<12&&!f.parts.some(p=>p.shade&&p.rug));
    for(const child of group.children){
      const {item}=child.userData,type=CATALOG[item.type];
      if(!type.wall&&!type.on&&item.type!=='strip'&&item.type!=='rug'&&item.type!=='pendant')contacts.push(item)
    }
    if(contacts.length)group.add(this.contacts=contactShadows(contacts));
    this.model?.inside?.userData.syncDoors?.(this.openings);
    previous.forEach((map,key)=>{if(!maps.has(key))map.dispose()});
    this.cutWalls?.(this.openings);
    for(const p of this.placed){
      const piece=p.bulb.parent;
      if(piece.userData.item.type!=='mosaic')continue;
      mountMosaic(piece,this.parts);
      const {x,z}=piece.position;
      p.room=this.rooms[this.parts.findIndex(part=>containsPoint(part.pts,x,z))]
    }
    this.lift();this.scene.add(group);this.showFixtures();this.rebuildMarkers()
  }
  roomLamp(r,pts){
    if(!(r.area||r.extra?.length)||r.live)return null;
    const xs=pts.map(p=>p[0]),zs=pts.map(p=>p[1]),reach=Math.hypot(Math.max(...xs)-Math.min(...xs),Math.max(...zs)-Math.min(...zs));
    const lamp=new T.PointLight(0xffd29a,0,Math.max(260,reach*.9),1.4);lamp.position.set(r.x,175,r.y);this.scene.add(lamp);return lamp
  }
  set narrow(v){this.classList.toggle('narrow',!!v)}
  // Home Assistant keeps custom panels clear of the safe areas with padding. The space at the top stays,
  // the model extends to the other edges and the style sheet keeps only the controls clear of them.
  inset(){
    const q=this.parentElement?.localName==='ha-panel-custom'?this.parentElement.style:{};
    for(const side of ['Top','Right','Bottom','Left'])this.style.setProperty('--pad-'+side.toLowerCase(),q['padding'+side]||'0px')
  }
  // Same limits as the container queries: upright phone, phone on its side, everything else.
  layout(){
    const f=this.$('figure'),w=f.clientWidth,h=f.clientHeight;
    return h<500&&w>=560?'flat':w<760?h>w?'tall':'phone':'wide'
  }
  resized(){
    if(!this.renderer||!this.$('figure').clientWidth)return;
    this.inset();const now=this.layout();
    // Turning the phone needs another viewing direction, not only another size.
    if(this.seen&&this.seen!==now){cancelAnimationFrame(this.flight);this.zoom=1;this.pan=[0,0];if(!this.eye&&!this.site){this.angle=this.facing();if(!this.frame)this.pitch=.98}}
    this.seen=now;this.openStartView();this.redraw()
  }
  connectedCallback(){this.start()}
  setKiosk(enabled){
    const main=this.$('main');
    if(enabled===main.classList.contains('kiosk'))return;
    if(enabled){
      main.setAttribute('popover','manual');
      main.showPopover();
      main.classList.add('kiosk');
      this.$('#exitKiosk').focus({preventScroll:true})
    }else{
      main.removeAttribute('popover');
      main.classList.remove('kiosk');
      this.$('#bookmark').focus({preventScroll:true})
    }
  }
  disconnectedCallback(){
    window.removeEventListener('keydown',this.kioskKey);
    this.stopTest?.();this.tour?.close();
    clearTimeout(this.refreshTimer);clearTimeout(this.editsTimer);
    this.refreshTimer=this.editsTimer=null;this.refreshRetries=this.editsRetries=this.energyRetries=this.energyNext=0;
    this.recovered=this.refreshRequest=this.editsRequest=this.energyRequest=this.connectionState=this.staleStates=null;
    cancelAnimationFrame(this.slide);clearTimeout(this.pending);this.pending=null;
    this.observer?.disconnect();clearInterval(this.timer);this.clearScene();this.renderer?.dispose();this.ready=false;this.draft=this.editor=null;this.$?.('main')?.classList.remove('editing')
  }
  clearScene(){
    this.treeModel=null;this.fixtures=[];this.markers=[];this.$?.('#markers')?.replaceChildren();this.closeDevice();
    clearTimeout(this.settle);this.motion=null;this.classList.remove('gliding');this.shadowPending=false;
    cancelAnimationFrame(this.viewFrame);this.viewFrame=null;
    this.finishOpenings();
    this.reflection?.target.dispose();this.reflection?.material.dispose();this.reflection=null;
    this.editor?.cancelMove();
    const maps=new Set([...(this.floorMaps?.values()||[]),...(this.glowMaps?.values()||[])]);
    maps.forEach(map=>map.dispose());
    this.floorMaps=this.glowMaps=null;cancelAnimationFrame(this.flight);
    this.panes=[];this.coverPanes=null;this.windowKey=null;
    disposeTree(this.scene,maps);
    this.furniture=null
  }
  start(){
    if(!this.isConnected||!this.plan||this.ready)return;
    const root=this.shadowRoot,$=q=>root.querySelector(q);this.inset();this.seen=null;this.startOpened=false;
    root.innerHTML=`<style>
    :host{--ink:#1b2b2f;--soft:#5a6d6e;--card:#fffffff2;--line:#1b2b2f1a;--fill:#1b2b2f0d;--accent:#12695a;--on:#a86a00;--shade:0 1px 2px #1b2b2f14,0 6px 20px #1b2b2f1a;
      --pad-top:0px;--pad-right:0px;--pad-bottom:0px;--pad-left:0px;display:block;position:relative;container-type:size;height:calc(100vh - var(--pad-top));height:calc(100dvh - var(--pad-top));margin:0 calc(-1*var(--pad-right)) calc(-1*var(--pad-bottom)) calc(-1*var(--pad-left));overflow:hidden;overflow:clip;color:var(--ink);background:#f4f4ef;font:15px/1.4 var(--ha-font-family-body,Roboto,system-ui,sans-serif)}
    :host(.night){--ink:#eef3f2;--soft:#a9b8bd;--card:#222d3df2;--line:#ffffff1f;--fill:#ffffff14;--accent:#1f8a76;--on:#ffc766;--shade:0 1px 2px #0004,0 6px 20px #0005;background:#161d2b}
    *{box-sizing:border-box}[hidden]{display:none!important}
    button,select{font:inherit;color:inherit;cursor:pointer;border:0;background:var(--card)}
    :focus-visible{outline:3px solid var(--accent);outline-offset:2px}
    figure:focus-visible{outline-offset:-5px}
    #webglError{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:min(380px,85%);background:var(--card);padding:16px;border-radius:16px}
    #markers{position:absolute;inset:0;pointer-events:none;overflow:hidden}
    .devicePin{position:absolute;top:0;left:0;display:grid;place-items:center;width:44px;height:44px;padding:0;pointer-events:auto;background:none;border-radius:50%}
    .devicePin::before{content:'';position:absolute;inset:5px;border-radius:50%;background:var(--card);box-shadow:var(--shade),inset 0 0 0 1px var(--line)}
    .devicePin svg{position:relative;width:17px;height:17px}
    .devicePin.on::before{background:#acf1dd;color:#103c34}
    .devicePin.on svg{color:#104c40}
    .devicePin.on::after,.devicePin.unavailable::after{content:'';position:absolute;right:4px;bottom:5px;border-radius:50%;width:9px;height:9px;background:var(--accent);border:2px solid var(--card)}
    .devicePin.unlinked::after{content:'+';position:absolute;right:1px;bottom:2px;display:grid;place-items:center;border-radius:50%;width:15px;height:15px;background:var(--accent);color:#fff;border:2px solid var(--card);font:700 13px/1 sans-serif}
    .devicePin.unavailable::after{background:var(--soft)}
    .devicePin span{display:none;pointer-events:none;position:absolute;bottom:100%;left:50%;transform:translateX(calc(-50% + var(--tip-x)));width:max-content;max-width:min(228px,80vw);padding:7px 12px;border-radius:14px;background:var(--card);color:var(--ink);box-shadow:var(--shade);overflow-wrap:anywhere;font-size:13px;font-weight:600}
    .devicePin.below span{top:100%;bottom:auto}
    .devicePin:is(:hover,:focus-visible){z-index:1}
    .devicePin:is(:hover,:focus-visible) span{display:block}
    aside.deviceOpen>:not(#deviceDetail,#close),aside:not(.deviceOpen) #deviceDetail{display:none!important}
    #deviceDetail{overflow-wrap:anywhere}
    #deviceDetail h3{margin:2px 0 4px;font-size:20px}
    #deviceDetail button{min-height:44px;border-radius:14px;padding:0 12px;background:var(--fill);font:inherit}
    #deviceDetail #backRoom{background:none;color:var(--accent);padding:0 10px;margin:-4px 0 10px -10px;max-width:calc(100% - 38px)}
    #deviceRoom{color:var(--soft);font-size:13px}
    :host(.night) #deviceDetail #backRoom{color:#86e6cf}
    #deviceDetail #deviceToggle{background:var(--accent);color:white;width:100%;font-weight:600}
    #deviceStatus{display:block;margin-bottom:12px;color:var(--soft)}
    #deviceDim{display:block;margin-top:12px}
    #brightness{width:100%;height:44px;accent-color:var(--accent)}
    #deviceDetail button:disabled{opacity:.55}
    #deviceError{color:var(--ink);font-size:14px}
    #firstLink{margin:12px 0;padding:12px;background:var(--fill);border-radius:12px;line-height:1.5}
    #firstLink strong{display:block;margin-bottom:4px}
    main,article,figure{position:absolute;inset:0;margin:0}
    article{transition:background .6s}figure{touch-action:none;cursor:grab;overflow:hidden}figure:active{cursor:grabbing}
    canvas{display:block;width:100%;height:100%}
    header{position:absolute;z-index:2;top:22px;left:26px;pointer-events:none}
    header button{pointer-events:auto}
    header div{display:flex;align-items:center;gap:12px}
    h1{font-size:28px;line-height:1.15;letter-spacing:-.6px;font-weight:700;margin:0}h2{font-size:21px;line-height:1.2;margin:0}
    small{color:var(--soft);font-size:13px}
    svg{width:18px;height:18px;fill:currentColor;flex:none}
    #weather{display:flex;align-items:center;gap:6px;font-weight:600;font-size:16px}#weather svg{width:22px;height:22px}
    #menu{display:none;width:40px;height:40px;border-radius:50%;place-items:center;box-shadow:var(--shade)}:host(.narrow) #menu{display:grid}
    figure button,.landmark{position:absolute;transform:translate(-50%,-50%);white-space:nowrap;display:flex;align-items:center;gap:5px;min-height:30px;padding:0 12px;border-radius:15px;background:var(--card);box-shadow:var(--shade);font-size:13px;font-weight:600;transition:background .2s,color .2s}
    figure .cycle{color:var(--accent);font-size:12px;font-weight:650}figure .active .cycle{color:inherit}
    .landmark{pointer-events:none;font-weight:500}figure button svg{width:14px;height:14px}
    figure button.active{background:var(--accent);color:#fff}figure button.active svg{fill:#fff!important}
    nav{position:absolute;z-index:3;bottom:20px;left:0;right:0;width:fit-content;margin:0 auto;display:flex;gap:2px;max-width:calc(100% - 24px);overflow-x:auto;scrollbar-width:none;padding:5px;border-radius:26px;background:var(--card);box-shadow:var(--shade)}
    nav button{flex:none;height:42px;padding:0 17px;border-radius:21px;background:none;font-weight:500}nav button:hover{background:var(--fill)}
    nav button.active{background:var(--accent);color:#fff}
    nav button.lit::after{content:'';display:inline-block;width:7px;height:7px;border-radius:50%;background:#f0b43c;margin-left:7px;vertical-align:1px}
    #tools{position:absolute;z-index:2;left:22px;bottom:20px;display:flex;flex-direction:column;gap:8px}
    #tools button,#close{width:42px;height:42px;border-radius:50%;display:grid;place-items:center;box-shadow:var(--shade)}
    #tools button[aria-expanded=true]{background:var(--accent);color:#fff}
    #heatmap[aria-pressed=true]{background:var(--accent);color:white}
    #scale{position:absolute;z-index:2;right:22px;top:22px;display:flex;align-items:center;gap:8px;padding:10px 14px;border-radius:20px;background:var(--card);box-shadow:var(--shade);font-size:13px;font-weight:600;pointer-events:none}
    #scale i{width:96px;height:9px;border-radius:6px;background:linear-gradient(to right,${thermalColors.map(c=>'#'+c.toString(16)).join(',')})}
    .thermal #cards,.open #scale,.thermal figure button :is(svg,.cycle){display:none}
    .thermal figure button{gap:4px;padding:4px 9px;flex-direction:column;line-height:1.05;border-bottom:3px solid var(--temperature,var(--line))}
    .thermal figure button .reading{font-size:12px;font-variant-numeric:tabular-nums}
    @container (max-width:559.98px) or ((max-width:759.98px) and (min-height:500px)){
      #scale{top:calc(var(--top) + 70px);left:50%;right:auto;transform:translateX(-50%);white-space:nowrap}
    }
    @container (max-height:499.98px) and (min-width:560px){#scale{right:12px;top:8px}#scale i{width:68px}}
    #north span{position:absolute;width:0;height:32px}#north{position:relative;font-size:12px;font-weight:700}#north i{position:absolute;top:-6px;left:-4px;font:normal 9px/1 sans-serif;color:#c4583a}
    #sky{position:absolute;z-index:4;left:76px;bottom:20px;width:290px;padding:14px 16px;border-radius:18px;background:var(--card);box-shadow:var(--shade)}
    #sky input{width:100%;accent-color:var(--accent);margin:12px 0}#sky output{font-weight:600}
    #sky div{display:flex;gap:6px}#sky button{flex:1;min-height:38px;border-radius:19px;background:var(--fill)}#sky button.active{background:var(--accent);color:#fff}
    #angles{position:absolute;z-index:2;left:0;right:0;width:fit-content;margin:0 auto;bottom:86px;display:flex;gap:6px;max-width:calc(100% - 24px);overflow-x:auto;scrollbar-width:none;padding:4px}
    #angles .cameras{position:relative;display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding:4px;margin:-4px 0}
    #angles button{max-width: min(58vw, 280px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:none;height:36px;padding:0 14px;border-radius:18px;box-shadow:var(--shade);font-size:14px}#angles button.active{background:var(--accent);color:#fff}
    :is(.inside,.planted) header{margin:-10px 0 0 -14px;padding:10px 16px;border-radius:18px;background:var(--card);box-shadow:var(--shade)}
    #cards{position:absolute;z-index:2;top:22px;right:22px;width:236px;display:flex;flex-direction:column;gap:8px;transition:opacity .2s}
    #cards button{display:flex;align-items:center;gap:11px;text-align:left;padding:11px 14px;border-radius:16px;box-shadow:var(--shade);min-width:0}
    #cards span{min-width:0}#cards strong,#cards small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#cards strong{font-size:14px}
    #cards svg{color:var(--on)}#cards img{width:36px;height:36px;border-radius:8px;object-fit:cover;margin:-2px 0 -2px -4px}
    #favorites,#gardenLights,#presence{width:min(390px,calc(100% - 28px));max-height:80dvh;padding:20px;border:0;border-radius:22px;background:var(--card);color:var(--ink);box-shadow:0 12px 48px #0003}
    #favorites::backdrop,#gardenLights::backdrop,#presence::backdrop{background:#15242b59}
    #gardenLights label{display:block;color:var(--soft);font-size:13px;margin:14px 0}
    #gardenLights select{display:block;color:var(--ink);width:100%;margin-top:5px;height:44px;background:var(--fill);padding:0 10px;border-radius:12px}
    #gardenLights option{color:#1b2b2f;background:white}
    #gardenLights .pair button{min-height:44px;border-radius:12px;background:var(--fill)}
    #gardenLights .pair button:last-child{background:var(--accent);color:white}
    #gardenLights [role=alert]{color:var(--on);margin-bottom:10px}
    #presence h2{line-height:36px}#presence h3{margin:18px 0 5px;color:var(--soft);font-size:13px;font-weight:600}
    #presenceClose{float:right;width:36px;height:36px;border-radius:50%;background:var(--fill);font-size:22px}
    #presenceList button{width:100%;display:flex;align-items:center;text-align:left;gap:10px;padding:12px 0;min-height:48px;border-top:1px solid var(--line);background:none}
    #presenceList span{flex:1;overflow-wrap:anywhere}#presenceList small{flex:none}
    #presenceList button:before{content:'';width:9px;height:9px;border-radius:50%;background:var(--line)}
    #presenceList :is(.home,.presence):before{background:var(--accent)}#presenceList .motion:before{background:var(--on)}
    figure button.occupied{box-shadow:0 0 0 2px var(--accent),var(--shade)}
    figure button.moving{box-shadow:0 0 0 2px var(--on),var(--shade)}
    .open #cards{opacity:0;visibility:hidden}
    aside{position:absolute;z-index:3;top:22px;right:22px;width:316px;max-height:calc(100% - 44px);overflow:auto;padding:18px;border-radius:22px;background:var(--card);box-shadow:var(--shade);visibility:hidden;opacity:0;transform:translateX(16px);transition:opacity .22s,transform .3s cubic-bezier(.2,.8,.2,1),visibility 0s .3s}
    .open aside{visibility:visible;opacity:1;transform:none;transition-delay:0s}
    #close{position:absolute;top:12px;right:12px;width:36px;height:36px;background:var(--fill);box-shadow:none}
    aside select,aside .plain{width:100%;min-height:42px;padding:0 12px;border-radius:12px;background:var(--fill);margin-top:8px;text-align:left}aside option{color:#1b2b2f;background:#fff}
    #inside{background:var(--accent)!important;color:#fff;font-weight:600;text-align:center!important}
    p{color:var(--soft);margin:12px 0;font-size:14px}p:empty{display:none}
    #summary{display:flex;flex-wrap:wrap;gap:4px 12px;margin:8px 0 4px}#summary:empty{display:none}
    #summary span{display:inline-flex;align-items:center;gap:5px;color:var(--on);font-size:13px}#summary svg{width:14px;height:14px}
    #climate{font-size:15px;font-weight:600;margin-top:4px}#climate:empty{display:none}
    details{border-top:1px solid var(--line)}details summary{min-height:44px;display:flex;align-items:center;cursor:pointer;color:var(--soft);font-size:14px}
    #devices{margin-top:12px;color:var(--soft);font-size:13px}
    .row{display:flex;align-items:center;gap:10px;min-height:46px;border-top:1px solid var(--line);color:var(--ink);font-size:14px}
    .row>button:first-child{flex:1;min-width:0;min-height:46px;display:flex;justify-content:space-between;align-items:center;gap:10px;padding:0;background:none;text-align:left;overflow-wrap:anywhere}
    .row button:disabled{cursor:default}.row b{font-weight:500;color:var(--soft);text-align:right;flex:none;max-width:55%}.row.on b{color:var(--on)}
    .row.thermostat>button:first-child{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:3px 8px;padding:9px 0}
    .thermostat b{max-width:none}.thermostat small{grid-column:1/-1;font-variant-numeric:tabular-nums}
    .thermostat small:empty{display:none}
    figure svg.cooling,figure svg.drying,.thermostat[data-action=cooling] b,.thermostat[data-action=drying] b{color:#3281af;fill:currentColor!important}
    figure .active svg.cooling,figure .active svg.drying{color:white}
    .switch{flex:none;width:46px;height:28px;border-radius:14px;background:var(--line);padding:3px;transition:background .2s}
    .switch::before{content:'';display:block;width:22px;height:22px;border-radius:50%;background:#fff;box-shadow:0 1px 3px #0004;transition:transform .2s}
    .switch[aria-checked=true]{background:#e0a02a}.switch[aria-checked=true]::before{transform:translateX(18px)}.switch:disabled{opacity:.4}
    nav button b{display:none;font-weight:inherit}
    @container (max-width:559.98px) or ((max-width:759.98px) and (min-height:500px)){
      main{--top:max(0px,calc(var(--safe-area-inset-top,env(safe-area-inset-top,0px)) - var(--pad-top)));--low:max(12px,calc(var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px)) - 8px))}
      header,:is(.inside,.planted) header{top:0;left:0;right:0;margin:0;padding:calc(var(--top) + 8px) 16px 8px;border-radius:0 0 20px 20px;background:var(--card);box-shadow:var(--shade);display:flex;flex-wrap:wrap;align-items:center;min-height:calc(var(--top) + 60px)}
      :host(.narrow) header{padding-left:62px}#menu{position:absolute;left:10px;bottom:8px;width:44px;height:44px;box-shadow:none;background:none}#menu svg{width:22px;height:22px}
      header div{flex:1 0 100%;gap:10px}h1{flex:1;min-width:0;font-size:20px;letter-spacing:-.3px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}header small{font-size:12px;line-height:16px}
      #cards{top:calc(var(--top) + 68px);left:0;right:0;width:auto;flex-direction:row;overflow-x:auto;scrollbar-width:none;padding:2px 12px 12px}
      #cards button{flex:0 0 auto;max-width:200px;height:40px;gap:7px;padding:0 13px 0 10px;border-radius:20px}#cards strong{font-size:13px;font-weight:600}#cards small{display:none}
      #cards img{width:26px;height:26px;margin:0;border-radius:6px}
      nav{bottom:var(--low);left:12px;right:12px;width:auto;max-width:none}nav button{flex:1 0 auto;height:44px;padding:0 9px;font-size:14px}
      nav button.short span{display:none}nav button b{display:inline}nav button.lit::after{margin-left:5px}
      #tools{left:0;right:0;width:fit-content;margin:0 auto;bottom:calc(var(--low) + 64px);flex-direction:row;gap:10px}#tools button{width:44px;height:44px}
      #sky{left:12px;right:12px;width:auto;bottom:calc(var(--low) + 118px)}
      #angles{bottom:calc(var(--low) + 116px)}
      figure button{min-height:26px;padding:0 9px;font-size:12px;gap:4px}figure button::before{content:'';position:absolute;inset:-7px -3px}
      figure button svg{width:13px;height:13px}figure button svg.blind{display:none}
      aside{top:auto;left:0;right:0;bottom:0;width:auto;max-height:46%;padding-bottom:max(18px,var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px)));border-radius:22px 22px 0 0;overscroll-behavior:contain;transform:translateY(16px)}
      #close{position:sticky;float:right;z-index:2;top:-6px;right:auto;margin:-6px -6px 0 8px;width:44px;height:44px;background:linear-gradient(var(--fill),var(--fill)),var(--card)}
      .open :is(#tools,nav){display:none}.open #angles{bottom:calc(46% + 8px)}
    }
    @container (max-width:389.98px){#tools{gap:4px}#tools button{width:40px;height:40px}nav{padding:4px}nav button{padding:0 6px;font-size:13px}}
    @container (min-width:560px) and (max-height:499.98px){
      main{--left:max(12px,var(--safe-area-content-inset-left,var(--safe-area-inset-left,env(safe-area-inset-left,0px))));--right:max(12px,var(--safe-area-content-inset-right,var(--safe-area-inset-right,env(safe-area-inset-right,0px))));--low:max(10px,calc(var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px)) - 8px))}
      header,:is(.inside,.planted) header{top:8px;left:var(--left);margin:0;padding:4px 14px 4px 6px;border-radius:24px;background:var(--card);box-shadow:var(--shade);display:flex;align-items:center;gap:10px}
      header div{gap:8px}h1{font-size:17px;letter-spacing:0}h1:first-child,#menu{margin:0}:host(:not(.narrow)) header{padding:9px 16px}
      #menu{width:40px;height:40px;box-shadow:none;background:none}#weather{font-size:14px}
      #tools{left:var(--left);bottom:var(--low);gap:6px}#tools button{width:40px;height:40px}#sky{left:calc(var(--left) + 50px);bottom:var(--low)}
      #cards{top:8px;right:var(--right);width:200px;gap:6px}#cards button{height:40px;padding:0 13px 0 10px;gap:8px;border-radius:20px}#cards strong{font-size:13px}#cards small{display:none}#cards img{width:26px;height:26px;margin:0;border-radius:6px}
      nav{bottom:var(--low)}nav button{height:40px;padding:0 13px;font-size:14px}nav button.short span{display:none}nav button b{display:inline}
      #angles{bottom:calc(var(--low) + 54px)}.open nav{display:none}.open #angles{bottom:var(--low);left:calc(var(--left) + 50px);right:calc(var(--right) + 310px);max-width:none}
      aside{top:8px;right:var(--right);width:300px;max-height:calc(100% - 16px)}
      figure button{min-height:26px;padding:0 9px;font-size:12px;gap:4px}figure button svg{width:13px;height:13px}figure button svg.blind{display:none}
    }
    /* Eight controls, including the compass, must fit on narrow displays. */
    @media not (pointer:coarse){
      @container (max-width:439px){
        #tools{gap:4px}#tools button{width:min(44px,calc(12.5cqw - 5px));height:min(44px,calc(12.5cqw - 5px))}
      }
      @container (min-width:560px) and (max-height:439px){
        #tools{gap:3px}#tools button{width:min(40px,calc(12.5cqh - 11px));height:min(40px,calc(12.5cqh - 11px))}
      }
    }
    @media(pointer:coarse){@container (max-width:559.98px) or (max-height:499.98px) or ((max-width:759.98px) and (min-height:500px)){#tools :is(#plus,#minus){display:none}}}
    @media(prefers-reduced-motion:reduce){*{transition:none!important}}
    #bookmark{flex:none;display:grid;place-items:center;width:40px;height:40px;margin:-5px 0;border-radius:50%;color:var(--accent)}
    .editing #bookmark{display:none}
    #favorites.testing>:not(#testPanel),#favorites:is(.sorting,.modifying) #testPanel{display:none}
    #favorites.testing{margin:auto auto 12px}
    #favorites.testing::backdrop{background:transparent;backdrop-filter:none}
    #testPanel{margin-top:10px}
    #testResult{display:block;font-size:13px;line-height:1.5;white-space:pre-line}
    #favorites label{display:flex;align-items:center;gap:8px;min-height:44px;font-size:14px}
    #favorites #startLabel{display:block;color:var(--soft);font-size:13px;margin:6px 0 14px}
    #startView{display:block;width:100%;margin-top:5px;height:44px;background:var(--fill);color:var(--ink);font-size:15px;padding:0 10px;border-radius:12px}
    #startView option{color:#1b2b2f;background:white}
    #smooth,#saver,#pins,#replacePose{flex:none;width:18px;height:18px;accent-color:var(--accent)}
    #favorites form,#savedViews>div{display:flex;gap:6px;margin-top:10px}
    #favorites button,#viewName{border:0;border-radius:12px;padding:0 12px;min-height:44px;background:var(--fill);font:inherit;color:inherit}
    #viewName,#savedViews button:first-child{min-width:0;flex:1;text-align:left;overflow-wrap:anywhere}
    #favorites form button{background:var(--accent);color:white}
    #favorites .viewAction{display:grid;place-items:center;min-width:44px;color:var(--soft)}
    #favorites .viewAction:hover{color:var(--accent)}
    #favorites.modifying :is(#viewSettings,#savedViews),#favorites.sorting :is(form,#viewSettings){display:none}
    #favorites #sortViews{width:100%;color:var(--accent);font-weight:600}
    #favorites:is(.sorting,.modifying) #viewTransfer{display:none}
    #favorites:is(.sorting,.modifying) #furnishingTransfer{display:none}
    #furnishingTransfer summary{font-weight:600;color:var(--ink)}
    #furnishingTransfer p,#furnishingStatus{font-size:13px;line-height:1.45}
    #furnishingStatus{white-space:pre-line;overflow-wrap:anywhere;margin:10px 0}
    #furnishingTransfer>div:first-of-type{display:flex;gap:6px}
    #furnishingTransfer>div button{flex:1}
    #favorites #restoreFurnishing{background:#a3382c;color:white;margin-top:6px}
    #viewTransfer{margin-top:14px;border-top:1px solid var(--line);padding-top:10px}
    #viewTransfer summary{line-height:36px;color:var(--ink);font-weight:600;justify-content:space-between}
    #viewTransfer summary::after{content:"";width:8px;height:8px;margin-right:6px;border:solid currentColor;border-width:0 2px 2px 0;transform:rotate(45deg)}
    #viewTransfer[open] summary::after{transform:rotate(225deg)}
    #viewTransfer p,#transferStatus{font-size:13px;color:var(--soft)}
    #viewTransfer>div:first-of-type{display:flex;gap:6px}
    #viewTransfer button{flex:1;padding:0 6px}
    #viewTransfer button:disabled{opacity:.5;cursor:default}
    #transferStatus{margin-top:8px}
    #transferList{max-height:24dvh;overflow:auto;overflow-wrap:anywhere;padding-left:22px}
    #transferList:empty{display:none}
    #favorites #applyViews{background:var(--accent);color:white;width:100%}
    #orderActions{display:flex;gap:6px;margin-top:16px}
    #orderActions button{flex:1}
    #favorites #saveOrder{color:white;background:var(--accent)}
    #savedViews .orderName{min-width:0;flex:1;align-self:center;overflow-wrap:anywhere}
    #favorites .viewAction:disabled{opacity:.35;cursor:default}
    #favorites.sorting .viewAction:not(:disabled){color:var(--accent)}
    #favorites.modifying form{display:grid;grid-template-columns:1fr 1fr}
    #favorites.modifying :is(#viewName,label){grid-column:1/-1}
    #favorites form #cancelView{background:var(--fill);color:var(--ink)}
    #favorites #viewsClose{float:right;margin-left:6px;font-size:22px}
    #viewsTitle{font-size:clamp(16px,5.3vw,21px);line-height:44px}
    #favorites p{margin:8px 0 16px}
    #favorites [role=alert]{color:var(--on)}
    #edit{text-align:center!important}
    #connection{position:absolute;z-index:10;top:calc(var(--top,0px) + 4px);left:50%;transform:translateX(-50%);width:max-content;max-width:95%;box-sizing:border-box;padding:5px 12px;border-radius:12px;background:#563b09;color:white;font:600 13px/1.3 sans-serif;text-align:center;pointer-events:none}
    main.kiosk{position:fixed;inset:0;width:100%;height:100%;border:0;padding:0;overflow:hidden;background:inherit;color:inherit;container-type:size;--pad-top:0px}
    :host(.narrow) main.kiosk #menu,main:not(.kiosk) #exitKiosk{display:none}
    #exitKiosk{display:grid;place-items:center;flex:none;width:44px;height:44px;margin:-5px 0;border-radius:50%;background:transparent}
    #exitKiosk:hover{background:var(--fill)}
    @container (max-width:559.98px) or ((max-width:759.98px) and (min-height:500px)){
      main.kiosk header,:host(.narrow) main.kiosk header{padding-left:62px}
      main.kiosk #exitKiosk{position:absolute;left:10px;bottom:8px;margin:0}
    }
    main.touring>:not(article,#tour,#connection){display:none!important}
    main.touring article{pointer-events:none}main.touring #markers{display:none}
    #tour[hidden]{display:none}#tour{position:absolute;inset:0;z-index:4;pointer-events:none}
    #veil{position:absolute;inset:0;display:grid;place-items:center;padding:24px;box-sizing:border-box;text-align:center;background:#101820;color:#fff;font-size:30px;font-weight:600;opacity:0}
    #tourBar{position:absolute;left:50%;bottom:calc(20px + var(--pad-bottom,0px));transform:translateX(-50%);display:flex;align-items:center;gap:14px;max-width:calc(100% - 24px);box-sizing:border-box;padding:6px 6px 6px 20px;border-radius:28px;background:var(--card);box-shadow:var(--shade);pointer-events:auto}
    #tourRoom{min-width:72px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600}
    #tourStop{flex:none;height:44px;padding:0 18px;border-radius:22px;background:var(--accent);color:#fff;font-weight:600}
    #glass,#kiosk{flex:none;width:18px;height:18px;accent-color:var(--accent)}
    @supports ((backdrop-filter:blur(1px)) or (-webkit-backdrop-filter:blur(1px))){
      :host(.glass){--pane:rgba(251,254,255,.64);--rim:#ffffffcc;--glint:#ffffff80;--soft:#33484b}
      :host(.glass.night){--pane:rgba(20,31,45,.62);--rim:#ffffff38;--glint:#ffffff1f;--soft:#d5e0e6}
      :host(.glass) main :is(header,nav,#cards button,#tools button,#angles button,figure button,.landmark,aside,#sky,#scale,#favorites,#presence,#gardenLights){
        background-color:var(--pane);background-image:linear-gradient(145deg,var(--glint),transparent 55%);
        -webkit-backdrop-filter:blur(18px) saturate(165%);backdrop-filter:blur(18px) saturate(165%);
        box-shadow:inset 0 0 0 1px var(--rim),inset 0 1px 0 var(--glint),var(--shade)
      }
      :host(.glass) main :is(#tools button[aria-expanded=true],#heatmap[aria-pressed=true],#angles button.active,figure button.active){background:var(--accent);color:#fff}
      :host(.glass) main figure button.occupied{box-shadow:0 0 0 2px var(--accent),inset 0 1px 0 var(--glint),var(--shade)}
      :host(.glass) main figure button.moving{box-shadow:0 0 0 2px var(--on),inset 0 1px 0 var(--glint),var(--shade)}
      :host(.glass.night) header #bookmark{color:#86e5cd}
      :host(.glass) header :is(#bookmark,#menu){background:transparent}
      /* Blurring the moving model again for every frame is too slow for weak devices. */
      :host(.glass.gliding) main :is(header,nav,#cards button,#tools button,#angles button,figure button,.landmark,aside,#sky,#scale,#favorites,#presence,#gardenLights){-webkit-backdrop-filter:none;backdrop-filter:none}
      :host(.glass.gliding){--pane:rgba(251,254,255,.88)}
      :host(.glass.gliding.night){--pane:rgba(20,31,45,.88)}
      @container (min-width:760px) and (min-height:500px){
        :host(.glass) main header{padding:10px 18px 12px;border-radius:18px;margin:-10px 0 0 -14px}
        :host(.glass) main.kiosk header{margin:-10px 0 0 -12px}
        :host(.glass) main.kiosk header>small{display:block;padding-left:4px;margin-top:2px}
      }
    }
    @media(prefers-reduced-transparency:reduce){
      :host(.glass) main :is(header,nav,#cards button,#tools button,#angles button,figure button,.landmark,aside,#sky,#scale,#favorites,#presence,#gardenLights){
        --pane:var(--card);--glint:transparent;-webkit-backdrop-filter:none;backdrop-filter:none
      }
    }
    ${EDITOR_CSS}</style><main><div id="connection" role="status" hidden></div><article><figure></figure><div id="markers" hidden></div></article>
    <header><div><button id="menu" aria-label="Seitenleiste"><svg viewBox="0 0 24 24"><path d="M3 6h18v2H3zm0 5h18v2H3zm0 5h18v2H3z"/></svg></button><button id="exitKiosk" title="Kioskmodus beenden (Esc)" aria-label="Kioskmodus beenden"><svg viewBox="0 0 24 24"><path d="M9 3v6H3v2h8V3zm6 0v6h6v2h-8V3zM3 13h8v8H9v-6H3zm10 0h8v2h-6v6h-2z"/></svg></button><h1></h1><span id="weather"></span><button id="bookmark" title="Lieblingsansichten" aria-label="Lieblingsansichten" aria-haspopup="dialog"><svg viewBox="0 0 24 24"><path d="M12 2l3 6.4 7 1-5 5 1.2 7L12 18l-6.2 3.4 1.2-7-5-5 7-1z"/></svg></button></div><small><span id="time"></span><span id="status"></span></small></header>
    <div id="scale" hidden aria-label="Temperaturskala"><span></span><i></i><span></span></div><div id="cards"></div><div id="angles" hidden></div>
    <div id="tools"><button id="info" aria-label="Räume und Geräte" title="Räume und Geräte"><svg viewBox="0 0 24 24"><path d="M4 5h3v3H4zm5 0h11v3H9zM4 10.5h3v3H4zm5 0h11v3H9zM4 16h3v3H4zm5 0h11v3H9z"/></svg></button><button id="heatmap" aria-label="Temperaturkarte" title="Temperaturkarte" aria-pressed="false"><svg viewBox="0 0 24 24" fill="none" style="fill:none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 14V5a3 3 0 0 1 6 0v9a5 5 0 1 1-6 0Z"/><path d="M12 9v9m6-12h2m-2 4h1"/><circle cx="12" cy="18" r="1"/></svg></button><button id="tourStart" aria-label="Rundgang starten" title="Rundgang starten"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg></button><button id="sun" aria-label="Tageszeit" title="Tageszeit" aria-expanded="false"><svg viewBox="0 0 24 24">${WEATHER.sun}</svg></button><button id="top" aria-label="Draufsicht" title="Draufsicht"><svg viewBox="0 0 24 24"><path d="M4 4h16v16H4zm2 2v5h5V6zm7 0v5h5V6zm-7 7v5h5v-5zm7 0v5h5v-5z"/></svg></button><button id="reset" aria-label="Zurücksetzen" title="Zurücksetzen"><svg viewBox="0 0 24 24"><path d="M12 5V1L6.5 6 12 11V7a5.5 5.5 0 1 1-5.5 5.500h-2A7.500 7.500 0 1 0 12 5"/></svg></button><button id="plus" aria-label="Vergrößern"><svg viewBox="0 0 24 24"><path d="M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6z"/></svg></button><button id="minus" aria-label="Verkleinern"><svg viewBox="0 0 24 24"><path d="M5 11h14v2H5z"/></svg></button></div>
    <div id="sky" hidden><output></output><input type="range" min="0" max="1435" step="5" aria-label="Tageszeit für den Sonnenstand"><div><button id="now" class="active">Jetzt</button><button id="shadows">Schatten</button></div></div>
    <aside><button id="close" aria-label="Schließen"><svg viewBox="0 0 24 24"><path d="m6.400 5 5.600 5.600L17.600 5 19 6.400 13.400 12l5.600 5.600-1.400 1.400-5.600-5.600L6.400 19 5 17.600l5.600-5.600L5 6.400z"/></svg></button><small id="level"></small><h2></h2><div id="climate"></div><div id="summary"></div><button id="inside" class="plain">Innenansicht</button><select aria-label="Raum"></select><p></p><div id="live"></div><div id="devices"></div><details id="power" hidden><summary></summary></details><button id="edit" class="plain" hidden>Raum bearbeiten</button><button id="tree" class="plain">Weihnachtsdeko</button><section id="deviceDetail" aria-labelledby="deviceName">
    <button id="backRoom">Zurück zum Raum</button>
    <div id="deviceRoom"></div><h3 id="deviceName"></h3><output id="deviceStatus"></output>
    <button id="deviceToggle" hidden></button>
    <label id="deviceDim" hidden>Helligkeit<input type="range" min="1" max="100" id="brightness"></label>
    <button data-cover="1" hidden>Öffnen</button> <button data-cover="8" hidden>Stopp</button> <button data-cover="2" hidden>Schließen</button>
    <div id="deviceError" role="alert"></div></section></aside>
    <nav aria-label="Etagen"></nav>
    <div id="tour" hidden><div id="veil"></div><div id="tourBar"><span id="tourRoom" role="status"></span><button id="tourStop">Beenden</button></div></div>
    <dialog id="presence" aria-labelledby="presenceTitle"><button id="presenceClose" aria-label="Schließen" autofocus>×</button><h2 id="presenceTitle">Anwesenheit</h2><div id="presenceList"></div></dialog>
    <dialog id="favorites" aria-labelledby="viewsTitle"><button id="viewsClose" aria-label="Schließen">×</button>
    <h2 id="viewsTitle">Lieblingsansichten</h2><p>Speichere den aktuellen Blickwinkel in diesem Browser.</p>
    <form><input id="viewName" aria-label="Name der Ansicht" maxlength="40" required>
    <label id="poseLabel" hidden><input id="replacePose" type="checkbox">Aktuellen Blickwinkel übernehmen</label>
    <button id="cancelView" type="button" hidden>Abbrechen</button><button>Speichern</button></form>
    <div id="viewSettings">
    <label><input id="smooth" type="checkbox">Sanfte Kamerafahrten</label>
    <label><input id="saver" type="checkbox">Energiesparmodus bei Kamerabewegungen</label>
    <label><input id="pins" type="checkbox">Geräteblasen im Modell</label>
    <label><input id="glass" type="checkbox">Glasoptik</label>
    <label><input id="kiosk" type="checkbox" aria-describedby="kioskHint">Kioskmodus</label>
    <small id="kioskHint">Blendet die Home-Assistant-Seitenleiste aus. Mit Esc oder dem Symbol links oben beenden.</small>
    <label id="startLabel">Startansicht<select id="startView"></select></label>
    <button id="sortViews" hidden>Reihenfolge ändern</button></div>
    <div id="testPanel"><button id="testDevice">Gerätetest starten</button>
    <output id="testResult">Misst die Kamerabewegung in dieser Ansicht. Gerät dabei nicht drehen.</output></div>
    <div role="alert"></div><div id="savedViews"></div>
    <div id="orderActions" hidden><button id="cancelOrder">Abbrechen</button><button id="saveOrder">Speichern</button></div>
    <details id="viewTransfer"><summary>Export und Import</summary>
    <p>Die JSON-Datei enthält Namen von Räumen und Ansichten sowie Kameradaten. Vorhandene Ansichten bleiben beim Import erhalten.</p>
    <div><button id="exportViews">Exportieren</button><button id="importViews">Datei wählen</button></div>
    <input id="viewFile" type="file" accept=".json,application/json" hidden>
    <div id="transferStatus" role="status"></div><ul id="transferList"></ul>
    <button id="applyViews" hidden>Ansichten hinzufügen</button></details>
    <details id="furnishingTransfer" hidden><summary>Einrichtung sichern und wiederherstellen</summary>
    <p>Enthält Möbel, Raumgrenzen und Gerätezuordnungen aller Etagen. Datei privat aufbewahren. Hausmodell und Lieblingsansichten separat sichern.</p>
    <div><button id="exportFurnishing">Sichern</button><button id="importFurnishing">Datei prüfen</button></div>
    <input id="furnishingFile" type="file" accept=".json,application/json" hidden>
    <div id="furnishingStatus" role="status"></div>
    <button id="cancelFurnishing" hidden>Abbrechen</button>
    <button id="restoreFurnishing" hidden>Einrichtung ersetzen</button></details></dialog>
    <dialog id="gardenLights" aria-labelledby="gardenTitle"><h2 id="gardenTitle">Außenbeleuchtung</h2>
    <p>Wähle die Lichtquelle für jeden Bereich. Die Zuordnung schaltet keine Leuchten.</p>
    <div id="gardenFields"></div><div role="alert"></div>
    <div class="pair"><button>Abbrechen</button><button>Speichern</button></div></dialog></main>`;
    this.$=$;const fig=$('figure');
    this.translateTemplate=templateLabels($('main'));
    // Phones have no room for five full floor names.
    const tab=(b,name)=>{
      const short={Erdgeschoss:'EG',Obergeschoss:'OG',Dachgeschoss:'DG',Untergeschoss:'UG',Kellergeschoss:'KG'}[name];
      if(!short){b.textContent=name;return}
      b.className='short';b.setAttribute('aria-label',name);b.innerHTML='<span></span><b></b>';b.firstChild.textContent=name;b.lastChild.textContent=short
    };
    this.plan.forEach(({name},i)=>{let b=document.createElement('button');tab(b,name);b.onclick=()=>this.build(i);$('nav').append(b)});
    if(this.api.makeSite&&this.plan[0].site){
      const site=document.createElement('button');site.textContent=this.t('Grundstück');site.onclick=()=>this.showSite();$('nav').append(site);
    }
    const compass=document.createElement('button');compass.id='north';compass.title=this.t('Nach Norden ausrichten');
    compass.innerHTML='N<span style="position:absolute"><i>▲</i></span>';
    compass.onclick=()=>{this.moveCamera({...this.cameraPose(),angle:this.site?0:-(this.api.siteYaw||0),pitch:1.5707})};$('#top').after(compass);
    this.renderer=null;
    try{this.renderer=new T.WebGLRenderer({alpha:true,antialias:true})}catch{
      const warning=document.createElement('div');warning.id='webglError';warning.setAttribute('role','alert');fig.append(warning);
      for(const b of $('#tools').querySelectorAll('button:not(#info)'))b.hidden=true
    }
    this.localize();
    if(this.renderer){
      const r=this.renderer;fig.append(r.domElement);r.setPixelRatio(Math.min(devicePixelRatio,2));
      r.shadowMap.enabled=true;r.shadowMap.autoUpdate=false;r.shadowMap.type=T.PCFShadowMap;r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.15
    }
    const glass=$('#glass'),kiosk=$('#kiosk');
    glass.checked=store('glass')==='on';
    this.classList.toggle('glass',glass.checked);
    glass.onchange=()=>{
      this.classList.toggle('glass',glass.checked);
      store('glass',glass.checked?'on':'off')
    };
    // Promote the panel above HA without changing the user's sidebar settings.
    kiosk.disabled=typeof $('main').showPopover!=='function';
    kiosk.checked=!kiosk.disabled&&store('kiosk')==='on';
    kiosk.onchange=()=>{
      store('kiosk',kiosk.checked?'on':'off');
      $('#favorites').close();
      this.setKiosk(kiosk.checked)
    };
    $('#exitKiosk').onclick=()=>{kiosk.checked=false;store('kiosk','off');this.setKiosk(false)};
    this.kioskKey=e=>{
      if(e.key==='Escape'&&kiosk.checked&&!this.draft&&!this.card&&$('#sky').hidden&&!root.querySelector('dialog[open]'))
        $('#exitKiosk').click()
    };
    window.addEventListener('keydown',this.kioskKey);
    this.setKiosk(kiosk.checked);
    this.pins=$('#pins').checked=store('pins')==='on';
    $('#pins').onchange=e=>{
      this.pins=e.target.checked;store('pins',this.pins?'on':'off');
      this.refreshMarkers();this.redraw()
    };
    $('#backRoom').onclick=()=>{this.closeDevice();$('#close').focus({preventScroll:true})};
    $('#deviceToggle').onclick=()=>this.deviceAction('toggle');
    $('#brightness').onchange=e=>this.deviceAction('turn_on',{brightness_pct:Number(e.target.value)});
    for(const b of root.querySelectorAll('[data-cover]'))
      b.onclick=()=>this.deviceAction({1:'open_cover',2:'close_cover',8:'stop_cover'}[b.dataset.cover]);
    this.saver=store('saver')==='on';
    $('#saver').checked=this.saver;
    $('#saver').onchange=e=>{
      this.saver=e.target.checked;store('saver',this.saver?'on':'off');
      if(this.motion)this.finishMotion()
    };
    this.smooth=store('smooth')!=='off';
    $('#smooth').checked=this.smooth;
    $('#smooth').onchange=e=>{this.smooth=e.target.checked;store('smooth',this.smooth?'on':'off')};
    this.shadows=store('shadows')!=='off';this.clock=null;
    const range=$('#sky input');
    range.oninput=()=>{this.clock=+range.value;this.sunlight()};
    $('#now').onclick=()=>{this.clock=null;this.sunlight()};
    $('#shadows').onclick=()=>{this.shadows=!this.shadows;store('shadows',this.shadows?'on':'off');this.sunlight()};
    this.timer=setInterval(()=>{
      const timed=this.appliances?.some(a=>a.item.remaining);
      if(timed)this.devices();
      if(this.clock==null)this.sunlight();
      else if(timed)this.activity()
    },60000);
    this.width=0;this.height=0;this.pan=[0,0];this.overviewKey=this.usageKey=null;this.shift=0;this.ready=true;
    $('select').onchange=e=>this.select(+e.target.value);
    $('#bookmark').hidden=!this.renderer;
    $('#bookmark').onclick=()=>this.favorites();
    $('#tourStart').onclick=()=>this.startTour();
    $('#testDevice').onclick=()=>this.deviceTest();
    $('#menu').onclick=()=>this.dispatchEvent(new CustomEvent('hass-toggle-menu',{bubbles:true,composed:true}));
    this.editor=new Editor(this,{T,isDevice,rank,containsPoint,movePiece});
    $('#edit').onclick=()=>{cancelAnimationFrame(this.flight);this.site?this.editGarden():this.editor.open()};
    $('#presenceClose').onclick=()=>$('#presence').close();
    $('#presence').onkeydown=e=>e.stopPropagation();
    $('#info').onclick=()=>{
      this.setCard(!this.card);
      if(this.card)$('#close').focus({preventScroll:true})
    };
    $('#close').onclick=()=>{
      if(this.device){
        const {button}=this.device;this.setCard(false);
        (this.pins&&!button.hidden?button:$('#info')).focus({preventScroll:true});return
      }
      $('#info').focus({preventScroll:true});if(this.eye&&!this.site)this.leave();else if(this.frame)this.fly(this.whole(),()=>this.frame=null);this.setCard(false)};
    const sky=open=>{$('#sky').hidden=!open;$('#sun').setAttribute('aria-expanded',open)};
    $('#heatmap').onclick=()=>{
      sky(false);this.heatmap=!this.heatmap;this.updateHeatmap(true);this.redraw()
    };
    $('#sun').onclick=()=>sky($('#sky').hidden);
    fig.addEventListener('pointerdown',()=>sky(false));
    fig.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.001))},{passive:false});
    root.addEventListener('keydown',e=>{if(this.draft&&(e.key!=='Escape'||$('#sky').hidden)){this.editor.key(e);return}if(e.key!=='Escape')return;if(this.card||!$('#sky').hidden)e.stopPropagation();if(!$('#sky').hidden){sky(false);$('#sun').focus()}else if(this.card)$('#close').click()});
    $('#inside').onclick=()=>this.enterRoom();
    $('#reset').onclick=()=>this.draft?this.editor.view():this.eye?(this.site?this.garden(this.viewIndex):this.enter(this.viewIndex)):this.moveCamera({frame:null,angle:this.site?0:this.facing(),pitch:this.site?1.5707:.98,zoom:1,pan:[0,0]});
    $('#top').onclick=()=>{this.moveCamera({...this.cameraPose(),angle:0,pitch:1.5707})};
    // Zoom around a point of the figure; without one around the middle of the view.
    const zoom=(f,at,to=at)=>{
      cancelAnimationFrame(this.flight);
      const old=this.zoom;this.zoom=Math.max(.65,Math.min(3,old*f));f=this.zoom/old;
      const pan=this.pan,mid=this.middle||[0,0],limit=[this.width/2,this.height/2];
      this.pan=pan.map((v,i)=>{const n=at?to[i]-mid[i]-(at[i]-mid[i]-v)*f:v*f,m=limit[i]*this.zoom;return Math.max(-m,Math.min(m,n))});this.queueView()
    };
    // Two fingers zoom and move the model.
    const fingers=new Map(),span=()=>{
      const [a,b]=[...fingers.values()],box=fig.getBoundingClientRect();
      return {gap:Math.max(20,Math.hypot(a[0]-b[0],a[1]-b[1])),at:[(a[0]+b[0])/2-box.left,(a[1]+b[1])/2-box.top]}
    };
    fig.addEventListener('pointerdown',e=>{
      if(e.pointerType!=='touch')return;if(e.isPrimary){fingers.clear();this.pinch=null}
      fingers.set(e.pointerId,[e.clientX,e.clientY]);
      if(fingers.size<2)return;
      e.stopImmediatePropagation();cancelAnimationFrame(this.flight);this.drag=null;if(this.draft)this.editor.cancelGrab();
      this.pinch=span();for(const id of fingers.keys())fig.setPointerCapture(id)
    });
    fig.addEventListener('pointermove',e=>{
      if(!fingers.has(e.pointerId))return;fingers.set(e.pointerId,[e.clientX,e.clientY]);
      if(!this.pinch)return;e.stopImmediatePropagation();if(fingers.size<2)return;
      const now=span();zoom(now.gap/this.pinch.gap,this.pinch.at,now.at);this.pinch=now
    });
    for(const type of ['pointerup','pointercancel'])fig.addEventListener(type,e=>{
      if(!fingers.delete(e.pointerId))return;
      if(this.pinch){
        e.stopImmediatePropagation();
        if(fingers.size>=2)this.pinch=span();
        else if(!fingers.size)this.pinch=null
      }else if(type==='pointercancel'&&this.draft)this.editor.cancelGrab()
    });
    $('#plus').onclick=()=>zoom(1.15);$('#minus').onclick=()=>zoom(1/1.15);
    fig.onpointerdown=e=>{if(e.target.closest('button'))return;cancelAnimationFrame(this.flight);fig.setPointerCapture(e.pointerId);if(this.draft&&e.button===0&&this.editor.down(e))return;this.drag=[e.clientX,e.clientY,this.angle,this.pitch]};
    fig.onpointermove=e=>{if(this.draft&&this.editor.move(e))return;if(!this.drag)return;
      // Hold the view still while a finger only wobbles, then turn without a jump.
      if(e.pointerType==='touch'&&!this.drag.moved){
        if(Math.hypot(e.clientX-this.drag[0],e.clientY-this.drag[1])<12)return;
        this.drag=Object.assign([e.clientX,e.clientY,this.angle,this.pitch],{moved:true})
      }
      const [x,y,a,p]=this.drag;this.angle=a+(x-e.clientX)*.009;this.pitch=Math.max(this.eye?-1.35:.38,Math.min(1.5707,p+(e.clientY-y)*.007));this.queueView()};
    fig.onpointerup=e=>{if(this.draft){this.editor.up();return}const d=this.drag;if(d&&!d.moved&&Math.hypot(e.clientX-d[0],e.clientY-d[1])<(e.pointerType==='touch'?12:6)){if(this.viewFrame!=null)this.redraw();this.pick(e)}};
    fig.onlostpointercapture=e=>{
      this.drag=null;
      if(fingers.delete(e.pointerId)&&!fingers.size)this.pinch=null;
      if(this.draft)this.editor.cancelGrab()
    };
    fig.tabIndex=this.renderer?0:-1;
    fig.addEventListener('keydown',e=>{
      if(e.target!==fig||this.draft||!this.renderer||e.altKey||e.ctrlKey||e.metaKey)return;
      const action={ArrowLeft:()=>this.angle-=.12,ArrowRight:()=>this.angle+=.12,
        ArrowUp:()=>this.pitch=Math.min(1.5707,this.pitch+.1),ArrowDown:()=>this.pitch=Math.max(this.eye?-1.35:.38,this.pitch-.1),
        '+':()=>zoom(1.15),'=':()=>zoom(1.15),'-':()=>zoom(1/1.15),Home:()=>$('#reset').click()};
      if(!Object.hasOwn(action,e.key))return;
      e.preventDefault();e.stopPropagation();cancelAnimationFrame(this.flight);action[e.key]();
      if(e.key.startsWith('Arrow'))this.queueView()
    });
    this.observer=new ResizeObserver(()=>this.resized());this.observer.observe(fig);
    this.assignRooms();if(this.floor===-1)this.showSite();else this.build(this.floor);
    // Home Assistant may hand over its state before the model has finished loading.
    this.openStartView();
    if(this.h){this.connectionStatus();this.update();this.sunlight();this.loadEdits()}
  }
  localize(){
    this.translateTemplate(this.h);
    this.$('#connection').lang=language(this.h);
    this.$('#north').title=this.t('Nach Norden ausrichten');
    this.$('#north').setAttribute('aria-label',this.$('#north').title);
    const warning=this.$('#webglError');
    if(warning)warning.textContent=this.t('WebGL 2 ist nicht verfügbar. Aktiviere die Hardwarebeschleunigung oder nutze einen anderen Browser. „Räume und Geräte“ bleibt verfügbar.');
    else this.$('figure').setAttribute('aria-label',this.t('3D-Ansicht. Pfeiltasten zum Drehen, Plus und Minus zum Zoomen, Pos1 zum Zurücksetzen.'))
  }
  reset(){this.frame=null;cancelAnimationFrame(this.flight);this.angle=this.site?0:this.facing();this.pitch=this.site?1.5707:.98;this.zoom=1;this.pan=[0,0];this.draw()}
  // On a phone held upright a wide house is turned so that its long side uses the height.
  facing(){
    if(this.layout()!=='tall')return -.32;
    const box=new T.Box2();for(const r of this.plan.flatMap(f=>f.rooms))for(const p of r.points.split(' '))box.expandByPoint(new T.Vector2(...p.split(',').map(Number)));
    const size=box.getSize(new T.Vector2());return size.x>size.y*1.2?Math.PI/2-.2:-.32
  }
  phone(){return this.layout()!=='wide'}
  // What the overview has to show: on a phone only the house, on larger screens also part of the garden.
  whole(){return this.phone()?this.home:this.bounds}
  showSite(){
    const $=this.$;
    this.$('#live').replaceChildren();this.sync=null;this.clearScene();this.eye=null;this.model=null;this.parts=[];this.floor=-1;
    $('article').classList.add('site');
    $('figure').querySelectorAll('.landmark').forEach(e=>e.remove());
    this.parts=this.plan[0].markers.map(([name,x,z])=>{
      const label=document.createElement('span');label.className='landmark';label.textContent=name;
      $('figure').append(label);return {label,pos:new T.Vector3(x,5,z)}
    });
    this.garden3d=null;$('main').classList.remove('planted');
    this.roofs=[];this.cutWalls=null;
    this.site=this.api.makeSite(T,this.plan[0].site);this.contacts=null;this.furniture=null;this.placed=[];this.appliances=[];this.openings=[];
    const gardenRoot=this.site.shrubs.parent;
    this.outdoor=gardenDetails(gardenRoot,this.site.shrubs,true);
    const world=(x,y,z)=>gardenRoot.localToWorld(new T.Vector3(x,y,z)).toArray();
    this.site.cameras.push([this.t('Beete'),...world(700,100,-585),...world(445,40,-365)]);
    this.scene=this.site.scene;this.camera=new T.OrthographicCamera(-1,1,1,-1,1,10000);
    this.sun=this.hemi=null;this.scene.traverse(o=>{if(o.isDirectionalLight)this.sun??=o;if(o.isHemisphereLight)this.hemi??=o});
    this.rooms=null;this.inRoom=false;this.updateHeatmap(true);$('#summary').replaceChildren();$('#climate').textContent='';this.shade();
    $('figure').querySelectorAll('button').forEach(b=>b.remove());
    $('nav').querySelectorAll('button').forEach((b,k)=>b.classList.toggle('active',k===this.plan.length));
    const bar=$('#angles');bar.replaceChildren();bar.hidden=false;
    [this.t('Lageplan'),...this.site.cameras.map(c=>c[0])].forEach((caption,i)=>{
      const b=document.createElement('button');b.textContent=caption;b.onclick=()=>this.garden(i);bar.append(b)
    });
    $('#inside').hidden=true;$('#top').hidden=false;$('#north').hidden=false;
    $('select').hidden=true;$('#level').textContent=this.t('Lageplan');$('h2').textContent=$('h1').textContent=this.t('Grundstück');this.setCard(false);
    $('p').textContent=this.plan[0].siteNote;
    $('#devices').textContent='';$('#tree').hidden=false;$('#tree').textContent=this.t('Bepflanzung ausblenden');
    $('#tree').onclick=()=>{const l=this.site.leaves;l.visible=!l.visible;this.site.shrubs.visible=l.visible;$('#tree').textContent=l.visible?this.t('Bepflanzung ausblenden'):this.t('Bepflanzung einblenden');this.draw()};
    $('#status').textContent=this.t(' · Skizze ohne Vermessung');
    const go=document.createElement('button');go.className='plain';go.textContent=this.plan[0].name+this.t(' nach Norden ausrichten');
    go.onclick=()=>{this.build(0);$('#north').click()};$('#live').append(go);this.last=null;this.devices();
    this.panes=windowSurfaces(this.scene,true,this.plan);this.updateWindows();
    this.updateGarden();this.garden(0)
  }
  garden(i){
    cancelAnimationFrame(this.flight);
    const $=this.$;
    this.viewIndex=i;$('main').classList.toggle('inside',!!i);
    $('#angles').querySelectorAll('button').forEach((b,j)=>b.classList.toggle('active',i===j));
    $('#north').hidden=$('#top').hidden=!!i;
    this.parts.forEach(({label})=>label.hidden=!!i);
    this.scene.background=i?new T.Color(0xdcebfa):null;this.sunlight(false);
    $('h2').textContent=i?this.site.cameras[i-1][0]:this.t('Grundstück');
    $('#level').textContent=i?this.t('Gartenseite'):this.t('Lageplan');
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
    $('nav').querySelectorAll('button').forEach((b,k)=>{b.classList.toggle('active',k===i);if(k===i)b.scrollIntoView({block:'nearest',inline:'center'})});
    $('#level').textContent=$('h1').textContent=level.name;$('select').replaceChildren();$('figure').querySelectorAll('button').forEach(b=>b.remove());
    const scene=this.scene=new T.Scene();this.camera=new T.OrthographicCamera(-1,1,1,-1,1,10000);
    this.hemi=new T.HemisphereLight(0xfffaf1,0xc0cddb,1.85);scene.add(this.hemi);
    const sun=new T.DirectionalLight(0xfff5e1,2.1);sun.position.set(6,10,4);scene.add(sun);this.sun=sun;this.inRoom=false;
    if(i===0)this.model=this.api.groundFloor?.(T,scene);
    if(i===1||i===2)this.model=this.api.upper?.(T,scene,i===2);
    if(i===3)this.model=this.api.cellar?.(T,scene,this.rooms);
    const mesh=(geo,color,x,y,z)=>{let m=new T.Mesh(geo,new T.MeshStandardMaterial({color,side:T.DoubleSide}));m.position.set(x,y,z);scene.add(m);return m};
    const box=(x,z,w,d,h,c,y=0)=>mesh(new T.BoxGeometry(w,h,d),c,x,y+h/2,z);
    $('#live').replaceChildren();
    this.bounds=new T.Box3();
    // The living module adds one point light per lamp, in the order of its entity list.
    const before=new Set(scene.children);
    this.sync=i===0&&level.living?this.api.living?.(T,scene,this.model,level.living):null;
    this.builtIn=this.sync?scene.children.filter(o=>o.isPointLight&&!before.has(o)):[];
    this.fixed=null;
    if(this.model){
      const aside=new Set([this.model.cut,this.model.inside,this.model.festive]);
      this.fixed=modelPieces(scene.children.filter(o=>!aside.has(o)),this.rooms.map(r=>r.points.split(' ').map(p=>p.split(',').map(Number))))
    }
    const finishes=this.floorMaps=new Map();
    this.parts=this.rooms.map((r,j)=>{
      $('select').add(new Option(r.label,j));
      let label=document.createElement('button');label.textContent=r.label;label.onclick=()=>this.open(j);if(this.renderer)$('figure').append(label);
      const pts=r.points.split(' ').map(p=>p.split(',').map(Number)),shape=new T.Shape(pts.map(([x,z])=>new T.Vector2(x,-z)));
      const base=mesh(new T.ExtrudeGeometry(shape,{depth:22,bevelEnabled:false}),0xd8c6aa,0,-22,0);base.rotation.x=-Math.PI/2;
      pts.forEach(([x,z],k)=>{
        this.bounds.expandByPoint(new T.Vector3(x,0,z));
        if(this.model)return;
        const [u,v]=pts[(k+1)%pts.length];
        box((x+u)/2,(z+v)/2,Math.hypot(u-x,v-z),7,52,0x637b7b).rotation.y=-Math.atan2(v-z,u-x)
      });
      if(this.model&&i>0&&!r.hideBase){
        const kind=/bad|bath|wc/i.test(r.label)?'tile':i===3?'stone':i===2?'ash':'oak';
        if(!finishes.has(kind))finishes.set(kind,floorFinish(kind));
        // Cover the legacy interior-only planks (up to 0.8 cm above zero).
        base.position.y+=1;base.material.map=finishes.get(kind);base.material.color.setHex(0xffffff);
        base.material.roughness={tile:.42,stone:.88,ash:.68,oak:.62}[kind];
        base.material.bumpMap=base.material.map;base.material.bumpScale=kind==='tile'?.24:.12
      }
      if(r.hideBase)base.visible=false;
      if(r.divider)box(...r.divider,0x829494);
      // One idle lamp per mapped room keeps the light count stable, so shaders never recompile on state changes.
      const lamp=this.roomLamp(r,pts);
      const area=new T.Box3();pts.forEach(([x,z])=>area.expandByPoint(new T.Vector3(x,0,z)));
      const originalFloor={map:base.material.map,y:base.position.y,roughness:base.material.roughness,bumpScale:base.material.bumpScale};
      return {base,originalFloor,label,lamp,pts,area,pos:new T.Vector3(r.x,72,r.y)}
    });
    this.home=this.bounds;
    this.garden3d=i===0&&this.model?gardenAround(this.api,level.site,this.bounds.clone()):null;
    this.outdoor=this.garden3d?.userData.outdoor;
    if(this.garden3d){
      scene.add(this.garden3d);
      // Close the open stairwell, otherwise the lawn shows through.
      this.rooms.forEach((r,j)=>{
        if(!r.hideBase)return;
        const floor=new T.Mesh(this.parts[j].base.geometry.clone(),new T.MeshStandardMaterial({color:0x6b5d4e}));
        floor.rotation.x=-Math.PI/2;floor.position.y=-29;this.garden3d.add(floor)
      });
      this.bounds=this.bounds.clone().expandByPoint(new T.Vector3(0,0,-380)).expandByPoint(new T.Vector3(0,0,960))
    }
    $('main').classList.toggle('planted',!!this.garden3d);
    this.fill=null;this.dayLamps=[];
    // The ground floor supplies its own daylight sources inside the model.
    // Live fixtures are separate scene children and retain their HA state.
    if(this.model&&i===0)for(const light of this.model.inside.children){
      if(!light.isPointLight||light.position.y<100)continue;
      const {x,z}=light.position,room=this.rooms[this.parts.findIndex(p=>containsPoint(p.pts,x,z))];
      if(room)this.dayLamps.push({light,room,power:light.intensity,color:light.color.clone()})
    }
    this.panes=windowSurfaces(this.model?.inside,false,this.plan,i);
    if(this.model&&i>0){
      interiorDetails(this.model.inside);
      this.fill=new T.PointLight(0xfff1de,0,600,1.15);
      this.model.inside.add(this.fill);
    }
    if(this.model&&i<3)dressFurniture(scene,this.fixed,i===0);
    this.roofs=this.model&&i>0?skylights(this.model,this.parts,this.rooms):[];
    this.treeModel=this.findTree();
    this.fixtures=this.findFixtures();
    const paint=roomPaint(this.model,scene,this.parts);
    const cut=this.model?wallOpenings(this.model,paint):(_,rooms)=>paint(rooms);
    this.cutWalls=openings=>cut(openings,this.rooms);
    this.applyFlooring();
    this.furnish();this.shade();this.signature=null;this.activity();
    this.reset();this.select(level.initial||0,false);this.overview()
  }
  // Existing model packages batch the tree and wreaths together. Locate the
  // stacked tapered trunk sections without assuming a floor name or coordinates.
  findTree(){
    const group=this.model?.festive;
    if(!group)return null;
    const rings=[],matrix=new T.Matrix4(),point=new T.Vector3(),scale=new T.Vector3();
    for(const mesh of group.children){
      const shape=mesh.geometry?.parameters;
      if(!mesh.isInstancedMesh||!(shape?.radiusTop<shape?.radiusBottom))continue;
      for(let i=0;i<mesh.count;i++){
        mesh.getMatrixAt(i,matrix);point.setFromMatrixPosition(matrix);scale.setFromMatrixScale(matrix);
        rings.push({center:point.clone(),radius:scale.x*shape.radiusBottom})
      }
    }
    rings.sort((a,b)=>b.radius-a.radius);
    if(!rings.length)return null;
    const {center,radius}=rings[0];
    const stack=rings.filter(r=>Math.hypot(center.x-r.center.x,center.z-r.center.z)<1);
    const room=this.parts.findIndex(p=>containsPoint(p.pts,center.x,center.z));
    if(stack.length<3||room<0)return null;
    const pos=center.clone();pos.y=Math.max(...stack.map(r=>r.center.y));
    const bulbs=new T.InstancedMesh(new T.SphereGeometry(2.2,8,6),
      new T.MeshBasicMaterial({color:0xffdf96,toneMapped:false}),stack.length*9);
    stack.forEach(({center:c,radius:r},i)=>{
      for(let j=0;j<9;j++){
        const a=i*1.7+j*2*Math.PI/9;
        bulbs.setMatrixAt(i*9+j,matrix.makeTranslation(c.x+Math.sin(a)*r,c.y-15,c.z+Math.cos(a)*r))
      }
    });
    bulbs.visible=false;group.add(bulbs);
    return {room,group,bulbs,pos,radius}
  }
  // These lamps only exist in the interior view. Find their shades, and add
  // matching ones that can glow and that show while editing from above.
  findFixtures(){
    const inside=this.model?.inside,found=[],matrix=new T.Matrix4(),point=new T.Vector3(),scale=new T.Vector3();
    if(!inside||this.floor!==0)return found;
    const shades=[];
    for(const mesh of inside.children){
      if(!mesh.isInstancedMesh||mesh.geometry.type!=='CylinderGeometry')continue;
      for(let i=0;i<mesh.count;i++){
        mesh.getMatrixAt(i,matrix);scale.setFromMatrixScale(matrix);
        const color=new T.Color();mesh.getColorAt(i,color);
        shades.push({pos:point.setFromMatrixPosition(matrix).clone(),scale:scale.clone(),color})
      }
    }
    for(const spots of CEILING_LAMPS){
      const parts=spots.map(([x,y,z])=>shades.find(({pos,scale:s})=>s.x>3&&Math.hypot(pos.x-x,pos.y-y,pos.z-z)<1));
      const center=new T.Vector3();
      if(parts.some(part=>!part))continue;
      parts.forEach(part=>center.addScaledVector(part.pos,1/parts.length));
      const room=this.parts.findIndex(p=>containsPoint(p.pts,center.x,center.z));
      if(room<0)continue;
      const shade=new T.InstancedMesh(new T.CylinderGeometry(1,1,1,24),new T.MeshStandardMaterial({roughness:.82}),parts.length);
      parts.forEach(({pos,scale:s,color},i)=>{
        shade.setMatrixAt(i,matrix.makeScale(s.x*1.03,s.y*1.02,s.z*1.03).setPosition(pos));shade.setColorAt(i,color)
      });
      shade.visible=false;this.scene.add(shade);
      found.push({room,shade,lit:false,marker:{isLight:true,visible:true,position:center}})
    }
    return found
  }
  showFixtures(){
    // The model draws the unlit shades itself in the interior view.
    for(const {shade,lit} of this.fixtures||[])shade.visible=!this.inRoom||lit
  }
  tree(){
    const b=this.$('#tree');b.hidden=!this.model?.festive;
    if(b.hidden)return;
    this.model.festive.visible=!this.noTree;
    b.textContent=this.noTree?this.t('Weihnachtsdeko einblenden'):this.t('Weihnachtsdeko ausblenden')
  }
  mode(inRoom){
    this.finishOpenings();
    const $=this.$;
    const available=this.renderer&&this.hasInterior(this.index);
    $('#inside').hidden=inRoom||!available;$('#top').hidden=inRoom;
    $('#angles').hidden=!inRoom;$('#north').hidden=inRoom||!this.plan[0].site;
    $('main').classList.toggle('inside',!!inRoom);
    this.parts.forEach(({label})=>label.hidden=inRoom);
    if(this.model){
      this.model.cut.visible=!inRoom;this.model.inside.visible=inRoom;
      if(this.garden3d)this.garden3d.visible=!inRoom
    }
    this.inRoom=inRoom&&!!this.model;
    for(const {piece} of this.openings)renderOpening(piece,this.h?.states||{},this.inRoom,!!this.draft,this);
    this.tintFloors();
    for(const {cord} of this.placed||[])if(cord)cord.visible=this.inRoom;
    for(const piece of this.furniture?.children||[])if(piece.userData.hideInOverview)piece.visible=this.inRoom||!!this.draft;
    this.sunlight(false);
    this.showFixtures();
    this.tree()
  }
  beds(index){
    const pts=this.parts[index].pts,items=(this.draft||this.edits)?.items||[],beds=[];
    const add=(item,alongX)=>{
      const {x,z,w,d,turn=0}=item;
      if(item.gone||!containsPoint(pts,x,z))return;
      const a=(turn-(alongX?90:0))*RAD,dx=-Math.sin(a),dz=Math.cos(a),length=alongX?w:d;
      const point=distance=>[x+dx*distance,z+dz*distance];
      let offset=length/2+45;
      while(offset>0&&!containsPoint(pts,...point(offset)))offset-=5;
      const [u,v]=point(Math.max(0,offset-12)),[tx,tz]=point(-length/2);
      beds.push({u,v,tx,tz,dx,dz})
    };
    for(const piece of this.fixed||[])if(piece.bedAxis)add(piece.current||piece,piece.bedAxis==='x');
    for(const item of items)if(item.floor===this.plan[this.floor].key&&['bed','single'].includes(item.type))add(item,false);
    return beds
  }
  stripView({x,z,turn,height,w},index){
    const pts=this.parts[index].pts,dx=-Math.sin(turn*RAD),dz=Math.cos(turn*RAD);
    const low=height<=45,eye=low?height:Math.min(155,height+25);
    let offset=0;
    for(const sign of [1,-1]){
      for(let d=5;d<=Math.min(190,Math.max(90,w*.85));d+=5){
        const u=x+sign*dx*d,v=z+sign*dz*d;
        if(!containsPoint(pts,u,v)||this.support(u,v)>(low?30:eye-10))break;
        if(d>Math.abs(offset))offset=d*sign
      }
    }
    if(Math.abs(offset)<30)return null;
    const y=low?height+Math.min(48,Math.abs(offset)*.35):eye;
    return [x+dx*offset,y,z+dz*offset,x,height+(low?8:0),z]
  }
  // Intersect a vertical line with furniture and interior boxes in local coordinates.
  // This keeps gaps under tables and between shelves open, even after rotation.
  cameraObstacles(x,z,nearby=null){
    const bounds=new T.Box3();
    const ranges=[],world=new T.Matrix4(),local=new T.Matrix4(),origin=new T.Vector3(),axis=new T.Vector3();
    const add=(mesh,i,building=false)=>{
      if(!mesh.visible||mesh.material?.depthWrite===false)return;
      if(i==null)world.copy(mesh.matrixWorld);
      else{mesh.getMatrixAt(i,world);world.premultiply(mesh.matrixWorld)}
      if(!world.determinant())return;
      local.copy(world).invert();
      const geometry=mesh.geometry;
      if(!geometry.boundingBox)geometry.computeBoundingBox();
      const {min,max}=geometry.boundingBox;
      // Retain nearby opaque parts for direction changes, without scanning
      // the entire model again on each pointer move.
      if(nearby&&!mesh.material?.transparent){
        bounds.copy(geometry.boundingBox).applyMatrix4(world);
        if(bounds.min.x<=x+50&&bounds.max.x>=x-50&&bounds.min.z<=z+50&&bounds.max.z>=z-50)
          nearby.push({box:geometry.boundingBox,building,linear:new T.Matrix3().setFromMatrix4(local),
            start:new T.Vector3(x,0,z).applyMatrix4(local),steps:Array.from({length:9},()=>new T.Vector3()),
            vertical:new T.Vector3().setFromMatrixColumn(local,1)})
      }
      origin.set(x,0,z).applyMatrix4(local);
      axis.setFromMatrixColumn(local,1);
      let low=-Infinity,high=Infinity;
      for(const k of ['x','y','z']){
        if(Math.abs(axis[k])<1e-9){
          if(origin[k]<min[k]||origin[k]>max[k])return;
          continue
        }
        const a=(min[k]-origin[k])/axis[k],b=(max[k]-origin[k])/axis[k];
        low=Math.max(low,Math.min(a,b));high=Math.min(high,Math.max(a,b));
        if(high<low)return
      }
      if(high<1||low>204)return;
      let kind='furniture';
      if(building){
        const m=world.elements;
        const w=(max.x-min.x)*Math.hypot(m[0],m[1],m[2]);
        const h=(max.y-min.y)*Math.hypot(m[4],m[5],m[6]);
        const d=(max.z-min.z)*Math.hypot(m[8],m[9],m[10]);
        // Broad thin overhead slabs cap the usable column. Keep small trims
        // and lintels finite so the gaps around them remain available.
        if(low>0&&m[13]>=100&&h<=20&&Math.min(w,d)>=80&&Math.abs(m[5])>.001){
          kind=Math.hypot(m[4],m[6])>.001?'roof':'ceiling';
          high=Infinity
        }else if(Math.min(w,d)<=20&&h>=30)kind='wall';
        else kind='interior'
      }
      ranges.push([low,high,kind])
    };
    // Use the full interior after window and door cuts, never the cutaway.
    const inside=this.model?.inside;
    if(inside){
      inside.updateWorldMatrix(true,true);
      inside.traverseVisible(mesh=>{
        if(mesh.geometry?.type!=='BoxGeometry')return;
        if(mesh.isInstancedMesh)for(let i=0;i<mesh.count;i++)add(mesh,i,true);
        else add(mesh,null,true)
      })
    }
    for(const piece of this.fixed||[]){
      if(piece.current?.gone)continue;
      for(const {mesh,i,shade} of piece.parts)if(!shade)add(mesh,i)
    }
    this.furniture.updateWorldMatrix(true,true);
    for(const child of this.furniture.children){
      if(!child.userData.item||child.userData.opening)continue;
      child.traverseVisible(mesh=>{
        if(!mesh.isMesh)return;
        if(mesh.isInstancedMesh)for(let i=0;i<mesh.count;i++)add(mesh,i);
        else add(mesh,null)
      })
    }
    return ranges
  }
  // Sample the unobscured viewport, independent of the editor's canvas offset.
  // Index zero is the center. The remaining samples run clockwise from the top left.
  cameraSight(nearby){
    const lens=this.lens,dy=.6*Math.tan(lens.fov*RAD/2),dx=dy*lens.aspect;
    const offsets=[[0,0],[-1,1],[0,1],[1,1],[1,0],[1,-1],[0,-1],[-1,-1],[-1,0]];
    const ray=new T.Vector3();
    offsets.forEach(([u,v],i)=>{
      ray.set(u*dx,v*dy,-1).normalize().applyEuler(lens.rotation);
      // Do not normalize after applying the inverse scale. Distances are in cm.
      for(const part of nearby)part.steps[i].copy(ray).applyMatrix3(part.linear)
    });
    const trace=(height,index)=>{
      let nearest=null;
      for(const {box,start,steps,vertical,building} of nearby){
        const step=steps[index];
        let near=1,far=50;
        for(const k of ['x','y','z']){
          const at=start[k]+vertical[k]*height;
          if(Math.abs(step[k])<1e-10){
            if(at<box.min[k]||at>box.max[k]){far=-1;break}
            continue
          }
          const a=(box.min[k]-at)/step[k],b=(box.max[k]-at)/step[k];
          near=Math.max(near,Math.min(a,b));far=Math.min(far,Math.max(a,b));
          if(near>far)break
        }
        if(near<=far&&(!nearest||near<nearest.distance))nearest={distance:near,building}
      }
      return nearest
    };
    const sides=['oben','oben','rechts','rechts','unten','unten','links','links'];
    return height=>{
      const center=trace(height,0);
      if(center)return center;
      // Ignore isolated edge hits. Report the nearest adjacent pair, including
      // the pair spanning the last and first samples on the left.
      const first=trace(height,1);
      let previous=first,best=null;
      for(let i=1;i<=8;i++){
        const next=i===8?first:trace(height,i+1);
        if(previous&&next){
          const hit=previous.distance<=next.distance?previous:next;
          if(!best||hit.distance<best.distance)best={...hit,side:sides[i-1]}
        }
        previous=next
      }
      return best
    }
  }
  // Look perpendicular to a solid stretch of wall from inside the room.
  // Stop before crossing a recess or putting the camera in tall furniture.
  wallViews(index){
    const {pts,walls}=this.parts[index];
    if(!this.model||!walls?.length||this.rooms[index].hideBase)return [];
    const eye=145,blocks=[];
    for(const f of this.fixed||[]){
      if(f.current?.gone)continue;
      if(f.current){
        for(const [x,a,z,b,y,top] of this.boxes(f,f.current))
          if(y<eye+8&&top>eye-8)blocks.push([x,a,z,b])
      }else for(const {box:{min,max}} of f.parts)
        if(min.y<eye+8&&max.y>eye-8)blocks.push([min.x,max.x,min.z,max.z])
    }
    for(const child of this.furniture.children){
      const item=child.userData.item;
      if(!item||CATALOG[item.type]?.wall)continue;
      const {min,max}=new T.Box3().setFromObject(child);
      if(min.y<eye+8&&max.y>eye-8)blocks.push([min.x,max.x,min.z,max.z])
    }
    const mosaics=this.placed.filter(p=>p.bulb.parent.userData.item.type==='mosaic');
    const views=[];
    walls.forEach((e,i)=>{
      const targets=[];
      for(const {bulb} of mosaics){
        const {x,z}=bulb.parent.position;
        const gap=(x-e.x)*e.nx+(z-e.z)*e.nz;
        if(gap>0&&gap<18)targets.push((x-e.x)*e.u+(z-e.z)*e.v)
      }
      let best=0,view;
      for(const span of e.spans){
        if(!span.interior||Math.abs(span.y-eye)>span.height/2||span.to-span.from<25)continue;
        const samples=[.5,.3,.7,.15,.85].map(f=>span.from+(span.to-span.from)*f);
        for(const t of [...targets,...samples]){
          if(t<span.from+3||t>span.to-3)continue;
          const tx=e.x+e.u*t,tz=e.z+e.v*t;
          let distance=0;
          for(let d=20;d<=Math.min(450,Math.max(150,e.len));d+=10){
            const x=tx+e.nx*d,z=tz+e.nz*d;
            if(!containsPoint(pts,x,z)||blocks.some(([l,r,a,b])=>x>=l-6&&x<=r+6&&z>=a-6&&z<=b+6))break;
            distance=d
          }
          distance-=20;
          const score=distance+(targets.includes(t)&&distance>=120?450:0)-Math.abs(t-e.len/2)*.35;
          if(distance<65||score<=best)continue;
          best=score;
          view=[this.rooms[index].wallNames?.[e.key]||this.t('Wand ')+(i+1),tx+e.nx*distance,eye,tz+e.nz*distance,tx,115,tz,.9]
        }
      }
      if(view)views.push({key:e.key,view})
    });
    return views
  }
  hasInterior(index){
    return !!(this.model&&(this.rooms[index].views?.length||this.wallViews(index).length))
  }
  // Only ordinary room entry uses this preference. Explicit camera choices,
  // editor previews and favorites keep their own viewpoints.
  entryKey(view){
    return view.wallKey?'wall:'+view.wallKey:'view:'+view[0]
  }
  enterRoom(){
    const list=this.tourViews(),key=this.rooms[this.index].entryView;
    const i=key?list.findIndex(view=>this.entryKey(view)===key):0;
    this.enter(Math.max(0,i),list,i>=0?this.rooms[this.index].entryFrame:null)
  }
  tourViews(){
    const list=this.roomViews()||[];
    for(const {view,key} of this.wallViews(this.index)){
      view.wallKey=key;
      list.push(view)
    }
    return list
  }
  roomViews(){
    const views=this.rooms[this.index].views;
    const list=views&&[...views];
    // Aim at low LED runs from the room side, clear of the cabinet behind them.
    if(list){
      const part=this.parts[this.index];
      for(const {room,x,y,z} of this.roofs)if(room===this.rooms[this.index]){
        const original=views.findIndex(v=>v[0]===this.t('Dachfenster'));
        const offset=containsPoint(part.pts,x+70,z-175)?70:-70;
        const view=original>=0?[this.t('Dachfenster'),x,85,z-83,x,y-22,z,.72]:
          [this.t('Dachfenster'),x+offset,105,z-175,x,y-27,z,.92];
        if(original>=0)list[original]=view;else list.push(view)
      }
      const firstStrip=list.length;
      for(const {room,halo,bulb} of this.placed){
        if(!halo||room!==this.rooms[this.index])continue;
        if(bulb.parent.userData.item.height>45)continue;
        const view=this.stripView(bulb.parent.userData.item,this.index);
        if(!view)continue;
        const n=list.length-firstStrip+1;
        list.push([n===1?this.t('Sockel'):this.t('Sockel ')+n,...view])
      }
      this.beds(this.index).forEach(({u,v,tx,tz},n)=>{
        list.push([n?this.t('Fußende ')+(n+1):this.t('Fußende'),u,137,v,tx,109,tz,.9])
      });
    }
    return list
  }
  enter(i,list=this.tourViews(),framing=null){
    if(!this.model||!list?.length||!this.renderer)return;
    cancelAnimationFrame(this.flight);this.frame=null;
    if(!list[i])i=0;
    this.viewIndex=i;this.viewWall=list[i].wallKey;
    const [,x,y,z,tx,ty,tz,zoom=1]=list[i];
    this.eye=new T.Vector3(x,y,z);this.angle=Math.atan2(tx-x,z-tz);
    this.pitch=Math.atan2(ty-y,Math.hypot(tx-x,tz-z));this.zoom=zoom;
    if(framing){
      this.eye.y=framing.height??y;
      this.angle=framing.angle;this.pitch=framing.pitch;this.zoom=framing.zoom
    }
    this.lens=new T.PerspectiveCamera(70,1,1,4100);
    const bar=this.$('#angles');bar.replaceChildren();
    const cameras=document.createElement('div');cameras.className='cameras';
    [this.t('Etage'),...list.map(v=>v[0])].forEach((caption,k)=>{
      const b=document.createElement('button');b.textContent=caption;
      b.classList.toggle('active',k===i+1);
      if(list[k-1]?.wallKey)b.title=caption;
      b.setAttribute('aria-pressed',String(k===i+1));
      b.onclick=()=>k?this.enter(k-1):this.leave();(k?cameras:bar).append(b)
    });
    bar.append(cameras);this.mode(true);
    const active=cameras.children[i];
    cameras.scrollLeft=Math.max(0,active.offsetLeft-(cameras.clientWidth-active.offsetWidth)/2);
    this.draw()
  }
  isTree(object,point){
    const tree=this.treeModel;
    return !!tree&&object.parent===tree.group&&Math.hypot(point.x-tree.pos.x,point.z-tree.pos.z)<=tree.radius+8
  }
  // A fingertip covers several branches and gaps. Nearby rays keep walls in
  // front of the tree opaque, which a larger invisible target would not.
  nearTree(e,f,ray,shown){
    const tree=this.treeModel;
    if(!tree||ray.ray.distanceSqToSegment(tree.pos.clone().setY(0),tree.pos)>(tree.radius*2.5)**2)return false;
    const cam=this.eye?this.lens:this.camera,near=new T.Raycaster();
    for(let k=0;k<8;k++){
      const a=k*Math.PI/4,x=e.clientX+Math.cos(a)*14,y=e.clientY+Math.sin(a)*14;
      near.setFromCamera(new T.Vector2((x-f.left)/f.width*2-1,1-(y-f.top)/f.height*2),cam);
      const hit=near.intersectObjects(this.scene.children,true).find(({object})=>object.isMesh&&shown(object));
      if(hit&&this.isTree(hit.object,hit.point))return true
    }
    return false
  }
  pickTree(e){
    const tree=this.treeModel,id=this.rooms[tree.room].treeLight;
    if(id){this.moreInfo(id);return true}
    if(!this.h?.user?.is_admin||!this.edits)return false;
    this.select(tree.room);
    this.editor.tab='devices';
    this.editor.open().then(()=>{
      const target=this.draft&&this.editor.linkTargets().find(t=>t.key==='treeLight');
      if(target)this.editor.link(target)
    });
    return true
  }
  // A click without dragging opens the room under the pointer.
  pick(e){
    if(!this.parts||!this.renderer||e.target.closest('button'))return;
    const f=this.$('figure').getBoundingClientRect(),ray=new T.Raycaster();
    ray.setFromCamera(new T.Vector2((e.clientX-f.left)/f.width*2-1,1-(e.clientY-f.top)/f.height*2),this.eye?this.lens:this.camera);
    const shown=o=>{for(;o;o=o.parent)if(!o.visible)return false;return true};
    for(const {object,point} of ray.intersectObjects(this.scene.children,true)){
      if(!object.isMesh||!shown(object))continue;
      if(this.isTree(object,point)&&this.pickTree(e))return;
      let owner=object;
      while(owner&&!owner.userData.item&&!owner.userData.entity)owner=owner.parent;
      const item=owner?.userData.item;
      const id=owner?.userData.entity||item?.status||item?.contact||item?.cover;
      if(id&&this.h?.states[id]){this.moreInfo(id);return}
      if(e.pointerType==='touch'&&this.nearTree(e,f,ray,shown)&&this.pickTree(e))return;
      if(this.eye||this.site)return;
      const j=this.parts.findIndex(p=>p.pts&&containsPoint(p.pts,point.x,point.z));
      if(j>=0){this.open(j);return}
    }
  }
  // Fly the overview camera into the room, then switch to its interior view when one exists.
  open(j){
    if(this.site||this.eye||!this.renderer){this.select(j);return}
    const part=this.parts[j],r=this.rooms[j],target=part.area.clone().expandByScalar(45);
    const interior=this.hasInterior(j),same=this.frame&&this.index===j;
    this.select(j);
    if(!interior&&same){this.fly(this.whole(),()=>this.frame=null);return}
    this.fly(target,()=>{if(interior){this.frame=null;this.enterRoom()}})
  }
  cameraPose(){
    return {angle:this.angle,pitch:this.pitch,zoom:this.zoom,pan:this.pan,frame:this.frame}
  }
  moveCamera(to,duration=360,done,from=this.cameraPose()){
    cancelAnimationFrame(this.flight);
    const finish=()=>{
      this.flight=null;
      Object.assign(this,to);this.finishMotion();done?.()
    };
    if(this.draft||!this.smooth||matchMedia('(prefers-reduced-motion: reduce)').matches){
      finish();return
    }
    // A turn across north should take the short way, even after several full rotations.
    const delta=to.angle-from.angle,turn=Math.atan2(Math.sin(delta),Math.cos(delta));
    const box=from.frame!==to.frame&&!this.site&&!this.eye;
    const startBox=box&&(from.frame||this.whole()),endBox=box&&(to.frame||this.whole());
    const start=performance.now();
    const step=now=>{
      const t=Math.max(0,(now-start)/duration);
      if(t>=1){finish();return}
      const k=t*t*(3-2*t);
      this.angle=from.angle+turn*k;
      this.pitch=T.MathUtils.lerp(from.pitch,to.pitch,k);
      this.zoom=from.zoom*Math.pow(to.zoom/from.zoom,k);
      this.pan=from.pan.map((x,i)=>T.MathUtils.lerp(x,to.pan[i],k));
      if(box)this.frame=new T.Box3(startBox.min.clone().lerp(endBox.min,k),startBox.max.clone().lerp(endBox.max,k));
      this.drawMovingCamera(now);this.flight=requestAnimationFrame(step)
    };
    step(start)
  }
  fly(target,done){
    this.moveCamera({angle:this.angle,pitch:Math.max(this.pitch,1.12),zoom:1,pan:[0,0],frame:target},520,done)
  }
  leave(){this.eye=null;this.setCard(false);this.mode(false);this.reset()}
  tintPresence(part){
    if(!part.floorLight)return;
    const glow=part.base.material.emissive.copy(part.floorLight);
    if(!this.inRoom&&!this.draft&&part.signal)glow.add(new T.Color(part.signal).multiplyScalar(.16))
  }
  updateHeatmap(force=false){
    const button=this.$('#heatmap'),scale=this.$('#scale');
    button.hidden=!!(this.site||this.inRoom||this.draft||!this.renderer);
    const enabled=!!this.heatmap&&!button.hidden;
    if(!enabled&&!this.thermalActive)return false;
    const values=enabled?this.rooms.map(r=>this.roomClimate(r).t):[];
    const fahrenheit=this.h?.config?.unit_system?.temperature==='°F';
    const key=JSON.stringify([fahrenheit,values]);
    if(!force&&key===this.thermalKey)return false;
    this.thermalKey=key;this.thermalActive=enabled;
    button.setAttribute('aria-pressed',String(enabled));scale.hidden=!enabled;
    this.$('main').classList.toggle('thermal',enabled);
    if(force||this.scaleFahrenheit!==fahrenheit){
      this.scaleFahrenheit=fahrenheit;
      scale.firstChild.textContent=fahrenheit?this.t('≤ 60,8 °F'):'≤ 16 °C';
      scale.lastChild.textContent=fahrenheit?this.t('≥ 78,8 °F'):'≥ 26 °C'
    }
    if(this.site)return true;
    this.parts.forEach((part,i)=>{
      const {label,pts}=part,value=values[i];
      if(!force&&part.temperature===value&&part.fahrenheit===fahrenheit)return;
      part.temperature=value;part.fahrenheit=fahrenheit;
      if(part.overlay)part.overlay.visible=false;
      label.style.removeProperty('--temperature');
      if(!enabled){part.reading?.remove();return}
      if(!part.reading){
        part.reading=document.createElement('span');part.reading.className='reading'
      }
      const reading=part.reading;
      reading.textContent=value===null?'–':temperature(this.h,value);
      reading.setAttribute('aria-label',value===null?this.t('Kein Temperaturwert'):reading.textContent);
      if(!reading.parentNode)label.append(reading);
      if(value===null)return;
      const tint=thermalColor(fahrenheit?(value-32)/1.8:value);
      label.style.setProperty('--temperature','#'+tint.getHexString());
      // An independent surface keeps imported floors, textures and lighting intact.
      if(!part.overlay){
        const shape=new T.Shape(pts.map(([x,z])=>new T.Vector2(x,-z)));
        const overlay=part.overlay=new T.Mesh(new T.ShapeGeometry(shape),
          new T.MeshBasicMaterial({transparent:true,opacity:.64,depthWrite:false,toneMapped:false}));
        overlay.rotation.x=-Math.PI/2;overlay.position.y=3;overlay.raycast=()=>{};
        this.scene.add(overlay)
      }
      part.overlay.material.color.copy(tint);part.overlay.visible=true
    });
    return true
  }
  tintFloors(){
    this.updateHeatmap(true);
    this.parts.forEach(({base},k)=>{
      this.tintPresence(this.parts[k]);
      const selected=this.card&&k===this.index&&!this.inRoom&&!this.draft;
      base.material.color.setHex(selected?0x83cdbc:base.material.map?0xffffff:0xd8c6aa)
    })
  }
  // Show or hide the room card and slide the model into the space that remains.
  setCard(open){
    this.closeDevice();
    this.card=open;this.$('main').classList.toggle('open',open);this.$('#info').setAttribute('aria-expanded',open);
    if(!this.site){
      this.tintFloors();
      this.parts.forEach(({label},k)=>label.classList.toggle('active',open&&k===this.index))
    }
    cancelAnimationFrame(this.slide);
    const from=this.shift||0,to=open?1:0,start=performance.now(),time=matchMedia('(prefers-reduced-motion: reduce)').matches?0:320;
    const step=now=>{
      const t=time?Math.max(0,Math.min(1,(now-start)/time)):1;
      this.shift=from+(to-from)*(1-(1-t)**3);this.redraw();
      if(t<1)this.slide=requestAnimationFrame(step)
    };
    if(from===to)this.draw();else this.slide=requestAnimationFrame(step)
  }
  // One extra pass at most. Only the closest front-facing mirror in this room
  // receives the live image. The other mirrors keep their ordinary finish.
  renderInterior(lens){
    const renderer=this.renderer,scene=this.scene;
    let face,eye,halfW,halfH,nearest=Infinity;
    if(!this.motion&&!this.site&&this.furniture?.visible){
      lens.updateMatrixWorld();
      const view=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(lens.projectionMatrix,lens.matrixWorldInverse));
      for(const group of this.furniture.children){
        const {mirror,item}=group.userData;
        if(!mirror||!mirror.mesh.visible||!group.visible||!containsPoint(this.parts[this.index].pts,item.x,item.z))continue;
        mirror.mesh.updateWorldMatrix(true,false);
        const local=group.worldToLocal(lens.position.clone()).sub(mirror.center);
        if(local.z<1||local.lengthSq()>=nearest||!view.intersectsObject(mirror.mesh))continue;
        face=mirror.mesh;eye=local;halfW=mirror.width/2;halfH=mirror.height/2;nearest=local.lengthSq()
      }
    }
    if(!face)return renderer.render(scene,lens);
    if(!this.reflection){
      const target=new T.WebGLRenderTarget(512,384);
      target.texture.repeat.x=-1;target.texture.offset.x=1;
      const material=new T.MeshBasicMaterial({map:target.texture});
      this.reflection={target,material,camera:new T.PerspectiveCamera()}
    }
    const {target,material,camera}=this.reflection,group=face.parent;
    // The mirror itself is the near plane of an asymmetric viewing frustum.
    // Looking along local +Z reverses X, compensated by the texture transform.
    camera.position.copy(lens.position).addScaledVector(group.getWorldDirection(new T.Vector3()),-2*eye.z);
    group.getWorldQuaternion(camera.quaternion);camera.rotateY(Math.PI);
    camera.near=eye.z;camera.far=eye.z+lens.far;
    camera.projectionMatrix.makePerspective(eye.x-halfW,eye.x+halfW,halfH-eye.y,-halfH-eye.y,camera.near,camera.far);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    const previous=renderer.getRenderTarget(),original=face.material;
    try{
      face.visible=false;renderer.setRenderTarget(target);renderer.render(scene,camera)
    }finally{
      renderer.setRenderTarget(previous);face.visible=true
    }
    try{
      face.material=material;renderer.render(scene,lens)
    }finally{face.material=original}
  }
  // The camera and picking always use CSS pixels. Only the WebGL buffer changes.
  drawMovingCamera(now=performance.now(),continuous=false){
    if(this.draft){this.redraw();return}
    const m=this.motion??={last:now,slow:0,limit:this.saver?450000:1500000};
    // Avoid reallocating the buffer every frame. Step down only once per gesture.
    if(now-m.last>45)m.slow++;
    else m.slow=0;
    if(m.slow>=4&&!this.saver)m.limit=700000;
    if(this.saver||m.slow>=4)this.classList.add('gliding');
    m.last=now;
    clearTimeout(this.settle);
    this.redraw();
    if(!continuous)this.settle=setTimeout(()=>{
      // On a slow GPU the next input frame may already be queued.
      if(!this.cameraQueued)this.finishMotion();
      else this.settle=setTimeout(()=>this.finishMotion(),240)
    },240)
  }
  finishMotion(){
    clearTimeout(this.settle);
    this.motion=null;this.classList.remove('gliding');
    this.redraw()
  }
  // Coalesce camera input and sensor updates, keeping editor picking synchronous.
  queueView(moving=true){
    if(moving)this.cameraQueued=true;
    if(this.draft){this.redraw();return}
    this.viewFrame??=requestAnimationFrame(()=>{
      this.viewFrame=null;
      if(this.cameraQueued)this.drawMovingCamera();else this.redraw()
    })
  }
  redraw(){this.draw(false)}
  draw(shadows=true){
    this.cameraQueued=false;
    // A synchronous scene update also presents any queued camera changes.
    if(this.viewFrame!=null){cancelAnimationFrame(this.viewFrame);this.viewFrame=null}
    if(!this.renderer||!this.parts)return;
    if(!this.site&&this.contacts){
      this.contacts.visible=this.shadows&&!this.motion;
      if(this.draft&&shadows)this.contacts.userData.sync()
    }
    if(shadows||(!this.motion&&this.shadowPending)){
      this.renderer.shadowMap.needsUpdate=true;this.shadowPending=false
    }
    const f=this.$('figure'),w=f.clientWidth,h=f.clientHeight;if(!w||!h)return;
    const cam=this.camera,a=this.angle,p=this.pitch,view=this.frame||(this.site?null:this.whole()),W=this.site?770:view.max.x-view.min.x,D=this.site?1020:view.max.z-view.min.z;
    const full=Math.min(devicePixelRatio,2);
    const ratio=this.motion?Math.min(full,Math.sqrt(this.motion.limit/(w*h))):full;
    if(this.width!==w||this.height!==h||this.renderer.getPixelRatio()!==ratio){
      this.renderer.setDrawingBufferSize(w,h,ratio);this.width=w;this.height=h
    }
    if(this.eye){
      // Centre the view on the area next to or above the open room card and below the title of the phone.
      const small=w<760&&!(h<500&&w>=560),k=this.shift||0,top=small?60*k:0,fw=small?w:w-316*k,fh=small?h-top-h*.46*k:h;
      const lens=this.lens;lens.aspect=fw/fh;lens.fov=Math.max(40,Math.min(98,(this.site?85:78)/Math.sqrt(lens.aspect)/this.zoom));
      lens.position.copy(this.eye);lens.rotation.set(p,-a,0,'YXZ');lens.setViewOffset(fw,fh,0,-top,w,h);
      this.editor?.preview?.syncSight?.();
      this.renderInterior(lens);this.positionMarkers(lens,w,h);return
    }
    if(!this.site&&this.garden3d?.userData.clearView(a,p)){
      if(this.motion)this.shadowPending=true;
      else this.renderer.shadowMap.needsUpdate=true
    }
    const bearing=a+(this.site?0:(this.api.siteYaw||0));
    this.$('#north span').style.transform='rotate('+Math.atan2(Math.sin(bearing),Math.cos(bearing)*Math.sin(p))+'rad)';
    const c=this.site?new T.Vector3(0,30,0):view.getCenter(new T.Vector3()).setY(28);
    cam.position.set(Math.sin(a)*Math.cos(p),Math.sin(p),Math.cos(a)*Math.cos(p)).multiplyScalar(3000).add(c);cam.lookAt(c);
    // Keep the model clear of the title, the dock and an open room card.
    const flat=h<500&&w>=560,small=!flat&&w<760;
    // Status bar and home indicator of the phone, as resolved by the style sheet.
    if(small)this.safe=[parseFloat(getComputedStyle(this.$('header')).paddingTop)-8,parseFloat(getComputedStyle(this.$('nav')).bottom)||this.safe?.[1]||12];
    const k=this.shift||0,left=small?0:flat?110:64,right=small?0:flat?220+100*k:64+290*k,top=small?this.safe[0]+122-50*k:flat?14:64,rest=small?this.safe[1]+(this.site?166:118):flat?(this.site?116:66):84,bottom=small?rest+(h*.46+16-rest)*k:rest;
    const fw=Math.max(120,w-left-right),fh=Math.max(120,h-top-bottom),mx=left+fw/2,my=top+fh/2,cx=mx+this.pan[0],cy=my+this.pan[1];this.middle=[mx,my];
    const X=Math.abs(Math.cos(a)),Z=Math.abs(Math.sin(a)),scale=1.06*Math.max((W*X+D*Z)/fw,((W*Z+D*X)*Math.sin(p)+130*Math.cos(p))/fh)/this.zoom;
    Object.assign(cam,{left:-cx*scale,right:(w-cx)*scale,top:cy*scale,bottom:(cy-h)*scale});cam.updateProjectionMatrix();
    this.renderer.render(this.scene,cam);
    // On a phone the largest rooms are labelled first. A label without space near its room is left out;
    // the room still opens with a tap on its floor and the label returns when zooming in.
    const used=[],dense=(small||flat)&&!this.site,upper=dense?(small?top-14:0):0,lower=dense?h-bottom+(small?8:0):h,size=p=>p.area?(p.area.max.x-p.area.min.x)*(p.area.max.z-p.area.min.z):0;
    const parts=dense?[...this.parts].sort((a,b)=>b.label.classList.contains('active')-a.label.classList.contains('active')||size(b)-size(a)):this.parts;
    // Read every label before positioning any of them to avoid forcing a
    // fresh layout for each room during a drag.
    for(const part of parts){
      part.halfWidth=part.label.offsetWidth/2+2;part.halfHeight=part.label.offsetHeight/2+2
    }
    for(const {pos,label,halfWidth:rw,halfHeight:rh} of parts){
      let v=pos.clone().project(cam),x=(v.x+1)*w/2,y=(1-v.y)*h/2;
      // While zoomed in, labels of rooms outside the view are hidden instead of piling up at the edges.
      const away=(this.frame||this.zoom>1.02)&&(Math.abs(v.x)>1.02||Math.abs(v.y)>1.02||y<upper||y>lower);
      x=Math.max(rw,Math.min(w-rw,x));let free=false;
      if(!away)for(let step of dense?[0,.5,-.5,1,-1]:[0,1,-1,2,-2,3,-3,4,-4]){
        const cy=y+step*rh*2;
        if(cy>upper+rh&&cy<lower-rh&&!used.some(([u,v,r])=>Math.abs(u-x)<rw+r&&Math.abs(v-cy)<2*rh)){y=cy;free=true;break}
      }
      label.style.visibility=away||dense&&!free?'hidden':'';
      if(!away&&(free||!dense))used.push([x,y,rw]);label.style.left=x+'px';label.style.top=y+'px'
    }
    this.positionMarkers(cam,w,h,used)
  }
  // Entities of a room: its HA area (entity area first, device area as fallback) plus the areas or
  // entity IDs listed under "extra" in the plan. The index is built once per registry update.
  entitiesOf(r,all=false){
    const h=this.h;if(!h||!r)return [];
    if(!this.areaIndex||this.registry!==h.entities||this.deviceRegistry!==h.devices){
      this.registry=h.entities;this.deviceRegistry=h.devices;this.areaIndex={};
      const all=Object.values(h.entities||{}),name=id=>h.states[id]?.attributes.friendly_name||'';
      const thermostats=new Set(all.filter(e=>e.entity_id.startsWith('climate.')&&e.device_id).map(e=>e.device_id));
      for(const e of all){
        const id=isDevice(e,h.states[e.entity_id])&&(e.area_id||h.devices?.[e.device_id]?.area_id);
        // Thermostats repeat the state of the real window contacts.
        if(!id||(thermostats.has(e.device_id)&&e.entity_id.startsWith('binary_sensor.')))continue;
        (this.areaIndex[id]??=[]).push(e.entity_id)
      }
      // The same device connected a second time through Matter.
      for(const [id,list] of Object.entries(this.areaIndex)){
        const known=new Set(list.map(e=>e.split('.')[0]+name(e)));
        this.areaIndex[id]=list.filter(e=>!(name(e).endsWith(' (Matter)')&&known.has(e.split('.')[0]+name(e).slice(0,-9))))
      }
    }
    const ids=new Set(this.areaIndex[r.area]||[]);
    for(const x of Array.isArray(r.extra)?r.extra:[])for(const id of x.includes('.')?[x]:this.areaIndex[x]||[])ids.add(id);
    // A linked strip may belong to another HA area. Show its light once per room.
    for(const p of this.placed||[])if(p.room===r&&p.entity)ids.add(p.entity);
    if(r.skylight)ids.add(r.skylight);
    if(r.treeLight)ids.add(r.treeLight);
    if(r.ceilingLight)ids.add(r.ceilingLight);
    if(!all&&r.hide)for(const id of r.hide)ids.delete(id);
    return [...ids].map(id=>h.states[id]).filter(Boolean)
  }
  // Share one frame across all moving leaves and blinds. A new sensor value
  // starts from the displayed fraction, even when the direction reverses.
  motions=new Map();
  finishOpenings(){
    cancelAnimationFrame(this.motionFrame);this.motionFrame=null;
    for(const motion of this.motions.values())motion.apply(motion.to);
    this.motions.clear()
  }
  moveOpening(object,to,duration,paint,known=true){
    const from=object.userData.openFraction,active=this.motions.get(object);
    const apply=value=>{object.userData.openFraction=value;paint(value)};
    if(!known||from==null||from===to||!this.inRoom||this.draft||document.hidden||
        matchMedia('(prefers-reduced-motion: reduce)').matches){
      this.motions.delete(object);apply(to);return
    }
    if(active?.to===to){active.apply=apply;return}
    this.motions.set(object,{from,to,apply,start:performance.now(),duration:Math.max(100,duration*Math.abs(to-from))});
    if(this.motionFrame==null)this.motionFrame=requestAnimationFrame(this.stepOpenings)
  }
  stepOpenings=now=>{
    this.motionFrame=null;
    if(document.hidden||this.draft||matchMedia('(prefers-reduced-motion: reduce)').matches)this.finishOpenings();
    for(const [object,{from,to,apply,start,duration}] of this.motions){
      const t=T.MathUtils.clamp((now-start)/duration,0,1);
      if(t===1){apply(to);this.motions.delete(object)}
      else apply(from+(to-from)*t*t*(3-2*t))
    }
    this.indoorLight();
    // Refresh expensive shadow maps only once at the final position.
    this.draw(!this.motions.size);
    if(this.motions.size)this.motionFrame=requestAnimationFrame(this.stepOpenings)
  };
  updateWindows(){
    if(!this.panes?.length)return false;
    const states=this.h?.states||this.snapshot||{},values=new Map();
    for(const {room} of this.panes){
      if(values.has(room))continue;
      const entities=new Map(this.entitiesOf(room).map(s=>[s.entity_id,s]));
      if(room.live)for(const [id] of this.plan[0].living||[]){
        if(states[id])entities.set(id,{...states[id],entity_id:id})
      }
      const positions=[],color=new T.Color(0);
      let power=0;
      for(const s of withoutGroups([...entities.values()])){
        if(isBlind(s)){
          const pos=coverPosition(s);if(pos!==null)positions.push(pos)
        }
        if(s.entity_id.startsWith('light.')&&s.state==='on'){
          const b=(s.attributes.brightness??255)/255;
          color.add(lightColor(s.attributes).multiplyScalar(b));power+=b
        }
      }
      if(power)color.multiplyScalar(1/power);
      const open=positions.length?positions.reduce((a,b)=>a+b)/positions.length/100:1;
      values.set(room,{open,color,opacity:this.night*Math.min(1,power)})
    }
    const items=(this.draft||this.edits)?.items;
    if(this.coverItems!==items||this.coverPanes!==this.panes){
      this.coverItems=items;this.coverPanes=this.panes;
      const linked=items?.filter(item=>item.cover)||[];
      for(const p of this.panes)p.blind.userData.entity=paneCover(p,linked)
    }
    const positions=this.panes.map(p=>{
      const id=p.blind.userData.entity;
      return id?(coverPosition(states[id])??100)/100:values.get(p.room).open
    });
    const key=JSON.stringify([[...values.values()],positions]);
    if(key===this.windowKey)return false;
    this.windowKey=key;
    for(const [i,{room,blind,glow,y,h}] of this.panes.entries()){
      const {color,opacity}=values.get(room),open=positions[i];
      if(glow){glow.material.color.copy(color).multiplyScalar(1.25);glow.material.opacity=opacity}
      const pane=this.panes[i],id=blind.userData.entity;
      this.moveOpening(blind,open,480,value=>{
        pane.openness=value;
        blind.visible=value<1;blind.scale.y=h*(1-value);blind.position.y=y+h*value/2;
        blind.material.map.repeat.y=blind.scale.y/5;
        if(glow){
          glow.visible=value>0&&opacity>0;glow.scale.y=h*value;glow.position.y=y-h*(1-value)/2
        }
      },!id||coverPosition(states[id])!==null)
    }
    return true
  }
  // Only transfer camera data. Never copy arbitrary fields from browser storage or a file.
  portableView(v){
    const vector=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(x=>Number.isFinite(x)&&Math.abs(x)<=1e6);
    if(typeof v?.name!=='string'||!v.name.trim()||v.name.length>40||
      !vector([v.angle,v.pitch,v.zoom],3)||Math.abs(v.pitch)>Math.PI/2||v.zoom<.1||v.zoom>10||
      !vector(v.pan,2)||v.pan.some(x=>Math.abs(x)>5))return null;
    const site=v.floor===null,room=this.plan.find(f=>f.key===v.floor)?.rooms.find(r=>r.key===v.room);
    if(site?!(this.plan[0].site&&this.api.makeSite):!room)return null;
    if(v.wallKey!=null&&(site||!v.eye||typeof v.wallKey!=='string'||v.wallKey.length>100||
      !/^-?\d+(?:\.\d+)?(?:,-?\d+(?:\.\d+)?){3}$/.test(v.wallKey)))return null;
    if(v.eye!=null&&(!vector(v.eye,3)||!Number.isInteger(v.camera)||v.camera<(site?1:0)||
      v.camera>10000||(!site&&!room.views&&!v.wallKey)))return null;
    if(v.frame!=null&&(site||v.eye||!Array.isArray(v.frame)||v.frame.length!==2||
      !v.frame.every(a=>vector(a,3))||[0,2].some(i=>v.frame[1][i]<=v.frame[0][i])))return null;
    return {name:v.name.trim(),floor:v.floor,room:room?.key,start:v.start===true,card:v.card===true,
      eye:v.eye??undefined,camera:v.eye?v.camera:null,wallKey:v.wallKey??undefined,frame:v.frame??null,
      angle:v.angle,pitch:v.pitch,zoom:v.zoom,pan:v.pan}
  }
  viewTransfer(views,commit){
    const dialog=this.$('#favorites'),section=this.$('#viewTransfer'),file=this.$('#viewFile');
    const status=this.$('#transferStatus'),preview=this.$('#transferList'),apply=this.$('#applyViews');
    const download=this.$('#exportViews'),choose=this.$('#importViews');
    const format='harmony-3d-views-v1',limit=1024*1024;
    let pending=[];
    const reset=()=>{
      file.value='';pending=[];preview.replaceChildren();status.textContent='';apply.hidden=true
    };
    section.open=false;reset();download.disabled=!views.length;
    download.onclick=()=>{
      reset();
      const items=views.map(v=>this.portableView(v)).filter(Boolean);
      const blob=new Blob([JSON.stringify({format,views:items},null,2)],{type:'application/json'});
      if(!items.length||blob.size>limit){
        status.textContent=items.length?this.t('Die Datei wäre größer als 1 MB.'):this.t('Keine passenden Ansichten gefunden.');return
      }
      const link=document.createElement('a');
      link.href=URL.createObjectURL(blob);link.download='HArmony-3D-Ansichten.json';
      link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
      status.textContent=items.length+this.t(' von ')+views.length+this.t(' Ansichten exportiert.')
    };
    choose.onclick=()=>{reset();file.click()};
    file.onchange=async()=>{
      const selected=file.files[0];
      if(!selected)return;
      if(selected.size>limit){status.textContent=this.t('Die Datei darf höchstens 1 MB groß sein.');return}
      let data;
      try{data=JSON.parse(await selected.text())}catch{}
      if(!dialog.open||file.files[0]!==selected)return;
      if(data?.format!==format||!Array.isArray(data.views)){
        status.textContent=this.t('Bitte wähle eine HArmony-3D-Datei mit Lieblingsansichten.');return
      }
      const names=new Set(views.map(v=>v.name));
      let hasStart=views.some(v=>v.start),duplicates=0,invalid=0;
      for(const entry of data.views){
        const view=this.portableView(entry);
        if(!view){invalid++;continue}
        if(names.has(view.name)){duplicates++;continue}
        names.add(view.name);
        view.start=view.start&&!hasStart;hasStart||=view.start;
        pending.push(view);
        const item=document.createElement('li');
        item.textContent=view.name+(view.start?this.t(' (Startansicht)'):'');preview.append(item)
      }
      status.textContent=pending.length+this.t(' neu · ')+duplicates+this.t(' schon vorhanden · ')+invalid+this.t(' ungültig oder unpassend');
      apply.hidden=!pending.length;
      (pending.length?apply:status).scrollIntoView({block:'nearest'})
    };
    apply.onclick=()=>{
      if(!pending.length)return;
      if(commit([...views,...pending]))dialog.close()
    }
  }
  savedViews(){
    const key='views.v1.'+(this.h?.user?.id||'local'),snapshot=store(key);
    let views=[];
    try{
      const data=JSON.parse(snapshot);
      if(Array.isArray(data))views=data.filter(v=>typeof v?.name==='string')
    }catch{}
    return {key,snapshot,views}
  }
  openStartView(){
    // The panel, HA user and first non-zero layout may arrive in any order.
    if(this.startOpened||!this.ready||!this.renderer||!this.h?.user?.id)return;
    const figure=this.$('figure');
    if(!figure.clientWidth||!figure.clientHeight)return;
    this.startOpened=true;
    const view=this.savedViews().views.find(v=>v.start===true);
    if(view&&!this.draft)this.restoreView(view,true)
  }
  furnishingTransfer(dialog){
    const $=this.$,section=$('#furnishingTransfer'),file=$('#furnishingFile');
    const status=$('#furnishingStatus'),apply=$('#restoreFurnishing'),cancel=$('#cancelFurnishing');
    const download=$('#exportFurnishing'),choose=$('#importFurnishing');
    section.hidden=!this.h?.user?.is_admin||!this.h.callWS||!this.edits;
    if(section.hidden)return;
    const format='harmony-3d-furnishing',version=1,limit=8*1024*1024;
    const layout=this.plan.map(f=>[f.key,f.rooms.map(r=>[r.key,r.points])]);
    const roomsByKey=new Set(this.plan.flatMap(f=>f.rooms.map(r=>r.key)));
    if(this.plan[0].site)roomsByKey.add('@garden');
    let pending=null,token=0;
    const reset=(message='')=>{
      token++;pending=null;file.value='';status.textContent=message;
      apply.hidden=cancel.hidden=true;choose.disabled=download.disabled=false
    };
    section.open=false;reset();
    dialog.onclose=()=>reset();
    cancel.onclick=()=>reset(this.t('Abgebrochen. Die Einrichtung bleibt unverändert.'));
    download.onclick=async()=>{
      reset(this.t('Sicherung wird erstellt …'));
      const request=token;
      try{
        const {rooms,items}=await this.h.callWS({type:'harmony_3d/edits/get'});
        if(request!==token||!dialog.open)return;
        const blob=new Blob([JSON.stringify({format,version,layout,rooms,items})],{type:'application/json'});
        if(blob.size>limit){reset(this.t('Die Sicherung überschreitet 8 MB.'));return}
        const link=document.createElement('a');
        link.href=URL.createObjectURL(blob);link.download='HArmony-3D-Einrichtung.json';
        link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
        reset(this.t('Sicherung erstellt. ')+items.length+this.t(' Einrichtungseinträge.'))
      }catch{if(request===token)reset(this.t('Einrichtung konnte nicht geladen werden.'))}
    };
    choose.onclick=()=>{reset();file.click()};
    file.onchange=async()=>{
      const selected=file.files[0];reset();if(!selected)return;
      if(selected.size>limit){reset(this.t('Die Datei überschreitet 8 MB.'));return}
      const request=token;
      status.textContent=this.t('Sicherung wird geprüft …');
      try{
        const data=JSON.parse(await selected.text());
        if(request!==token||!dialog.open)return;
        if(data?.format!==format||data.version!==version){
          reset(this.t('Unbekanntes Sicherungsformat oder nicht unterstützte Version.'));return
        }
        if(!Array.isArray(data.items)||
           !data.rooms||typeof data.rooms!=='object'||Array.isArray(data.rooms))throw Error();
        const missing=Object.keys(data.rooms).filter(k=>!roomsByKey.has(k));
        for(const item of data.items){
          if(!this.plan.some(f=>f.key===item.floor))missing.push(item.floor);
          if(typeof item.type!=='string'||!Object.hasOwn(CATALOG,item.type))throw Error()
        }
        if(missing.length){reset(this.t('Fehlende Räume oder Etagen: ')+[...new Set(missing)].join(', '));return}
        if(JSON.stringify(data.layout)!==JSON.stringify(layout)){
          reset(this.t('Die Etagen oder Raumgrenzen passen nicht zum aktuellen Modell.'));return
        }
        const {rooms,items,revision,room_count,item_count}=await this.h.callWS({
          type:'harmony_3d/edits/preview',rooms:data.rooms,items:data.items
        });
        if(request!==token||!dialog.open)return;
        const links=new Set();
        for(const room of Object.values(rooms)){
          for(const id of [room.area,room.treeLight,room.ceilingLight,room.skylight,...(room.extra||[]),...(room.hide||[]),...Object.values(room.lights||{})])if(id)links.add(id)
        }
        for(const item of items)for(const id of [item.entity,item.contact,item.cover,item.status,item.remaining])if(id)links.add(id);
        const unknown=[...links].filter(id=>id.includes('.')?!this.h.states[id]:!this.h.areas?.[id]);
        status.textContent=this.t('Aktuell: ')+room_count+this.t(' Raumzuordnungen, ')+item_count+this.t(' Einrichtungseinträge.\n')+
          this.t('Sicherung: ')+Object.keys(rooms).length+this.t(' Raumzuordnungen, ')+items.length+this.t(' Einrichtungseinträge.\n')+
          (unknown.length?this.t('Fehlende Geräte oder Bereiche bleiben verknüpft: ')+unknown.join(', ')+'\n':'')+
          this.t('Die Sicherung ersetzt die gesamte Einrichtung auf allen Etagen für alle Nutzer.');
        pending={revision,rooms,items};apply.hidden=cancel.hidden=false;
        cancel.focus()
      }catch(error){
        if(request===token)reset(error?.code==='invalid_storage'?this.t('Gespeicherte Einrichtung nicht lesbar.'):
          this.t('Sicherung ungültig oder Prüfung fehlgeschlagen. Es wurde nichts gespeichert.'))
      }
    };
    apply.onclick=async()=>{
      if(!pending||!dialog.open)return;
      const reviewed=pending;reset(this.t('Wiederherstellung läuft …'));
      const request=token;
      choose.disabled=download.disabled=true;
      try{
        this.edits=await this.h.callWS({type:'harmony_3d/edits/save',...reviewed})
      }catch(error){
        if(request===token)reset(error?.code==='conflict'?
          this.t('Die Einrichtung wurde inzwischen geändert. Bitte die Datei erneut prüfen.'):
          this.t('Speichern fehlgeschlagen. Bitte den aktuellen Stand prüfen.'));
        return
      }
      if(request===token)reset(this.t('Einrichtung wiederhergestellt.'));
      if(this.ready&&!this.draft)this.applyEdits()
    }
  }
  deviceTest(){
    if(this.stopTest){this.stopTest();return}
    if(this.motion)this.finishMotion();
    const dialog=this.$('#favorites'),button=this.$('#testDevice'),output=this.$('#testResult');
    const fig=this.$('figure'),width=fig.clientWidth,height=fig.clientHeight,angle=this.angle;
    const results=[],times=[];
    let frame,last;
    const stop=(message=this.t('Test abgebrochen'))=>{
      cancelAnimationFrame(frame);
      document.removeEventListener('visibilitychange',abort);
      window.removeEventListener('resize',abort);
      dialog.removeEventListener('close',abort);
      this.stopTest=null;this.angle=angle;
      dialog.classList.remove('testing');button.textContent=this.t('Gerätetest starten');
      output.textContent=message;
      if(this.isConnected)this.finishMotion()
    };
    const abort=()=>stop();
    this.stopTest=abort;
    document.addEventListener('visibilitychange',abort);
    window.addEventListener('resize',abort);
    dialog.addEventListener('close',abort);
    dialog.classList.add('testing');button.textContent=this.t('Abbrechen');
    const tick=now=>{
      if(!dialog.open||width!==fig.clientWidth||height!==fig.clientHeight)return abort();
      if(last!=null)times.push(now-last);
      if(times.length===60){
        times.sort((a,b)=>a-b);
        results.push(this.t('Lauf ')+(results.length+1)+' · Median '+((times[29]+times[30])/2).toFixed(1)+
          ' ms · P95 '+times[56].toFixed(1)+this.t(' ms · über 50 ms ')+times.filter(t=>t>50).length+'/60');
        if(results.length===3){
          const canvas=this.renderer.domElement;
          const mode=this.saver?this.t('Sparmodus'):this.t('Automatik');
          return stop([(VERSION?VERSION+' · ':'')+width+' × '+height+' · DPR '+devicePixelRatio,
            mode+this.t(' · zuletzt ')+canvas.width+' × '+canvas.height+this.t(' Pixel'),...results].join('\n'))
        }
        times.length=0
      }
      if(!times.length)output.textContent=this.t('Durchlauf ')+(results.length+1)+this.t(' von 3');
      last=now;
      this.angle=angle+.35*Math.sin((times.length+1)*Math.PI/30);
      this.drawMovingCamera(now,true);frame=requestAnimationFrame(tick)
    };
    frame=requestAnimationFrame(tick)
  }
  favorites(){
    if(!this.renderer||this.draft)return;
    cancelAnimationFrame(this.flight);
    const dialog=this.$('#favorites'),list=this.$('#savedViews'),input=this.$('#viewName');
    const message=dialog.querySelector('[role=alert]'),start=this.$('#startView');
    let {key,snapshot,views}=this.savedViews();
    const replace=this.$('#replacePose'),cancel=this.$('#cancelView');
    const suggested=(this.site?this.$('h2').textContent:this.eye||this.frame?this.rooms[this.index].label:this.plan[this.floor].name).slice(0,40);
    let editing=null;
    const mode=view=>{
      editing=view;replace.checked=false;
      dialog.classList.toggle('modifying',!!view);
      this.$('#viewsTitle').textContent=view?this.t('Ansicht bearbeiten'):this.t('Lieblingsansichten');
      dialog.querySelector('p').textContent=view?this.t('Zum Umbenennen genügt ein neuer Name.'):this.t('Speichere den aktuellen Blickwinkel in diesem Browser.');
      cancel.hidden=this.$('#poseLabel').hidden=!view;
      input.value=view?.name??suggested;message.textContent='';
      if(dialog.open){dialog.scrollTop=0;input.select()}
    };
    cancel.onclick=()=>mode(null);
    const persist=next=>{
      if(store(key)!==snapshot){
        message.textContent=this.t('Die Liste wurde geändert. Öffne die Lieblingsansichten erneut.');return false
      }
      const data=JSON.stringify(next);
      if(store(key,data)===null){
        message.textContent=this.t('Der Browser konnte die Ansichten nicht speichern.');return false
      }
      snapshot=data;views=next;message.textContent='';return true
    };
    const sort=this.$('#sortViews'),actions=this.$('#orderActions');
    let order=null;
    const renderOrder=()=>{
      list.replaceChildren();
      order.forEach((v,i)=>{
        const row=document.createElement('div'),name=document.createElement('span');
        name.className='orderName';name.textContent=(i+1)+'. '+v.name;row.append(name);
        for(const step of [-1,1]){
          const button=document.createElement('button'),target=i+step;
          button.className='viewAction';button.disabled=target<0||target>=order.length;
          button.title=step<0?this.t('Nach oben'):this.t('Nach unten');
          button.setAttribute('aria-label',v.name+' '+button.title.toLowerCase()+this.t(' verschieben, Platz ')+(i+1)+this.t(' von ')+order.length);
          button.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M11 20V8l-5 5-1.5-1.5L12 4l7.5 7.5L18 13l-5-5v12z"/></svg>';
          if(step>0)button.firstChild.style.transform='rotate(180deg)';
          button.onclick=()=>{
            [order[i],order[target]]=[order[target],order[i]];
            renderOrder();
            const moved=list.children[target],same=moved.querySelectorAll('button')[step<0?0:1];
            (same.disabled?moved.querySelector('button:enabled'):same).focus()
          };
          row.append(button)
        }
        list.append(row)
      })
    };
    sort.onclick=()=>{
      order=[...views];message.textContent='';
      dialog.classList.add('sorting');actions.hidden=false;
      this.$('#viewsTitle').textContent=this.t('Reihenfolge');
      dialog.querySelector('p').textContent=this.t('Verschiebe deine Ansichten mit den Pfeilen.');
      renderOrder();dialog.scrollTop=0;list.querySelector('button:enabled').focus()
    };
    const render=()=>{
      dialog.classList.remove('sorting');actions.hidden=true;
      sort.hidden=views.length<2;
      this.viewTransfer(views,next=>{
        if(persist(next))return true;
        message.scrollIntoView({block:'nearest'});return false
      });
      this.$('#startLabel').hidden=!views.length||!this.h?.user?.id;
      start.replaceChildren(new Option(this.t('Standardübersicht'),''));
      for(const v of views)start.add(new Option(v.name,v.name));
      start.value=views.find(v=>v.start===true)?.name||'';
      list.replaceChildren();
      for(const v of views){
        const row=document.createElement('div'),go=document.createElement('button'),remove=document.createElement('button');
        go.textContent=v.name;
        go.onclick=()=>{
          if(this.restoreView(v))dialog.close();
          else message.textContent=this.t('Diese Ansicht passt nicht mehr zum Modell.')
        };
        const edit=document.createElement('button');
        edit.className=remove.className='viewAction';
        edit.title=this.t('Bearbeiten');edit.setAttribute('aria-label',v.name+this.t(' bearbeiten'));
        edit.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zm17.71-10.12a1 1 0 0 0 0-1.42l-2.42-2.42a1 1 0 0 0-1.42 0L15 5.16l3.75 3.75z"/></svg>';
        edit.onclick=()=>mode(v);
        remove.title=this.t('Löschen');remove.setAttribute('aria-label',v.name+this.t(' löschen'));
        remove.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M6 19a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V7H6zm13-15h-3.5l-1-1h-5l-1 1H5v2h14z"/></svg>';
        remove.onclick=()=>{
          if(remove.firstElementChild){remove.textContent=this.t('Bestätigen');remove.setAttribute('aria-label',v.name+this.t(' endgültig löschen'));return}
          if(persist(views.filter(other=>other!==v)))render()
        };
        row.append(go,edit,remove);list.append(row)
      }
    };
    const endOrder=()=>{
      order=null;mode(null);render();sort.focus()
    };
    this.$('#cancelOrder').onclick=endOrder;
    this.$('#saveOrder').onclick=()=>{
      if(persist(order))endOrder();
      else message.scrollIntoView({block:'nearest'})
    };
    start.onchange=()=>{
      persist(views.map(v=>({...v,start:start.value===v.name})));
      render()
    };
    mode(null);render();this.furnishingTransfer(dialog);
    dialog.onkeydown=e=>e.stopPropagation();
    this.$('#viewsClose').onclick=()=>dialog.close();
    dialog.querySelector('form').onsubmit=e=>{
      e.preventDefault();
      const name=input.value.trim();
      if(!name||views.some(v=>v!==editing&&v.name===name)){
        message.textContent=this.t('Bitte gib einen neuen Namen ein.');input.select();return
      }
      const view=editing&&!replace.checked?{...editing,name}:{name,start:editing?.start,...this.currentView()};
      if(persist(editing?views.map(v=>v===editing?view:v):[view,...views]))dialog.close()
    };
    dialog.showModal();input.select()
  }
  currentView(){
    const f=this.$('figure'),frame=this.frame;
    return {card:!!this.card,floor:this.site?null:this.plan[this.floor].key,room:this.rooms?.[this.index].key,
      camera:this.eye?this.viewIndex:null,eye:this.eye?.toArray(),wallKey:this.eye&&!this.site?this.viewWall:undefined,
      frame:frame?[frame.min.toArray(),frame.max.toArray()]:null,
      angle:this.angle,pitch:this.pitch,zoom:this.zoom,pan:[this.pan[0]/f.clientWidth,this.pan[1]/f.clientHeight]}
  }
  startTour(){
    if(!this.renderer||this.draft||this.tour||!this.ready)return;
    cancelAnimationFrame(this.flight);this.$('#sky').hidden=true;this.$('#sun').setAttribute('aria-expanded','false');
    this.tour=new Tour(this,T)
  }
  restoreView(v,initial=false){
    const vector=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(Number.isFinite);
    if(!vector([v.angle,v.pitch,v.zoom],3)||v.zoom<=0||!vector(v.pan,2)||
      (v.eye&&(!vector(v.eye,3)||!Number.isInteger(v.camera)||v.camera<0))||
      (v.frame&&(!Array.isArray(v.frame)||v.frame.length!==2||!v.frame.every(a=>vector(a,3)))))return false;
    // Never fly between rooms, through walls or across projection types.
    const sameFloor=v.floor===(this.site?null:this.plan[this.floor].key);
    const sameEye=v.eye?this.eye?.equals(new T.Vector3().fromArray(v.eye)):!this.eye;
    const from=sameFloor&&sameEye?this.cameraPose():null;
    if(v.floor===null){
      if(!this.plan[0].site||!this.api.makeSite)return false;
      if(!this.site)this.showSite();
      if(!from||this.viewIndex!==(v.camera??0))this.garden(v.eye&&this.site.cameras[v.camera-1]?v.camera:v.eye?1:0)
    }else{
      const floor=this.plan.findIndex(f=>f.key===v.floor),room=this.plan[floor]?.rooms.findIndex(r=>r.key===v.room);
      if(floor<0||room<0||v.eye&&!v.wallKey&&!this.plan[floor].rooms[room].views)return false;
      if(this.floor!==floor)this.build(floor);
      const walls=v.wallKey?this.wallViews(room):null;
      if(walls&&!walls.some(w=>w.key===v.wallKey))return false;
      const reuse=from&&room===this.index&&(!v.eye||(v.wallKey?this.viewWall===v.wallKey:this.viewIndex===v.camera));
      if(!reuse){this.eye=null;this.select(room,v.card===true)}
      if(!reuse&&v.eye){
        const list=this.tourViews();
        this.enter(v.wallKey?list.findIndex(a=>a.wallKey===v.wallKey):v.camera,list);
        if(!this.eye)return false
      }
    }
    if(this.card!==(v.card===true))this.setCard(v.card===true);
    if(v.eye)this.eye.fromArray(v.eye);
    const frame=v.frame?new T.Box3(...v.frame.map(a=>new T.Vector3().fromArray(a))):null;
    const f=this.$('figure');
    const pan=[v.pan[0]*f.clientWidth,v.pan[1]*f.clientHeight];
    const to={angle:v.angle,pitch:v.pitch,zoom:v.zoom,pan,frame};
    if(from&&!initial)this.moveCamera(to,460,null,from);
    else {Object.assign(this,to);this.draw()}
    return true
  }
  editGarden(){
    if(!this.h?.user?.is_admin||!this.edits||!this.site)return;
    const dialog=this.$('#gardenLights'),fields=this.$('#gardenFields'),message=dialog.querySelector('[role=alert]');
    const [cancel,save]=dialog.querySelectorAll('button'),{revision,items,rooms}=this.edits;
    const current=rooms['@garden']?.lights||{},states=this.h.states;
    const nearby=new Set(this.entitiesOf({extra:this.plan[0].outside}).map(s=>s.entity_id));
    const name=id=>states[id]?.attributes.friendly_name||id;
    const lights=Object.keys(states).filter(id=>id.startsWith('light.')&&!this.h.entities?.[id]?.hidden)
      .sort((a,b)=>Number(nearby.has(b))-Number(nearby.has(a))||name(a).localeCompare(name(b),this.t('de-DE')));
    fields.replaceChildren();message.textContent='';
    for(const [key,title] of Object.entries(GARDEN_LIGHTS)){
      const label=document.createElement('label'),select=document.createElement('select');
      label.textContent=this.t(title);select.name=key;select.add(new Option(this.t('Ohne Verknüpfung'),''));
      for(const id of lights)select.add(new Option(name(id)+' · '+id,id));
      if(current[key]&&!lights.includes(current[key]))select.add(new Option(current[key],current[key]));
      select.value=current[key]||'';label.append(select);fields.append(label)
    }
    cancel.onclick=()=>dialog.close();
    dialog.onkeydown=e=>e.stopPropagation();
    dialog.oncancel=e=>{if(save.disabled)e.preventDefault()};
    save.onclick=async()=>{
      const links={};
      for(const field of fields.children)if(field.lastChild.value)links[field.lastChild.name]=field.lastChild.value;
      const next={...rooms};
      if(Object.keys(links).length)next['@garden']={lights:links};else delete next['@garden'];
      cancel.disabled=save.disabled=true;
      try{
        this.edits=await this.h.callWS({type:'harmony_3d/edits/save',revision,items,rooms:next});
        dialog.close();this.applyEdits()
      }catch(error){
        if(error?.code==='conflict'){
          message.textContent=this.t('Die Zuordnungen wurden inzwischen geändert. Schließe das Fenster und öffne es erneut.');
          await this.loadEdits()
        }else message.textContent=this.t('Speichern fehlgeschlagen. Die Zuordnungen wurden nicht übernommen.')
      }finally{cancel.disabled=save.disabled=false}
    };
    dialog.showModal()
  }
  updateGarden(){
    if(!this.outdoor)return false;
    const {zones,scale}=this.outdoor,links=this.edits?.rooms?.['@garden']?.lights||{};
    const states=this.h?.states||{};
    const key=JSON.stringify(Object.keys(zones).map(k=>{
      const s=states[links[k]];
      return [links[k],s?.state,s?.attributes.rgb_color,s?.attributes.brightness]
    }));
    if(this.outdoor.key===key)return false;
    this.outdoor.key=key;
    for(const [k,{lens,glow,light}] of Object.entries(zones)){
      const id=links[k],s=states[id],on=s?.state==='on';
      const power=on?(s.attributes.brightness??255)/255:0;
      const tint=on?lightColor(s.attributes):new T.Color(0);
      lens.userData.entity=id;
      lens.material.emissive.copy(tint).multiplyScalar(power*2);
      glow.visible=power>0;glow.material.color.copy(tint);glow.material.opacity=power*.64;
      if(light){light.color.copy(tint);light.intensity=power*2800*scale**1.5}
    }
    return true
  }
  // Mark floors and rooms with active devices and switch the room lamps. Returns true after redrawing.
  activity(force){
    this.refreshMarkers();
    const temperaturesChanged=this.updateHeatmap(),windowsChanged=this.updateWindows(),changed=this.updateGarden()||windowsChanged;
    const h=this.h;if(!h||!this.plan)return false;
    const living=new Set((this.plan[0].living||[]).map(([id])=>id));
    const lit=new Set((this.placed||[]).filter(p=>p.lights.length||p.wash).map(p=>p.entity));
    if(this.treeModel)lit.add(this.rooms[this.treeModel.room].treeLight);
    const scan=r=>{
      const found={},lights=[];
      const entities=new Map(this.entitiesOf(r).map(s=>[s.entity_id,s]));
      if(r.live)for(const id of living)if(h.states[id])entities.set(id,h.states[id]);
      for(const s of withoutGroups([...entities.values()])){
        const kind=activity(s);if(!kind)continue;
        found[kind]=(found[kind]||0)+1;
        if(kind==='light'&&!(r.live&&living.has(s.entity_id))&&!lit.has(s.entity_id))lights.push([lightColor(s.attributes).getHex(),s.attributes.brightness??255])
      }
      // A switched ceiling lamp counts as a light, although switches otherwise do not.
      if(r.ceilingLight?.startsWith('switch.')&&h.states[r.ceilingLight]?.state==='on'){
        found.light=(found.light||0)+1;lights.push([0xffd29a,255])
      }
      return {found,lights}
    };
    const rooms=this.rooms&&!this.site?this.rooms.map(scan):[];
    const floors=this.plan.map(f=>f.rooms.some((r,i)=>(r.area||r.extra)&&
      (f.rooms===this.rooms?rooms[i]:scan(r)).found.light));
    // Explicit links also work for sensors outside the assigned HA area.
    for(const {room,item} of this.openings){
      const found=rooms[room]?.found;if(!found)continue;
      if(h.states[item.contact]?.state==='on')found.open ||= 1;
      const position=coverPosition(h.states[item.cover]);
      if(position!==null&&position<100)found.blind ||= 1
    }
    const lamps=(this.placed||[]).map(({entity,halo,bulb})=>{
      const preview=this.editor?.preview;
      if(preview?.targets.has(bulb.parent.userData.item)&&preview.mode!=='live'){
        return preview.mode==='off'||preview.brightness===0?null:[parseInt(preview.color.slice(1),16),preview.brightness/100]
      }
      if((halo||bulb.parent.userData.item.type==='mosaic')&&!entity&&this.draft)return [0xffd29a,.6];
      const s=entity&&h.states[entity];
      return s?.state==='on'?[lightColor(s.attributes).getHex(),(s.attributes.brightness??255)/255]:null
    });
    const appliances=this.appliances.map(({item})=>applianceState(h,item));
    const openings=this.openings.map(({item})=>[h.states[item.contact]?.state,coverPosition(h.states[item.cover])]);
    // The custom living room handles its own lamps and shutter. Include their
    // values here too, since dimming does not change the active device count.
    const liveLight=this.inRoom&&this.rooms[this.index]?.live?[...living].map(id=>{
      const s=h.states[id];
      if(id.startsWith('cover.'))return coverPosition(s);
      if(id.startsWith('light.')&&s?.state==='on')return [lightColor(s.attributes).getHex(),s.attributes.brightness]
    }):null;
    const roofStates=this.roofs.map(({room})=>{
      const ids=this.entitiesOf(room).filter(s=>s.entity_id.startsWith('binary_sensor.')&&
        /dachfenster|skylight|roof.window/i.test(s.entity_id+' '+s.attributes.friendly_name)&&
        ['window','opening',undefined].includes(s.attributes.device_class));
      const id=room.skylight??(ids.length===1?ids[0].entity_id:null);
      return [id,h.states[id]?.state]
    });
    const tree=this.treeModel;
    const litTree=!!tree&&h.states[this.rooms[tree.room].treeLight]?.state==='on';
    if(tree)tree.bulbs.visible=litTree;
    const ceilings=(this.fixtures||[]).map(f=>{
      const id=this.rooms[f.room].ceilingLight,s=id&&h.states[id];
      const on=s?.state==='on'?[lightColor(s.attributes).getHex(),(s.attributes.brightness??255)/255]:null;
      f.lit=!!on;f.shade.material.emissive.setHex(on?.[0]||0).multiplyScalar(on?.5+on[1]*.6:0);
      return [id,on]
    });
    this.showFixtures();
    const key=JSON.stringify([floors,rooms,lamps,ceilings,!!this.draft,appliances,openings,liveLight,roofStates,litTree,this.night>.5]);
    if(!force&&!changed&&key===this.signature){
      // A temperature overlay neither casts shadows nor changes device badges.
      if(temperaturesChanged)this.queueView(false);
      return temperaturesChanged
    }
    this.signature=key;
    this.$('nav').querySelectorAll('button').forEach((b,k)=>b.classList.toggle('lit',!!floors[k]));
    for(const {piece} of this.openings)renderOpening(piece,h.states,this.inRoom,!!this.draft,this);
    this.roofs.forEach(({frame,sash,marker},i)=>{
      const [id,state]=roofStates[i];
      frame.userData.entity=marker.userData.entity=id;
      this.moveOpening(sash,state==='on'?1:0,360,value=>sash.rotation.x=.29*value,state==='on'||state==='off');
      marker.visible=!!id;marker.material.color.setHex(state==='on'?0xe18b35:state==='off'?0x247966:0x85898b)
    });
    const running=new Map();
    this.appliances.forEach(({piece,room,item},i)=>{
      const {active,time}=appliances[i];
      for(const mesh of piece.children)if(mesh.material?.emissive)
        mesh.material.emissive.setHex(active?0x087354:0).multiplyScalar(.55);
      if(!active)return;
      if(!running.has(room))running.set(room,[]);
      running.get(room).push({name:this.t(CATALOG[item.type].name),time})
    });
    rooms.forEach(({found,lights},j)=>{
      const part=this.parts[j];if(!part?.label)return;
      const {label,lamp,base}=part;
      label.querySelectorAll('svg,.cycle').forEach(e=>e.remove());
      const color=new T.Color(0);let power=0;
      for(const [hex,b] of lights){color.add(new T.Color(hex).multiplyScalar(b/255));power+=b/255}
      if(power)color.multiplyScalar(1/Math.max(...color.toArray(),1e-3));
      label.classList.toggle('lit',!!found.light);
      label.classList.toggle('occupied',!!found.presence);
      label.classList.toggle('moving',!found.presence&&!!found.motion);
      for(const kind of Object.keys(ICONS).filter(k=>found[k]).reverse()){
        label.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24" aria-hidden="true">'+ICONS[kind]+'</svg>');
        label.firstChild.classList.add(kind);label.firstChild.style.fill=kind==='light'?'var(--on)':kind==='climate'?'#d0612b':'var(--soft)'
      }
      label.title=Object.entries(found).map(([k,n])=>n+'× '+{blind:this.t('Rollladen teilweise oder ganz geschlossen'),light:this.t('Licht an'),media:this.t('Wiedergabe'),climate:this.t('Heizt'),cooling:this.t('Kühlt'),drying:this.t('Entfeuchtet'),fan:this.t('Lüfter'),presence:this.t('Präsenz'),motion:this.t('Bewegung'),open:this.t('Geöffnet'),vacuum:this.t('Saugt')}[k]).join(', ');
      const cycles=running.get(j);
      if(cycles){
        const badge=document.createElement('span');badge.className='cycle';
        badge.textContent='▶ '+(cycles.length>1?cycles.length+this.t(' Geräte'):cycles[0].time||cycles[0].name);
        const info=cycles.map(c=>c.name+this.t(' läuft')+(c.time?' · '+c.time:'')).join(', ');
        badge.setAttribute('aria-label',info);label.title=[label.title,info].filter(Boolean).join(', ');label.append(badge)
      }
      label.setAttribute('aria-description',label.title);
      if(lamp){lamp.color.copy(power?color:new T.Color(0xffd29a));lamp.intensity=Math.min(power,3)*1500}
      if(base.material.emissive){
        base.material.emissive.copy(color).multiplyScalar(power?.05+.3*(this.night||0):0);
        part.floorLight=base.material.emissive.clone();
        part.signal=found.presence?0x158870:found.motion?0xc07b22:null;
        this.tintPresence(part)
      }
    });
    (this.placed||[]).forEach(({bulb,lights,halo,wash},i)=>{
      const [hex,b]=lamps[i]||[0,0];
      if(halo){
        halo.color.setHex(hex);halo.opacity=b*(wash?.24:.48);
        if(wash){wash.color.setHex(hex);wash.opacity=b*.74}
        bulb.material.color.setHex(b?0x191919:0xa9aba9);
        bulb.material.emissive.setHex(hex).multiplyScalar(1.6*b)
      }else if(bulb.parent.userData.item.type==='mosaic'){
        bulb.material.color.setHex(b?0x353535:0xd4d8df);
        const {spill}=bulb.parent.userData;
        spill.color.setHex(hex);spill.opacity=.32*b;
        bulb.material.emissive.setHex(hex).addScalar(.45*b).multiplyScalar(3.2*b)
      }else bulb.material.emissive.setHex(hex).multiplyScalar(b?.5+b*.6:0);
      for(const light of lights){
        let power=1500;
        if(wash)power=Math.min(24,bulb.scale.x/lights.length*.34);
        else if(halo)power=Math.min(135,bulb.scale.x/lights.length*1.6);
        else if(bulb.parent.userData.spill)power=light===lights[0]?(lights.length>1?260:340):95;
        light.color.setHex(hex);light.intensity=b*power
      }
    });
    this.indoorLight();
    this.roomStatus=rooms;this.summary(rooms[this.index]?.found);
    this.draw();return true
  }
  summary(found={}){
    const out=this.$('#summary');out.replaceChildren();if(this.site)return;
    const words={blind:[this.t('Rollladen (teilweise) zu'),this.t('Rollläden (teilweise) zu')],light:[this.t('Licht an'),this.t('Lichter an')],media:[this.t('Wiedergabe'),this.t('Wiedergaben')],climate:[this.t('Thermostat heizt'),this.t('Thermostate heizen')],cooling:[this.t('Gerät kühlt'),this.t('Geräte kühlen')],drying:[this.t('Gerät entfeuchtet'),this.t('Geräte entfeuchten')],fan:[this.t('Lüfter'),this.t('Lüfter')],presence:[this.t('Präsenz'),this.t('Präsenz')],motion:[this.t('Bewegung'),this.t('Bewegung')],open:[this.t('offen'),this.t('offen')],vacuum:[this.t('saugt'),this.t('saugen')]};
    for(const kind of Object.keys(ICONS).filter(k=>found[k])){
      const n=found[kind],tag=document.createElement('span');
      tag.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+ICONS[kind]+'</svg>';
      if(kind==='cooling'||kind==='drying')tag.style.color='var(--soft)';
      tag.append((kind==='presence'||kind==='motion'?'':n+' ')+words[kind][n>1?1:0]);out.append(tag)
    }
  }
  // Enable shadows on every solid mesh of the current scene and fit the sun's shadow camera to it.
  shade(){
    if(!this.scene||!this.sun)return;
    this.scene.traverse(o=>{if(o.isMesh&&!o.material?.isMeshBasicMaterial&&!o.material?.transparent){o.castShadow=true;o.receiveShadow=true}});
    const box=new T.Box3().setFromObject(this.scene),sphere=box.getBoundingSphere(new T.Sphere());
    this.focus=sphere.center;this.radius=Math.max(200,sphere.radius);
    const s=this.sun.shadow,cam=s.camera,R=this.radius;
    s.mapSize.set(2048,2048);s.bias=-.0004;s.normalBias=1.3;s.radius=this.site?1.5:2.1;
    Object.assign(cam,{left:-R,right:R,top:R,bottom:-R,near:1,far:R*5});cam.updateProjectionMatrix();
    if(!this.sun.target.parent)this.scene.add(this.sun.target);
    s.needsUpdate=true;this.sunlight(false)
  }
  // Diffuse daylight from the visible part of each window. Work in floor
  // coordinates so changing the camera never moves the source.
  indoorLight(){
    if(!this.inRoom||this.site||!this.hemi)return;
    const room=this.rooms[this.index],states=this.h?.states||this.snapshot||{};
    // Standalone snapshots store the entity ID only as the dictionary key.
    const state=id=>states[id]&&!states[id].entity_id?{...states[id],entity_id:id}:states[id];
    const day=1-this.night,sky=mix(0xbcd9ff,0xffd5a5,this.sunWarm*.78);
    const windows=this.panes.filter(p=>p.room===room);
    if(!windows.length)for(const {item,room:index} of this.openings){
      if(index!==this.index||item.type!=='window')continue;
      const profile=this.model?.windowProfile?.(item);
      const h=profile?profile.top-profile.bottom:116,y=profile?(profile.top+profile.bottom)/2:144;
      windows.push({localX:item.x,localZ:item.z,width:item.w,h,y,openness:(coverPosition(states[item.cover])??100)/100})
    }
    for(const roof of this.roofs)if(roof.room===room)windows.push({localX:roof.x,localZ:roof.z,y:roof.y,width:roof.w,h:roof.d,openness:1});
    const transmission=r=>{
      const panes=r===room?windows:this.panes.filter(p=>p.room===r);
      if(!panes.length){
        const ids=r.live?(this.plan[0].living||[]).map(([id])=>id):this.entitiesOf(r).map(s=>s.entity_id);
        for(const {item,room:index} of this.openings)if(this.rooms[index]===r&&item.cover&&!ids.includes(item.cover))ids.push(item.cover);
        const positions=ids.map(state).filter(s=>s&&isBlind(s)).map(coverPosition).filter(v=>v!==null);
        return positions.length?positions.reduce((a,b)=>a+b)/positions.length/100:1
      }
      let area=0,open=0;
      for(const p of panes){area+=p.width*p.h;open+=p.width*p.h*(p.openness??1)}
      return area?open/area:1
    };
    const open=transmission(room);
    for(const {light,room:r,power,color} of this.dayLamps){
      light.intensity=power*(.035+.965*day*transmission(r));
      light.color.copy(color).lerp(sky,.48)
    }
    if(this.fill){
      const pos=this.fill.position.set(0,0,0);
      let weight=0;
      for(const p of windows){
        const w=p.width*p.h*(p.openness??1);
        pos.x+=p.localX*w;pos.z+=p.localZ*w;pos.y+=p.y*w;weight+=w
      }
      const centre=new T.Vector3(room.x,165,room.y);
      if(weight)pos.divideScalar(weight).lerp(centre,.44);else pos.copy(centre);
      this.fill.color.copy(sky);
      this.fill.intensity=day*(windows.length?open*(215+165*Math.min(1,weight/22000)):185)
    }
    // Approximate diffuse reflection from the ceiling and floor. Count each
    // light once even when several LED sections share it.
    const ids=new Set(this.entitiesOf(room).map(s=>s.entity_id));
    if(room.live)for(const [id] of this.plan[0].living||[])ids.add(id);
    const bounce=new T.Color(0);let power=0;
    for(const s of withoutGroups([...ids].map(state).filter(Boolean))){
      if(!s.entity_id.startsWith('light.')||s.state!=='on')continue;
      const b=(s.attributes.brightness??255)/255;
      bounce.add(lightColor(s.attributes).multiplyScalar(b));
      power+=b
    }
    if(power)bounce.multiplyScalar(Math.min(.34,.17*power)/power);
    this.hemi.color.copy(mix(0x9caad0,0xfff8ea,day)).lerp(sky,.12*day).add(bounce);
    this.hemi.groundColor.copy(mix(0x62697e,0xd4bda4,day)).add(bounce.multiplyScalar(.65));
    this.hemi.intensity=.64+.34*day*open+.12*Math.min(2,power);
    this.sun.intensity=this.directSun*(.06+.16*open)
  }
  // Sun direction, colour and sky from the HA location and either the current or the chosen time.
  sunlight(redraw=true){
    if(!this.$||!this.sun)return;
    const $=this.$,h=this.h,date=new Date();
    if(this.clock!=null)date.setHours(0,this.clock,0,0);
    const lat=h?.config?.latitude??51.2,lon=h?.config?.longitude??10.4;
    const {elevation:el,azimuth:az}=solar(date,lat,lon),deg=el/RAD;
    const day=ease(-7,8,deg),warm=1-ease(2,30,deg),up=ease(-1,6,deg);
    this.night=1-day;
    const yaw=this.site?0:(this.api.siteYaw||0);
    const north=new T.Vector3(Math.sin(yaw),0,-Math.cos(yaw)),east=new T.Vector3(Math.cos(yaw),0,Math.sin(yaw));
    // Below the horizon a faint moonlight from the opposite side keeps the model readable.
    const [a,e]=up>0?[az,Math.max(el,5*RAD)]:[az+Math.PI,38*RAD];
    const dir=north.multiplyScalar(Math.cos(a)).add(east.multiplyScalar(Math.sin(a))).multiplyScalar(Math.cos(e)).setY(Math.sin(e)).normalize();
    const sun=this.sun,R=this.radius||800,focus=this.focus||new T.Vector3();
    sun.position.copy(focus).addScaledVector(dir,R*2.5);sun.target.position.copy(focus);sun.target.updateMatrixWorld();
    sun.color.copy(up>0?mix(0xfff4e2,0xff9550,warm*.85):new T.Color(0x9fb4ff));
    this.sunWarm=warm*day;
    sun.intensity=this.directSun=up>0?3.3*up*(1-.3*warm):.9*(1-day);
    const edges=this.model?.inside?.userData.edges;
    if(edges)edges.visible=this.shadows;
    sun.castShadow=this.shadows&&!!this.renderer;
    if(this.hemi){
      this.hemi.color.copy(mix(0x9aa9d6,0xfffaf1,day).lerp(new T.Color(0xffd3ad),warm*day*.4));
      this.hemi.groundColor.copy(mix(0x56617c,0xc0cddb,day));
      this.hemi.intensity=(.85+.65*day)*(this.inRoom?.55+.25*(1-day):1)
    }
    if(!redraw||!h)this.indoorLight();
    const sky=mix(0x1c2538,0xdcebfa,day).lerp(new T.Color(0xf5c49a),warm*day*.55);
    for(const roof of this.roofs||[])roof.sky.color.copy(sky);
    if(this.scene?.background?.isColor)this.scene.background.copy(sky);
    const light=mix(0x3a4864,0xfdfcf8,day).lerp(new T.Color(0xfbe1c4),warm*day*.5),dark=mix(0x161d2b,0xe0e6df,day).lerp(new T.Color(0xdcc3b0),warm*day*.4);
    this.classList.toggle('night',day<.45);
    $('article').style.background='radial-gradient(ellipse,#'+light.getHexString()+',#'+dark.getHexString()+')';
    const time=date.toLocaleTimeString(this.t('de-DE'),{hour:'2-digit',minute:'2-digit'});
    const compass=['N',this.t('NO'),this.t('O'),this.t('SO'),'S','SW','W','NW'][Math.round(az/RAD/45)%8];
    $('#time').textContent=time;this.overview();
    $('#sky output').textContent=time+' · '+(deg>0?this.t('Sonne ')+Math.round(deg)+'° '+compass:this.t('Nacht'));
    $('#sky input').value=this.clock??(date.getHours()*60+date.getMinutes());
    this.editor?.preview?.syncClock?.();
    $('#now').classList.toggle('active',this.clock==null);
    $('#shadows').classList.toggle('active',this.shadows);
    $('#shadows').hidden=!this.renderer;
    if(redraw&&this.site)this.updateWindows();
    if(redraw&&this.rooms&&this.activity(true))return;
    if(redraw)this.draw()
  }
  select(j,card=true){
    this.index=j;const r=this.rooms[j];this.$('select').value=j;this.$('h2').textContent=r.label;this.$('p').textContent=r.detail||'';
    if(this.eye&&this.hasInterior(j))this.enterRoom();
    else if(this.eye)this.leave();
    else {this.mode(false);this.draw()}
    this.setCard(card);this.summary(this.roomStatus?.[j]?.found);this.last=null;this.devices()
  }
  devices(){
    this.usage();
    const h=this.h,$=this.$,out=$('#devices');
    $('#edit').textContent=this.site?this.t('Außenbeleuchtung zuordnen'):this.t('Raum bearbeiten');
    $('#edit').hidden=!this.renderer||!this.edits||!h?.user?.is_admin;
    if(this.site&&!h)return;
    const r=this.site?{area:'',extra:[...this.plan[0].outside||[],...Object.values(this.edits?.rooms?.['@garden']?.lights||{})],title:this.t('Außenbereich')}:this.rooms[this.index];
    if(!this.site)$('#status').textContent=h?'':this.t(' · Lokale Vorschau');
    if(this.sync&&!this.site){
      const live=$('#live');
      const add=(id,name,state,enabled)=>live.append(this.row(id,name,state,(h?.states||this.snapshot||{})[id]?.state==='on',!!h&&enabled));
      if(this.sync(h?h.states:(this.snapshot||{}),add,live,r.live))this.draw();
      if(!h&&this.snapshot)$('#status').textContent=this.t(' · Momentaufnahme');
    }
    if(!h){out.textContent=r.area?this.t('Vorgesehener HA-Bereich · ')+r.area:this.t('Noch kein Bereich zugeordnet');return}
    const area=r.area,fixed=new Set(r.live?(this.plan[0].living||[]).map(([id])=>id):[]);
    this.climate(r);
    const linked=this.appliances.filter(a=>a.room===this.index);
    for(const {item} of linked)fixed.add(item.status);
    const links=[];
    for(const {room,item} of this.openings)if(room===this.index){
      for(const id of [item.contact,item.cover])if(id&&!fixed.has(id)){
        fixed.add(id);links.push(id)
      }
    }
    // Devices added by hand in the editor are never folded away.
    const added=new Set(r.base&&r.extra!==r.base.extra?r.extra.filter(id=>!r.base.extra?.includes(id)):[]);
    const metered=new Set(this.site?[]:this.consumers(r).map(e=>e.id));
    const all=this.entitiesOf(r).filter(s=>!fixed.has(s.entity_id)&&(added.has(s.entity_id)||!metered.has(s.entity_id))).map(s=>({s,rank:added.has(s.entity_id)&&rank(s)<0?20:rank(s),name:s.attributes.friendly_name||s.entity_id}))
      .sort((a,b)=>a.rank-b.rank||a.name.localeCompare(b.name,this.t('de-DE')));
    const main=all.filter(e=>e.rank>=0),more=all.filter(e=>e.rank<0);
    // Rebuild only when the set of devices changes. Otherwise a sensor update could swallow a tap.
    const key=JSON.stringify([this.floor,this.index,$('#edit').hidden,h.areas?.[area]?.name,links.map(id=>[id,h.states[id]?.attributes.friendly_name,!!h.states[id]]),linked.map(({item})=>[item.type,item.status,!!h.states[item.status]]),main.map(e=>e.s.entity_id),more.map(e=>e.s.entity_id)]);
    if(key!==this.last){
      this.last=key;this.rows=new Map();
      out.textContent=r.title||(area?(h.areas?.[area]?.name||area):this.t('Kein Bereich zugeordnet'));
      if(!area&&!all.length&&!linked.length&&!links.length&&!this.site&&!$('#edit').hidden){
        const hint=document.createElement('div'),title=document.createElement('strong');
        hint.id='firstLink';title.textContent=this.t('Erstes Gerät verknüpfen');
        hint.append(title,this.t('Wähle „Raum bearbeiten“ und suche unter „Geräte“ nach einem Namen. Wähle „Hinzufügen“ und dann „Speichern“. Die Zuordnung gilt für alle.'));
        out.append(hint)
      }
      if(area&&!main.length&&!linked.length&&!links.length)out.append(this.t(' · Keine steuerbaren Geräte'));
      const add=(list,target)=>list.forEach(({s:{entity_id:id},name})=>{const row=this.row(id,name,'',false,true);this.rows.set(id,row);target.append(row)});
      this.applianceRows=linked.map(({item})=>{
        const row=this.row(item.status,this.t(CATALOG[item.type].name),'',false,!!h.states[item.status]);
        row.title=h.states[item.status]?.attributes.friendly_name||item.status;
        out.append(row);return row
      });
      for(const id of links){
        const s=h.states[id],row=this.row(id,s?.attributes.friendly_name||id,'',false,!!s);
        this.rows.set(id,row);out.append(row)
      }
      add(main,out);
      if(more.length){
        const box=document.createElement('details'),title=document.createElement('summary');
        title.textContent=this.t('Weitere (')+more.length+')';box.append(title);add(more,box);out.append(box)
      }
    }
    for(const id of links){
      const s=h.states[id],cover=id.startsWith('cover.'),pos=cover?coverPosition(s):null;
      const state=offline(s)?(s?.state==='unknown'?this.t('Unbekannt'):this.t('Nicht verfügbar')):
        cover?(pos===null?h.formatEntityState?.(s)??s.state:Math.round(pos)+this.t(' % offen')):s.state==='on'?this.t('Offen'):this.t('Geschlossen');
      this.rows.get(id).update(state,s?.state==='on'||pos!==null&&pos<100)
    }
    linked.forEach(({item},i)=>{
      const {text,active}=applianceState(h,item);
      this.applianceRows[i].update(text,active)
    });
    for(const {s} of all){
      const row=this.rows.get(s.entity_id);
      if(s.entity_id.startsWith('climate.')){
        const [status,reading]=thermostatReading(h,s),action=climateAction(s);
        row.dataset.action=action||'';
        row.update(status,!!action,reading)
      }else row.update(isBlind(s)&&coverPosition(s)!==null?Math.round(coverPosition(s))+this.t(' % offen'):h.formatEntityState?.(s)??s.state,!!activity(s))
    }
  }
  // Room climate: the sensors chosen for the area in Home Assistant first, then the thermostat.
  roomClimate(r){
    const h=this.h;
    if(!h)return {t:null,f:null};
    const area=h.areas?.[r.area],entities=this.entitiesOf(r);
    const read=id=>{
      const s=h.states[id];
      if(offline(s)||!String(s.state??'').trim()||!Number.isFinite(+s.state))return null;
      const unit=s.attributes.unit_of_measurement,target=h.config?.unit_system?.temperature||'°C';
      if(unit==='°F'&&target==='°C')return (+s.state-32)/1.8;
      if(unit==='°C'&&target==='°F')return +s.state*1.8+32;
      return +s.state
    };
    const thermostats=entities.filter(s=>s.entity_id.startsWith('climate.')&&!offline(s));
    const pick=(id,name)=>(id?read(id):null)??thermostats.map(s=>s.attributes[name]).find(Number.isFinite)??null;
    const sensors=entities.filter(s=>s.attributes.device_class==='temperature'&&read(s.entity_id)!==null);
    const t=pick(area?.temperature_entity_id,'current_temperature')??(sensors.length===1?read(sensors[0].entity_id):null);
    return {t,f:pick(area?.humidity_entity_id,'current_humidity')}
  }
  climate(r){
    const {t,f}=this.roomClimate(r);
    this.$('#climate').textContent=[t!==null?temperature(this.h,t):'',f!==null?Math.round(f)+this.t(' % Luftfeuchte'):''].filter(Boolean).join(' · ')
  }
  // One device: the name opens the Home Assistant dialog, lights also get a switch.
  // Only placed objects have reliable coordinates. Keep the buttons outside
  // the canvas so tapping one never starts a camera drag or issues a command.
  rebuildMarkers(){
    this.closeDevice();
    const layer=this.$('#markers');layer.replaceChildren();this.markers=[];
    if(!this.renderer||this.site)return;
    if(this.draft){this.linkMarkers(layer);return}
    const add=(id,kind,room,piece,item)=>{
      if(!id||room<0)return;
      const pos=kind==='tree'?this.treeModel.pos.clone():piece.position.clone();
      if(kind!=='tree'&&!piece.isLight)pos.y+=kind==='light'?(item.height??piece.userData.bulb.position.y):
        kind==='appliance'?new T.Box3().setFromObject(piece).max.y-piece.position.y:95;
      const button=document.createElement('button'),tip=document.createElement('span');
      button.type='button';button.className='devicePin';button.hidden=true;
      button.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+ICONS[kind]+'</svg>';
      button.append(tip);layer.append(button);
      const marker={id,kind,room,item,piece,pos,button,tip};
      button.onclick=()=>this.showDevice(marker);
      this.markers.push(marker)
    };
    if(this.treeModel){
      const {room,group}=this.treeModel;
      add(this.rooms[room].treeLight,'tree',room,group)
    }
    const live=this.rooms.findIndex(room=>room.live);
    (this.builtIn||[]).forEach((lamp,i)=>{
      const id=this.plan[0].living[i]?.[0];
      if(id?.startsWith('light.'))add(id,'light',live,lamp)
    });
    for(const {entity,bulb,room} of this.placed)add(entity,'light',this.rooms.indexOf(room),bulb.parent,bulb.parent.userData.item);
    // After the lamps placed by the user, which keep the bubble of a shared light.
    for(const {room,marker} of this.fixtures||[])add(this.rooms[room].ceilingLight,'light',room,marker);
    for(const {item,room,piece} of this.openings){
      add(item.contact,'open',room,piece,item);add(item.cover,'blind',room,piece,item)
    }
    for(const {item,room,piece} of this.appliances)add(item.status,'appliance',room,piece,item);
    this.refreshMarkers()
  }
  // While editing devices, every object that can be linked gets a symbol.
  linkMarkers(layer){
    const editor=this.editor;
    if(!editor?.part)return;
    editor.linkTargets().forEach((target,i)=>{
      const button=document.createElement('button'),tip=document.createElement('span'),id=editor.linkOf(target);
      button.type='button';button.className='devicePin '+(id?'on':'unlinked');button.hidden=true;
      button.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+ICONS[target.kind]+'</svg>';
      tip.textContent=target.title+' · '+(id?editor.name(id):this.t('Noch nicht verknüpft'));
      button.setAttribute('aria-label',tip.textContent);button.append(tip);layer.append(button);
      button.onclick=()=>editor.link(target);
      this.markers.push({id:'link-'+i,kind:target.kind,room:editor.index,piece:{visible:true},pos:target.pos,button,tip})
    })
  }
  refreshMarkers(){
    if(this.draft||!this.h||(!this.pins&&!this.device))return;
    for(const m of this.markers||[]){
      const s=this.h.states[m.id],a=s?.attributes||{},pos=coverPosition(s);
      const active=m.kind==='appliance'?applianceState(this.h,m.item):null;
      m.name=a.friendly_name||m.id;
      m.status=offline(s)?this.t(s?.state==='unknown'?'Unbekannt':'Nicht verfügbar'):
        active?active.text:m.kind==='open'?this.t(s.state==='on'?'Offen':'Geschlossen'):
        m.kind==='blind'&&pos!=null?Math.round(pos)+this.t(' % offen'):
        ['light','tree'].includes(m.kind)?this.t(s.state==='on'?'An':'Aus')+(s.state==='on'&&Number.isFinite(a.brightness)?' · '+Math.round(a.brightness*100/255)+' %':''):
        this.h.formatEntityState?.(s)??s.state;
      const text=m.name+' · '+m.status;
      if(m.tip.textContent!==text){
        m.tip.textContent=text;m.button.setAttribute('aria-label',text)
      }
      m.button.classList.toggle('on',!offline(s)&&(active?.active||s.state==='on'||m.kind==='blind'&&pos!=null&&pos<100));
      m.button.classList.toggle('unavailable',offline(s));
      if(m===this.device)this.updateDevice()
    }
  }
  positionMarkers(cam,w,h,used=[]){
    const layer=this.$('#markers');
    layer.hidden=(this.draft?this.editor?.tab!=='devices':!this.pins)||this.site||this.thermalActive||!this.h;
    if(layer.hidden)return;
    const taken=[],seen=new Set(),point=new T.Vector3();
    const place=(m,x,y,spots)=>{
      const spot=spots.map(([dx,dy])=>[x+dx,y+dy]).find(([px,py])=>px>=23&&px<=w-23&&py>=25&&py<h-26&&
        !used.some(([u,v,r])=>Math.abs(u-px)<r+24&&Math.abs(v-py)<44)&&
        !taken.some(([u,v])=>Math.abs(u-px)<46&&Math.abs(v-py)<46));
      if(!spot)return;
      const [px,py]=spot,b=m.button;
      taken.push(spot);seen.add(m.id);b.hidden=false;
      b.style.transform='translate3d('+Math.round(px-22)+'px,'+Math.round(py-22)+'px,0)';
      b.style.setProperty('--tip-x',Math.max(-100,Math.min(100,Math.max(120,Math.min(w-120,px))-px))+'px');
      b.classList.toggle('below',py<70)
    };
    const waiting=[];
    for(const m of this.markers||[]){
      m.button.hidden=true;
      if(!m.piece.visible||((this.eye||this.card||this.frame)&&m.room!==this.index)||seen.has(m.id))continue;
      point.copy(m.pos).project(cam);
      const x=(point.x+1)*w/2,y=(1-point.y)*h/2;
      if(Math.abs(point.z)>1||x<23||x>w-23||y<0||y>h)continue;
      place(m,x,y,PIN_SPOTS.slice(0,2));
      if(m.button.hidden)waiting.push([m,x,y])
    }
    // Only then move the rest aside, never far enough to seem to belong to something else.
    for(const [m,x,y] of waiting)if(!seen.has(m.id))place(m,x,y,PIN_SPOTS.slice(2))
  }
  closeDevice(){
    this.device=null;this.$?.('aside')?.classList.remove('deviceOpen')
  }
  showDevice(m){
    if(this.draft||this.site||!this.h)return;
    if(m.room!==this.index)this.select(m.room);
    else this.setCard(true);
    this.device=m;this.refreshMarkers();
    const aside=this.$('aside');
    aside.classList.add('deviceOpen');aside.scrollTop=0;
    this.$('#deviceError').textContent='';
    this.$('#backRoom').focus({preventScroll:true})
  }
  updateDevice(){
    const m=this.device,s=this.h.states[m.id],a=s?.attributes||{},$=this.$;
    const disabled=this.connectionState!=='live'||offline(s)||!!m.pending;
    $('#deviceName').textContent=m.name;
    $('#deviceStatus').textContent=m.status;
    $('#deviceRoom').textContent=this.rooms[m.room].label;
    const light=m.kind==='light'||m.kind==='tree',toggle=$('#deviceToggle');
    toggle.hidden=!light;toggle.disabled=disabled;
    toggle.textContent=this.t(s?.state==='on'?'Ausschalten':'Einschalten');
    const dim=$('#deviceDim');
    dim.hidden=!light||!m.id.startsWith('light.')||!(Number.isFinite(a.brightness)||a.supported_color_modes?.some(mode=>!['onoff','unknown'].includes(mode)));
    const range=$('#brightness');range.disabled=disabled;
    if(this.shadowRoot.activeElement!==range)range.value=Math.max(1,Math.round((a.brightness??255)*100/255));
    for(const b of this.shadowRoot.querySelectorAll('[data-cover]')){
      b.hidden=m.kind!=='blind'||!(a.supported_features&Number(b.dataset.cover));b.disabled=disabled
    }
  }
  async deviceAction(service,data={}){
    const m=this.device;
    if(!m||m.pending||this.connectionState!=='live'||offline(this.h.states[m.id]))return;
    m.pending=true;this.updateDevice();this.$('#deviceError').textContent='';
    try{await this.h.callService(m.id.split('.')[0],service,{entity_id:m.id,...data})}
    catch{if(this.device===m)this.$('#deviceError').textContent=this.t('Aktion fehlgeschlagen. Prüfe die Verbindung und deine Berechtigungen.')}
    finally{m.pending=false;if(this.device===m)this.updateDevice()}
  }
  moreInfo(id){
    const marker=this.markers?.find(m=>m.id===id&&m.room===this.index)||this.markers?.find(m=>m.id===id);
    if(marker&&!this.draft){this.showDevice(marker);return}
    this.dispatchEvent(new CustomEvent('hass-more-info',{detail:{entityId:id},bubbles:true,composed:true}))
  }
  row(id,name,state,on,enabled){
    const row=document.createElement('div'),b=document.createElement('button'),v=document.createElement('b');let t;
    row.className='row';b.textContent=name;b.append(v);b.disabled=!enabled;
    b.onclick=()=>this.moreInfo(id);
    row.append(b);
    if(id.startsWith('light.')){
      t=document.createElement('button');t.className='switch';t.setAttribute('role','switch');
      t.setAttribute('aria-label',name);
      t.onclick=()=>this.h.callService('light','toggle',{entity_id:id});row.append(t)
    }
    let reading;
    if(id.startsWith('climate.')){
      row.classList.add('thermostat');reading=document.createElement('small');b.append(reading)
    }
    row.update=(state,on,detail='')=>{
      if(reading&&reading.textContent!==detail)reading.textContent=detail;
      row.classList.toggle('on',on);if(v.textContent!==state)v.textContent=state;
      t?.setAttribute('aria-checked',on);if(t)t.disabled=this.connectionState!=='live'||!enabled||!['on','off'].includes(this.h?.states[id]?.state)
    };
    row.update(state,on);return row
  }
  // Weather next to the title and up to three cards for what is going on in the whole house.
  // Only HA person states identify residents. Room sensors report activity,
  // never identities or a head count. Do not copy GPS coordinates or zone names.
  presenceCard(active){
    const people=[];
    for(const s of Object.values(this.h.states)){
      const id=s.entity_id;
      if(!id.startsWith('person.')||this.h.entities?.[id]?.hidden||this.h.entities?.[id]?.hidden_by)continue;
      people.push({id,name:s.attributes.friendly_name||id.slice(7),
        status:offline(s)?this.t('Unbekannt'):s.state==='home'?this.t('Zu Hause'):this.t('Abwesend')})
    }
    const home=people.filter(p=>p.status===this.t('Zu Hause')),unknown=people.filter(p=>p.status===this.t('Unbekannt'));
    const title=home.length?home.length+this.t(' zu Hause'):unknown.length?this.t('Anwesenheit unklar'):this.t('Niemand zu Hause');
    const detail=active.length?(active.length===1?this.t('1 Raum aktiv'):active.length+this.t(' Räume aktiv')):this.t('Keine Raummeldungen');
    const dialog=this.$('#presence'),list=this.$('#presenceList');
    const key=JSON.stringify([people,active]);
    if(this.presenceKey!==key||!list.childElementCount){
      this.presenceKey=key;
      const focus=this.shadowRoot.activeElement?.dataset.key;
      list.replaceChildren();
      const heading=text=>{const el=document.createElement('h3');el.textContent=text;list.append(el)};
      const row=(key,name,status,kind,action)=>{
        const b=document.createElement('button'),label=document.createElement('span'),value=document.createElement('small');
        b.dataset.key=key;b.className=kind;label.textContent=name;value.textContent=status;
        b.append(label,value);b.onclick=()=>{dialog.close();action()};list.append(b)
      };
      if(people.length){
        heading(this.t('Personen'));
        for(const p of people.sort((a,b)=>a.name.localeCompare(b.name,this.t('de-DE'))))
          row(p.id,p.name,p.status,p.status===this.t('Zu Hause')?'home':'',()=>this.moreInfo(p.id))
      }
      heading(this.t('Raumaktivität'));
      for(const {i,j,kind} of active){
        const f=this.plan[i];
        row(i+'-'+j,f.rooms[j].label+' · '+f.name,kind==='presence'?this.t('Präsenz'):this.t('Bewegung'),kind,()=>{
          if(this.site||this.floor!==i)this.build(i);else if(this.eye)this.leave();
          this.open(j)
        })
      }
      if(!active.length)list.append(this.t('Keine aktive Präsenz- oder Bewegungsmeldung.'));
      if(dialog.open&&focus)([...list.querySelectorAll('button')].find(b=>b.dataset.key===focus)||this.$('#presenceClose')).focus({preventScroll:true})
    }
    return people.length||active.length?[people.length?title:detail,people.length?detail:this.t('Präsenz und Bewegung'),'presence',{}]:null
  }
  overview(){
    const h=this.h;if(!h||!this.ready)return;
    const w=h.states['weather.forecast_home']||Object.values(h.states).find(s=>s.entity_id.startsWith('weather.'));
    const temp=w?.attributes.temperature,dark=this.night>.55,living=(this.plan[0].living||[]).map(([id])=>id);
    const seen=new Set(),lights=[],open=[],media=[],active=[],heating=new Map();
    this.plan.forEach((f,i)=>f.rooms.forEach((r,j)=>{
      let signal;
      const extra=r.live?living.map(id=>h.states[id]).filter(Boolean):[];
      for(const s of withoutGroups([...this.entitiesOf(r),...extra])){
        if(seen.has(s.entity_id))continue;seen.add(s.entity_id);
        const kind=activity(s),list={light:lights,open,media}[kind];
        if(kind==='presence'||kind==='motion'&&!signal)signal=kind;
        if(kind==='climate'&&!heating.has(r))heating.set(r,{i,j,room:r.label});
        if(list)list.push({s,i,j,room:r.label})
      }
      if(signal)active.push({i,j,kind:signal})
    }));
    const names=list=>[...new Set(list.map(e=>e.room))].join(', '),cards=[];
    const presence=this.presenceCard(active);if(presence)cards.push(presence);
    if(lights.length)cards.push([names(lights).includes(',')?this.t('Licht in ')+new Set(lights.map(e=>e.room)).size+this.t(' Räumen'):this.t('Licht an'),names(lights),'light',lights[0]]);
    if(heating.size){
      const heated=[...heating.values()];
      cards.push([heated.length===1?this.t('Heizung aktiv'):this.t('Heizung in ')+heated.length+this.t(' Räumen'),names(heated),'climate',heated[0]])
    }
    if(media.length){const {s,room}=media[0],a=s.attributes;cards.push([a.media_title||this.t('Wiedergabe'),[a.media_artist,room].filter(Boolean).join(' · '),'media',media[0],a.entity_picture])}
    if(open.length)cards.push([open.length===1?this.t('Fenster/Tür offen'):open.length+this.t(' Fenster/Türen offen'),names(open),'open',open[0]]);
    const {rooms,sum}=this.house(),grid=(this.energy?.meters||[]).filter(m=>m.type==='grid').map(m=>watts(h.states[m.rate])).filter(v=>v!==null);
    const draw=grid.length?grid.reduce((a,b)=>a+b):sum.w;
    let usage='';
    if(rooms.length&&draw>=1){
      // The watts change constantly. They are written into the existing card further down.
      usage=showPower(this.h,draw)+(grid.length?this.t(' Netzbezug'):this.t(' gemessen'));
      cards.push(['',rooms.filter(r=>r.w>=1).slice(0,2).map(r=>r.room).join(', '),'power',{i:rooms[0].i,j:rooms[0].j}])
    }
    const label=()=>{const e=this.$('#cards [data-usage] strong');if(e&&e.textContent!==usage)e.textContent=usage};
    const key=JSON.stringify([w?.state,temp,dark,cards.map(([a,b,c,e,p])=>[a,b,c,e.i,e.j,p])]);
    if(key===this.overviewKey){label();return}this.overviewKey=key;
    const $=this.$,svg=path=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+path+'</svg>';
    $('#weather').innerHTML=w?svg(WEATHER[weatherIcon(w.state,dark)]):'';
    if(w&&Number.isFinite(temp))$('#weather').append(Math.round(temp)+'°');
    $('#cards').replaceChildren(...cards.map(([title,text,icon,{i,j},picture])=>{
      const b=document.createElement('button'),box=document.createElement('span'),t=document.createElement('strong'),d=document.createElement('small');
      // Only pictures served by this Home Assistant, never external addresses.
      if(picture?.startsWith('/')&&!picture.startsWith('//')){const img=document.createElement('img');img.src=picture;img.alt='';b.append(img)}
      else b.innerHTML=svg(icon==='power'?BOLT:ICONS[icon]);
      if(icon==='power')b.dataset.usage='';
      t.textContent=title;d.textContent=text;b.title=text;box.append(t,d);b.append(box);
      if(icon==='presence'){
        b.setAttribute('aria-haspopup','dialog');b.setAttribute('aria-controls','presence');
        b.onclick=()=>$('#presence').showModal()
      }else b.onclick=()=>{if(this.site||this.floor!==i)this.build(i);else if(this.eye)this.leave();this.open(j)};
      return b
    }));label()
  }
}
if(!customElements.get('harmony-house'))customElements.define('harmony-house',House);
