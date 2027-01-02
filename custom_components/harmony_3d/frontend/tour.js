// A camera walk through every room. The route comes from the model itself, so it works for any floor plan.
// Centimetres, like the rest of the panel.
const CELL=8,EYE=152,MARGIN=18,PACE=125,STAY=3.4,REACH=190;
const HALL=/flur|diele|eingang|zugang|hall|entrance|landing|corridor/i;
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
const turn=(from,to)=>Math.atan2(Math.sin(to-from),Math.cos(to-from));

// Every visible solid of the interior with its bounds, plus the door leaves the camera may open.
export function survey(T,house){
  const solids=[],leaves=[],local=new T.Matrix4();
  // Linked doors already have a movable leaf. Leave it out of the obstacles.
  const movable=new Map();
  for(const piece of house.furniture?.children||[]){
    const {item,opening}=piece.userData;
    if(item?.type==='door'&&opening?.leaf)movable.set(opening.leaf,piece)
  }
  const add=(mesh,i)=>{
    const matrix=new T.Matrix4();
    if(i===null)matrix.copy(mesh.matrixWorld);
    else{mesh.getMatrixAt(i,local);matrix.multiplyMatrices(mesh.matrixWorld,local)}
    if(Math.abs(matrix.determinant())<1e-9&&mesh.geometry.type==='BoxGeometry')return;
    const box=mesh.geometry.boundingBox.clone().applyMatrix4(matrix),{min,max}=box;
    const w=max.x-min.x,d=max.z-min.z;
    // Ceilings, floors and merged surfaces of a whole room are no obstacles.
    if(min.y>EYE+14||max.y<25||(w>400&&d>400))return;
    const e=matrix.elements,upright=Math.abs(e[4])+Math.abs(e[6])+Math.abs(e[1])+Math.abs(e[9])<1e-3;
    const square=upright&&(Math.abs(e[2])+Math.abs(e[8])<1e-3||Math.abs(e[0])+Math.abs(e[10])<1e-3);
    solids.push({mesh,i,matrix,box,square})
  };
  const visit=object=>{
    if(!object.visible)return;
    if(movable.has(object)){
      const piece=movable.get(object),{item}=piece.userData,a=item.turn*Math.PI/180;
      leaves.push({piece,leaf:object,x:item.x,z:item.z,side:Math.abs(Math.sin(a))>.7,length:item.w,parts:[],open:0});
      return
    }
    if(object.isMesh&&object.geometry&&object.material?.depthWrite!==false){
      if(!object.geometry.boundingBox)object.geometry.computeBoundingBox();
      if(object.isInstancedMesh)for(let i=0;i<object.count;i++)add(object,i);
      else add(object,null)
    }
    object.children.forEach(visit)
  };
  house.scene.updateMatrixWorld(true);visit(house.scene);
  for(const s of solids){
    const {min,max}=s.box,w=max.x-min.x,h=max.y-min.y,d=max.z-min.z,length=Math.max(w,d);
    if(!s.square||s.mesh.geometry.type!=='BoxGeometry'||Math.min(w,d)>8||h<185||h>212||min.y>10||length<55||length>115)continue;
    s.door=true;
    leaves.push({x:(min.x+max.x)/2,z:(min.z+max.z)/2,side:w<d,length,top:max.y,parts:[s],open:0})
  }
  // Panels, handles and edges move together with their leaf.
  for(const s of solids){
    if(s.door)continue;
    const {min,max}=s.box;
    const leaf=leaves.find(l=>{
      if(!l.parts.length||max.y>l.top+4)return false;
      const [a,b,c,e]=l.side?[min.z-l.z,max.z-l.z,min.x-l.x,max.x-l.x]:[min.x-l.x,max.x-l.x,min.z-l.z,max.z-l.z];
      return a>=-l.length/2-2&&b<=l.length/2+2&&c>=-13&&e<=13
    });
    if(leaf){s.door=true;leaf.parts.push(s)}
  }
  return {solids:solids.filter(s=>!s.door),leaves}
}

// Walkable cells at eye level. Low furniture stays possible but expensive, so the camera walks around it.
export function walkGrid(T,house,solids){
  const box=house.home,x0=box.min.x-40,z0=box.min.z-40;
  const W=Math.ceil((box.max.x-box.min.x+80)/CELL),H=Math.ceil((box.max.z-box.min.z+80)/CELL),n=W*H;
  const high=new Uint8Array(n),low=new Uint8Array(n),clear=new Float32Array(n);
  const inverse=new T.Matrix4(),origin=new T.Vector3(),axis=new T.Vector3();
  for(const {box:{min,max},matrix,mesh,square} of solids){
    if(!square)inverse.copy(matrix).invert();
    const a0=Math.max(0,Math.floor((min.x-x0)/CELL)),a1=Math.min(W-1,Math.floor((max.x-x0)/CELL));
    const c0=Math.max(0,Math.floor((min.z-z0)/CELL)),c1=Math.min(H-1,Math.floor((max.z-z0)/CELL));
    for(let c=c0;c<=c1;c++)for(let a=a0;a<=a1;a++){
      let bottom=min.y,top=max.y;
      if(!square){
        // Sloped roofs and turned furniture: height range of the solid above this cell.
        const g=mesh.geometry.boundingBox;
        origin.set(x0+(a+.5)*CELL,0,z0+(c+.5)*CELL).applyMatrix4(inverse);axis.setFromMatrixColumn(inverse,1);
        bottom=-Infinity;top=Infinity;
        for(const k of ['x','y','z']){
          if(Math.abs(axis[k])<1e-9){if(origin[k]<g.min[k]||origin[k]>g.max[k])top=-Infinity;continue}
          const p=(g.min[k]-origin[k])/axis[k],q=(g.max[k]-origin[k])/axis[k];
          bottom=Math.max(bottom,Math.min(p,q));top=Math.min(top,Math.max(p,q))
        }
        if(top<bottom)continue
      }
      const at=c*W+a;
      if(bottom<EYE+14&&top>EYE-32)high[at]=1;
      if(bottom<EYE-32&&top>25)low[at]=1
    }
  }
  // Distance to the nearest obstacle.
  const near=(at,a,c,steps)=>{
    let v=clear[at];
    for(const [da,dc,len] of steps){
      const x=a+da,z=c+dc;
      v=Math.min(v,x<0||z<0||x>=W||z>=H?len:clear[z*W+x]+len)
    }
    clear[at]=v
  };
  const D=CELL*Math.SQRT2;
  for(let i=0;i<n;i++)clear[i]=high[i]?0:1e6;
  for(let c=0;c<H;c++)for(let a=0;a<W;a++)near(c*W+a,a,c,[[-1,0,CELL],[0,-1,CELL],[-1,-1,D],[1,-1,D]]);
  for(let c=H-1;c>=0;c--)for(let a=W-1;a>=0;a--)near(c*W+a,a,c,[[1,0,CELL],[0,1,CELL],[1,1,D],[-1,1,D]]);
  // Stay inside the rooms. Otherwise the shortest way could lead around the house.
  const room=new Int16Array(n).fill(-1);
  for(let c=0;c<H;c++)for(let a=0;a<W;a++){
    const x=x0+(a+.5)*CELL,z=z0+(c+.5)*CELL;
    room[c*W+a]=house.parts.findIndex(p=>inside(p.pts,x,z))
  }
  const index=(x,z)=>{
    const a=Math.floor((x-x0)/CELL),c=Math.floor((z-z0)/CELL);
    return a<0||c<0||a>=W||c>=H?-1:c*W+a
  };
  return {W,H,clear,low,room,index,point:i=>[x0+(i%W+.5)*CELL,z0+(Math.floor(i/W)+.5)*CELL],
    free:i=>i>=0&&room[i]>=0&&clear[i]>=MARGIN}
}
function inside(pts,x,z){
  let hit=false;
  for(let i=0,j=pts.length-1;i<pts.length;j=i++){
    const [a,b]=pts[i],[c,d]=pts[j];
    if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)hit=!hit
  }
  return hit
}

// Cheapest ways from one cell to all others.
export function distances(grid,from){
  const {W,H,clear,low}=grid,cost=new Float64Array(W*H).fill(Infinity),back=new Int32Array(W*H).fill(-1);
  const heap=[[0,from]];cost[from]=0;
  const push=e=>{
    let i=heap.push(e)-1;
    while(i){const p=(i-1)>>1;if(heap[p][0]<=e[0])break;heap[i]=heap[p];i=p}
    heap[i]=e
  };
  const pop=()=>{
    const top=heap[0],e=heap.pop();
    if(heap.length){
      let i=0;
      for(;;){
        let k=2*i+1;if(k>=heap.length)break;
        if(k+1<heap.length&&heap[k+1][0]<heap[k][0])k++;
        if(heap[k][0]>=e[0])break;
        heap[i]=heap[k];i=k
      }
      heap[i]=e
    }
    return top
  };
  while(heap.length){
    const [d,i]=pop();if(d>cost[i])continue;
    const a=i%W,c=(i-a)/W;
    for(let dc=-1;dc<=1;dc++)for(let da=-1;da<=1;da++){
      if(!da&&!dc||a+da<0||c+dc<0||a+da>=W||c+dc>=H)continue;
      const j=i+da+dc*W;if(!grid.free(j))continue;
      const step=CELL*Math.hypot(da,dc)*(1+(low[j]?4:0)+2.5*Math.max(0,1-clear[j]/55)),next=d+step;
      if(next<cost[j]){cost[j]=next;back[j]=i;push([next,j])}
    }
  }
  return {cost,back}
}
// Follow the cells back to the start and round off the corners of the grid.
export function pathTo(grid,{back},to){
  const cells=[];
  for(let i=to;i>=0;i=back[i])cells.push(grid.point(i));
  let line=cells.reverse();
  for(let pass=0;pass<12;pass++)line=line.map((p,i)=>{
    if(!i||i===line.length-1)return p;
    const q=[0,1].map(k=>(line[i-1][k]+2*p[k]+line[i+1][k])/4);
    return grid.free(grid.index(...q))?q:p
  });
  const at=[0];
  for(let i=1;i<line.length;i++)at.push(at[i-1]+Math.hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1]));
  return {line,at,length:at.at(-1)}
}
export function along({line,at,length},s){
  if(line.length<2||s<=0)return line[0];
  if(s>=length)return line.at(-1);
  let i=1;while(at[i]<s)i++;
  const k=(s-at[i-1])/(at[i]-at[i-1]||1);
  return [0,1].map(a=>line[i-1][a]+(line[i][a]-line[i-1][a])*k)
}

// Visit each room once, always continuing with the closest one that is left.
export function planFloor(T,house){
  const {solids,leaves}=survey(T,house),grid=walkGrid(T,house,solids);
  const stops=[];
  house.rooms.forEach((room,index)=>{
    if(room.hideBase)return;
    const view=room.views?.[0]||house.wallViews(index)[0]?.view;
    if(!view)return;
    const [,x,,z,tx,ty,tz]=view;
    let best=Infinity,cell=-1;
    for(let i=0;i<grid.room.length;i++){
      if(grid.room[i]!==index||!grid.free(i))continue;
      const [u,v]=grid.point(i),d=Math.hypot(u-x,v-z)+(grid.low[i]?60:0)+Math.max(0,40-grid.clear[i]);
      if(d<best){best=d;cell=i}
    }
    if(cell<0)return;
    const [u,v]=grid.point(cell);
    stops.push({index,cell,at:[u,v],angle:Math.atan2(tx-u,v-tz),
      pitch:Math.max(-.3,Math.min(.1,Math.atan2(ty-EYE,Math.hypot(tx-u,tz-v)||1)))})
  });
  if(!stops.length)return null;
  const first=house.plan[house.floor].initial||0;
  let next=stops.find(s=>HALL.test(house.rooms[s.index].label))||stops.find(s=>s.index===first)||stops[0];
  const route=[],left=new Set(stops);
  let path=null;
  while(next){
    route.push({...next,path,doors:path?doorsOn(grid,leaves,path):[]});left.delete(next);
    const ways=distances(grid,next.cell);
    const reach=[...left].filter(s=>ways.cost[s.cell]<Infinity).sort((a,b)=>ways.cost[a.cell]-ways.cost[b.cell])[0];
    // Without a walkable way the tour fades over to the next room.
    path=reach?pathTo(grid,ways,reach.cell):null;
    next=reach||[...left][0]
  }
  return {route,grid,leaves}
}
function doorsOn(grid,leaves,path){
  const doors=[];
  for(const leaf of leaves){
    const local=([x,z])=>leaf.side?[z-leaf.z,x-leaf.x]:[x-leaf.x,z-leaf.z];
    const i=path.line.findIndex((p,k)=>{
      if(!k)return false;
      const [u,v]=local(p),[,w]=local(path.line[k-1]);
      return Math.abs(u)<leaf.length/2&&(v>0)!==(w>0)
    });
    if(i<0)continue;
    const ahead=Math.sign(local(path.line[i])[1]-local(path.line[i-1])[1])||1;
    // Of both hinges and directions take the one with the most room, preferably away from the camera.
    let best=Infinity;
    for(const swing of [ahead,-ahead])for(const hinge of [-1,1]){
      let score=swing===ahead?0:3;
      for(let d=10;d<=leaf.length;d+=10){
        const u=hinge*leaf.length/2,v=swing*d,[x,z]=leaf.side?[leaf.x+v,leaf.z+u]:[leaf.x+u,leaf.z+v];
        const cell=grid.index(x,z);
        if(cell<0||!grid.clear[cell])score+=2;
        if(path.line.some(p=>Math.hypot(p[0]-x,p[1]-z)<16))score+=4
      }
      if(score<best){best=score;leaf.hinge=hinge;leaf.swing=swing}
    }
    doors.push(leaf)
  }
  return doors
}

export class Tour{
  constructor(house,T){
    this.house=house;this.T=T;this.back=house.currentView();this.heat=!!house.heatmap;
    this.bar=house.$('#tour');this.veil=house.$('#veil');
    this.still=matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.key=e=>{if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();this.stop()}};
    window.addEventListener('keydown',this.key,true);
    house.$('main').classList.add('touring');this.bar.hidden=false;
    house.$('#tourStop').onclick=()=>this.stop();
    house.$('#tourStop').focus({preventScroll:true});
    this.floor=0;this.last=null;this.doors=[];
    this.fade(()=>this.begin(),house.plan[0].name);
    this.frame=requestAnimationFrame(this.step)
  }
  // Darken the picture, change the scene while nothing is visible and brighten it again.
  fade(change,title=''){
    this.cover={time:0,change,title:!!title};
    this.veil.textContent=title
  }
  caption(text){this.house.$('#tourRoom').textContent=text}
  begin(){
    const {house}=this;
    this.parts=null;
    house.heatmap=false;
    if(house.card)house.setCard(false);
    if(house.site||house.floor!==this.floor)house.build(this.floor);
    else{house.eye=null;house.mode(false);house.reset()}
    house.updateHeatmap(true);
    this.parts=house.parts;this.leg=-1;this.route=null;this.doors=[];
    if(house.model){
      house.index=0;house.mode(true);
      const plan=planFloor(this.T,house);
      if(plan)this.route=plan.route;else house.mode(false)
    }
    if(this.route){
      house.lens=new this.T.PerspectiveCamera(70,1,1,4100);
      house.zoom=.92;house.pan=[0,0];house.frame=null
    }else{
      // Simple floor plans have no interior. Glide over their rooms instead.
      this.route=house.rooms.map((_,index)=>({index}));house.angle=house.facing();house.pitch=.8
    }
    this.glide=!house.inRoom;
    this.advance(true)
  }
  advance(jump=false){
    const stop=this.route[++this.leg];
    if(!stop){
      if(++this.floor<this.house.plan.length)this.fade(()=>this.begin(),this.house.plan[this.floor].name);
      else this.fade(()=>this.finish());
      this.target=null;return
    }
    if(!this.glide&&!stop.path&&!jump){this.fade(()=>this.place(stop));this.target=null;return}
    if(this.glide||!stop.path||this.still)this.place(stop);
    else{this.target=stop;this.walked=0;this.speed=0;this.stay=0;this.doors=[...new Set([...(this.passed||[]),...stop.doors])];this.passed=stop.doors}
  }
  place(stop){
    const {house}=this;
    this.target=stop;this.stay=0;this.speed=0;this.passed=[];
    if(this.glide){
      this.from=house.frame||house.whole().clone();
      this.to=house.parts[stop.index].area.clone().expandByScalar(110);
      house.index=stop.index;this.caption(house.rooms[stop.index].label);return
    }
    const at=stop.path?stop.path.line.at(-1):stop.at;
    this.walked=stop.path?stop.path.length:0;
    house.eye=new this.T.Vector3(at[0],EYE,at[1]);house.angle=stop.angle;house.pitch=stop.pitch;
    this.enter(stop.index,true)
  }
  enter(index,instant=false){
    const {house}=this;
    if(index<0||index===this.room&&!instant)return;
    this.room=index;this.caption(house.rooms[index].label);
    this.light=instant?null:{time:0,from:this.lights()};
    house.index=index;house.indoorLight()
  }
  // Rooms have different daylight. Blend it while passing a door.
  lights(){
    const {hemi,sun,fill}=this.house;
    return {sky:hemi.color.clone(),ground:hemi.groundColor.clone(),hemi:hemi.intensity,sun:sun.intensity,
      fill:fill&&{color:fill.color.clone(),at:fill.position.clone(),power:fill.intensity}}
  }
  blend(dt){
    const {light,house}=this;if(!light)return;
    house.indoorLight();light.time+=dt;
    const k=smooth(light.time/.9),{hemi,sun,fill}=house,{from}=light,mix=(a,b)=>a+(b-a)*k;
    if(k>=1){this.light=null;return}
    hemi.color.copy(from.sky.clone().lerp(hemi.color,k));hemi.groundColor.copy(from.ground.clone().lerp(hemi.groundColor,k));
    hemi.intensity=mix(from.hemi,hemi.intensity);sun.intensity=mix(from.sun,sun.intensity);
    if(fill&&from.fill){
      fill.color.copy(from.fill.color.clone().lerp(fill.color,k));fill.position.copy(from.fill.at.clone().lerp(fill.position,k));
      fill.intensity=mix(from.fill.power,fill.intensity)
    }
  }
  swing(leaf,open){
    if(leaf.open===open)return;
    leaf.open=open;
    const {T}=this,angle=1.45*smooth(open);
    if(leaf.leaf){
      const {sign}=leaf.piece.userData.opening;
      leaf.rest??=leaf.leaf.rotation.y;leaf.leaf.rotation.y=open?leaf.rest*(1-open)-sign*angle:leaf.rest;return
    }
    const u=leaf.hinge*leaf.length/2,[x,z]=leaf.side?[leaf.x,leaf.z+u]:[leaf.x+u,leaf.z];
    // Rotating by +a moves +x towards -z and +z towards +x.
    const spin=new T.Matrix4().makeRotationY(angle*leaf.swing*leaf.hinge*(leaf.side?-1:1));
    const world=new T.Matrix4().makeTranslation(x,0,z).multiply(spin).multiply(new T.Matrix4().makeTranslation(-x,0,-z));
    for(const {mesh,i,matrix} of leaf.parts){
      const next=mesh.matrixWorld.clone().invert().multiply(world).multiply(matrix);
      if(i!==null){mesh.setMatrixAt(i,next);mesh.instanceMatrix.needsUpdate=true;mesh.boundingSphere=null}
      else if(mesh.parent){
        mesh.matrixAutoUpdate=!open;
        mesh.matrix.copy(mesh.parent.matrixWorld).invert().multiply(world).multiply(matrix);mesh.matrixWorldNeedsUpdate=true
      }
    }
  }
  walk(dt){
    const {house}=this,{path,angle,pitch,index}=this.target,left=path?path.length-this.walked:0;
    let heading=angle,tilt=pitch;
    if(left>.5){
      const [x,z]=along(path,this.walked+Math.min(left,110)),eye=house.eye;
      if(left>130&&Math.hypot(x-eye.x,z-eye.z)>5){heading=Math.atan2(x-eye.x,eye.z-z);tilt=-.07}
      const off=Math.abs(turn(house.angle,heading));
      // Turn first, then walk. Slow down before the next stop.
      const wish=PACE*(left>130?Math.max(.08,Math.cos(Math.min(1.5,off))):.75)*Math.min(1,.12+left/90);
      this.speed+=(wish-this.speed)*(1-Math.exp(-3*dt));
      this.walked=Math.min(path.length,this.walked+this.speed*dt);
      const [u,v]=along(path,this.walked);eye.set(u,EYE,v);
      this.enter(house.parts.findIndex(p=>inside(p.pts,u,v)))
    }else{
      // Look around the room before moving on.
      this.stay+=dt;
      if(this.room!==index)this.enter(index);
      heading=angle+.5*Math.sin(Math.min(1,this.stay/STAY)*Math.PI*2);
      if(this.still)heading=angle;
      if(this.stay>=STAY)this.advance()
    }
    const k=1-Math.exp(-2.6*dt);
    if(!this.still){house.angle+=turn(house.angle,heading)*k;house.pitch+=(tilt-house.pitch)*k}
    for(const leaf of this.doors){
      const close=Math.hypot(house.eye.x-leaf.x,house.eye.z-leaf.z)<REACH;
      this.swing(leaf,Math.max(0,Math.min(1,leaf.open+(close?dt:-dt)*2)))
    }
    this.blend(dt)
  }
  glideOver(dt){
    const {house,T}=this;
    this.stay+=dt;
    const k=this.still?1:smooth(this.stay/1.5);
    house.frame=new T.Box3(this.from.min.clone().lerp(this.to.min,k),this.from.max.clone().lerp(this.to.max,k));
    if(!this.still)house.angle+=.28*dt;
    if(this.stay>=STAY)this.advance()
  }
  step=now=>{
    const {house}=this,dt=Math.min(.1,Math.max(0,(now-(this.last??now))/1000));this.last=now;
    // The model was replaced in the meantime, for example by another administrator.
    if(this.parts&&house.parts!==this.parts){this.close();return}
    this.frame=requestAnimationFrame(this.step);
    const {cover}=this;
    if(cover){
      const before=cover.time;cover.time+=dt;
      if(before<.5&&cover.time>=.5){
        this.veil.style.opacity=1;
        // Let the browser show the dark title before a longer build blocks it.
        if(!cover.shown){cover.shown=true;cover.time=.499;return}
        cover.change();this.last=null;
        if(this.ended)return
      }
      const hold=cover.title?1.1:0;
      this.veil.style.opacity=cover.time<.5?cover.time/.5:Math.max(0,1-(cover.time-.5-hold)/.6);
      if(cover.time>=1.1+hold){if(this.cover===cover)this.cover=null;this.veil.style.opacity=0}
      if(cover.time<.5||cover.time<.5+hold)return house.ready&&this.parts&&house.drawMovingCamera(now,true)
    }
    if(!this.target)return;
    if(this.glide)this.glideOver(dt);else this.walk(dt);
    house.drawMovingCamera(now,true)
  };
  stop(){if(!this.ended)this.finish()}
  finish(){
    const {house,back}=this;
    for(const leaf of this.doors||[])this.swing(leaf,0);
    this.close();
    house.frame=null;
    if(!house.restoreView(back,true)){house.eye=null;house.site?house.garden(0):house.leave()}
    if(house.heatmap!==this.heat){house.heatmap=this.heat;house.updateHeatmap(true)}
    house.finishMotion();
    house.$('#tourStart').focus({preventScroll:true})
  }
  close(){
    this.ended=true;cancelAnimationFrame(this.frame);
    window.removeEventListener('keydown',this.key,true);
    this.house.$('main').classList.remove('touring');this.bar.hidden=true;this.veil.style.opacity=0;
    this.house.tour=null
  }
}
