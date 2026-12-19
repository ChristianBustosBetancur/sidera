// Canvas 2D, orthographic-inspired perspective, one clock per panel.
// The six legacy scenes continue to use the existing CourseObject.
/* global matchMedia, document, Image, URL, requestAnimationFrame, cancelAnimationFrame, IntersectionObserver, ResizeObserver, devicePixelRatio */
import {courseSpec} from './catalog.mjs';
import {buildScene} from './scenes.mjs';
import {clamp,ry,dot,unit} from './geometry.mjs';
const LIVE=new Set(['1000019-M','3006934','1000020-M','3009754','3010589','3007865','3007866','1000018-M']);
export function createCatalogRuntime({playing,assetBase,portraitSource}={}){
 const motion=matchMedia('(prefers-reduced-motion: reduce)'),states=new Map(),images=new Map();let active=playing??!motion.matches,raf=0,last=0,disposed=false;
 function imageFor(code,view){
  const key=code+'/'+view;
  if(!images.has(key)){
   const image=new Image();
   images.set(key,image);
   image.addEventListener('load',()=>{for(const state of states.values())if(state.spec.code===code&&state.visible){state.dirty=true;request();}});
   image.src=portraitSource?.(code,view)??new URL(code+'-'+view+'.webp',assetBase??new URL('/sidera/portraits/',document.baseURI)).href;
  }
  return images.get(key);
 }
 function project(s,p,character){
   let [x,y,z]=p;if(character)y-=1.37;let a=s.yaw+(active?Math.sin(s.phase*.44)*.045:0),b=s.pitch;let [X,Y,Z]=ry([x,y,z],a),py=Y*Math.cos(b)-Z*Math.sin(b),D=Y*Math.sin(b)+Z*Math.cos(b),k=1+D*.043;
   let scale=Math.min(s.w/(character?3.80:3.75),s.h/(character?3.55:3.65));return [s.w*.5+X*scale*k,s.h*.49-py*scale*k,D,scale];
 }
 function transformed(s,geo){
  if(s.spec.kind!=='character'||geo.character)return geo;
  // The extra pioneers use the same 3D object scaled into a compact companion sculpture.
  let pts=geo.f.flatMap(f=>f.v).concat(geo.lines.flatMap(l=>[l.a,l.b]));
  let min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(let p of pts)for(let i=0;i<3;i++){min[i]=Math.min(min[i],p[i]);max[i]=Math.max(max[i],p[i])}
  const sc=Math.min(1.48/(max[0]-min[0]||1),1.55/(max[1]-min[1]||1),1.45/(max[2]-min[2]||1));
  const T=p=>[(p[0]-(min[0]+max[0])/2)*sc+.91,(p[1]-min[1])*sc+.12,(p[2]-(min[2]+max[2])/2)*sc];
  return {f:geo.f.map(f=>({...f,v:f.v.map(T)})),lines:geo.lines.map(l=>({...l,a:T(l.a),b:T(l.b)})),labels:geo.labels.map(l=>({...l,p:T(l.p)})),h:geo.h.map(T),character:true};
 }
 function paint(s){
  if(s.w<1||s.h<1)return;let {ctx,w,h}=s,character=s.spec.kind==='character';let key=s.value+'|'+(s.spec.code==='3006993'?s.turn.toFixed(3):'')+'|'+(LIVE.has(s.spec.code)?s.phase.toFixed(3):'');
  if(!s.geometry||s.geometryKey!==key){s.geometry=transformed(s,buildScene(s.spec.code,{value:s.value,phase:s.phase,turn:s.turn}));s.geometryKey=key}
  const geo=s.geometry,projectP=p=>project(s,p,character);
  ctx.clearRect(0,0,w,h);
  function shadow(pos,rx,ry){let q=projectP(pos),scale=q[3];ctx.save();ctx.translate(q[0],q[1]);ctx.scale(scale*rx,scale*ry);let g=ctx.createRadialGradient(0,0,.04,0,0,1);g.addColorStop(0,'#353a262a');g.addColorStop(1,'#353a2600');ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore()}
  if(character){shadow([-.8,0,0],.61,.21);shadow([.91,0,0],.72,.20);let view=clamp(Math.round(1-s.yaw/.49),0,2),im=imageFor(s.spec.code,view);if(!im.complete||!im.naturalWidth)im=[0,1,2].map(v=>images.get(s.spec.code+'/'+v)).find(i=>i?.complete&&i.naturalWidth)??im;if(im.complete&&im.naturalWidth){let q=projectP([-.8,0,0]),H=q[3]*2.91,W=H*im.naturalWidth/im.naturalHeight;ctx.drawImage(im,q[0]-W/2,q[1]-H,W,H)}}
  else shadow([0,-1.25,0],1.4,.20);
  let a=s.yaw+(active?Math.sin(s.phase*.44)*.045:0),b=s.pitch,draws=[],light=unit([-.55,.85,.9]);
  const camNormal=n=>{let [x,y,z]=ry(n,a);return [x,y*Math.cos(b)-z*Math.sin(b),y*Math.sin(b)+z*Math.cos(b)]};
  for(let face of geo.f){let n=camNormal(face.n);if(n[2]<-.035)continue;let p=face.v.map(projectP),z=p.reduce((s,p)=>s+p[2],0)/p.length,shade=clamp(.82+dot(unit(n),light)*.27,.56,1.15);let col=face.col.map(v=>Math.round(clamp(v*shade,0,255)));draws.push({p,z,col})}
  for(let l of geo.lines){let p=[projectP(l.a),projectP(l.b)];draws.push({p,z:(p[0][2]+p[1][2])/2+.008,col:l.c,width:l.width})}
  for(let l of geo.labels){let p=projectP(l.p);draws.push({p,z:p[2]+.04,text:l.text})}
  draws.sort((a,b)=>a.z-b.z);
  for(let d of draws){if(d.text!==undefined){ctx.font='600 10px monospace';ctx.textAlign='center';ctx.textBaseline='middle';ctx.strokeStyle='#fbfbf5';ctx.lineWidth=2.2;ctx.strokeText(String(d.text),d.p[0],d.p[1]);ctx.fillStyle='#30342a';ctx.fillText(String(d.text),d.p[0],d.p[1]);continue}ctx.beginPath();for(const [i,p] of d.p.entries()){if(i)ctx.lineTo(p[0],p[1]);else ctx.moveTo(p[0],p[1]);}let color='rgb('+d.col.join(',')+')';ctx.strokeStyle=color;if(d.width){ctx.lineWidth=d.width;ctx.stroke()}else{ctx.closePath();ctx.fillStyle=color;ctx.fill();ctx.lineWidth=.5;ctx.stroke()}}
  s.hit=geo.h.map(projectP);s.prop=projectP(character?[.91,.8,0]:[0,0,0]);s.dirty=false;
 }
 function request(){if(!raf&&!disposed&&!document.hidden&&[...states.values()].some(s=>s.visible&&(active||s.dirty)))raf=requestAnimationFrame(tick)}
 function tick(now){raf=0;if(disposed||document.hidden)return;if(last&&now-last<40){request();return}let dt=last?Math.min(.08,(now-last)/1000):.04;last=now;for(let s of states.values())if(s.visible){if(active){s.phase+=dt;s.turn+=(s.turnTarget-s.turn)*Math.min(1,dt*9);}if(active||s.dirty)paint(s)}request()}
 const io=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{
  for(const entry of entries){
   const state=states.get(entry.target);
   if(!state)continue;
   state.visible=entry.isIntersecting;
   if(state.visible)resize(state);
   else{
    // Free the bitmap while retaining camera angle and interaction state.
    state.canvas.width=0;
    state.canvas.height=0;
    state.w=state.h=0;
   }
  }
  if(![...states.values()].some(s=>s.visible)&&raf){cancelAnimationFrame(raf);raf=0;last=0;}
  request();
 }):null;
 const ro=typeof ResizeObserver==='function'?new ResizeObserver(entries=>{for(let e of entries){let s=states.get(e.target);if(s)resize(s)}}):null;
 function resize(s){if(!s.visible)return;let r=s.canvas.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,1.5);s.w=r.width;s.h=r.height;s.canvas.width=Math.round(r.width*d);s.canvas.height=Math.round(r.height*d);s.ctx.setTransform(d,0,0,d,0,0);s.dirty=true;paint(s);request()}
 const visibility=()=>{if(document.hidden){if(raf)cancelAnimationFrame(raf);raf=0}else{last=0;request()}};
 document.addEventListener('visibilitychange',visibility);const motionChange=e=>setPlaying(!e.matches);motion.addEventListener?.('change',motionChange);
 function setPlaying(v){active=!!v;last=0;if(!active){if(raf)cancelAnimationFrame(raf);raf=0;for(let s of states.values()){s.turn=s.turnTarget;s.dirty=true;if(s.visible)paint(s)}}else request()}
 function mount(canvas,{code,onChange}={}){
  if(disposed)throw Error('Runtime destruido');const spec=courseSpec(code);if(!spec)throw Error('Código desconocido: '+code);
  if(spec.kind==='legacy')throw Error('Usar la figura original: '+code);
  if(states.has(canvas))throw Error('Canvas ya montado');const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas 2D no disponible');const s={canvas,ctx,spec,visible:!io,w:0,h:0,value:spec.code==='3006993'?0:.5,phase:0,turn:0,turnTarget:0,yaw:spec.kind==='character'?-.36:.48,pitch:spec.kind==='character'?.24:.42,dirty:true,hit:[],prop:null};states.set(canvas,s);
  function change(v,turnDelta){let old=s.value;s.value=clamp(Number(v)||0,0,1);if(spec.code==='3006993'){s.turnTarget+=turnDelta??Math.round((s.value-old)*4);if(!active)s.turn=s.turnTarget;else s.turn+=.1*(s.turnTarget-s.turn)}s.dirty=true;if(s.visible)paint(s);onChange?.({value:s.value,code:spec.code,concept:spec.concept});request()}
  function tap(){if(spec.code==='3006993')change((s.value+.25)%1,1);else change((s.value+.125)%1.001)}
  let drag=null;
  const handlers={
    pointerdown(e){let r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;let near=s.hit.some(p=>Math.hypot(x-p[0],y-p[1])<26),prop=spec.kind==='character'?x>(s.prop?.[0]??s.w*.7)-23:near||Math.hypot(x-s.w*.5,y-s.h*.49)<Math.min(s.w,s.h)*.29;drag={x:e.clientX,y:e.clientY,value:s.value,yaw:s.yaw,pitch:s.pitch,prop,moved:false,step:0};canvas.setPointerCapture?.(e.pointerId)},
    pointermove(e){if(!drag)return;let dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.hypot(dx,dy)>5)drag.moved=true;if(!drag.moved)return;if(drag.prop){if(spec.code==='3006993'){let step=Math.round(dx/23);if(step!==drag.step){change((s.value+(step-drag.step)*.25+1)%1,step-drag.step);drag.step=step}}else change(drag.value+dx/Math.max(85,s.w*.55)-dy/Math.max(100,s.h*1.4))}else{s.yaw=clamp(drag.yaw+dx*.013,spec.kind==='character'?-.65:-Math.PI,spec.kind==='character'?.65:Math.PI);s.pitch=clamp(drag.pitch-dy*.004,.08,.65);s.dirty=true;if(s.visible)paint(s);request()}},
    pointerup(){if(drag&&!drag.moved)tap();drag=null},pointercancel(){drag=null},lostpointercapture(){drag=null},
    keydown(e){if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();change(s.value+(e.key==='ArrowRight'?.125:-.125),e.key==='ArrowRight'?1:-1)}else if(e.key===' '||e.key==='Enter'){e.preventDefault();tap()}}
  };
  for(let k in handlers)canvas.addEventListener(k,handlers[k]);canvas.style.touchAction='pan-y';canvas.tabIndex=0;canvas.setAttribute('role','img');canvas.setAttribute('aria-label',spec.name+'. '+spec.concept+'. '+spec.interaction+' Toca o arrastra para modificar; flechas para cambiar el parámetro.');io?.observe(canvas);ro?.observe(canvas);resize(s);if(!io)s.visible=true;request();
  s.cleanup=()=>{for(let k in handlers)canvas.removeEventListener(k,handlers[k]);canvas.removeAttribute('tabindex');io?.unobserve(canvas);ro?.unobserve(canvas);states.delete(canvas);if(!states.size&&raf){cancelAnimationFrame(raf);raf=0}};return {setValue:change,getValue:()=>s.value,destroy:s.cleanup};
 }
 function destroy(){if(disposed)return;disposed=true;if(raf)cancelAnimationFrame(raf);for(let s of [...states.values()]){s.cleanup?.()}states.clear();io?.disconnect();ro?.disconnect();document.removeEventListener('visibilitychange',visibility);motion.removeEventListener?.('change',motionChange);images.clear()}
 return {mount,setPlaying,destroy};
}
