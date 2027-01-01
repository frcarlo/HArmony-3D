// Furniture catalogue and the room editor. Three.js and the panel helpers are passed in by panel.js.
const RAD=Math.PI/180,WOOD=0xb58d62,DARK=0x6b5242,WHITE=0xf1efea,METAL=0x8d979b,CLOTH=0x8397a0,LINEN=0xdfe3e2,BLACK=0x23282b,WATER=0xb9d9e2,GREEN=0x5f8a4d,GLASS=0xc4dfe6,MIRROR=0xd5e6ea;
// Parts are [shape, x, bottom, z, width, height, depth, colour] in centimetres around the centre.
// Shapes: b box, c cylinder, s ball. The back of a piece points to -z.
const legs=(w,d,h,c,t=5)=>[[-1,-1],[1,-1],[-1,1],[1,1]].map(([a,b])=>['b',a*(w/2-t),0,b*(d/2-t),t,h,t,c]);
const bed=(w,d)=>[
  ...legs(w,d,10,DARK,6),['b',0,8,0,w,22,d,WOOD],['b',0,0,-d/2+3,w,85,6,WOOD],
  ['p',0,30,3,w-6,16,d-12,WHITE],['duvet',0,40,d*.13,w-2,12,d*.7,CLOTH],
  ['p',0,50,d*.33,w-1,4,d*.16,0xb57757],['p',0,50,-d*.17,w-4,5,d*.11,0xaabdc1],
  ...(w>130?[-w/4,w/4]:[0]).map(x=>['pillow',x,45,-d/2+28,Math.min(w*(w>130?.46:.8),70),13,36,LINEN])
];
const seat=(w,d,n)=>[
  ...legs(w,d,9,DARK),['p',0,7,0,w,27,d,CLOTH],['p',0,32,-d/2+8,w,45,16,CLOTH],
  ...[-1,1].map(s=>['armPad',s*(w/2-7),30,0,14,28,d,CLOTH]),
  ...Array.from({length:n},(_,i)=>{
    const span=(w-28)/n,x=-w/2+14+span*(i+.5);
    return [['seatPad',x,33,10,span-1,13,d-21,0x9caeb5],['backPad',x,44,-d/2+22,span-1,37,17,0x91a6af]]
  }).flat()
];
function cabinet(w,d,h,c,doors){
  const n=Math.max(1,Math.round(w/doors)),span=w/n;
  return [['b',0,0,0,w,h,d,c],...Array.from({length:n},(_,i)=>{
    const x=-w/2+span*(i+.5);
    return [['b',x,4,d/2+.6,span-2,h-8,1.4,WHITE],['b',x+(i%2?-1:1)*(span/2-6),h*.52,d/2+2,1.6,Math.min(24,h*.28),2,0x574b42]]
  }).flat()]
}
export const CATALOG={
  bed:{name:'Doppelbett',w:180,d:210,make:bed},
  single:{name:'Einzelbett',w:90,d:205,make:bed},
  sofa:{name:'Sofa',w:210,d:90,make:(w,d)=>seat(w,d,Math.max(2,Math.round(w/85)))},
  armchair:{name:'Sessel',w:85,d:85,make:(w,d)=>seat(w,d,1)},
  table:{name:'Tisch',w:160,d:90,free:true,make:(w,d)=>[['b',0,71,0,w,4,d,WOOD],...legs(w,d,71,DARK,6)]},
  roundtable:{name:'Runder Tisch',w:100,d:100,free:true,make:(w,d)=>[['c',0,71,0,w,4,d,WOOD],['c',0,3,0,9,68,9,DARK],['c',0,0,0,w*.5,3,d*.5,DARK]]},
  coffeetable:{name:'Couchtisch',w:100,d:60,free:true,make:(w,d)=>[['b',0,37,0,w,4,d,WOOD],['b',0,14,0,w-12,2,d-12,WOOD],...legs(w,d,37,DARK)]},
  chair:{name:'Stuhl',w:45,d:48,free:true,make:(w,d)=>[...legs(w,d,43,DARK,4),['b',0,43,0,w,5,d,CLOTH],['b',0,48,-d/2+2,w,40,4,CLOTH]]},
  desk:{name:'Schreibtisch',w:140,d:70,make:(w,d)=>[['b',0,71,0,w,3,d,WOOD],...legs(w,d,71,METAL,4),['b',0,74,-d/4,20,3,16,BLACK],['b',0,77,-d/4,4,12,3,BLACK],['b',0,86,-d/4,56,33,3,BLACK]]},
  wardrobe:{name:'Kleiderschrank',w:200,d:60,make:(w,d)=>cabinet(w,d,205,WOOD,55)},
  shelf:{name:'Regal',w:80,d:32,make:(w,d)=>[['b',-w/2+1.5,0,0,3,190,d,WOOD],['b',w/2-1.5,0,0,3,190,d,WOOD],['b',0,0,-d/2+1,w,190,2,DARK],
    ...[4,40,76,112,148,187].map(y=>['b',0,y,0,w-6,3,d,WOOD]),...[7,43,79,115].map((y,i)=>['b',(i%2?1:-1)*w*.16,y,0,w*.5,24,d*.65,[0xa6583f,0x4f7480,0xc9a25a,0x68805a][i]])]},
  dresser:{name:'Kommode',w:120,d:45,make:(w,d)=>[['b',0,0,0,w,80,d,WOOD],...[6,31,56].flatMap(y=>[['b',0,y,d/2+.6,w-6,22,1.4,WHITE],['b',0,y+14,d/2+2,Math.min(w*.4,30),1.6,2,DARK]])]},
  tv:{name:'Fernseher',w:150,d:40,make:(w,d)=>[['b',0,0,0,w,42,d,DARK],['b',0,42,0,w*.25,4,d*.5,BLACK],['b',0,46,0,w*.86,w*.48,5,BLACK]]},
  plant:{name:'Pflanze',w:50,d:50,free:true,make:(w,d)=>[['c',0,0,0,w*.6,32,d*.6,0xc0785a],['c',0,30,0,4,40,4,DARK],['s',0,55,0,w,55,d,GREEN],['s',-w*.16,82,d*.08,w*.66,42,d*.66,0x74a05e]]},
  rug:{name:'Teppich',w:200,d:140,free:true,make:(w,d)=>[['b',0,0,0,w,1.4,d,0xa9705c],['b',0,1.4,0,w-16,.5,d-16,0xd9c4a5]]},
  bathtub:{name:'Badewanne',w:170,d:75,make:(w,d)=>[['b',0,0,0,w,42,d,WHITE],['b',-w/2+3,42,0,6,13,d,WHITE],['b',w/2-3,42,0,6,13,d,WHITE],['b',0,42,-d/2+3,w,13,6,WHITE],['b',0,42,d/2-3,w,13,6,WHITE],['b',0,42,0,w-12,3,d-12,WATER],['b',-w/2+4,55,0,5,14,5,METAL]]},
  shower:{name:'Dusche',w:90,d:90,make:(w,d)=>[['b',0,0,0,w,6,d,WHITE],['c',0,6,0,10,1,10,METAL],['b',0,6,-d/2+1,w,194,1.5,GLASS],['b',-w/2+1,6,0,1.5,194,d,GLASS],['b',0,110,-d/2+4,3,90,3,METAL],['c',0,196,-d/2+16,22,2,22,METAL]]},
  toilet:{name:'WC',w:38,d:56,make:(w,d)=>[['b',0,0,-4,w*.6,36,d*.6,WHITE],['c',0,34,d*.12,w,7,d*.74,WHITE],['c',0,41,d*.12,w*.9,2,d*.68,LINEN],['b',0,34,-d/2+7,w,46,14,WHITE]]},
  washbasin:{name:'Waschtisch',w:80,d:48,make:(w,d)=>[['b',0,25,0,w,45,d-4,WOOD],['b',0,70,0,w,14,d,WHITE],['c',0,83.500,3,w*.58,1,d*.62,WATER],['b',0,84,-d/2+6,4,16,4,METAL]]},
  doublebasin:{name:'Doppelwaschtisch',w:130,d:50,make:(w,d)=>[['b',0,25,0,w,45,d-4,WOOD],...[-1,1].map(s=>['b',s*w/4,28,d/2-1.4,w/2-3,39,1.4,WHITE]),['b',0,70,0,w,14,d,WHITE],
    ...[-1,1].flatMap(s=>[['c',s*w/4,83.5,3,w*.34,1,d*.62,WATER],['b',s*w/4,84,-d/2+6,4,16,4,METAL]])]},
  mirror:{name:'Spiegel',w:100,d:5,wall:true,make:(w,d)=>[['b',0,108,-d/4,w,80,d/2,METAL],['b',0,110,d/4,w-4,76,d/2,MIRROR]]},
  towelrail:{name:'Handtuchheizkörper',w:50,d:9,wall:true,make:(w,d)=>[...[-1,1].map(s=>['b',s*(w/2-1.5),70,0,3,115,3,WHITE]),...[74,82,90,106,114,122,138,146,154,170,178].map(y=>['b',0,y,1,w,3.5,3,WHITE]),['b',0,104,d/2-1,w*.8,32,2,CLOTH]]},
  // 'l' is the moving leaf. The roller curtain is added separately at its live height.
  window:{name:'Fenster',w:100,d:8,min:[35,5],wall:true,opening:true,make:(w,d)=>[
    ['b',0,84,-d*.4,w,122,d*.2,DARK],['b',0,80,d/2,w+8,4,d,WHITE],
    ['b',0,88,-d*.28,w-6,113,.4,0x94bdcf],
    ...[87,199].map(y=>['l',0,y,d*.2,w-6,4,d*.4,WHITE]),
    ...[-1,0,1].map(s=>['l',s*(w/2-5),91,d*.2,4,108,d*.4,WHITE]),
    ...[-1,1].map(s=>['l',s*(w/4-2.5),91,d*.2,w/2-9,108,.8,GLASS]),
    ['l',w/2-5,138,d*.4,2,14,2,METAL]]},
  door:{name:'Tür',w:90,d:10,min:[45,5],wall:true,opening:true,make:(w,d)=>[
    ...[-1,1].map(s=>['b',s*(w/2-2.5),0,0,5,205,d,WHITE]),['b',0,205,0,w,5,d,WHITE],
    ['l',0,2,0,w-10,202,d*.4,WOOD],
    ...[37,73,127,163].map(y=>['l',0,y,d*.21,w-11,.7,.5,DARK]),
    ['l',w/2-14,92,d*.26,4,14,2,BLACK],['l',w/2-19,102,d*.4,13,2,3,BLACK]]},
  blind:{name:'Rollladen',w:100,d:8,min:[30,5],wall:true,opening:true,make:(w,d)=>[
    ['b',0,200,0,w,9,d,WHITE],...[-1,1].map(s=>['b',s*(w/2-1.5),84,0,3,116,d/2,METAL]),
    ...Array.from({length:12},(_,k)=>['r',0,195-k*5,0,w-6,4.7,1,0xb7bdbe])]},
  washer:{name:'Waschmaschine',front:true,w:60,d:60,make:(w,d)=>[['b',0,0,0,w,85,d,WHITE],['b',0,20,d/2+.5,36,36,2,METAL],['b',0,24,d/2+1.500,28,28,2,BLACK],['b',0,70,d/2+.5,w-6,9,1.500,LINEN]]},
  dryer:{name:'Trockner',min:[33,30],front:true,w:60,d:60,make:(w,d)=>[['b',0,0,0,w,85,d,WHITE],['b',0,18,d/2+.5,40,40,2,LINEN],['b',0,22,d/2+1.5,32,32,2,METAL],['b',0,70,d/2+.5,w-6,9,1.5,LINEN]]},
  dishwasher:{name:'Spülmaschine',front:true,w:60,d:60,make:(w,d)=>[['b',0,0,-2,w,10,d-6,BLACK],['b',0,10,0,w,78,d,METAL],['b',0,12,d/2+.6,w-2,62,1.4,LINEN],['b',0,76,d/2+.6,w-2,11,1.4,BLACK],['b',0,69,d/2+2.5,w-14,2.5,2.5,METAL],['b',0,88,0,w,4,d,WOOD]]},
  stove:{name:'Herd',front:true,w:60,d:60,make:(w,d)=>[['b',0,0,0,w,90,d,LINEN],['b',0,24,d/2+.6,w-6,44,1.4,BLACK],['b',0,69,d/2+2.5,w-12,2.5,2.5,METAL],...[-1.5,-.5,.5,1.5].map(k=>['b',k*w/5,78,d/2+1.5,5,5,3,METAL]),['b',0,90,0,w-2,1.5,d-2,BLACK],
    ...[[-1,-1],[1,-1],[-1,1],[1,1]].map(([a,b])=>['c',a*w/4.4,91.5,b*d/4.4,w*.3,.6,d*.3,0x555b5e])]},
  fridge:{name:'Kühlschrank',front:true,w:60,d:65,make:(w,d)=>[['b',0,0,0,w,185,d,LINEN],['b',0,4,d/2+.8,w-1,62,1.6,WHITE],['b',0,68,d/2+.8,w-1,115,1.6,WHITE],['b',-w/2+7,40,d/2+3,2.5,22,3,METAL],['b',-w/2+7,74,d/2+3,2.5,40,3,METAL]]},
  freezer:{name:'Gefriertruhe',front:true,w:100,d:65,make:(w,d)=>[['b',0,0,0,w,78,d,WHITE],['b',0,79,0,w,7,d,LINEN],['b',0,76,d/2+1.5,16,3,3,METAL]]},
  sink:{name:'Spüle',w:80,d:60,make:(w,d)=>[...cabinet(w,d-2,86,WOOD,50),['b',0,86,0,w,4,d,WOOD],['b',0,90,2,w-12,.8,d-16,METAL],['b',-w*.12,90.8,2,w*.45,.6,d*.55,0x6b7479],['c',-w*.12,90,-d/2+7,3,26,3,METAL],['b',-w*.12,114,-d/2+14,3,3,16,METAL]]},
  basecabinet:{name:'Unterschrank',front:true,w:60,d:60,make:(w,d)=>[...cabinet(w,d-2,86,WOOD,50),['b',0,86,0,w,4,d,WOOD]]},
  microwave:{name:'Mikrowelle',on:92,front:true,w:48,d:36,make:(w,d)=>[['b',0,92,0,w,28,d,METAL],['b',-w*.12,95,d/2+.5,w*.68,22,1.2,BLACK],['b',w*.36,95,d/2+.5,w*.18,22,1.2,DARK]]},
  coffee:{name:'Kaffeemaschine',on:92,front:true,w:28,d:40,make:(w,d)=>[['b',0,92,-d*.15,w,36,d*.7,BLACK],['b',0,92,d*.2,w,4,d*.55,METAL],['b',0,116,d*.2,w*.5,8,d*.35,METAL],['c',0,96,d*.24,8,8,8,WHITE]]},
  wallcabinet:{name:'Oberschrank',w:60,d:36,wall:true,make:(w,d)=>[['b',0,145,0,w,70,d-2,WOOD],...Array.from({length:Math.max(1,Math.round(w/50))},(_,i)=>{const n=Math.max(1,Math.round(w/50));return ['b',-w/2+w*(i+.5)/n,147,d/2-.4,w/n-2,66,1.4,WHITE]})]},
  hood:{name:'Dunstabzug',w:60,d:48,wall:true,make:(w,d)=>[['b',0,150,0,w,7,d,METAL],['b',0,157,-d/4,w*.4,80,d*.45,METAL]]},
  robot:{name:'Saugroboter',min:[30,39],w:35,d:42,make:(w,d)=>[['b',0,0,-d/2+5,w*.6,12,10,BLACK],['c',0,1,4,w,8,w,BLACK],['c',0,9,4,w*.3,2,w*.3,METAL]]},
  mosaic:{name:'LED-Mosaik',w:100,d:5,min:[30,5],wall:true,lamp:145,make:()=>[]},
  strip:{name:'LED-Streifen',w:120,d:5,min:[10,5],lamp:225,make:()=>[],glow:(w,d,y=225)=>['b',0,y-.25,0,w,.5,1]},
  pendant:{name:'Deckenlampe',w:45,d:45,free:true,lamp:192,make:()=>[],glow:(w,d)=>['s',0,180,0,w,24,d],cord:[204,46]},
  floorlamp:{name:'Stehlampe',w:40,d:40,free:true,lamp:148,make:(w,d)=>[['c',0,0,0,w*.7,3,d*.7,DARK],['c',0,3,0,3,135,3,DARK]],glow:(w,d)=>['c',0,132,0,w,30,d]},
  tablelamp:{name:'Tischlampe',on:75,w:26,d:26,free:true,lamp:98,make:(w,d)=>[['c',0,75,0,w*.6,3,d*.6,DARK],['c',0,78,0,3,12,3,DARK]],glow:(w,d)=>['c',0,88,0,w,20,d]}
};
// A piece that came with the imported model. It has no parts of its own, the panel moves the originals.
CATALOG.model={name:'Möbelstück'};
// Independent snapshots use thousandths of the footprint and vertical centimetres.
CATALOG.replica={name:'Modellkopie',min:[5,5],make:(w,d,item)=>item.parts.map(
  ([shape,x,y,z,a,h,b,c,basis])=>[shape,x*w/1000,y,z*d/1000,a*w/1000,h,b*d/1000,c,basis])};
const APPLIANCES=new Set(['dishwasher','washer','dryer','stove','fridge','freezer','hood','microwave','coffee','robot']);
const GROUPS=[['Möbel',['bed','single','sofa','armchair','table','roundtable','coffeetable','chair','desk','wardrobe','shelf','dresser','tv','plant','rug']],
  ['Küche und Haushalt',['dishwasher','stove','fridge','freezer','sink','basecabinet','wallcabinet','hood','microwave','coffee','washer','dryer','robot']],
  ['Bad',['bathtub','shower','toilet','washbasin','doublebasin','mirror','towelrail']],['Fenster, Türen und Rollläden',['window','door','blind']],['Lampen',['pendant','floorlamp','tablelamp','strip','mosaic']]];
// Smallest size in cm, below it fixed details such as handles and doors would stick out.
const smallest=(item,k)=>CATALOG[item.type].min?.[k]??Math.max(4,Math.round((item.type==='model'?item[k?'d':'w']:CATALOG[item.type][k?'d':'w'])*.5));
// Height range of a catalogue piece above its own base.
export const heights=item=>{
  if(item.type==='mosaic'){
    const half=mosaicLayout(item).height/2;
    return [item.height-half,item.height+half]
  }
  const type=CATALOG[item.type],list=[...type.make(item.w,item.d,item),...(type.glow?[type.glow(item.w,item.d,item.height)]:[])];
  return [Math.min(...list.map(p=>p[2])),Math.max(...list.map(p=>p[2]+p[5]))]
};
const color=c=>'#'+c.toString(16).padStart(6,'0');

// Cache only the pixels. Each material can dispose its own GPU texture.
const finishTiles=new Map();
function finishTile(fabric){
  if(finishTiles.has(fabric))return finishTiles.get(fabric);
  const canvas=document.createElement('canvas'),size=256;
  canvas.width=canvas.height=size;
  const ctx=canvas.getContext('2d'),image=ctx.createImageData(size,size);
  let seed=47;
  const random=()=> (seed=seed*16807%2147483647)/2147483647;
  const yarn=()=>Array.from({length:size/4},()=>random()*7);
  const warp=yarn(),weft=yarn(),profile=[10,1,0,6],tau=2*Math.PI;
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    let shade;
    if(fabric){
      // Alternating strands with a rounded profile and uneven fibres.
      const across=((x>>2)+(y>>2))%2;
      const thread=across?weft[y>>2]:warp[x>>2];
      shade=thread+profile[(across?y:x)%4]+random()*9;
    }else{
      // Bend the growth rings around a small knot. Periodic phases join at the edges.
      const u=tau*x/size,v=tau*y/size;
      const knot=Math.exp(-14*(1-Math.cos(u-2))-4*(1-Math.cos(v-4)));
      const grain=u+.03*Math.sin(v+2*u)+.012*Math.sin(3*v-u)+.16*knot*Math.sin(u-2);
      const ring=13*grain+.7*Math.sin(5*grain)+.25*Math.sin(2*v);
      shade=6+4*Math.sin(ring)+12*((1+Math.cos(ring))*.5)**8
        +3*Math.sin(71*grain+Math.sin(v))+2*Math.sin(103*grain)+18*knot+random()*5;
    }
    const i=4*(y*size+x);
    image.data[i]=255-shade;
    image.data[i+1]=255-shade*(fabric?1:1.18);
    image.data[i+2]=255-shade*(fabric?1:1.35);
    image.data[i+3]=255;
  }
  ctx.putImageData(image,0,0);
  finishTiles.set(fabric,canvas);
  return canvas
}
export function finish(T,kind){
  const fabric=kind==='fabric',map=new T.CanvasTexture(finishTile(fabric));
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:fabric?.08:.12,roughness:fabric?.97:.58})
}

// Rounded edges stay inside the unit cube used by placement and picking.
export function cushion(T){
  const geo=new T.BoxGeometry(1,1,1,6,6,6),{position,normal}=geo.attributes;
  const v=new T.Vector3(),centre=new T.Vector3(),radius=new T.Vector3(.08,.32,.11);
  const core=new T.Vector3(.5,.5,.5).sub(radius),low=core.clone().negate();
  for(let i=0;i<position.count;i++){
    v.fromBufferAttribute(position,i);
    // Concentrate the subdivisions near the seams.
    for(const axis of ['x','y','z'])v[axis]=Math.sin(Math.PI*v[axis])*.5;
    centre.copy(v).clamp(low,core);
    v.sub(centre).divide(radius).normalize();
    const n=v.clone().divide(radius).normalize();
    normal.setXYZ(i,n.x,n.y,n.z);
    v.multiply(radius).add(centre);position.setXYZ(i,v.x,v.y,v.z)
  }
  return geo
}

// Model the filled panels inside their existing placement boxes. Work in bed
// coordinates so the long folds always run from the pillows toward the foot.
export function bedding(T,kind,alongX=false){
  const pillow=kind==='pillow',rows=pillow?24:48,cols=pillow?28:36;
  const geo=new T.BoxGeometry(1,1,1,alongX?rows:cols,6,alongX?cols:rows);
  const pos=geo.attributes.position,uv=geo.attributes.uv;
  const tones=new T.BufferAttribute(new Float32Array(pos.count*3),3);
  const bell=t=>Math.exp(-t*t);
  for(let i=0;i<pos.count;i++){
    const u=2*(alongX?pos.getZ(i):pos.getX(i)),v=2*(alongX?pos.getX(i):pos.getZ(i)),y=2*pos.getY(i);
    const a=Math.abs(u),b=Math.abs(v),edge=Math.max(a,b);
    let x=u,z=v,top,bottom,tone;
    if(pillow){
      // A narrow pinched seam, fuller centre and short creases at the corners.
      const fill=Math.pow(Math.max(0,(1-u*u)*(1-v*v)),.45);
      const crease=bell((a-.75+.16*(1-b))/.05)*bell((b-.85)/.24)
        +bell((b-.56+.35*(1-a))/.06)*bell((a-.89)/.22);
      top=-.09+.58*fill-.065*crease+.028*Math.sin(6*u+2*v)*fill-.09*v*fill;
      bottom=-.17-.33*Math.min(1,fill*1.6);
      tone=.82+.2*fill-.19*crease-.12*bell((edge-.93)/.027);
      x*=.94+.06*b**4;z*=.94+.06*a**4;
      x+=.014*Math.sin(8*v+1)*a**4;z+=.02*Math.sin(7*u)*b**4
    }else{
      const fade=1-Math.max(0,(v-.33)/.67);
      const wave=u+.07*Math.sin(4*v+3*u)+.08*v;
      const folds=.12*bell((wave+.48)/.12)-.065*bell((wave+.32)/.08)
        +.095*bell((wave-.52)/.13)-.07*bell((wave-.66)/.09)
        +.045*Math.sin(13*u+5*v)*Math.cos(6*v-2*u);
      const hem=v+.045*Math.sin(4*u+.3);
      const tuck=bell((hem+.68)/.05);
      const ridge=bell((hem+.84)/.09);
      const stitch=bell((a-.944)/.022)+bell((b-.958)/.02);
      const drape=.085*Math.sin(6*v+u*2)*a**4;
      top=.44+fade*(1.55*folds-.13+drape)+.14*ridge-.09*tuck
        -.18*(a**8+b**10)-.045*stitch;
      // Tint the recessed seams slightly even under diffuse room lighting.
      tone=.96+fade*(1.5*folds+drape)+.08*ridge-.22*tuck-.16*stitch-.13*edge**12;
      bottom=-.5+.15*(a**8+b**10);
      x*=1-.045*b**12-.026*y*y;
      z*=1-.035*a**10-.018*y*y;
      z+=.032*Math.sin(4*u+.3)*bell((v+1)/.4)
    }
    tone*=.88+.12*y;
    tones.setXYZ(i,tone,tone,tone);
    const height=bottom+(Math.min(.5,top)-bottom)*(y+1)/2;
    x=Math.max(-1,Math.min(1,x));z=Math.max(-1,Math.min(1,z));
    pos.setXYZ(i,(alongX?z:x)/2,height,(alongX?x:z)/2);
    if(Math.abs(y)===1)uv.setXY(i,(u+1)/2,(v+1)/2)
  }
  geo.userData.linen=kind+(alongX?'X':'');
  geo.setAttribute('color',tones);geo.computeVertexNormals();
  return geo
}

const upholstered=['seatPad','backPad','armPad','scatter'];
// Shape each pad in local coordinates so a tilted or rotated seat keeps its seams.
export function upholstery(T,kind){
  if(kind==='scatter'){
    const geo=bedding(T,'pillow').rotateX(Math.PI/2);
    delete geo.userData.linen;geo.userData.upholstery=kind;
    return geo
  }
  const back=kind==='backPad',arm=kind==='armPad';
  const geo=new T.BoxGeometry(1,1,1,arm?12:30,back?26:12,back?12:26);
  const pos=geo.attributes.position,tones=new T.BufferAttribute(new Float32Array(pos.count*3),3);
  const radius=arm?new T.Vector3(.36,.2,.08):back?new T.Vector3(.13,.14,.38):new T.Vector3(.09,.36,.1);
  const core=new T.Vector3(.5,.5,.5).sub(radius),low=core.clone().negate();
  const v=new T.Vector3(),center=new T.Vector3(),bell=x=>Math.exp(-x*x);
  for(let i=0;i<pos.count;i++){
    v.fromBufferAttribute(pos,i);
    center.copy(v).clamp(low,core);
    v.sub(center).divide(radius).normalize().multiply(radius).add(center);
    const u=v.x*2,t=(back?v.y:v.z)*2,face=(back?v.z:v.y)*2;
    const edge=Math.max(Math.abs(u),Math.abs(t)),fill=(1-u*u)*(1-t*t);
    const front=Math.max(0,face)**2;
    const seam=bell((face-.65)/.115);
    let tone=.87+.13*face-.24*seam;
    if(back){
      const tuft=bell((Math.abs(u)-.4)/.105)*bell((t-.05)/.145);
      const crease=bell((Math.abs(u)-.4-.09*t)/.055)*bell((t-.05)/.5);
      v.z-=front*(.095*(1-fill)+.105*tuft+.027*crease);
      v.x*=1-.045*t*t;v.y*=1-.05*u*u;
      tone+=front*(.13*fill-.32*tuft-.13*crease-.14*edge**6)
    }else if(arm){
      v.y-=front*(.05*t+.05+.06*u*u);
      tone+=front*(.12-.13*u*u)
    }else{
      const dip=bell(u/.63)*bell((t+.16)/.56);
      const folds=Math.sin(25*u+3*t)*bell((Math.abs(u)-.77)/.19)*bell((t+.55)/.43);
      v.y-=front*(.105*(1-fill)+.115*dip+.022*folds);
      v.z*=1-.032*u*u;
      tone+=front*(.14-.16*dip-.08*folds-.22*edge**6)
    }
    tones.setXYZ(i,tone,tone,tone);pos.setXYZ(i,v.x,v.y,v.z)
  }
  geo.setAttribute('color',tones);geo.computeVertexNormals();geo.userData.upholstery=kind;
  return geo
}

const LOOKS={metal:{roughness:.36,metalness:.55},wood:null,fabric:null,plain:{roughness:.75},smooth:{roughness:.3,metalness:.25},glass:{roughness:.14,transparent:true,opacity:.22,depthWrite:false}};
// One piece of furniture as a few instanced meshes, one per shape and surface, so it stays cheap to draw and to move.
// Local coordinates are shared by the wall model and its front-facing editor.
function mosaicLayout(item){
  const mask=item.pattern??'1'.repeat(13),square=mask.length===15;
  if(mask.length===10){
    // Trace the continuous S from the upper right to the lower left.
    const radius=item.w/6.5,step=Math.sqrt(3)*radius;
    const path=[[1,.5],[0,0],[-1,.5],[-1,1.5],[-1,2.5],[0,3],[0,4],[0,5],[-1,5.5],[-2,5]];
    const tiles=path.map(([col,row])=>[(col+.5)*1.5*radius,(2.75-row)*step]);
    return {mask,square,radius,tiles,height:6.5*step}
  }
  const radius=item.w/(square?10:8),tiles=[];
  for(let col=-2;col<=2;col++){
    const rows=!square&&col%2?2:3;
    for(let row=0;row<rows;row++){
      tiles.push([col*radius*(square?2:1.5),((rows-1)/2-row)*radius*(square?2:Math.sqrt(3))])
    }
  }
  return {mask,square,radius,tiles,height:item.w*(square?.6:3*Math.sqrt(3)/8)}
}
const linenShapes=['pillow','duvet','pillowX','duvetX'];
const surfaceLook=([shape,,,,,,,c])=>shape==='p'||linenShapes.includes(shape)||upholstered.includes(shape)?'fabric':c===WOOD?'wood':c===GLASS?'glass':c===METAL||c===WATER||c===BLACK?'smooth':'plain';
export function surfaceMaterial(T,look){
  const material=LOOKS[look]?new T.MeshStandardMaterial(LOOKS[look]):finish(T,look);
  // A pane transmits more light face-on and picks up a cool sheen at grazing angles.
  if(look==='glass')material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float edge = pow(1.0 - clamp(abs(dot(normal, normalize(vViewPosition))), 0.0, 1.0), 3.0);
      diffuseColor.a += 0.52 * edge;
      outgoingLight = mix(outgoingLight, vec3(0.78, 0.9, 1.0), edge * 0.55);
      #include <opaque_fragment>`)
  };
  return material
}
// Imported pieces can share the same instanced mesh. Always sample its original tint.
export function originalTint(T,part){
  const {mesh,i}=part.source||part,tint=new T.Color();
  if(i!==null&&mesh.instanceColor)mesh.getColorAt(i,tint);
  if(mesh.material.color)tint.multiply(mesh.material.color);
  return color(tint.getHex())
}
export function makePiece(T,item,finishes={},maps=new Map(),previous=new Map()){
  function glowMap(key,create){
    if(!maps.has(key))maps.set(key,previous.get(key)??new T.CanvasTexture(create()));
    return maps.get(key)
  }
  const type=CATALOG[item.type];if(!type?.make)return null;
  const group=new T.Group(),{w,d}=item,shapes={p:()=>cushion(T),b:()=>new T.BoxGeometry(1,1,1),c:()=>new T.CylinderGeometry(.5,.5,1,28),s:()=>new T.SphereGeometry(.5,20,14)};
  if(item.type==='sofa'||item.type==='armchair'||item.type==='replica'){
    for(const shape of upholstered)shapes[shape]=()=>upholstery(T,shape)
  }
  if(item.type==='bed'||item.type==='single'||item.type==='replica'){
    for(const shape of linenShapes)shapes[shape]=()=>bedding(T,shape.replace(/X$/,''),shape.endsWith('X'))
  }
  const matrix=new T.Matrix4(),tint=new T.Color(),parts=type.make(w,d,item);
  if(type.opening){
    const detail=new T.Group(),leaf=new T.Group(),sign=item.right?-1:1;
    const hinge=sign*((item.type==='door'?5:3)-w/2);
    leaf.position.x=hinge;detail.add(leaf);group.add(detail);
    const plan=new T.Mesh(new T.BoxGeometry(w,5,Math.max(d,10)),new T.MeshBasicMaterial({color:0x58849a}));
    plan.position.y=72;group.add(plan);
    group.userData.opening={detail,leaf,plan,hinge,sign};
    shapes.l=shapes.b;
    if(item.type==='blind'||item.cover){
      const texture=new T.DataTexture(new Uint8Array([117,127,130,255,225,222,210,255,214,211,199,255,202,199,189,255]),1,4);
      texture.wrapT=T.RepeatWrapping;texture.colorSpace=T.SRGBColorSpace;texture.needsUpdate=true;
      const curtain=new T.Mesh(new T.BoxGeometry(Math.max(1,w-6),1,1),new T.MeshStandardMaterial({map:texture}));
      curtain.position.z=item.type==='window'?-d*.12:0;
      curtain.userData.entity=item.cover;detail.add(curtain);group.userData.opening.curtain=curtain
    }
  }
  const batches=new Map();
  for(const part of parts){
    if(!shapes[part[0]])continue; // Thumbnail-only slats use the live curtain instead.
    const base=surfaceLook(part),style=base!=='glass'&&item.surfaces?.[color(part[7])];
    const look=style&&style[1]!=='original'?style[1]:base,shape=part[0],reflect=item.type==='mirror'&&part[7]===MIRROR&&(!style||style[1]==='original');
    const key=shape+look+(reflect?'Face':'');
    if(!batches.has(key))batches.set(key,{shape,look,reflect,list:[]});
    batches.get(key).list.push({part,tint:style?parseInt(style[0].slice(1),16):part[7]})
  }
  for(const {shape,look,reflect,list} of batches.values()){
    const geometry=shapes[shape](),tinted=!!geometry.attributes.color;
    const material=finishes[tinted?'linen-'+look:look]??=surfaceMaterial(T,look);
    if(tinted)material.vertexColors=true;
    const mesh=new T.InstancedMesh(geometry,material,list.length);
    const opening=group.userData.opening,moving=shape==='l';
    list.forEach(({part:[,x,y,z,a,h,b,,basis],tint:c},i)=>{
      const u=moving?x*opening.sign-opening.hinge:x;
      matrix.makeScale(Math.max(.5,a),h,Math.max(.5,b));
      if(basis)matrix.multiply(new T.Matrix4().set(
        ...basis.slice(0,3),0,...basis.slice(3,6),0,...basis.slice(6),0,0,0,0,1));
      mesh.setMatrixAt(i,matrix.setPosition(u,y+h/2,z));mesh.setColorAt(i,tint.setHex(c))
    });
    if(reflect){
      const [,x,y,z,width,height,depth]=list[0].part;
      group.userData.mirror={mesh,center:new T.Vector3(x,y+height/2,z+depth/2),width,height}
    }
    mesh.castShadow=mesh.receiveShadow=look!=='glass';(moving?opening.leaf:opening?.detail||group).add(mesh)
  }
  if(item.type==='mosaic'){
    const layout=mosaicLayout(item),{radius,square,mask}=layout;
    const tiles=layout.tiles.filter((_,i)=>mask[i]==='1');
    for(const face of [false,true]){
      const r=radius*(face?(mask.length===10?.97:.91):.985),depth=face?.55:2;
      const shape=square?new T.BoxGeometry(2*r,2*r,depth):new T.CylinderGeometry(r,r,depth,6);
      const mesh=new T.InstancedMesh(shape,
        new T.MeshStandardMaterial({color:face?0xd4d8df:mask.length===10?0xb5b3c2:0x454451,roughness:.55}),tiles.length);
      matrix.identity();
      if(!square)matrix.makeRotationX(Math.PI/2).multiply(new T.Matrix4().makeRotationY(Math.PI/6));
      tiles.forEach(([x,y],i)=>mesh.setMatrixAt(i,matrix.setPosition(x,y+item.height,face?1.1:0)));
      mesh.userData.entity=item.entity;group.add(mesh);
      if(face)group.userData.bulb=mesh
    }
    // A soft pool behind each diffuser follows the active cells, even on a sparse pattern.
    const spillMap=glowMap('spill',()=>{
      const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
      const ctx=canvas.getContext('2d'),gradient=ctx.createRadialGradient(32,32,0,32,32,32);
      gradient.addColorStop(0,'#fff');gradient.addColorStop(.4,'#ffffff60');gradient.addColorStop(1,'#ffffff00');
      ctx.fillStyle=gradient;ctx.fillRect(0,0,64,64);
      return canvas
    });
    const spill=new T.MeshBasicMaterial({map:spillMap,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending});
    const glow=new T.InstancedMesh(new T.PlaneGeometry(radius*6,radius*6),spill,tiles.length);
    tiles.forEach(([x,y],i)=>glow.setMatrixAt(i,matrix.makeTranslation(x,y+item.height,-1.1)));
    glow.raycast=()=>{};group.add(glow);group.userData.spill=spill
  }
  if(type.glow){
    const [shape,x,y,z,a,h,b]=type.glow(w,d,item.height),bulb=new T.Mesh(shapes[shape](),new T.MeshStandardMaterial({color:0xf3e7d2,roughness:.6}));
    bulb.scale.set(a,h,b);bulb.position.set(x,y+h/2,z);group.add(bulb);group.userData.bulb=bulb;
    if(item.type==='strip'){
      bulb.userData.entity=item.entity;
      // Preserve the original grab area even with the much thinner diffuser.
      const hit=new T.Mesh(new T.BoxGeometry(w,4,d),new T.MeshBasicMaterial({visible:false}));
      hit.position.copy(bulb.position);hit.userData.entity=item.entity;group.add(hit);
      if(item.height<=45){
        // Integrate the glow along the whole run, with rounded falloff past its ends.
        const reach=24+item.height*1.35,width=w+reach*2;
        const washMap=glowMap('wash:'+w+':'+reach,()=>{
          const canvas=document.createElement('canvas');canvas.width=256;canvas.height=64;
          const ctx=canvas.getContext('2d'),image=ctx.createImageData(256,64);
          for(let j=0;j<64;j++)for(let i=0;i<256;i++){
            const dx=Math.max(0,Math.abs((i+.5)/256-.5)*width-w/2),dz=((j+.5)/32-1)*reach;
            const fade=Math.max(0,1-Math.hypot(dx,dz)/reach);
            image.data.set([255,255,255,Math.round(255*fade**2)],(j*256+i)*4)
          }
          ctx.putImageData(image,0,0);
          return canvas
        });
        const wash=new T.MeshBasicMaterial({map:washMap,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending});
        const plane=new T.Mesh(new T.PlaneGeometry(width,reach*2),wash);
        plane.rotation.x=-Math.PI/2;plane.position.y=.9;plane.renderOrder=1;plane.raycast=()=>{};group.add(plane);
        group.userData.wash=wash
      }
      // A soft edge around the diffuser, independent of the floor's light budget.
      const haloMap=glowMap('halo',()=>{
        const canvas=document.createElement('canvas');canvas.width=1;canvas.height=64;
        const ctx=canvas.getContext('2d'),fade=ctx.createLinearGradient(0,0,0,64);
        for(const [t,a] of [[0,0],[.35,.2],[.5,1],[.65,.2],[1,0]])fade.addColorStop(t,'rgba(255,255,255,'+a+')');
        ctx.fillStyle=fade;ctx.fillRect(0,0,1,64);
        return canvas
      });
      const halo=new T.MeshBasicMaterial({map:haloMap,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending});
      for(const angle of [0,Math.PI/2]){
        const plane=new T.Mesh(new T.PlaneGeometry(w,item.height<=45?6:16),halo);
        plane.position.copy(bulb.position);plane.rotation.x=angle;plane.raycast=()=>{};group.add(plane)
      }
      group.userData.halo=halo
    }
    if(type.cord){
      const cord=new T.Mesh(shapes.c(),new T.MeshStandardMaterial({color:DARK}));
      cord.scale.set(1.6,type.cord[1],1.6);cord.position.y=type.cord[0]+type.cord[1]/2;group.add(cord);group.userData.cord=cord
    }
  }
  // Keep the mosaic visible as a light even when the overview cuts walls low.
  if(type.wall&&!type.opening&&item.type!=='mosaic')group.userData.hideInOverview=true;
  group.userData.item=item;movePiece(group);return group
}
export function movePiece(group){
  const {x,z,turn}=group.userData.item;group.position.set(x,.6+(group.userData.raise||0),z);group.rotation.y=-turn*RAD
}
// Small view of a catalogue entry, from the front for pieces on the wall and from the top for all others.
function thumbnail(type){
  if(type===CATALOG.mosaic)return '<svg viewBox="0 0 64 48" aria-hidden="true">'+[0,1,2,3,4].map(i=>Array.from({length:i%2?2:3},(_,j)=>'<path transform="translate('+(11+i*10.5)+' '+(12+12*j+(i%2?6:0))+')" fill="'+['#d39bdf','#88bbf0','#7dd7d4','#ffcb88'][(i+j)%4]+'" d="M-6.5 0 -3.25 -5.6H3.25L6.5 0 3.25 5.6H-3.25Z"/>').join('')).join('')+'</svg>';
  if(type===CATALOG.strip)return '<svg viewBox="0 0 64 48" aria-hidden="true"><path d="M7 36V13H57" fill="none" stroke="#847861" stroke-width="9" stroke-linejoin="round"/><path d="M7 36V13H57" fill="none" stroke="#ffdb8d" stroke-width="6"/><path d="M7 35V13H57" fill="none" stroke="#fff9dc" stroke-width="3" stroke-dasharray="4 3"/></svg>';
  if(type.wall||type.front){
    const parts=type.make(type.w,type.d).sort((a,b)=>a[3]-b[3]),low=Math.min(...parts.map(p=>p[2])),high=Math.max(...parts.map(p=>p[2]+p[5])),size=Math.max(type.w,high-low)*1.12;
    return '<svg viewBox="'+[-size/2,-size/2,size,size].join(' ')+'" aria-hidden="true">'+parts.map(([,x,y,,a,h,,c])=>
      `<rect x="${x-a/2}" y="${(low+high)/2-y-h}" width="${a}" height="${h}" rx="1.5" fill="${color(c)}" stroke="#0003" stroke-width="${size/120}"/>`).join('')+'</svg>'
  }
  const {w,d}=type,size=Math.max(w,d)*1.12;
  const parts=[...type.make(w,d),...(type.glow?[[...type.glow(w,d),0xf6cf7a]]:[])].sort((a,b)=>a[2]+a[5]-b[2]-b[5]);
  return '<svg viewBox="'+[-size/2,-size/2,size,size].join(' ')+'" aria-hidden="true">'+parts.map(([s,x,,z,a,,b,c])=>s==='b'||s==='p'||linenShapes.includes(s)||upholstered.includes(s)
    ?`<rect x="${x-a/2}" y="${z-b/2}" width="${a}" height="${b}" rx="2" fill="${color(c)}" stroke="#0003" stroke-width="${size/120}"/>`
    :`<ellipse cx="${x}" cy="${z}" rx="${a/2}" ry="${b/2}" fill="${color(c)}" stroke="#0003" stroke-width="${size/120}"/>`).join('')+'</svg>'
}
const el=(tag,props={},...children)=>{const e=Object.assign(document.createElement(tag),props);e.append(...children.filter(c=>c!=null));return e};

export const EDITOR_CSS=`
.editing :is(nav,#info,#cards,#angles),.editing figure button,.editing aside>:not(#editor){display:none!important}
#editor [type=search]{scroll-margin-top:34px}#editor h3{font-size:14px;margin:18px 0 4px}
#editor .tileMap{position:relative;width:100%;aspect-ratio:8/5.3;margin:10px 0}
#editor .tileMap button{position:absolute;min-height:0;padding:0;transform:translate(-50%,-50%);aspect-ratio:1;border-radius:4px;background:var(--line)}
#editor .tileMap.hex button{clip-path:polygon(0 50%,25% 7%,75% 7%,100% 50%,75% 93%,25% 93%)}
#editor .tileMap button[aria-pressed=true]{background:linear-gradient(145deg,#ffe6aa,#ed9b40)}
#editor .tileMap button:focus-visible{box-shadow:inset 0 0 0 6px var(--accent)}
#editor .finder{display:grid;gap:6px;margin-top:12px}
#editor .found{display:flex;align-items:center;justify-content:space-between;margin-top:6px}
#editor .history{display:flex;gap:4px;float:right;margin-left:6px}
#editor .history button{width:42px;height:42px;border-radius:12px;background:var(--fill);font-size:23px;color:var(--accent)}
#editor .history button:disabled{opacity:.35;color:var(--soft);cursor:default}
.tabs{clear:both;display:flex;gap:4px;padding:4px;border-radius:16px;background:var(--fill);margin-top:12px}
.tabs button{flex:1 0 auto;padding:0 4px;font-size:14px;height:36px;border-radius:13px;background:none;font-weight:600}.tabs button[aria-selected=true]{background:var(--accent);color:#fff}
#editor input:not([type=checkbox]),#editor select{width:100%;height:42px;padding:0 12px;border:1px solid var(--line);border-radius:12px;background:var(--fill);color:inherit;font:inherit;margin:0}
#editor .testColors{display:flex;gap:4px;margin-top:4px}
#editor .surfaces .testColors{display:grid;grid-template-columns:repeat(auto-fit,minmax(36px,1fr))}
#editor .surfaces .testColors button{width:100%}
#editor .surfaces input[type=color]{padding:4px;cursor:pointer}
#editor .surfaces button:disabled{opacity:.5}
#editor .testColors button{flex:1;min-width:0;height:40px;padding:0;display:grid;place-items:center;background:transparent;border-radius:12px}
#editor .testColors button::before{content:"";width:26px;height:26px;border-radius:50%;background:var(--swatch);box-shadow:inset 0 0 0 1px #0002}
#editor .testColors button[aria-pressed=true]::before{outline:2px solid var(--ink);outline-offset:2px}
#editor input[type=range]{padding:0;border:0;accent-color:var(--accent);background:transparent}
#editor .testLevel{float:right;color:var(--ink);font-variant-numeric:tabular-nums}
#editor .runLight{margin-top:12px}
#editor .runLight summary{font-weight:600;color:var(--ink);justify-content:space-between;gap:8px}
#editor .runLight summary::after{content:"";flex:none;width:7px;height:7px;border:solid currentColor;border-width:0 2px 2px 0;transform:rotate(45deg);margin-right:5px}
#editor .runLight[open] summary::after{transform:rotate(225deg)}
#editor .position{scroll-margin-bottom:76px}#editor .position .pair button{flex:1;min-height:42px;font-size:20px;padding:0}
#editor .position p{margin:4px 0;font-size:13px}#editor .position label.field{margin-top:0}
#editor .runHeight{margin-top:4px}
#editor .runHeight button{flex:0 0 auto;background:var(--accent);color:white}
#editor .runHeight button:disabled{opacity:.5;cursor:default}
#editor option{color:#1b2b2f;background:#fff}
#editor .wallPlan{display:block;width:100%;height:130px;margin:6px auto;touch-action:manipulation}
#editor .choices{max-height:240px;overflow-y:auto}#editor label.field{display:block;font-size:13px;color:var(--soft);margin-top:10px}#editor label.field>*{margin-top:3px}
.pair{display:flex;gap:8px}.pair>*{flex:1;min-width:0}
.item{display:flex;align-items:center;gap:10px;min-height:44px;border-top:1px solid var(--line);font-size:14px;overflow-wrap:anywhere}
.item span{flex:1;min-width:0}.item small:not([hidden]){display:block}.item input{width:20px;height:20px;accent-color:var(--accent);flex:none}label.item{cursor:pointer}
.item.off span{color:var(--soft);text-decoration:line-through}
button.item{width:100%;background:none;text-align:left}button.item[aria-pressed=true]{color:var(--accent);font-weight:700}
.small{flex:none;min-height:36px;padding:0 13px;border-radius:12px;background:var(--fill);font-size:14px}
.catalog{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:8px}
.catalog button{min-width:0;padding:8px 3px;border-radius:14px;background:var(--fill);font-size:12px;line-height:1.2;overflow-wrap:anywhere;hyphens:auto}
.catalog svg{display:block;width:44px;height:44px;margin:0 auto 5px;fill:none}
.selected{margin-top:14px;padding:12px;border-radius:16px;background:var(--fill)}.selected strong{display:block;overflow-wrap:anywhere}#editor .plain{overflow-wrap:anywhere}.selected .copy-actions{margin-top:8px}.copy-actions .small{flex:1;padding:0 4px;overflow-wrap:anywhere}.selected .plain{text-align:center}
#editor .overlap{display:grid;gap:6px;margin-top:12px;font-size:13px;font-weight:600}
@media(pointer:coarse){
  #editor .history button,#editor .small,#editor .tabs button,#editor .overlap select{min-height:44px}
  #editor .history button{width:44px}
  #editor .pair .small{padding:0 4px}
}
.finish{position:sticky;bottom:-18px;margin:16px -18px -18px;padding:12px 18px 16px;background:linear-gradient(var(--card),var(--card)),var(--card);border-top:1px solid var(--line);z-index:1}
.finish button{min-height:44px;border-radius:14px;background:var(--fill);font-weight:600}.finish .save{background:var(--accent);color:#fff}.finish button:disabled{opacity:.5;cursor:default}
.finish p{margin:0 0 8px;color:var(--ink)}figure:focus:not(:focus-visible){outline:none}
@container (max-width:559.98px) or ((max-width:759.98px) and (min-height:500px)){.editing #tools{display:flex!important;bottom:calc(46% + 12px)}.catalog{grid-template-columns:repeat(4,1fr)}}
`;

const FULL='Mehr als 500 eigene oder geänderte Möbelstücke sind nicht möglich.';
export class Editor{
  constructor(house,helpers){this.house=house;Object.assign(this,helpers);this.tab='devices'}
  t(text){return this.house.t(text)}
  get room(){return this.house.rooms[this.index]}
  get part(){return this.house.parts[this.index]}
  get draft(){return this.house.draft}
  get dirty(){return JSON.stringify(this.draft)!==this.before}
  async open(){
    const h=this.house,{floor,index}=h;
    // Start from the stored state, another device may have saved in the meantime.
    await h.loadEdits();
    if(!h.edits||h.draft||h.site||h.floor!==floor||h.index!==index)return;
    if(h.eye)h.leave();
    if(this.clipboard?.user!==h.h?.user?.id)this.clipboard=null;
    this.touch=null;this.overlap=null;this.linking=null;
    this.furnitureQuery='';this.furnitureScope='all';
    this.wall='';this.index=index;this.originals=new Map();this.selected=null;this.message='';this.query='';this.armed=false;
    const {rooms,items}=h.edits;h.draft=structuredClone({rooms,items});this.before=JSON.stringify(h.draft);
    this.history=[];this.cursor=-1;
    // The pieces in the scene have to belong to the draft, otherwise they cannot be picked up.
    h.furnish();
    h.$('main').classList.add('editing');h.setCard(true);
    this.root=el('section',{id:'editor'});h.$('aside').append(this.root);h.$('aside').scrollTop=0;
    // Dim evening light makes it hard to place furniture. The time slider still works.
    this.clock=h.clock;if(h.night>.3){h.clock=720;h.sunlight()}
    this.render();this.view();this.root.querySelector('.tabs button').focus()
  }
  stripRun(item){
    // Compare both ends so reversing a segment does not break the run.
    const ends=i=>[-1,1].map(sign=>this.stripAt(i,i.turn,sign*i.w/2,i.w));
    const remaining=new Map();
    for(const {room,halo,bulb} of this.house.placed){
      const other=bulb.parent.userData.item;
      if(halo&&room===this.room&&other!==item&&other.entity===item.entity&&Math.abs(other.height-item.height)<=1){
        remaining.set(other,ends(other))
      }
    }
    const run=[item];
    for(const segment of run){
      const points=ends(segment);
      for(const [other,pair] of remaining){
        if(!points.some(a=>pair.some(b=>Math.hypot(a.x-b.x,a.z-b.z)<=2)))continue;
        remaining.delete(other);run.push(other)
      }
    }
    return run
  }
  sameRun(item,run){
    const current=this.stripRun(item);
    if(current.length===run.length&&current.every(segment=>run.includes(segment)))return true;
    this.message=this.t('Die verbundenen Abschnitte haben sich geändert. Bitte prüfe die Auswahl.');
    this.render();return false
  }
  stripHeightControls(box,item,run){
    if(run.length<2)return;
    if(run.some(i=>i.locked)){
      box.append(el('p',{textContent:this.t('Für gemeinsame Änderungen zuerst alle Abschnitte entsperren.')}));return
    }
    const label=this.t('Höhe für alle ')+run.length+this.t(' Abschnitte (cm)');
    const input=el('input',{type:'number',min:3,max:300,step:1,required:true,value:item.height});
    input.dataset.focus='runHeight';input.setAttribute('aria-label',label);
    const apply=el('button',{type:'button',className:'small',textContent:this.t('Übernehmen')});
    const update=()=>{apply.disabled=run.every(segment=>segment.height===input.valueAsNumber)};
    input.oninput=update;update();
    apply.onclick=()=>{
      if(!input.reportValidity())return;
      // Resolve the complete run before changing heights, as that changes connectivity.
      if(!this.sameRun(item,run))return;
      for(const segment of run)segment.height=input.valueAsNumber;
      this.message='';this.refresh()
    };
    input.onkeydown=e=>{
      if(e.key==='Enter'){e.preventDefault();e.stopPropagation();apply.click()}
    };
    const title=el('label',{className:'field',textContent:label,htmlFor:'stripRunHeight'});
    input.id='stripRunHeight';
    box.append(title,el('div',{className:'pair runHeight'},input,apply))
  }
  stripLightControls(box,item,run){
    if(run.length<2||run.some(i=>i.locked))return;
    const group=el('details',{className:'runLight'},
      el('summary',{textContent:this.t('Leuchte für alle ')+run.length+this.t(' Abschnitte')}));
    const setLight=id=>{
      if(!this.sameRun(item,run))return;
      for(const segment of run){
        if(id)segment.entity=id;else delete segment.entity
      }
      this.message='';
      if(this.preview)this.preview.mode=id?'live':'color';
      this.refresh()
    };
    this.entityField(group,item,'entity',item.entity?this.t('Andere Leuchte suchen'):this.t('Gemeinsame Leuchte suchen'),setLight);
    if(item.entity)group.append(el('button',{className:'plain',textContent:this.t('Alle ')+run.length+this.t(' Verknüpfungen lösen'),onclick:()=>setLight('')}));
    box.append(group)
  }
  previewTargets(){
    const p=this.preview;
    p.run=p.item.type==='strip'?this.stripRun(p.item):[p.item];
    p.targets=new Set(p.single?[p.item]:p.run);
    if(!p.targets.has(p.camera))p.camera=p.item
  }
  previewControls(box,item){
    const h=this.house;
    if(!this.room.views||!h.model)return;
    const distance=b=>Math.hypot(b.tx-item.x,b.tz-item.z);
    const strip=item.type==='strip';
    const bed=!strip&&h.beds(this.index).sort((a,b)=>distance(a)-distance(b))[0];
    if(!strip&&!bed)return;
    const title=strip?this.t('Streifen ansehen'):this.t('Vorschau vom Fußende');
    const toggle=el('button',{className:'plain',textContent:this.preview?this.t('Zurück zum Grundriss'):title,onclick:()=>{
      if(this.preview)this.endPreview();
      else{
        if(strip&&!h.stripView(item,this.index)){
          this.message=this.t('Kein freier Blick auf den Streifen. Verschiebe ihn ein Stück in den Raum.');this.footer();return
        }
        this.message='';
        this.preview={item,bed,pose:h.cameraPose(),clock:h.clock,color:strip?'#ffca87':'#ce5aff',brightness:100,mode:item.entity?'live':'color'};
        this.previewTargets();h.clock=this.clock;this.mark();this.previewCamera();h.sunlight();h.activity(true)
      }
      this.render()
    }});
    toggle.dataset.focus='preview';box.append(toggle);
    if(!this.preview)return;
    const preview=this.preview;
    if(strip&&preview.run.length>1){
      const total=preview.run.reduce((sum,i)=>sum+i.w,0);
      const group=el('input',{type:'checkbox',checked:!preview.single});
      group.dataset.focus='previewRun';
      group.onchange=()=>{
        preview.single=!group.checked;this.previewTargets();this.previewCamera();this.render();h.activity(true)
      };
      box.append(el('label',{className:'item'},group,this.t('Alle ')+preview.run.length+this.t(' Abschnitte testen (')+total+' cm)'));
      if(!preview.single){
        const camera=el('select');
        preview.run.forEach((segment,i)=>{
          const option=new Option((i?this.t('Abschnitt ')+(i+1):this.t('Auswahl'))+' · '+segment.w+' cm',String(i));
          camera.add(option)
        });
        camera.value=String(preview.run.indexOf(preview.camera));camera.dataset.focus='previewCamera';
        camera.onchange=()=>{
          const next=preview.run[Number(camera.value)];
          if(!h.stripView(next,this.index)){
            camera.value=String(preview.run.indexOf(preview.camera));
            this.message=this.t('Kein freier Blick auf diesen Abschnitt.');this.footer();return
          }
          this.message='';this.footer();preview.camera=next;this.previewCamera()
        };
        box.append(el('label',{className:'field'},this.t('Kamerablick'),camera),
          el('p',{textContent:this.t('Der Kamerablick ändert die Auswahl nicht.')}))
      }
    }
    const mode=el('select',{},new Option(this.t('Testfarbe'),'color'),new Option(this.t('Aus'),'off'));
    if(item.entity)mode.add(new Option('Home Assistant','live'));
    if(!item.entity&&preview.mode==='live')preview.mode='color';
    mode.value=preview.mode;mode.dataset.focus='previewMode';
    mode.onchange=()=>{preview.mode=mode.value;this.render();h.activity(true)};
    box.append(el('label',{className:'field'},this.t('Lichtvorschau'),mode));
    if(preview.mode==='color'){
      const color=el('input',{type:'color',value:preview.color});
      const presets=el('div',{className:'testColors',role:'group'});
      presets.setAttribute('aria-label',this.t('Farbvorlagen'));
      const highlight=()=>{
        for(const b of presets.children)b.setAttribute('aria-pressed',String(b.value===preview.color))
      };
      color.oninput=()=>{preview.color=color.value;highlight();h.activity(true)};
      for(const [title,value] of [[this.t('Warmweiß'),'#ffca87'],[this.t('Neutralweiß'),'#fff4e6'],[this.t('Violett'),'#ce5aff'],[this.t('Türkis'),'#32e0ed']]){
        const b=el('button',{type:'button',title,value,onclick:()=>{color.value=value;color.oninput()}});
        b.style.setProperty('--swatch',value);b.setAttribute('aria-label',title);presets.append(b)
      }
      highlight();
      const level=el('span',{className:'testLevel'}),slider=el('input',{type:'range',min:0,max:100,step:1,value:preview.brightness});
      slider.setAttribute('aria-label',this.t('Testhelligkeit'));
      const showLevel=()=>{
        level.textContent=preview.brightness+' %';slider.setAttribute('aria-valuetext',level.textContent)
      };
      slider.oninput=()=>{preview.brightness=Number(slider.value);showLevel();h.activity(true)};
      showLevel();
      box.append(el('label',{className:'field'},this.t('Testfarbe'),color),presets,
        el('label',{className:'field'},this.t('Helligkeit'),level,slider))
    }
    box.append(el('p',{textContent:this.t('Die Vorschau schaltet keine Geräte. Testfarbe und Helligkeit werden nicht gespeichert.')}))
  }
  previewCamera(){
    const h=this.house,{bed,camera:item}=this.preview;
    if(this.preview.roomView!=null){
      const {roomView,views}=this.preview;
      const preferred=h.entryKey(views[roomView])===this.room.entryView;
      h.enter(roomView,views,preferred?this.room.entryFrame:null);
      this.preview.syncHeight?.();return
    }
    const view=bed?[bed.u,137,bed.v,item.x,item.height,item.z]:h.stripView(item,this.index);
    if(!view)return;
    const [x,y,z,tx,ty,tz]=view,dx=tx-x,dz=tz-z;
    if(!h.eye)h.enter(0);
    h.eye.set(x,y,z);
    h.angle=Math.atan2(dx,-dz);h.pitch=Math.atan2(ty-y,Math.hypot(dx,dz));
    h.zoom=bed?1.65:1;h.draw()
  }
  endPreview(){
    if(!this.preview)return;
    const h=this.house,{pose,clock}=this.preview;
    this.preview=null;h.eye=null;h.clock=clock;Object.assign(h,pose);
    h.mode(false);this.mark();h.activity(true);h.draw()
  }
  view(){if(this.preview){this.previewCamera();return}this.house.zoom=1;this.house.fly(this.part.area.clone().expandByScalar(45))}
  close(){
    this.cancelMove();
    this.endPreview();
    const h=this.house;
    this.history=[];this.cursor=-1;
    this.touch=null;this.overlap=null;this.picking=null;h.draft=null;this.mark();this.root?.remove();this.root=null;this.grab=null;this.selected=null;
    h.$('main').classList.remove('editing');h.applyEdits();
    if(h.clock!==this.clock){h.clock=this.clock;h.sunlight()}
    h.select(this.index)
  }
  cancel(){
    if(this.dirty&&!this.armed){this.armed=true;this.footer();return}
    this.close()
  }
  async save(){
    if(this.busy)return;
    const h=this.house,{rooms,items}=this.draft;
    this.busy=true;this.message='';this.footer();
    try{
      h.edits=await h.h.callWS({type:'harmony_3d/edits/save',revision:h.edits.revision,rooms,items});
      this.busy=false;if(h.draft)this.close()
    }catch(error){
      this.busy=false;if(!h.draft)return;
      this.message={conflict:this.t('Auf einem anderen Gerät wurde inzwischen gespeichert. Bitte abbrechen und die Änderung erneut vornehmen.'),
        storage_failed:this.t('Speichern nicht bestätigt. Bitte Speicher und Protokoll in Home Assistant prüfen.'),
        unauthorized:this.t('Nur Administratoren können speichern.'),invalid_format:this.t('Home Assistant hat die Änderungen abgelehnt.')}[error?.code]||this.t('Speichern fehlgeschlagen. Die Änderungen sind noch nicht gesichert.');
      this.footer()
    }
  }
  // Keep only what differs from the imported model, so later imports still reach untouched rooms.
  setRoomValue(key,value){
    const r=this.room,all=this.draft.rooms,e=all[r.key]??={},base={skylight:'auto',area:r.base.area||'',extra:r.base.extra||[],hide:[]};
    if(JSON.stringify(value)===JSON.stringify(base[key]))delete e[key];else e[key]=value;
    if(!Object.keys(e).length)delete all[r.key]
  }
  assign(key,value){
    this.setRoomValue(key,value);
    this.house.applyEdits();this.render()
  }
  // Checkpoint completed edits only. Pointer movement is committed on release.
  checkpoint(){
    if(this.grab)return;
    const data=JSON.stringify(this.draft);
    if(this.history[this.cursor]?.data!==data){
      this.history.splice(this.cursor+1);
      this.history.push({data});
      if(this.history.length>51)this.history.shift();
      this.cursor=this.history.length-1;
      this.armed=false
    }
    const current=this.history[this.cursor];
    current.tab=this.tab;current.wall=this.wall;
    current.index=this.draft.items.indexOf(this.selected);
    current.origin=this.selected?.type==='model'?this.selected.from:null;
    this.undo.disabled=!!this.busy||this.cursor<=0;
    this.redo.disabled=!!this.busy||this.cursor>=this.history.length-1
  }
  travel(step){
    const target=this.history[this.cursor+step];
    if(!target||this.busy||this.grab)return;
    const h=this.house;
    if(this.preview?.roomView==null||target.tab!=='room')this.endPreview();
    const oldFrame=this.room.entryFrame;
    this.cursor+=step;this.armed=false;this.message='';this.query='';
    this.overlap=null;this.picking=null;this.linking=null;h.draft=JSON.parse(target.data);this.originals.clear();
    this.tab=target.tab;this.wall=target.wall;this.selected=h.draft.items[target.index]??null;
    if(!this.selected&&target.origin){
      this.selected=this.untouched().find(i=>i.from[0]===target.origin[0]&&i.from[1]===target.origin[1])??null
    }
    h.applyEdits();
    if(this.preview&&JSON.stringify(oldFrame)!==JSON.stringify(this.room.entryFrame))this.previewCamera();
    this.mark();this.render();
    h.$('figure').focus({preventScroll:true})
  }
  render(){
    const top=this.house.$('aside').scrollTop,active=this.root.getRootNode().activeElement?.dataset?.focus;
    this.filterFurniture=null;
    this.body=el('div');this.foot=el('div',{className:'finish'});
    const tabs=el('div',{className:'tabs',role:'tablist'},...[['devices',this.t('Geräte')],['furniture',this.t('Einrichtung')],['room',this.t('Raum')]].map(([id,name])=>{
      const b=el('button',{textContent:name,onclick:()=>{this.endPreview();this.picking=null;this.linking=null;this.tab=id;this.selected=null;this.mark();this.render();this.house.draw()}});
      b.dataset.focus='tab-'+id;b.setAttribute('role','tab');b.setAttribute('aria-selected',this.tab===id);b.tabIndex=this.tab===id?0:-1;return b
    }));
    const action=(title,icon,step)=>{
      const b=el('button',{type:'button',title,textContent:icon,onclick:()=>this.travel(step)});
      b.setAttribute('aria-label',title);return b
    };
    this.undo=action(this.t('Rückgängig'),'↶',-1);this.redo=action(this.t('Wiederholen'),'↷',1);
    this.root.replaceChildren(el('div',{className:'history'},this.undo,this.redo),el('small',{textContent:this.t('Raum bearbeiten')}),el('h2',{textContent:this.room.label}),tabs,this.body,this.foot);
    if(this.tab==='devices')this.linking?this.linkPanel():this.devices();
    else if(this.tab==='room')this.roomStyle();
    else this.furniture();
    this.footer();this.house.$('aside').scrollTop=top;
    if(active)this.root.querySelector('[data-focus="'+CSS.escape(active)+'"]')?.focus({preventScroll:true})
  }
  footer(){
    this.commit();this.syncPosition();this.checkpoint();
    const dirty=this.dirty;if(!dirty)this.armed=false;
    this.foot.replaceChildren(...(this.message?[el('p',{textContent:this.message,role:'alert'})]:[]),el('div',{className:'pair'},
      el('button',{textContent:this.armed?this.t('Wirklich verwerfen?'):this.t('Abbrechen'),onclick:()=>this.cancel(),disabled:!!this.busy}),
      el('button',{className:'save',textContent:this.busy?this.t('Speichert …'):this.t('Speichern'),onclick:()=>this.save(),disabled:!dirty||!!this.busy})))
  }
  selectWall(key){
    this.wall=key;
    const p=this.preview;
    if(p?.wallKeys?.[p.roomView]){
      const next=p.wallKeys.indexOf(key);
      if(next>=0){p.roomView=next;this.previewCamera()}
      else if(key)this.endPreview()
    }
    this.render()
  }
  wallSelector(walls){
    const {pts}=this.part;
    const select=el('select',{onchange:()=>this.selectWall(select.value)},new Option(this.t('Alle Wände · Grundfarbe'),''));
    select.dataset.focus='wall';
    const svg=(tag,attrs)=>{
      const node=document.createElementNS('http://www.w3.org/2000/svg',tag);
      for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v);
      return node
    };
    const xs=pts.map(p=>p[0]),zs=pts.map(p=>p[1]),x0=Math.min(...xs),z0=Math.min(...zs);
    const w=Math.max(...xs)-x0,d=Math.max(...zs)-z0,scale=Math.min(196/w,106/d);
    const X=x=>110+(x-x0-w/2)*scale,Z=z=>65+(z-z0-d/2)*scale;
    const map=svg('svg',{class:'wallPlan',viewBox:'0 0 220 130','aria-hidden':true,width:'100%',height:130});
    map.append(svg('polygon',{points:pts.map(([x,z])=>X(x)+','+Z(z)).join(' '),fill:'currentColor','fill-opacity':.06}));
    walls.forEach(({x,z,a,b,key,nx,nz,len},i)=>{
      const side=nx===0?nz>0?this.t('Oben'):this.t('Unten'):nz===0?nx>0?this.t('Links'):this.t('Rechts'):this.t('Schräg');
      const accent=this.room.accents?.[key];
      const option=new Option('',key);
      option.dataset.detail=side+' · '+Math.round(len)+' cm'+(accent?this.t(' · Akzent'):'');
      const name=this.room.wallNames?.[key];
      option.textContent=(i+1)+' · '+(name?name+' · ':'')+option.dataset.detail;
      select.add(option);
      const group=svg('g',{cursor:'pointer'}),coords={x1:X(x),y1:Z(z),x2:X(a),y2:Z(b)};
      const line=(stroke,width)=>svg('line',{...coords,stroke,'stroke-width':width,'stroke-linecap':'round'});
      const selected=this.wall===key;
      group.append(line(selected?'#138b7b':'currentColor',selected?10:6),line(accent||this.room.wallColor||'#efece3',4));
      const cx=X((x+a)/2)+nx*15,cy=Z((z+b)/2)+nz*15;
      if(len*scale>23){
        const number=svg('text',{x:cx,y:cy+4,'text-anchor':'middle',fill:'white','font-size':11});
        number.textContent=i+1;
        group.append(svg('circle',{cx,cy,r:10,fill:selected?'#107566':'#465960'}),number)
      }
      group.append(line('transparent',22));
      group.onclick=()=>this.selectWall(selected?'':key);
      map.append(group)
    });
    select.value=this.wall;
    this.body.append(el('label',{className:'field'},this.t('Wand im Grundriss'),select),map);
    if(!this.wall)return;
    const key=this.wall,number=select.selectedIndex,fallback=this.t('Wand ')+number;
    const input=this.nameInput('wall-name',fallback,32,()=>this.room.wallNames?.[key]||'',name=>{
      const names={...this.room.wallNames};
      if(name)names[key]=name;else delete names[key];
      this.setRoomValue('wallNames',Object.keys(names).length?names:undefined);
      this.house.assignRooms();
      const option=select.options[number];
      option.textContent=number+' · '+(name?name+' · ':'')+option.dataset.detail;
      for(const camera of this.body.querySelectorAll('option[data-wall]')){
        if(camera.dataset.wall===key)camera.textContent=name||fallback
      }
      this.checkpoint()
    });
    this.body.append(el('label',{className:'field'},this.t('Wandname'),input))
  }
  cameraHeight(){
    const h=this.house,p=this.preview;
    const value=el('span',{className:'testLevel'});
    const slider=el('input',{type:'range',min:5,max:200,step:1});
    slider.dataset.focus='camera-height';
    slider.setAttribute('aria-label',this.t('Kamerahöhe'));
    const choices=el('div',{className:'pair'});
    const change=y=>{h.eye.y=y;p.syncHeight();h.draw()};
    slider.oninput=()=>change(Number(slider.value));
    for(const [label,height] of [[this.t('Sitzen'),120],[this.t('Stehen'),165],['Original',null]]){
      const button=el('button',{className:'small',type:'button',textContent:label,
        onclick:()=>change(height??p.views[p.roomView][2])});
      choices.append(button)
    }
    const warning=el('p',{role:'status'}),suggest=el('button',{className:'plain',type:'button'});
    let column,free;
    suggest.onclick=()=>{change(free);slider.focus({preventScroll:true})};
    p.syncHeight=()=>{
      const {x,y,z}=h.eye;
      if(!column||column.x!==x||column.z!==z){
        const nearby=[];
        column={x,z,ranges:h.cameraObstacles(x,z,nearby),nearby}
      }
      const {fov,aspect}=h.lens;
      if(column.angle!==h.angle||column.pitch!==h.pitch||column.fov!==fov||column.aspect!==aspect){
        Object.assign(column,{angle:h.angle,pitch:h.pitch,fov,aspect,sight:h.cameraSight(column.nearby)})
      }
      const sight=column.sight;
      const blocked=(height,margin)=>column.ranges.find(([a,b])=>height>=a-margin-1e-6&&height<=b+margin+1e-6);
      const inside=blocked(y,1);
      const ahead=!inside&&sight(y);
      free=undefined;
      let clearPosition=false;
      if(inside||ahead){
        for(let d=0;d<=195;d++){
          const up=Math.ceil(y)+d,down=Math.floor(y)-d;
          for(const candidate of [up,down]){
            if(candidate<5||candidate>200||blocked(candidate,4))continue;
            clearPosition=true;
            if(!sight(candidate)){free=candidate;break}
          }
          if(free!=null)break
        }
      }
      warning.hidden=!inside&&!ahead;
      const reasons={
        roof:this.t('Die Kamera liegt an oder über der Dachschräge.'),
        ceiling:this.t('Die Kamera liegt an oder über der Decke.'),
        wall:this.t('Die Kamera berührt möglicherweise eine Wand.'),
        interior:this.t('Die Kamera berührt möglicherweise ein Bauteil.'),
        furniture:this.t('Die Kamera liegt möglicherweise in einem Möbelstück.')
      };
      const obstacle=ahead?.building?this.t('Ein Bauteil'):this.t('Ein Möbelstück');
      const location=ahead?.side?' '+this.t(ahead.side):'';
      warning.textContent=ahead?obstacle+this.t(' liegt')+location+this.t(' etwa ')+Math.round(ahead.distance)+this.t(' cm vor der Kamera.')+
        (free==null?this.t(' Drehe die Kamera oder wähle eine andere Ansicht.'):''):inside?reasons[inside[2]]+
        (free!=null?'':clearPosition?this.t(' Der Blick bleibt versperrt. Drehe die Kamera.'):
          this.t(' Hier ist keine freie Höhe erkennbar. Wähle eine andere Kamera.')):'';
      suggest.hidden=free==null;
      suggest.textContent=free==null?'':this.t('Auf ')+free+this.t(' cm wechseln');
      slider.value=String(y);
      value.textContent=Math.round(y)+' cm';
      slider.setAttribute('aria-valuetext',value.textContent)
    };
    p.syncSight=()=>{
      if(column.angle!==h.angle||column.pitch!==h.pitch||column.fov!==h.lens.fov||column.aspect!==h.lens.aspect)p.syncHeight()
    };
    p.syncHeight();
    this.body.append(el('label',{className:'field'},this.t('Kamerahöhe'),value,slider),choices,warning,suggest)
  }
  roomPreview(){
    const h=this.house;
    if(!h.model||!h.renderer)return;
    const views=h.tourViews(),preferred=this.room.entryView;
    if(!views.length&&!preferred)return;
    const entry=el('select',{},new Option(this.t('Automatisch'),''));
    entry.dataset.focus='room-entry';
    entry.onchange=()=>{
      this.setRoomValue('entryFrame',undefined);
      this.assign('entryView',entry.value||undefined)
    };
    const camera=el('select',{},new Option(this.t('Grundriss'),''));
    views.forEach(([name],i)=>{
      const option=new Option(name,String(i)),view=views[i];
      const choice=new Option(name,h.entryKey(view));
      if(view.wallKey)option.dataset.wall=choice.dataset.wall=view.wallKey;
      camera.add(option);entry.add(choice)
    });
    if(preferred&&![...entry.options].some(o=>o.value===preferred)){
      const missing=new Option(this.t('Nicht verfügbar · Automatisch'),preferred);
      missing.disabled=true;entry.add(missing)
    }
    entry.value=preferred||'';
    camera.dataset.focus='room-camera';
    camera.value=String(this.preview?.roomView??'');
    camera.onchange=()=>{
      if(!camera.value)this.endPreview();
      else{
        if(!this.preview)this.preview={pose:h.cameraPose(),clock:h.clock,targets:new Set()};
        this.preview.roomView=Number(camera.value);
        this.preview.views=views;
        this.preview.wallKeys=views.map(view=>view.wallKey);
        const wall=views[this.preview.roomView].wallKey;
        if(wall)this.wall=wall;
        this.previewCamera()
      }
      this.render()
    };
    if(views.length)this.body.append(el('label',{className:'field'},this.t('Raumvorschau'),camera));
    this.body.append(el('label',{className:'field'},this.t('Beim Betreten für alle'),entry));
    if(this.room.entryFrame){
      const reset=el('button',{className:'plain',textContent:this.t('Ausschnitt zurücksetzen'),onclick:()=>{
        this.assign('entryFrame',undefined);
        if(this.preview&&h.entryKey(views[this.preview.roomView])===preferred)this.previewCamera()
      }});
      this.body.append(reset)
    }
    if(!this.preview)return;
    this.cameraHeight();
    const use=el('button',{className:'plain',textContent:this.t('Ausschnitt beim Betreten zeigen'),onclick:()=>{
      const key=h.entryKey(views[this.preview.roomView]);
      const angle=Math.atan2(Math.sin(h.angle),Math.cos(h.angle));
      this.setRoomValue('entryView',key);
      const frame={angle,pitch:h.pitch,zoom:h.zoom};
      // Keep following the camera's native height until explicitly adjusted.
      if(h.eye.y!==views[this.preview.roomView][2])frame.height=h.eye.y;
      this.assign('entryFrame',frame)
    }});
    use.dataset.focus='entry-frame';
    this.body.append(use,el('p',{textContent:this.t('Kamerahöhe, Blickrichtung und Zoom für alle übernehmen. Die Uhrzeit bleibt unverändert.')}));
    const light=el('select',{},new Option(this.t('Aktuelle Uhrzeit'),''),new Option(this.t('Morgens · 08:00'),'480'),
      new Option(this.t('Mittags · 12:00'),'720'),new Option(this.t('Abends · 18:00'),'1080'),new Option(this.t('Nachts · 23:00'),'1380'));
    light.dataset.focus='room-light';
    this.preview.syncClock=()=>{
      if(light.options.length>5)light.remove(5);
      if(h.clock!=null&&![...light.options].some(o=>o.value===String(h.clock)))
        light.add(new Option(this.t('Eingestellt · ')+h.$('#time').textContent,String(h.clock)));
      light.value=String(h.clock??'')
    };
    this.preview.syncClock();
    light.onchange=()=>{h.clock=light.value===''?null:Number(light.value);h.sunlight()};
    this.body.append(el('label',{className:'field'},this.t('Tageslicht testen'),light),
      el('button',{className:'plain',textContent:this.t('Zurück zum Grundriss'),onclick:()=>{this.endPreview();this.render()}}))
  }
  roomStyle(){
    this.roomPreview();
    const r=this.room,walls=this.part.walls||[];
    if(!walls.some(e=>e.key===this.wall))this.wall='';
    if(walls.length)this.wallSelector(walls);
    const own=this.wall?r.accents?.[this.wall]:r.wallColor;
    const current=own||r.wallColor;
    const change=color=>{
      if(!this.wall)return this.assign('wallColor',color);
      const accents={...r.accents};
      if(color)accents[this.wall]=color;else delete accents[this.wall];
      this.assign('accents',Object.keys(accents).length?accents:undefined)
    };
    const picker=el('input',{type:'color',value:current||'#efece3',onchange:()=>change(picker.value)});
    picker.dataset.focus='wall-color';
    const swatches=el('div',{className:'testColors',role:'group'});
    swatches.setAttribute('aria-label',this.t('Wandfarben'));
    for(const [title,value] of [[this.t('Creme'),'#efece3'],['Sand','#c6ab8e'],[this.t('Salbei'),'#92a595'],[this.t('Blaugrau'),'#7c94a7'],[this.t('Terrakotta'),'#bf785f'],[this.t('Anthrazit'),'#494e55']]){
      const b=el('button',{type:'button',title,value,onclick:()=>change(value)});
      b.style.setProperty('--swatch',value);b.setAttribute('aria-label',title);
      b.setAttribute('aria-pressed',String(current===value));swatches.append(b)
    }
    if(walls.length)this.body.append(el('h3',{textContent:this.wall?this.t('Akzentfarbe'):this.t('Wandfarbe')}),swatches,
      el('label',{className:'field'},this.t('Eigene Farbe'),picker),
      el('button',{className:'plain',disabled:!own,textContent:this.wall?this.t('Akzent entfernen'):this.t('Wandfarbe zurücksetzen'),onclick:()=>change(undefined)}));
    if(r.hideBase)return;
    const floor=el('select',{onchange:()=>this.assign('flooring',floor.value||undefined)},
      ...[['',this.t('Wie im Modell')],['oak',this.t('Eiche')],['ash',this.t('Esche')],['tile',this.t('Fliesen')],['stone',this.t('Stein')]].map(([value,label])=>new Option(label,value)));
    floor.value=r.flooring||'';floor.dataset.focus='flooring';
    this.body.append(el('label',{className:'field'},this.t('Bodenbelag'),floor))
  }
  // ---- Devices
  name(id){return this.house.h.states[id]?.attributes.friendly_name||id}
  areaName(id){return this.house.h.areas?.[id]?.name||id}
  devices(){
    const h=this.house,r=this.room,areas=Object.values(h.h.areas||{}).sort((a,b)=>a.name.localeCompare(b.name,this.t('de-DE')));
    const select=el('select',{onchange:()=>this.assign('area',select.value)},new Option(this.t('Kein Bereich'),''),...areas.map(a=>new Option(a.name,a.area_id)));
    if(r.area&&!areas.some(a=>a.area_id===r.area))select.append(new Option(r.area+this.t(' (nicht vorhanden)'),r.area));
    select.value=r.area||'';select.dataset.focus='area';
    const extra=r.extra||[],fixed=new Set(r.live?(h.plan[0].living||[]).map(([id])=>id):[]);
    this.body.append(el('label',{className:'field'},this.t('Bereich in Home Assistant'),select));
    const targets=this.linkTargets();
    if(targets.length)this.body.append(el('h3',{textContent:this.t('Im Modell verknüpfen')}),
      el('p',{textContent:this.t('Tippe im Modell auf ein Symbol oder wähle hier ein Objekt.')}),...targets.map((target,i)=>{
        const id=this.linkOf(target),b=el('button',{className:'item'+(id?'':' unlinked'),onclick:()=>this.link(target)},
          el('span',{},target.title,el('small',{textContent:id?this.name(id):this.t('Noch nicht verknüpft')})),el('b',{textContent:id?'✓':'+',ariaHidden:'true'}));
        b.dataset.focus='link-'+i;return b
      }));
    if(h.roofs?.some(roof=>roof.room===r)){
      const sensor=el('select',{onchange:()=>this.assign('skylight',sensor.value)},new Option(this.t('Automatisch erkennen'),'auto'),new Option(this.t('Kein Kontakt'),''));
      for(const [id,s] of Object.entries(h.h.states)){
        if(id===r.skylight||id.startsWith('binary_sensor.')&&['window','opening',undefined].includes(s.attributes.device_class))sensor.add(new Option(this.name(id)+' · '+id,id))
      }
      if(r.skylight&&!h.h.states[r.skylight])sensor.add(new Option(r.skylight,r.skylight));
      sensor.value=r.skylight??'auto';sensor.dataset.focus='skylight';
      this.body.append(el('label',{className:'field'},this.t('Dachfensterkontakt'),sensor))
    }
    const list=h.entitiesOf(r,true).filter(s=>!fixed.has(s.entity_id)&&!extra.includes(s.entity_id))
      .map(s=>({id:s.entity_id,name:this.name(s.entity_id),rank:this.rank(s)})).sort((a,b)=>a.rank-b.rank||a.name.localeCompare(b.name,this.t('de-DE')));
    const row=({id,name})=>{
      const box=el('input',{type:'checkbox',checked:!r.hide.has(id),onchange:()=>{
        const hide=new Set(r.hide);box.checked?hide.delete(id):hide.add(id);this.assign('hide',[...hide])
      }});box.dataset.focus='hide-'+id;
      return el('label',{className:'item'+(box.checked?'':' off'),title:id},box,el('span',{textContent:name}))
    };
    if(list.length){
      const main=list.filter(e=>e.rank>=0),more=list.filter(e=>e.rank<0);
      this.body.append(el('h3',{textContent:this.t('Im Raum anzeigen')}),...main.map(row));
      if(more.length){
        const box=el('details',{open:!!this.more,ontoggle:()=>this.more=box.open},el('summary',{textContent:this.t('Weitere (')+more.length+')'}),...more.map(row));this.body.append(box)
      }
    }else this.body.append(el('p',{textContent:r.area?this.t('In diesem Bereich liegen keine passenden Geräte.'):this.t('Noch kein Bereich gewählt.')}));
    if(fixed.size)this.body.append(el('p',{textContent:this.t('Die fest im Modell eingebauten Wohnzimmergeräte bleiben immer sichtbar.')}));
    if(extra.length)this.body.append(el('h3',{textContent:this.t('Zusätzlich zugeordnet')}),...extra.map(id=>{
      const area=!id.includes('.'),name=area?this.t('Bereich ')+this.areaName(id):this.name(id);
      const b=el('button',{className:'small',textContent:this.t('Entfernen'),onclick:()=>this.assign('extra',extra.filter(e=>e!==id))});b.setAttribute('aria-label',name+this.t(' entfernen'));
      return el('div',{className:'item',title:id},el('span',{textContent:name}),b)
    }));
    const results=el('div',{'ariaLive':'polite'}),search=el('input',{type:'search',placeholder:this.t('Name oder Entitäts-ID'),value:this.query,oninput:()=>{this.query=search.value;this.results(results)}});
    search.dataset.focus='search';search.onfocus=()=>search.scrollIntoView({block:'start'});
    this.body.append(el('h3',{textContent:this.t('Gerät aus einem anderen Bereich')}),search,results);search.setAttribute('aria-label',this.t('Gerät suchen'));this.results(results);
    const settings=this.draft.rooms[r.key],keys=['area','extra','hide','skylight','treeLight','ceilingLight'];
    if(settings&&keys.some(key=>key in settings))this.body.append(el('button',{className:'plain',textContent:this.t('Gerätezuordnung zurücksetzen'),onclick:()=>{
      for(const key of keys)delete settings[key];
      if(!Object.keys(settings).length)delete this.draft.rooms[r.key];
      h.applyEdits();this.render()
    }}))
  }
  results(out){
    const h=this.house.h,r=this.room,q=this.query.trim().toLowerCase();out.replaceChildren();if(q.length<2)return;
    const known=new Set([...this.house.entitiesOf(r,true).map(s=>s.entity_id),...(r.extra||[]),r.area,...(r.live?(this.house.plan[0].living||[]).map(([id])=>id):[])]);
    const found=[
      ...Object.values(h.areas||{}).map(a=>({id:a.area_id,name:this.t('Bereich ')+a.name,text:a.name})),
      ...Object.values(h.entities||{}).filter(e=>h.states[e.entity_id]&&this.isDevice(e,h.states[e.entity_id])).map(e=>{
        const area=e.area_id||h.devices?.[e.device_id]?.area_id,name=this.name(e.entity_id);
        return {id:e.entity_id,name,text:name+' '+e.entity_id,note:area?this.areaName(area):this.t('Ohne Bereich'),rank:this.rank(h.states[e.entity_id])}
      })
    ].filter(e=>!known.has(e.id)&&q.split(/\s+/).every(w=>e.text.toLowerCase().includes(w)))
      .sort((a,b)=>((b.rank??0)>=0)-((a.rank??0)>=0)||a.name.localeCompare(b.name,this.t('de-DE')));
    for(const e of found.slice(0,8)){
      const b=el('button',{className:'small',textContent:this.t('Hinzufügen'),onclick:()=>{
        this.query='';if(r.hide.has(e.id)){const hide=[...r.hide].filter(id=>id!==e.id);if(hide.length)this.draft.rooms[r.key].hide=hide;else delete this.draft.rooms[r.key].hide}
        this.assign('extra',[...(r.extra||[]),e.id])
      }});b.setAttribute('aria-label',e.name+this.t(' hinzufügen'));
      out.append(el('div',{className:'item',title:e.id},el('span',{},e.name,e.note?el('small',{textContent:e.note}):null),b))
    }
    if(!found.length)out.append(el('p',{textContent:this.t('Nichts gefunden.')}));
    else if(found.length>8)out.append(el('p',{textContent:(found.length-8)+this.t(' weitere Treffer, bitte genauer suchen.')}))
  }
  // ---- Furniture
  get pieces(){
    const h=this.house,here=i=>!i.gone&&this.containsPoint(this.part.pts,i.x,i.z);
    return [...this.draft.items.filter(i=>i.floor===h.plan[h.floor].key&&CATALOG[i.type]&&(i.type!=='model'||h.fixedOf(i))&&here(i)),...this.untouched().filter(here)]
  }
  // Pieces of the imported model get an entry in the draft only once they differ from the model.
  untouched(){
    const h=this.house,changed=new Set(this.draft.items.map(i=>h.fixedOf(i)).filter(Boolean));
    return (h.fixed||[]).filter(f=>!changed.has(f)).map(f=>{
      if(!this.originals.has(f))this.originals.set(f,h.original(f));
      return this.originals.get(f)
    })
  }
  commit(item=this.selected){
    if(item?.type!=='model')return;
    const h=this.house,piece=h.fixedOf(item),items=this.draft.items,k=items.indexOf(item),same=JSON.stringify(h.original(piece))===JSON.stringify(item);
    if(same&&k>=0){items.splice(k,1);this.originals.set(piece,item)}
    else if(!same&&k<0){
      if(items.length<500)items.push(item);
      else{this.message=this.t(FULL);Object.assign(item,h.original(piece));delete item.gone;h.place(piece);if(this.stand)this.movePiece(this.stand);h.draw()}
    }
  }
  defaultLabel(item){return this.t(item.type==='model'?this.house.fixedOf(item).name:CATALOG[item.type].name)}
  label(item){return item.name||this.defaultLabel(item)}
  groupLabel(item){return item.groupName||this.t('Gruppe ')+item.group}
  surfaceControls(box,item){
    const model=this.house.fixedOf(item);
    const bases=[...new Set(model?model.parts.filter(p=>!p.shade&&!p.mesh.material.transparent).map(p=>originalTint(this.T,p)):
      CATALOG[item.type].make(item.w,item.d,item).filter(p=>p[0]!=='r'&&surfaceLook(p)!=='glass').map(p=>color(p[7])))];
    if(!bases.length)return;
    const field=el('details',{className:'runLight surfaces',open:!!this.surfaceOpen},el('summary',{textContent:this.t('Farbe & Material')}));
    field.ontoggle=()=>{if(field.isConnected)this.surfaceOpen=field.open};
    const swatches=el('div',{className:'testColors',role:'group'});
    swatches.setAttribute('aria-label',this.t('Fläche nach Originalfarbe wählen'));
    const picker=el('input',{type:'color'}),look=el('select',{},...[
      ['original','Original'],['plain',this.t('Matt')],['smooth',this.t('Glänzend')],['wood',this.t('Holz')],['fabric',this.t('Stoff')],['metal',this.t('Metall')]
    ].map(([id,title])=>new Option(title,id)));
    picker.dataset.focus='surface-color';look.dataset.focus='surface-look';
    const reset=el('button',{className:'plain',textContent:this.t('Fläche zurücksetzen'),onclick:()=>change(true)});
    let base=bases.includes(this.surfaceBase)?this.surfaceBase:bases[0];
    const select=value=>{
      base=this.surfaceBase=value;
      const style=item.surfaces?.[base];
      picker.value=style?.[0]||base;look.value=style?.[1]||'original';reset.disabled=!style;
      for(const b of swatches.children)b.setAttribute('aria-pressed',String(b.value===base))
    };
    const change=clear=>{
      if(model&&!this.draft.items.includes(item)&&this.draft.items.length>=500){this.message=this.t(FULL);this.footer();select(base);return}
      const styles={...item.surfaces};
      if(clear||picker.value===base&&look.value==='original')delete styles[base];
      else styles[base]=[picker.value,look.value];
      if(Object.keys(styles).length>32){this.message=this.t('Maximal 32 angepasste Flächen pro Objekt.');this.footer();select(base);return}
      if(Object.keys(styles).length)item.surfaces=styles;else delete item.surfaces;
      this.surfaceOpen=true;this.message='';this.refresh()
    };
    for(const [index,value] of bases.entries()){
      const title=this.t('Fläche ')+(index+1)+' · '+value;
      const b=el('button',{type:'button',value,title,onclick:()=>select(value)});
      b.style.setProperty('--swatch',item.surfaces?.[value]?.[0]||value);b.setAttribute('aria-label',title);swatches.append(b)
    }
    picker.onchange=look.onchange=()=>change(false);
    select(base);
    field.append(el('small',{textContent:this.t('Teile mit derselben Originalfarbe ändern sich gemeinsam.')}),swatches,
      el('div',{className:'pair'},el('label',{className:'field'},this.t('Farbe'),picker),el('label',{className:'field'},'Material',look)),reset);
    box.append(field)
  }
  nameInput(key,fallback,maxLength,read,change){
    const input=el('input',{type:'text',maxLength,value:read(),placeholder:fallback});
    input.dataset.focus=key;
    const clean=()=>input.value.replace(/[\p{C}\p{Z}]+/gu,' ').trim();
    const updateSave=()=>{
      this.foot.querySelector('.save').disabled=this.busy||(!this.dirty&&clean()===read())
    };
    input.oninput=updateSave;
    input.onkeydown=e=>{
      if(e.isComposing)return;
      if(e.key==='Escape'){e.stopPropagation();input.value=read();updateSave();input.blur()}
      if(e.key==='Enter'){e.preventDefault();input.blur()}
    };
    input.onchange=()=>{
      const name=clean();input.value=name;
      if(name===read())return;
      change(name);
      input.value=read();updateSave()
    };
    return input
  }
  nameField(item){
    const key=item.group?'groupName':'name',fallback=item.group?this.t('Gruppe ')+item.group:this.defaultLabel(item);
    const input=this.nameInput(key,fallback,60,()=>item[key]||'',name=>{
      if(item.type==='model'&&!this.draft.items.includes(item)&&this.draft.items.length>=500){
        input.value=item[key]||'';this.message=this.t(FULL);this.footer();return
      }
      const targets=item.group?this.draft.items.filter(i=>i.group===item.group&&i.floor===item.floor):[item];
      for(const i of targets){if(name)i[key]=name;else delete i[key]}
      // Preserve the button receiving the click when the field loses focus.
      this.commit();this.checkpoint();
      const title=this.body.querySelector('.selected strong');
      title.textContent=item.group?this.groupLabel(item)+' · '+this.members(item).length+this.t(' Objekte'):this.label(item);
      for(const row of this.body.querySelectorAll('button.item[aria-pressed=true]')){
        if(item.group)row.querySelector('.group-name').textContent=this.groupLabel(item);
        else{
          row.firstChild.firstChild.textContent=this.label(item);
          row.querySelector('.kind').hidden=!name
        }
      }
      this.filterFurniture?.()
    });
    return el('label',{className:'field'},item.group?this.t('Gruppenname'):this.t('Eigener Name'),input)
  }
  lights(){
    const h=this.house,fixed=new Set((h.plan[0].living||[]).map(([id])=>id));
    return h.entitiesOf(this.room).filter(s=>s.entity_id.startsWith('light.')&&!fixed.has(s.entity_id)).map(s=>s.entity_id)
  }
  // Everything in this room that can follow a device. The model shows a symbol for each.
  linkTargets(){
    const h=this.house,r=this.room,out=[],seen=new Set(),at=(x,y,z)=>new this.T.Vector3(x,y,z);
    if(h.treeModel?.room===this.index)out.push({key:'treeLight',kind:'tree',title:this.t('Tannenbaum'),pos:h.treeModel.pos.clone()});
    for(const f of h.fixtures||[])if(f.room===this.index)out.push({key:'ceilingLight',kind:'light',title:this.t('Hängelampe im Modell'),pos:f.marker.position.clone()});
    for(const piece of h.furniture?.children||[]){
      const {item,bulb}=piece.userData,type=item&&CATALOG[item.type];
      if(!type||seen.has(item)||!this.containsPoint(this.part.pts,piece.position.x,piece.position.z))continue;
      const {x,y,z}=piece.position,title=this.label(item),add=(key,kind,height,note,items=[item])=>out.push({key,kind,item,items,title:title+(note?' · '+note:''),pos:at(x,y+height,z)});
      if(type.lamp){
        // Connected strips form one lamp.
        const run=item.type==='strip'?this.stripRun(item):[item];run.forEach(i=>seen.add(i));
        add('entity','light',item.height??bulb?.position.y??type.lamp,'',run)
      }
      if(type.opening&&item.type!=='blind')add('contact','open',95,item.type==='door'?this.t('Türkontakt'):this.t('Fensterkontakt'));
      if(type.opening&&item.type!=='door')add('cover','blind',95,this.t('Rollladen'));
      if(APPLIANCES.has(item.type))add('status','appliance',new this.T.Box3().setFromObject(piece).max.y-y,'')
    }
    return out
  }
  linkOf({key,items}){
    if(!items)return this.room[key];
    return items.every(i=>i[key]===items[0][key])?items[0][key]:undefined
  }
  link(target){
    this.linking=target;this.message='';this.render();
    this.house.$('aside').scrollTop=0;
    this.root.querySelector('[data-focus="linkBack"]')?.focus({preventScroll:true})
  }
  setLink(id){
    const {key,items}=this.linking;
    if(!items){this.assign(key,id||undefined);return}
    for(const item of items){
      if(id)item[key]=id;else delete item[key];
      if(key==='status')delete item.remaining
    }
    this.refresh()
  }
  linkPanel(){
    const target=this.linking,{key,kind,item,title}=target,id=this.linkOf(target),box=this.body;
    const back=el('button',{className:'small',textContent:this.t('Zurück'),onclick:()=>{this.linking=null;this.render()}});
    back.dataset.focus='linkBack';
    box.append(el('div',{className:'item'},el('strong',{textContent:title}),back));
    if(id){
      const unlink=el('button',{className:'small',textContent:this.t('Lösen'),onclick:()=>this.setLink()});
      unlink.setAttribute('aria-label',title+this.t(' lösen'));
      box.append(el('h3',{textContent:this.t('Verknüpft mit')}),el('div',{className:'item'},el('span',{},this.name(id),el('small',{textContent:id})),unlink));
      if(kind==='light')this.sharedHint(box,id,item||this.room);
      if(key==='status')this.entityField(box,item,'remaining',this.t('Restlaufzeit oder Endzeit (optional)'));
      return
    }
    this.entityField(box,item||{},key,this.t('Gerät wählen oder im ganzen Haus suchen'),id=>this.setLink(id))
  }
  // Each light gets one bubble. Say so when several lamps share it, or the missing one looks like a fault.
  sharedHint(box,id,self){
    if(!id)return;
    const h=this.house,names=new Set();
    for(const r of h.plan.flatMap(f=>f.rooms)){
      if(r!==self&&r.ceilingLight===id)names.add(this.t('Hängelampe im Modell')+' · '+r.label);
      if(r.live&&(h.plan[0].living||[]).some(([e])=>e===id))names.add(r.label)
    }
    for(const i of this.draft.items){
      if(i===self||i.gone||i.entity!==id||i.type==='strip'&&self.type==='strip')continue;
      names.add(i.name||this.t(CATALOG[i.type].name))
    }
    if(names.size)box.append(el('p',{className:'shared',textContent:this.t('Dieses Licht ist auch verknüpft mit: ')+[...names].join(', ')+this.t('. Die Geräteblase erscheint nur an einer dieser Lampen.')}))
  }
  // Search across areas, including sensors that aren't normally in the room card.
  entityField(box,item,key,title,applyToRun){
    const ha=this.house.h,current=item[key],timer=key==='remaining',ofRoom=key==='treeLight'||key==='ceilingLight',listed=ofRoom||!!this.linking&&key===this.linking.key;
    const set=id=>{
      if(applyToRun){applyToRun(id);return}
      if(ofRoom){this.assign(key,id||undefined);return}
      if(id)item[key]=id;else delete item[key];
      if(key==='status')delete item.remaining;
      this.refresh()
    };
    if(current&&!applyToRun){
      const unlink=el('button',{className:'small',textContent:this.t('Lösen'),onclick:()=>set('')});
      unlink.setAttribute('aria-label',title+this.t(' lösen'));
      box.append(el('h3',{textContent:title}),el('div',{className:'item'},el('span',{},this.name(current),el('small',{textContent:current})),unlink));
      return
    }
    const input=el('input',{type:'search',placeholder:this.t('Name oder Entitäts-ID')}),results=el('div',{className:listed?'choices':''});
    input.dataset.focus=applyToRun?'runLight':key;
    box.append(el('label',{className:'field'},title,input),results);
    const device=ha.entities?.[item.status]?.device_id;
    const search=()=>{
      const words=input.value.trim().toLowerCase().split(/\s+/),matches=[];
      for(const id of Object.keys(ha.states)){
        if(applyToRun&&id===current)continue;
        if(key==='entity'){
          if(!id.startsWith('light.')&&!(item.type==='mosaic'&&id.startsWith('switch.')))continue
        }else if(ofRoom){
          if(!/^(light|switch)\./.test(id)||ha.entities?.[id]&&!this.isDevice(ha.entities[id],ha.states[id]))continue
        }else if(key==='contact'){
          if(!id.startsWith('binary_sensor.')||!['door','garage_door','window','opening',undefined,null].includes(ha.states[id].attributes.device_class))continue
        }else if(key==='cover'){
          if(!id.startsWith('cover.')||!['shutter','blind','shade','curtain',undefined,null].includes(ha.states[id].attributes.device_class))continue
        }else if(timer){
          if(!id.startsWith('sensor.')||id===item.status)continue
        }else if(!/^(sensor|binary_sensor|switch|vacuum|fan|water_heater|select)\./.test(id))continue;
        const entry=ha.entities?.[id],area=entry?.area_id||ha.devices?.[entry?.device_id]?.area_id;
        const name=this.name(id),text=(name+' '+id).toLowerCase();
        if(!words.every(w=>text.includes(w)))continue;
        if(listed&&!words[0]&&entry&&!this.isDevice(entry,ha.states[id]))continue;
        const score=device&&entry?.device_id===device?2:area&&area===this.room.area?1:0;
        if(score||words[0])matches.push({id,name,score,area})
      }
      results.replaceChildren();
      // The room's own devices are listed at once, a search covers the whole house.
      for(const {id,name,area} of matches.sort((a,b)=>b.score-a.score||a.name.localeCompare(b.name,this.t('de-DE'))).slice(0,listed?50:6)){
        results.append(el('button',{className:'item',onclick:()=>set(id)},el('span',{},name,el('small',{textContent:(listed&&area?this.areaName(area)+' · ':'')+id}))))
      }
      if(!matches.length&&(words[0]||listed))results.append(el('small',{textContent:words[0]?this.t('Keine Treffer'):this.t('Im Bereich dieses Raums liegt kein passendes Gerät. Gib einen Namen ein, um im ganzen Haus zu suchen.')}))
    };
    input.onfocus=input.oninput=search;
    if(listed)search()
  }
  template(item){
    const {type,w,d,turn}=item,copy={type,w,d,turn};
    for(const key of ['height','pattern','right','parts','name','surfaces'])if(key in item)copy[key]=structuredClone(item[key]);
    if(type!=='model')return copy;
    // Snapshot the original boxes, never the unique edit handle or a live light.
    const f=this.house.fixedOf(item),round=n=>Math.round(n*10)/10;
    const lounge=f.parts.some(p=>p.mesh.geometry.userData.upholstery);
    copy.type='replica';
    copy.parts=f.parts.filter(p=>!(p.shade&&p.rug)).map(part=>{
      const {mesh,box:{min,max}}=part;
      const tint=parseInt(originalTint(this.T,part).slice(1),16);
      const shape=mesh.geometry.userData.upholstery||mesh.geometry.userData.linen||({CylinderGeometry:'c',SphereGeometry:'s'})[mesh.geometry.type]||'b';
      const snapshot=[shape,round(((min.x+max.x)/2-f.x)*1000/f.w),round(min.y),round(((min.z+max.z)/2-f.z)*1000/f.d),
        round((max.x-min.x)*1000/f.w),Math.max(.1,round(max.y-min.y)),round((max.z-min.z)*1000/f.d),tint];
      // Retain local tilt and rotation within the saved, axis-aligned footprint.
      if(lounge&&mesh.geometry.type==='BoxGeometry'){
        const source=part.matrix.clone();
        if(!mesh.geometry.userData.upholstery)source.scale(mesh.geometry.boundingBox.getSize(new this.T.Vector3()));
        const m=source.elements;
        if([1,2,4,6,8,9].some(k=>Math.abs(m[k])>.0001)){
          const basis=[0,1,2].flatMap(k=>{
            const row=[m[k],m[k+4],m[k+8]],size=row.reduce((a,b)=>a+Math.abs(b),0);
            return row.map(value=>value/size)
          });
          snapshot.push(basis)
        }
      }
      return snapshot
    });
    return copy
  }
  copy(){
    this.clipboard={user:this.house.h?.user?.id,item:this.template(this.selected)};
    this.message='';this.render();this.house.$('aside').scrollTop=0
  }
  tooManyParts(copies){
    let count=this.draft.items.reduce((n,i)=>n+(i.parts?.length||0),0);
    return copies.some(i=>i.parts&&(!i.parts.length||i.parts.length>200||(count+=i.parts.length)>3000))
  }
  paste(source){
    if(source?.group)return this.duplicateGroup(source);
    const h=this.house,fail=message=>{this.message=message;this.footer()};
    if(this.draft.items.length>=500)return fail(this.t(FULL));
    const item=source?this.template(source):structuredClone(this.clipboard.item);
    if(this.tooManyParts([item]))
      return fail(this.t('Zu viele Einzelteile für eine Modellkopie.'));
    item.floor=h.plan[h.floor].key;
    item.x=source?.x??this.room.x;item.z=source?.z??this.room.y;
    const mounted=CATALOG[item.type].wall&&this.againstWall(item,true);
    if(!mounted&&!this.settle(item,true,true))return fail(this.t('Kein freier Platz für die Kopie. Verschiebe zuerst ein Möbelstück.'));
    this.message='';this.draft.items.push(item);this.selected=item;this.refresh();h.$('aside').scrollTop=0
  }
  positionControls(item){
    // Use fixed plan coordinates even when the camera rotates.
    const origin=this.originOfRoom(),round=n=>Math.round(n*10)/10;
    const field=(axis,label)=>{
      const input=el('input',{type:'number',step:1,value:round(item[axis]-origin[axis]),onchange:()=>{
        const value=input.valueAsNumber;
        if(!Number.isFinite(value)){input.value=round(item[axis]-origin[axis]);return}
        const next={...item,[axis]:round(origin[axis]+value)};
        this.message='';
        if(this.placementCheck(item)(next.x,next.z))this.moveTo(item,next.x,next.z);
        else this.message=this.t('Diese Position liegt außerhalb des Raums.');
        this.footer()
      },onkeydown:e=>{if(e.key==='Enter'){e.preventDefault();input.blur()}}});
      input.dataset.focus='position-'+axis;
      return el('label',{className:'field'},label,input)
    };
    const arrows=el('div',{className:'pair'});
    for(const [icon,label,x,z] of [['←','links',-1,0],['↑','oben',0,-1],['↓','unten',0,1],['→','rechts',1,0]]){
      const button=el('button',{type:'button',className:'small',textContent:icon,onclick:()=>this.nudge(item,x,z,1)});
      button.setAttribute('aria-label',this.t('1 cm nach ')+this.t(label));arrows.append(button)
    }
    const box=el('details',{className:'runLight position',open:!!this.positionOpen},
      el('summary',{textContent:'Position (cm)'}),
      el('p',{textContent:this.t('Objektmitte im Grundriss')}),
      el('div',{className:'pair'},field('x',this.t('Von links')),field('z',this.t('Von oben'))),
      el('p',{textContent:this.t('Schrittweite 1 cm')}),arrows,
      el('label',{className:'item'},el('span',{textContent:this.t('Beim Ziehen einrasten')}),
        el('input',{type:'checkbox',checked:this.snapping!==false,onchange:e=>this.snapping=e.target.checked})));
    box.ontoggle=()=>{
      if(!box.isConnected)return;
      if(box.open&&!this.positionOpen)box.scrollIntoView({block:'nearest'});
      this.positionOpen=box.open
    };
    return box
  }
  originOfRoom(){
    const pts=this.part.pts;
    return {x:Math.min(...pts.map(p=>p[0])),z:Math.min(...pts.map(p=>p[1]))}
  }
  syncPosition(){
    const box=this.root?.querySelector('.position');
    if(!box||!this.selected)return;
    const origin=this.originOfRoom();
    for(const axis of ['x','z'])box.querySelector('[data-focus=position-'+axis+']').value=Math.round((this.selected[axis]-origin[axis])*10)/10
  }
  nudge(item,x,z,n){
    // Follow the screen, using the nearest quarter turn of the camera.
    const k=Math.round(this.house.angle/(Math.PI/2))*Math.PI/2,c=Math.round(Math.cos(k)),s=Math.round(Math.sin(k));
    const u=item.x+(x*c+z*s)*n,v=item.z+(z*c-x*s)*n;
    this.message='';
    if(n===1&&!this.placementCheck(item)(u,v))this.message=this.t('In dieser Richtung ist kein ganzer Zentimeter mehr frei.');
    else this.moveTo(item,u,v);
    this.footer()
  }
  members(item){
    if(!item?.group)return item?[item]:[];
    return this.draft.items.filter(i=>i.group===item.group&&i.floor===item.floor&&
      (i.type!=='model'||this.house.fixedOf(i))&&this.containsPoint(this.part.pts,i.x,i.z))
  }
  pick(item){
    if(item.group||item.locked)return;
    if(this.picking.has(item))this.picking.delete(item);else this.picking.add(item);
    this.message='';this.mark();this.render()
  }
  nextGroup(){
    const used=new Set(this.draft.items.map(i=>i.group));
    let id=1;while(used.has(id))id++;
    return id
  }
  lockButton(item){
    const textContent=item.group?(item.locked?this.t('Gruppe entsperren'):this.t('Gruppe sperren')):(item.locked?this.t('Entsperren'):this.t('Sperren'));
    const button=el('button',{className:'plain',textContent,onclick:()=>this.toggleLock(item)});
    button.dataset.focus='lock';return button
  }
  toggleLock(item){
    if(this.grab||this.busy)return;
    const items=this.draft.items,lock=!item.locked;
    if(lock&&items.length>=500&&!items.includes(item)){this.message=this.t(FULL);this.footer();return}
    // Include group members even if the source model has changed since the last save.
    const targets=item.group?items.filter(i=>i.floor===item.floor&&i.group===item.group):[item];
    for(const i of targets){
      if(lock)i.locked=true;else delete i.locked;
      if(i.type!=='model'||this.house.fixedOf(i))this.commit(i)
    }
    this.message='';this.mark();this.render()
  }
  copyControls(item){
    const duplicate=el('button',{className:item.group?'plain':'small',textContent:item.group?this.t('Gruppe duplizieren'):this.t('Duplizieren'),onclick:()=>this.paste(item)});
    duplicate.dataset.focus='duplicate';
    if(item.group)return duplicate;
    const copy=el('button',{className:'small',textContent:this.t('Kopieren'),onclick:()=>this.copy()});
    copy.dataset.focus='copy';
    return el('div',{className:'pair copy-actions'},duplicate,copy)
  }
  rotateGroup(item,by){
    if(item.locked)return;
    const members=this.members(item);
    const mean=key=>members.reduce((sum,i)=>sum+i[key],0)/members.length;
    const x=mean('x'),z=mean('z'),c=Math.cos(by*RAD),s=Math.sin(by*RAD),round=n=>Math.round(n*10)/10;
    const next=members.map(i=>({...i,turn:(i.turn+by+360)%360,
      x:round(x+(i.x-x)*c-(i.z-z)*s),z:round(z+(i.x-x)*s+(i.z-z)*c)}));
    if(!next.every(i=>this.fits(i,i.x,i.z))){
      this.message=this.t('Die gedrehte Gruppe passt hier nicht in den Raum. Verschiebe sie zuerst.');this.footer();return
    }
    members.forEach((i,k)=>Object.assign(i,next[k]));
    this.message='';this.refresh()
  }
  duplicateGroup(item){
    const members=this.members(item),fail=message=>{this.message=message;this.footer()};
    if(this.draft.items.length+members.length>500)return fail(this.t(FULL));
    const group=this.nextGroup(),copies=members.map(i=>({...this.template(i),floor:i.floor,group,x:i.x,z:i.z}));
    if(this.tooManyParts(copies))return fail(this.t('Zu viele Einzelteile für die Modellkopien.'));
    // Find one translation for the entire arrangement. Internal overlaps (a rug
    // under a table, for example) are intentional and must survive the copy.
    const pieces=this.pieces,others=pieces.flatMap(i=>this.space(i)),round=n=>Math.round(n*10)/10;
    const free=(i,dx,dz)=>{
      const x=round(i.x+dx),z=round(i.z+dz);
      return this.fits(i,x,z)&&this.clear(i,x,z,others)&&
        !pieces.some(p=>p.type===i.type&&Math.hypot(p.x-x,p.z-z)<5)
    };
    for(let r=10;r<=1000;r+=5)for(let k=0;k<24;k++){
      const dx=round(r*Math.cos(k*Math.PI/12)),dz=round(r*Math.sin(k*Math.PI/12));
      if(!copies.every(i=>free(i,dx,dz)))continue;
      for(const i of copies){i.x=round(i.x+dx);i.z=round(i.z+dz)}
      this.draft.items.push(...copies);this.selected=copies[members.indexOf(item)];
      this.message='';this.refresh();this.house.$('aside').scrollTop=0;return
    }
    fail(this.t('Kein freier Platz für die ganze Gruppe. Verschiebe zuerst ein Möbelstück.'))
  }
  groupSelection(){
    const items=[...this.picking];
    if(items.length<2||items.some(i=>i.locked))return;
    if(this.draft.items.length+items.filter(i=>!this.draft.items.includes(i)).length>500){
      this.message=this.t(FULL);this.footer();return
    }
    const id=this.nextGroup();
    for(const i of items){i.group=id;this.commit(i)}
    this.picking=null;this.choose(items[0])
  }
  ungroup(){
    if(this.selected.locked)return;
    const {floor,group}=this.selected;
    for(const i of [...this.draft.items])if(i.floor===floor&&i.group===group){
      delete i.group;delete i.groupName;
      if(i.type!=='model'||this.house.fixedOf(i))this.commit(i)
    }
    this.choose(this.selected)
  }
  turnControls(item){
    const turn=(by,text,label)=>{
      const b=el('button',{className:'small',textContent:text,onclick:()=>{
        if(item.group)return this.rotateGroup(item,by);
        const next={...item,turn:(item.turn+by+360)%360};
        this.message='';
        if(item.type!=='strip'){item.turn=next.turn;this.settle(item)}
        else if(!this.settle(next))this.message=this.t('In dieser Richtung ist der Streifen zu lang.');
        else Object.assign(item,next);
        this.refresh()
      }});
      b.setAttribute('aria-label',label);b.dataset.focus='turn'+by;return b
    };
    const row=el('div',{className:'pair'},turn(-15,'↺ 15°',this.t('15 Grad nach links drehen')),turn(15,'↻ 15°',this.t('15 Grad nach rechts drehen')),turn(90,'↻ 90°',this.t('90 Grad drehen')));row.style.marginTop='10px';
    return row
  }
  furnitureSearch(sections){
    const normalize=value=>value.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'')
      .replace(/ß/g,'ss').replace(/[-_.\s]+/g,' ').trim();
    const search=el('input',{type:'search',placeholder:this.picking?this.t('Im Raum suchen'):this.t('Raum und Katalog durchsuchen'),value:this.furnitureQuery});
    search.dataset.focus='furniture-search';search.setAttribute('aria-label',this.t('Einrichtung durchsuchen'));
    const scope=el('select',{},...[
      ['all',this.t('Alles')],['room',this.t('Im Raum')],['catalog',this.t('Katalog')],['linked',this.t('Verknüpft')],['group',this.t('Gruppiert')],['locked',this.t('Gesperrt')]
    ].map(([key,title])=>new Option(title,key)));
    scope.value=this.furnitureScope;scope.dataset.focus='furniture-scope';
    scope.setAttribute('aria-label',this.t('Einrichtung filtern'));scope.hidden=!!this.picking;
    const status=el('small',{role:'status'}),reset=el('button',{className:'small',textContent:this.t('Zurücksetzen')});
    const filter=this.filterFurniture=()=>{
      const mode=this.picking?'room':scope.value,query=normalize(search.value),words=query.split(' ');
      const active=!!query||(!this.picking&&mode!=='all');
      let count=0;
      for(const {heading,container,entries,kind} of sections){
        let matches=0;
        for(const {node,item,description} of entries){
          const links=item?[item.entity,item.status,item.remaining,item.contact,item.cover].filter(Boolean):[];
          const eligible=mode==='all'||mode===kind||mode==='linked'&&links.length||
            mode==='locked'&&item?.locked||mode==='group'&&item?.group;
          const text=item?[this.label(item),this.defaultLabel(item),item.group?this.groupLabel(item):'',
            ...links,...links.map(id=>this.name(id))].join(' '):description;
          const key=normalize(text);
          node.hidden=!eligible||!words.every(word=>key.includes(word));
          if(!node.hidden)matches++
        }
        heading.hidden=!matches;
        if(container)container.hidden=!matches;
        if(heading.tagName==='DETAILS'){
          heading.querySelector('summary').textContent=this.t('Aus dem Modell (')+matches+')';
          heading.open=!!matches&&(active||!!this.given||this.selected?.type==='model')
        }
        count+=matches
      }
      status.textContent=count?count+this.t(' Treffer'):this.t('Keine Treffer');
      status.parentElement.hidden=!active&&count>0;
      reset.hidden=!active
    };
    search.oninput=()=>{this.furnitureQuery=search.value;filter()};
    search.onkeydown=e=>{
      if(e.key==='Escape'){e.preventDefault();e.stopPropagation();search.value='';search.oninput()}
    };
    scope.onchange=()=>{this.furnitureScope=scope.value;filter()};
    reset.onclick=()=>{this.furnitureQuery=search.value='';this.furnitureScope=scope.value='all';filter();search.focus()};
    this.body.append(el('div',{className:'finder'},search,scope),el('div',{className:'found'},status,reset));
  }
  furniture(){
    const h=this.house,item=this.selected,all=this.pieces,pieces=all.filter(i=>i.type!=='model'),given=all.filter(i=>i.type==='model').sort((a,b)=>b.w*b.d-a.w*a.d);
    if(!this.picking&&item&&this.overlap?.includes(item)){
      const stack=this.overlap.filter(i=>all.includes(i));
      if(stack.length>1){
        const select=el('select',{onchange:()=>this.choose(stack[select.selectedIndex],stack)});
        stack.forEach((piece,i)=>select.add(new Option((i+1)+' · '+this.label(piece)+' ('+piece.w+' × '+piece.d+' cm)',i,false,piece===item)));
        this.body.append(el('label',{className:'overlap'},this.t('Objekte an dieser Stelle'),select))
      }
    }
    if(this.picking){
      const count=this.picking.size;
      this.body.append(el('strong',{textContent:count+this.t(' ausgewählt')}),
        el('p',{textContent:this.t('Im Modell oder in der Liste antippen. Gesperrte Objekte zuerst entsperren und Gruppen auflösen.')}),
        el('div',{className:'pair'},
          el('button',{className:'plain',textContent:this.t('Zurück'),onclick:()=>{this.picking=null;this.choose(null)}}),
          el('button',{className:'plain',textContent:this.t('Gruppieren'),disabled:count<2,onclick:()=>this.groupSelection()})))
    }else if(!this.preview&&!item?.group&&!item?.locked&&all.filter(i=>!i.group&&!i.locked).length>1){
      this.body.append(el('button',{className:'plain',textContent:this.t('Mehrere auswählen'),onclick:()=>{
        this.picking=new Set(item?[item]:[]);this.choose(null)
      }}))
    }
    if(this.clipboard&&!this.preview&&!this.picking){
      const paste=el('button',{className:'plain',textContent:this.label(this.clipboard.item)+this.t(' einfügen'),onclick:()=>this.paste()});
      paste.dataset.focus='paste';this.body.append(paste)
    }
    if(item?.locked){
      this.body.append(el('div',{className:'selected'},
        el('strong',{textContent:(item.group?this.groupLabel(item):this.label(item))+this.t(' · Gesperrt')}),
        this.lockButton(item),this.copyControls(item)))
    }else if(item?.group){
      const members=this.members(item);
      this.body.append(el('div',{className:'selected'},
        el('strong',{textContent:this.groupLabel(item)+' · '+members.length+this.t(' Objekte')}),this.nameField(item),
        el('p',{textContent:this.t('Position bezogen auf „')+this.label(item)+this.t('“. Zum Verschieben ein Gruppenmitglied ziehen.')}),
        this.lockButton(item),this.positionControls(item),this.turnControls(item),this.copyControls(item),
        el('button',{className:'plain',textContent:this.t('Gruppe auflösen'),onclick:()=>this.ungroup()})))
    }else if(item){
      const type=CATALOG[item.type],box=el('div',{className:'selected'},el('strong',{textContent:this.label(item)}));
      if(!this.preview)box.append(this.nameField(item),this.lockButton(item),this.copyControls(item),this.positionControls(item));
      if(!this.preview)this.surfaceControls(box,item);
      const base=item.type==='model'?h.original(h.fixedOf(item)):item;
      const size=(key,label)=>{
        const low=smallest(base,key==='d'?1:0),input=el('input',{type:'number',min:low,max:600,step:5,value:item[key],onchange:()=>{
          const v=Math.round(+input.value);if(!Number.isFinite(v)||!input.value){input.value=item[key];return}
          item[key]=Math.min(600,Math.max(low,v));this.settle(item);this.refresh()
        }});input.dataset.focus=key;return el('label',{className:'field'},label,input)
      };
      if(item.type==='mosaic'){
        this.previewControls(box,item);
        const dimension=(key,label,min,max)=>{
          const input=el('input',{type:'number',min,max,value:item[key],onchange:()=>{
            if(!input.value){input.value=item[key];return}
            item[key]=Math.max(min,Math.min(max,Math.round(+input.value)));
            this.settle(item);this.refresh()
          }});
          input.dataset.focus=key;return el('label',{className:'field'},label,input)
        };
        const {mask,square,tiles,radius,height}=mosaicLayout(item),tall=mask.length===10;
        box.append(el('div',{className:'pair'},dimension('w',this.t('Breite (cm)'),30,tall?90:180),dimension('height',this.t('Mitte (cm)'),60,220)));
        const shape=el('select',{},new Option(this.t('Waben'),'13'),new Option(this.t('Quadrate'),'15'),new Option(this.t('S-Form · 10 Waben'),'10'));
        shape.value=String(mask.length);shape.dataset.focus='shape';
        shape.onchange=()=>{
          item.pattern='1'.repeat(Number(shape.value));
          if(shape.value==='10')item.w=40;
          this.settle(item);this.refresh()
        };
        const map=el('div',{className:'tileMap'+(square?'':' hex')});
        Object.assign(map.style,{aspectRatio:String(item.w/height),maxWidth:tall?'150px':'100%',marginInline:'auto'});
        tiles.forEach(([x,y],i)=>{
          const on=mask[i]==='1',button=el('button',{type:'button',onclick:()=>{
            const next=mask.slice(0,i)+(on?'0':'1')+mask.slice(i+1);
            if(!next.includes('1'))return;
            item.pattern=next;this.refresh()
          }});
          button.dataset.focus='tile'+i;
          button.setAttribute('aria-label',this.t('Lichtfeld ')+(i+1));button.setAttribute('aria-pressed',String(on));
          button.disabled=on&&mask.indexOf('1')===mask.lastIndexOf('1');
          Object.assign(button.style,{width:192*radius/item.w+'%',left:50+100*x/item.w+'%',top:50-100*y/height+'%'});
          map.append(button)
        });
        box.append(el('label',{className:'field'},this.t('Form'),shape),el('h3',{textContent:mask.split('1').length-1+this.t(' von ')+mask.length+this.t(' Feldern · ')+Math.round(height)+this.t(' cm hoch')}),
          el('p',{textContent:this.t('Felder antippen, um das Muster zu ändern. Beim Formwechsel werden alle Felder eingeblendet.')}),map);
        this.entityField(box,item,'entity',this.t('Leuchtet mit'));
        box.append(el('button',{className:'plain',textContent:this.t('An der nächsten Wand ausrichten'),onclick:()=>this.alignWall(item)}));
        h.beds(this.index).forEach((bed,n)=>box.append(el('button',{className:'plain',textContent:this.t('Über dem Kopfende')+(n?' '+(n+1):''),onclick:()=>this.alignWall(item,bed)})))
      }else if(item.type==='strip'){
        this.previewControls(box,item);
        const dimension=(key,label,min,max)=>{
          const input=el('input',{type:'number',min,max,step:1,value:item[key],onchange:()=>{
            if(!input.value){input.value=item[key];return}
            const value=Math.max(min,Math.min(max,Math.round(+input.value)));
            this.message='';
            if(key==='height')item.height=value;
            else{
              // Keep the start anchored when extending a run around a corner.
              const next=this.stripAt(item,item.turn,(value-item.w)/2,value);
              if(this.fits(next,next.x,next.z))Object.assign(item,next);
              else this.message=this.t('Zu wenig Platz am Ende. Verschiebe oder drehe den Streifen.')
            }
            this.refresh()
          }});
          input.dataset.focus=key;return el('label',{className:'field'},label,input)
        };
        box.append(el('div',{className:'pair'},dimension('w',this.t('Länge (cm)'),10,600),dimension('height',this.t('Höhe (cm)'),3,300)));
        const run=this.stripRun(item);
        this.stripHeightControls(box,item,run);
        this.entityField(box,item,'entity',run.length>1?this.t('Leuchte dieses Abschnitts'):this.t('Leuchtet mit'));
        this.stripLightControls(box,item,run);
        box.append(el('button',{className:'plain',textContent:this.t('An der nächsten Wand ausrichten'),onclick:()=>this.alignWall(item)}));
        if(!this.preview)box.append(
          el('h3',{textContent:this.t('Am markierten Ende weiterführen')}),
          el('div',{className:'pair'},...[-90,90].map(by=>el('button',{className:'small',textContent:by<0?this.t('↰ Links'):this.t('↱ Rechts'),onclick:()=>this.extendStrip(item,by)}))),
          el('button',{className:'plain',textContent:this.t('Anderes Ende wählen'),onclick:()=>{item.turn=(item.turn+180)%360;this.refresh()}}))
      }else box.append(el('div',{className:'pair'},size('w',this.t('Breite (cm)')),size('d',this.t('Tiefe (cm)'))));
      if(type.opening){
        if(item.type!=='blind'){
          this.entityField(box,item,'contact',item.type==='door'?this.t('Türkontakt'):this.t('Fensterkontakt'));
          const hinge=el('input',{type:'checkbox',checked:!!item.right,onchange:()=>{
            if(hinge.checked)item.right=true;else delete item.right;this.refresh()
          }});
          box.append(el('label',{className:'item'},hinge,this.t('Anschlag rechts')))
        }
        if(item.type!=='door')this.entityField(box,item,'cover',this.t('Rollladen'));
        box.append(el('button',{className:'plain',textContent:this.t('An der nächsten Wand ausrichten'),onclick:()=>this.alignWall(item)}))
      }
      if(APPLIANCES.has(item.type)){
        this.entityField(box,item,'status',this.t('Betriebszustand'));
        if(item.status)this.entityField(box,item,'remaining',this.t('Restlaufzeit oder Endzeit (optional)'))
      }
      if(type.lamp&&item.type!=='strip'&&item.type!=='mosaic'){
        const ids=this.lights();if(item.entity&&!ids.includes(item.entity))ids.push(item.entity);
        const select=el('select',{onchange:()=>{if(select.value)item.entity=select.value;else delete item.entity;this.refresh()}},new Option(this.t('Ohne Verknüpfung'),''),...ids.map(id=>new Option(this.name(id),id)));
        select.value=item.entity||'';select.dataset.focus='entity';box.append(el('label',{className:'field'},this.t('Leuchtet mit'),select))
      }
      if(type.lamp)this.sharedHint(box,item.entity,item);
      const remove=el('button',{className:'plain',textContent:this.t('Entfernen'),onclick:()=>this.remove(item)});
      box.append(this.turnControls(item),remove);
      if(item.type==='model'&&this.draft.items.includes(item))box.append(el('button',{className:'plain',textContent:this.t('Wie im Modell'),onclick:()=>{delete item.surfaces;Object.assign(item,h.original(h.fixedOf(item)));this.refresh()}}));
      this.body.append(box)
    }
    if(this.preview)return;
    if(!this.picking&&!item?.locked)this.body.append(el('p',{textContent:all.length?this.t('Zum Verschieben ziehen. Bei überlappenden Objekten antippen und oben auswählen. Mit zwei Fingern zoomen.'):this.t('Ein Möbelstück antippen, um es in den Raum zu stellen.')}));
    const sections=[];this.furnitureSearch(sections);
    const row=(i,k)=>{
      const b=el('button',{className:'item',onclick:()=>this.picking?this.pick(i):this.choose(i===this.selected?null:i)},el('span',{},this.label(i),el('small',{textContent:(i.type==='strip'?i.w+this.t(' cm · Höhe ')+i.height+' cm':i.w+' × '+i.d+' cm')+[i.entity,i.status,i.contact,i.cover].filter(Boolean).map(id=>' · '+this.name(id)).join('')+(i.type==='model'&&this.draft.items.includes(i)?this.t(' · geändert'):'')})));
      b.firstChild.append(el('small',{className:'kind',hidden:!i.name,textContent:this.defaultLabel(i)}));
      if(i.group)b.firstChild.append(el('small',{className:'group-name',textContent:this.groupLabel(i)}));
      if(i.locked)b.firstChild.append(el('small',{textContent:this.t('Gesperrt')}));
      b.disabled=!!(this.picking&&(i.group||i.locked));
      b.setAttribute('aria-pressed',this.picking?this.picking.has(i):i===item||!!i.group&&i.group===item?.group);b.dataset.focus=i.type+k;return b
    };
    const list=(items,heading,kind,build)=>{
      const entries=items.map((item,k)=>({item,node:build(item,k)}));
      sections.push({heading,kind,entries});
      const nodes=entries.map(e=>e.node);
      if(heading.tagName==='DETAILS'){heading.append(...nodes);this.body.append(heading)}
      else this.body.append(heading,...nodes)
    };
    if(pieces.length)list(pieces,el('h3',{textContent:this.t('Eigene Einrichtung in diesem Raum')}),'room',row);
    if(given.length){
      const box=el('details',{},el('summary'));
      box.ontoggle=()=>{if(box.isConnected&&!this.furnitureQuery&&(this.picking||this.furnitureScope==='all'))this.given=box.open};
      list(given,box,'room',row)
    }
    if(this.picking){this.filterFurniture();return}
    const gone=this.draft.items.filter(i=>i.gone&&h.fixedOf(i)&&this.containsPoint(this.part.pts,...i.from));
    if(gone.length)list(gone,el('h3',{textContent:this.t('Entfernt')}),'removed',i=>{
      const b=el('button',{className:'small',textContent:this.t('Zurückholen'),onclick:()=>{delete i.gone;Object.assign(i,h.original(h.fixedOf(i)));this.selected=i;this.refresh()}});
      b.setAttribute('aria-label',this.label(i)+' '+i.w+' × '+i.d+this.t(' cm zurückholen'));
      return el('div',{className:'item'},el('span',{},this.label(i),el('small',{textContent:i.w+' × '+i.d+' cm'})),b)
    });
    for(const [title,ids] of GROUPS){
      const heading=el('h3',{textContent:this.t(title)}),container=el('div',{className:'catalog'});
      const entries=ids.map(id=>{
        const type=CATALOG[id],node=el('button',{onclick:()=>this.add(id)});node.innerHTML=thumbnail(type);
        node.append(this.t(type.name).replace(/^(Doppel|Handtuch|Kaffee|Gefrier|Saug|Spül(?=m)|Dunst)|(tisch|schrank|maschine|lampe|körper)$/g,(part,start)=>start?part+'\u00ad':'\u00ad'+part));
        node.dataset.focus='add-'+id;container.append(node);
        return {node,description:this.t(title)+' '+this.t(type.name)}
      });
      sections.push({heading,container,entries,kind:'catalog'});this.body.append(heading,container)
    }
    this.filterFurniture()
  }
  add(id){
    if(this.draft.items.length>=500){this.message=this.t(FULL);this.footer();return}
    this.message='';
    const {w,d,lamp}=CATALOG[id],h=this.house,r=this.room,item={floor:h.plan[h.floor].key,type:id,x:Math.round(r.x),z:Math.round(r.y),turn:0,w,d};
    if(id==='strip'||id==='mosaic')item.height=lamp;
    else if(lamp){
      const used=new Set([...this.draft.items.map(i=>i.entity),...h.plan.flatMap(f=>f.rooms.map(r=>r.ceilingLight))]),free=this.lights().find(e=>!used.has(e));
      if(free)item.entity=free
    }
    if(id==='mosaic'&&h.beds(this.index).length){
      this.draft.items.push(item);this.selected=item;this.alignWall(item,h.beds(this.index)[0]);h.$('aside').scrollTop=0;return
    }
    if(CATALOG[id].on){if(!this.onTop(item)){this.settle(item,true);this.message=this.t('Keine freie Abstellfläche gefunden. Das Stück steht auf dem Boden und lässt sich auf ein Möbel ziehen.')}}
    else if((CATALOG[id].free||!this.againstWall(item))&&!this.settle(item,true))this.message=this.t('Kein freier Platz in diesem Raum. Das Stück überschneidet sich mit anderen Möbeln.');
    this.draft.items.push(item);this.selected=item;this.refresh();h.$('aside').scrollTop=0
  }
  stripAt(item,turn,offset,w){
    const round=v=>Math.round(v*10)/10;
    return {...item,turn,w,x:round(item.x+offset*Math.cos(turn*RAD)),z:round(item.z+offset*Math.sin(turn*RAD))}
  }
  extendStrip(item,by){
    if(this.draft.items.length>=500){this.message=this.t(FULL);this.footer();return}
    const end=this.stripAt(item,item.turn,item.w/2,item.w),turn=(item.turn+by+360)%360;
    for(let w=Math.min(120,item.w);w>=10;w--){
      const next=this.stripAt(end,turn,w/2,w);
      if(!this.fits(next,next.x,next.z))continue;
      this.message='';this.draft.items.push(next);this.selected=next;this.refresh();return
    }
    this.message=this.t('Hier ist kein Platz für die Ecke. Wähle die andere Richtung oder das andere Ende.');this.footer()
  }
  remove(item){
    if(item.locked)return;
    this.endPreview();
    if(item.type==='model'){item.gone=true;this.commit()}else this.draft.items.splice(this.draft.items.indexOf(item),1);
    this.selected=null;this.refresh();this.house.$('figure').focus({preventScroll:true})}
  choose(item,overlap=null){this.overlap=overlap;this.message='';this.commit();this.selected=item;this.tab='furniture';this.linking=null;this.mark();this.render();if(item)this.house.$('aside').scrollTop=0}
  refresh(){
    this.commit();this.house.furnish();
    if(this.preview?.item?.type==='strip'){
      this.previewTargets();
      if(this.house.stripView(this.preview.camera,this.index))this.previewCamera();
      else{
        this.endPreview();
        this.message=this.t('Kein freier Blick auf den Streifen. Die Änderung bleibt im Entwurf.')
      }
    }
    this.mark();this.render();this.house.activity(true)
  }
  // Accent-coloured border on the floor around the selected piece.
  mark(){
    const h=this.house,T=this.T;
    for(const m of this.frames||[]){m.removeFromParent();m.dispose();m.geometry.dispose();m.material.dispose()}
    for(const stand of this.stands?.values()||[])stand.removeFromParent();
    this.frames=[];this.stands=new Map();this.marker=this.stand=null;
    if(this.preview||!this.draft)return;
    for(const item of this.picking||this.members(this.selected)){
      let group=h.furniture?.children.find(g=>g.userData.item===item);
      if(item.type==='model'){
        group=new T.Group();group.userData.item=item;h.scene.add(group);this.movePiece(group);
        this.stands.set(item,group);if(item===this.selected)this.stand=group
      }
      if(!group)continue;
      // Frame around the whole piece. It stays visible in front of everything else.
      const {w,d}=item,model=h.fixedOf(item),[low,high]=model?[model.box.min.y,model.box.max.y]:heights(item),a=w/2+4,b=d/2+4,t=2.5,bars=[];
      for(const y of [Math.max(1,low),high+3])for(const s of [-1,1])bars.push([0,y,s*b,2*a+t,t,t],[s*a,y,0,t,t,2*b+t]);
      for(const s of [-1,1])for(const u of [-1,1])bars.push([s*a,(low+high)/2+2,u*b,t,Math.max(t,high-low),t]);
      if(item.type==='strip')bars.push([w/2,high+4,0,12,10,14]);
      const m=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial({color:item.locked?0x728396:0x17a58c,transparent:true,opacity:.85,depthTest:false,depthWrite:false}),bars.length),to=new T.Matrix4();
      bars.forEach(([x,y,z,...size],i)=>m.setMatrixAt(i,to.makeScale(...size).setPosition(x,y,z)));m.renderOrder=9;group.add(m);m.raycast=()=>{};this.frames.push(m);if(item===this.selected)this.marker=m
    }
    h.draw()
  }
  // ---- Placement
  outline({turn,w,d},x,z){
    const c=Math.cos(-turn*RAD),s=Math.sin(-turn*RAD),a=w/2-1,b=d/2-1;
    return [[-a,-b],[0,-b],[a,-b],[a,0],[a,b],[0,b],[-a,b],[-a,0]].map(([u,v])=>[x+u*c+v*s,z-u*s+v*c])
  }
  fits(item,x,z){
    // Room boundaries follow wall centre lines. Reserve half the wall thickness
    // behind the mosaic without enlarging its collision box against furniture.
    const footprint=item.type==='mosaic'?{...item,d:item.d+10}:item;
    return this.outline(footprint,x,z).every(([u,v])=>this.containsPoint(this.part.pts,u,v))
  }
  // Space a piece takes up as boxes [x, x, z, z, y, y]. Rugs take up none.
  space(item,x=item.x,z=item.z){
    const h=this.house,model=h.fixedOf(item);if(model)return h.boxes(model,item);
    const o=this.outline(item,x,z),range=k=>[Math.min(...o.map(p=>p[k])),Math.max(...o.map(p=>p[k]))],up=h.raise(item,x,z),[low,high]=heights(item);
    return high<3?[]:[[...range(0),...range(1),low+up,high+up]]
  }
  others(item){return this.pieces.filter(i=>i!==item).flatMap(i=>this.space(i))}
  clear(item,x,z,others){
    return this.space(item,x,z).every(a=>others.every(b=>a[1]<=b[0]||a[0]>=b[1]||a[3]<=b[2]||a[2]>=b[3]||a[5]<=b[4]+1||a[4]>=b[5]-1))
  }
  // Small appliances and table lamps start on the nearest worktop or table with room for them.
  onTop(item){
    const h=this.house,pts=this.part.pts,others=this.others(item),spots=[],range=k=>[Math.min(...pts.map(p=>p[k])),Math.max(...pts.map(p=>p[k]))],[a,b]=range(0),[c,d]=range(1);
    for(let x=a;x<=b;x+=10)for(let z=c;z<=d;z+=10)spots.push([x,z,Math.hypot(x-item.x,z-item.z)]);
    for(const [x,z] of spots.sort((p,q)=>p[2]-q[2])){
      const y=h.support(x,z);if(y<60)continue;
      for(const turn of [0,90,180,270]){
        const spot={...item,turn};
        if(this.fits(spot,x,z)&&this.outline(spot,x,z).every(([u,v])=>h.support(u,v)===y)&&this.clear(spot,x,z,others)){Object.assign(item,{turn,x:Math.round(x),z:Math.round(z)});return true}
      }
    }
    return false
  }
  // For a bed, prefer the wall behind the pillows over a closer side wall.
  alignWall(item,head){
    const pts=this.part.pts,margin=item.w/2+2,gap=item.d/2+(item.type==='strip'?12:5);
    let best;
    pts.forEach(([a,b],i)=>{
      const [x,z]=pts[(i+1)%pts.length],len=Math.hypot(x-a,z-b);
      if(len<2*margin)return;
      const u=(x-a)/len,v=(z-b)/len,t=Math.max(margin,Math.min(len-margin,((head?.tx??item.x)-a)*u+((head?.tz??item.z)-b)*v));
      for(const s of [-1,1]){
        const spot={x:Math.round(a+u*t-v*s*gap),z:Math.round(b+v*t+u*s*gap),turn:(Math.round(Math.atan2(v*s,u*s)/RAD)+360)%360};
        if(head&&(-v*s*head.dx+u*s*head.dz)<.7)continue;
        const distance=Math.hypot((head?.tx??item.x)-spot.x,(head?.tz??item.z)-spot.z);
        if((!best||distance<best.distance)&&this.fits({...item,...spot},spot.x,spot.z))best={spot,distance}
      }
    });
    this.message=best?'':this.t('Keine passende Wand gefunden.');
    if(best)Object.assign(item,best.spot);
    this.refresh()
  }
  // New cabinets, beds and the like start with their back to the longest wall that has room for them.
  againstWall(item,keepTurn=false){
    const pts=this.part.pts,others=this.others(item);
    const walls=pts.map(([a,b],i)=>{const [c,d]=pts[(i+1)%pts.length];return {a,b,c,d,length:Math.hypot(c-a,d-b)}}).sort((a,b)=>b.length-a.length);
    for(const {a,b,c,d,length} of walls)for(const side of [1,-1]){
      const nx=-(d-b)/length*side,nz=(c-a)/length*side,gap=item.d/2+(item.type==='strip'?12:item.type==='mosaic'?5:4);
      const spot={...item,turn:(Math.round(Math.atan2(-nx,nz)/RAD)+360)%360};
      if(keepTurn&&spot.turn!==item.turn%360)continue;
      for(let s=0;s<=length/2;s+=10)for(const t of s?[s,-s]:[0]){
        const f=.5+t/length,x=Math.round(a+(c-a)*f+nx*gap),z=Math.round(b+(d-b)*f+nz*gap);
        if(this.fits(spot,x,z)&&this.clear(spot,x,z,others)){Object.assign(item,{turn:spot.turn,x,z});return true}
      }
    }
    return false
  }
  // Next free spot around the current position. Without one, only the centre has to be in the room.
  settle(item,apart,copy=false){
    // Even low rugs and thin lights must not be hidden exactly under their source.
    const occupied=copy?this.pieces.filter(i=>i.type===item.type||item.type==='replica'&&i.type==='model'):[];
    const others=apart?this.others(item):[],clear=(x,z)=>this.clear(item,x,z,others);
    for(const free of copy?[true]:others.length?[true,false]:[false])for(let r=0;r<=600;r+=10)for(let k=0;k<(r?24:1);k++){
      const x=Math.round(item.x+r*Math.cos(k*Math.PI/12)),z=Math.round(item.z+r*Math.sin(k*Math.PI/12));
      if(copy&&occupied.some(i=>Math.hypot(i.x-x,i.z-z)<5))continue;
      if(this.fits(item,x,z)&&(!free||clear(x,z))){item.x=x;item.z=z;return free||!others.length}
    }
    return false
  }
  placementCheck(item){
    // Test the same translation for every member, including oversized imported pieces.
    const checks=this.members(item).map(i=>({i,full:this.fits(i,i.x,i.z)}));
    return (x,z)=>checks.every(({i,full})=>{
      const u=i.x+(x-item.x),v=i.z+(z-item.z);
      return full?this.fits(i,u,v):this.containsPoint(this.part.pts,u,v)
    })
  }
  // Slide along walls without changing the spacing inside a group.
  moveTo(item,x,z,defer=false){
    if(item.locked)return;
    const members=this.members(item),ok=this.placementCheck(item);
    let u=item.x,v=item.z;
    for(const [dx,dz] of [[x-u,0],[0,z-v]]){
      let low=0,high=1;
      if(ok(u+dx,v+dz))low=1;
      else for(let i=0;i<8;i++){const mid=(low+high)/2;ok(u+dx*mid,v+dz*mid)?low=mid:high=mid}
      u+=dx*low;v+=dz*low
    }
    // Round one shared offset, keeping a rounded boundary point inside the room.
    let dx=Math.round((u-item.x)*10)/10,dz=Math.round((v-item.z)*10)/10;
    if(!ok(item.x+dx,item.z+dz)){
      dx=Math.trunc((u-item.x)*10)/10;dz=Math.trunc((v-item.z)*10)/10
    }
    for(const i of members){
      i.x=Math.round((i.x+dx)*10)/10;i.z=Math.round((i.z+dz)*10)/10;
      const model=i.type==='model',group=model?this.stands.get(i):this.house.furniture.children.find(g=>g.userData.item===i);
      if(model)this.house.place(this.house.fixedOf(i),i);
      if(group)this.movePiece(group)
    }
    if(members.some(i=>i.type==='door'||i.type==='window'))this.wallsDirty=true;
    if(!defer){this.flushMove();return}
    this.moveFrame??=requestAnimationFrame(()=>this.flushMove())
  }
  cancelMove(){
    if(this.moveFrame!=null)cancelAnimationFrame(this.moveFrame);
    this.moveFrame=null;this.wallsDirty=false
  }
  flushMove(){
    const cut=this.wallsDirty;
    this.cancelMove();
    if(cut)this.house.cutWalls?.(this.house.openings);
    this.house.lift();this.house.draw()
  }
  ray(e){
    const f=this.house.$('figure').getBoundingClientRect(),ray=new this.T.Raycaster();
    ray.setFromCamera(new this.T.Vector2((e.clientX-f.left)/f.width*2-1,1-(e.clientY-f.top)/f.height*2),this.house.camera);return ray
  }
  floorPoint(e,y=0){return this.ray(e).ray.intersectPlane(new this.T.Plane(new this.T.Vector3(0,1,0),-y),new this.T.Vector3())}
  // Returns true when the pointer took hold of a piece, otherwise the panel rotates the view.
  down(e){
    if(this.preview||this.tab==='room')return false;
    const h=this.house,own=new Set(this.pieces),groups=(h.furniture?.children||[]).filter(g=>own.has(g.userData.item));
    // Pieces of the model share their meshes, the instance tells them apart.
    const given=new Map([...own].filter(i=>i.type==='model').map(i=>[h.fixedOf(i),i])),meshes=new Set([...given.keys()].flatMap(f=>f.parts.map(p=>p.mesh)));
    const model=x=>given.get(x.object.userData.pieces?.[x.instanceId??0]);
    const ray=this.ray(e);
    const hits=[...ray.intersectObjects(groups,true),...ray.intersectObjects([...meshes],false).filter(model)]
      .filter(x=>x.object!==this.marker&&x.object.visible&&x.object.parent.visible).sort((a,b)=>a.distance-b.distance);
    // Keep only the nearest face of each piece. Direct hits precede nearby strips.
    const candidates=new Map();
    for(const hit of hits){
      let item=model(hit),node=hit.object;
      if(!item){
        while(node&&!node.userData.item)node=node.parent;
        item=node?.userData.item
      }
      if(item&&!candidates.has(item))candidates.set(item,hit.point.y)
    }
    if(e.pointerType==='touch'){
      // A thin LED diffuser can be just a few pixels wide. Measure the screen
      // distance to its actual segment so the tolerance is independent of zoom.
      const rect=h.$('figure').getBoundingClientRect();
      for(const group of groups){
        const {item,bulb}=group.userData;
        if(item.type!=='strip'||!group.visible||candidates.has(item))continue;
        const endpoint=sign=>{
          const v=bulb.localToWorld(new this.T.Vector3(sign*.5,0,0)).project(h.camera);
          return new this.T.Vector2(rect.left+(v.x+1)*rect.width/2,rect.top+(1-v.y)*rect.height/2)
        };
        const a=endpoint(-1),delta=endpoint(1).sub(a);
        const offset=new this.T.Vector2(e.clientX,e.clientY).sub(a);
        const t=Math.max(0,Math.min(1,offset.dot(delta)/(delta.lengthSq()||1)));
        if(offset.distanceTo(delta.multiplyScalar(t))<=12)candidates.set(item,group.position.y+bulb.position.y)
      }
    }
    if(!candidates.size)return false;
    const stack=[...candidates.keys()],target=candidates.has(this.selected)?this.selected:stack[0],y=candidates.get(target);
    if(e.pointerType==='touch'){
      // Wait until a tap or drag is clear. A second finger can still take over.
      this.touch={target,stack,y,clientX:e.clientX,clientY:e.clientY};
      return true
    }
    return this.beginDrag(target,stack,y,e)
  }
  beginDrag(target,stack,y,e){
    const h=this.house,p=this.floorPoint(e,y);
    if(this.picking){this.pick(target);return true}
    if(target!==this.selected||this.tab!=='furniture'||stack.length>1||this.overlap)this.choose(target,stack.length>1?stack:null);
    if(target.locked||!p)return true;
    this.message='';
    this.grab={item:target,y,dx:target.x-p.x,dz:target.z-p.z,origin:this.members(target).map(i=>[i,i.x,i.z])};
    h.$('figure').focus({preventScroll:true});return true
  }
  // Project the moving footprint onto each wall normal and each neighbour's axes.
  // Cache these guides for one drag. All distances are in plan centimetres.
  snapGuides(item){
    const guides=[],pts=this.part.pts,angle=item.turn*RAD,c=Math.cos(angle),s=Math.sin(angle);
    const radius=(u,v)=>(Math.abs(u*c+v*s)*item.w+Math.abs(v*c-u*s)*item.d)/2;
    for(let i=0;i<pts.length;i++){
      const [x,z]=pts[i],[a,b]=pts[(i+1)%pts.length],length=Math.hypot(a-x,b-z);
      if(!length)continue;
      const u=(z-b)/length,v=(a-x)/length;
      guides.push({x:(x+a)/2,z:(z+b)/2,u,v,span:length/2,r:radius(u,v)+(item.type==='mosaic'?5:0)})
    }
    for(const other of this.pieces){
      if(other===item||(item.group&&other.group===item.group)||other.type==='rug'||this.house.fixedOf(other)?.box.max.y<3)continue;
      const {x,z,w,d,turn}=other;
      for(const [angle,half,span] of [[turn,w/2,d/2],[turn+90,d/2,w/2]]){
        const u=Math.cos(angle*RAD),v=Math.sin(angle*RAD),r=radius(u,v);
        guides.push({x,z,u,v,span:span+radius(-v,u)+30,half,r,other})
      }
    }
    return guides
  }
  snap(item,x,z,guides){
    const candidates=[];
    for(const g of guides){
      const {u,v,r,half}=g,dx=x-g.x,dz=z-g.z;
      if(Math.abs(dz*u-dx*v)>g.span)continue;
      if(g.other?.type===item.type&&Math.hypot(dx,dz)<8)continue;
      const distance=dx*u+dz*v;
      const offer=target=>{
        const offset=target-distance;
        if(Math.abs(offset)<=5)candidates.push({u,v,offset,wall:half===undefined})
      };
      if(half===undefined)offer(distance<0?-r:r);
      else{
        // Align centres, matching edges or adjacent edges, without rotating the piece.
        offer(0);offer(half-r);offer(r-half);offer(half+r);offer(-half-r)
      }
    }
    candidates.sort((a,b)=>Number(b.wall)-Number(a.wall)||Math.abs(a.offset)-Math.abs(b.offset));
    // A pointer just outside both sides of a corner needs both corrections at once.
    for(const a of candidates){
      if(!a.wall)break;
      for(const b of candidates){
        if(!b.wall)break;
        if(Math.abs(a.u*b.u+a.v*b.v)>1e-6)continue;
        const px=x+a.u*a.offset+b.u*b.offset,pz=z+a.v*a.offset+b.v*b.offset;
        if(this.fits(item,px,pz))return {x:px,z:pz,active:true}
      }
    }
    let first=null;
    for(const guide of candidates){
      const {u,v,offset}=guide;
      if(first&&Math.abs(first.u*u+first.v*v)>1e-6)continue;
      const a=x+offset*u,b=z+offset*v;
      if(!this.fits(item,a,b))continue;
      x=a;z=b;
      if(first)break;
      first=guide
    }
    return {x,z,active:!!first}
  }
  move(e){
    if(this.touch){
      const t=this.touch;
      if(Math.hypot(e.clientX-t.clientX,e.clientY-t.clientY)<7||this.picking)return true;
      this.touch=null;this.beginDrag(t.target,t.stack,t.y,t);
      if(!this.grab)return true
    }
    const g=this.grab;if(!g)return false;
    const p=this.floorPoint(e,g.y);if(!p)return true;
    const x=p.x+g.dx,z=p.z+g.dz;
    const target=this.snapping===false||e.altKey?{x,z}:this.snap(g.item,x,z,g.guides??=this.snapGuides(g.item));
    const snapped=target.active&&(!g.item.group||this.placementCheck(g.item)(target.x,target.z));
    for(const frame of this.frames||[])frame.material.color.setHex(snapped?0xffab36:0x17a58c);
    this.moveTo(g.item,target.x,target.z,true);
    return true
  }
  cancelGrab(){
    this.cancelMove();
    this.touch=null;
    const g=this.grab;if(!g)return;
    this.grab=null;
    // Restore every member exactly, including pieces from the imported model.
    for(const [item,x,z] of g.origin){item.x=x;item.z=z}
    this.refresh()
  }
  up(){
    if(this.touch){
      const {target,stack}=this.touch;this.touch=null;
      if(this.picking)this.pick(target);
      else this.choose(target,stack.length>1?stack:null);
      return true
    }
    if(!this.grab)return false;
    this.grab=null;
    for(const frame of this.frames||[])frame.material.color.setHex(0x17a58c);
    if(this.moveFrame!=null)this.flushMove();else this.house.draw();
    if(this.overlap){this.overlap=null;this.root.querySelector('.overlap')?.remove()}
    this.footer();return true
  }
  key(e){
    if(this.tab==='furniture'&&!this.picking&&(!this.selected?.group||e.key.toLowerCase()==='d')&&!this.preview&&!this.grab&&!this.busy&&(e.ctrlKey||e.metaKey)&&!e.altKey&&!e.shiftKey&&
       /^[dcv]$/i.test(e.key)&&!e.composedPath()[0].matches?.('input,textarea,select,[contenteditable]')){
      const key=e.key.toLowerCase();
      if(key==='v'?!this.clipboard:!this.selected)return;
      if(key==='c'&&!window.getSelection()?.isCollapsed)return;
      e.preventDefault();e.stopPropagation();
      if(!e.repeat)key==='c'?this.copy():this.paste(key==='d'?this.selected:null);
      return
    }
    if((e.ctrlKey||e.metaKey)&&!e.altKey&&/^[zy]$/i.test(e.key)){
      if(e.composedPath()[0].matches?.('input,textarea,select,[contenteditable]'))return;
      e.preventDefault();e.stopPropagation();
      this.travel(e.shiftKey||e.key.toLowerCase()==='y'?1:-1);return
    }
    if(e.composedPath()[0].matches?.('[role=tab]')&&/^Arrow(Left|Right)$/.test(e.key)){
      const tabs=[...this.root.querySelectorAll('[role=tab]')],current=tabs.indexOf(e.composedPath()[0]);
      tabs[(current+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length].click();
      this.root.querySelector('[role=tab][aria-selected=true]').focus();
      e.preventDefault();e.stopPropagation();return
    }
    if(this.preview){
      if(e.key==='Escape'){this.endPreview();this.render();e.preventDefault()}
      return
    }
    if(e.key==='Escape'){if(this.picking||this.selected){this.picking=null;this.choose(null)}return}
    const item=this.selected;if(!item||item.locked||e.composedPath()[0].matches?.('input,select'))return;
    const step={ArrowRight:[1,0],ArrowLeft:[-1,0],ArrowDown:[0,1],ArrowUp:[0,-1]}[e.key];
    if(step){
      this.nudge(item,...step,e.shiftKey?1:5)
    }else if(!item.group&&(e.key==='Delete'||e.key==='Backspace'))this.remove(item);
    else return;
    e.preventDefault();e.stopPropagation()
  }
}
