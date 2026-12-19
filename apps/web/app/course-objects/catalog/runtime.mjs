// Canvas 2D, orthographic-inspired perspective, one clock per panel.
// The six original figures continue to use their shared CourseObject runtime.
/* global matchMedia, document, Image, URL, requestAnimationFrame, cancelAnimationFrame, IntersectionObserver, ResizeObserver, devicePixelRatio */
import {courseSpec} from './catalog.mjs';
import {buildScene} from './scenes.mjs';
import {clamp,ry,sub,mul,add,dot,unit,cross} from './geometry.mjs';
import {MOTION_PROFILES,motionValue} from './motion-profiles.mjs';
const LIVE=new Set(Object.keys(MOTION_PROFILES).filter(code=>MOTION_PROFILES[code].kind==='live'));
const SPECIAL=new Set(['3010393','3010435','3006993']);
const smoothstep=x=>x*x*(3-2*x);

export function createCatalogRuntime({playing,assetBase,portraitSource}={}){
 const motion=matchMedia('(prefers-reduced-motion: reduce)'),states=new Map(),images=new Map();let requested=playing??true,active=requested&&!motion.matches,raf=0,last=0,disposed=false;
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
   let [x,y,z]=p;if(character)y-=1.37;let a=s.yaw,b=s.pitch;let [X,Y,Z]=ry([x,y,z],a),py=Y*Math.cos(b)-Z*Math.sin(b),D=Y*Math.sin(b)+Z*Math.cos(b),k=1+D*.043;
   let scale=Math.min(s.w/(character?3.80:3.75),s.h/(character?3.55:3.65));return [s.w*.5+X*scale*k,s.h*.49-py*scale*k,D,scale];
 }
 function transformed(s,geo){
  if(s.spec.kind!=='character'||geo.character)return geo;
  // The extra pioneers use the same 3D object scaled into a compact companion sculpture.
  // Stable framing keeps the portrait and companion anchor fixed while the object moves.
  if(!s.companionBounds){
    const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
    const include=g=>{for(const p of g.f.flatMap(f=>f.v).concat(g.lines.flatMap(l=>[l.a,l.b])))for(let i=0;i<3;i++){min[i]=Math.min(min[i],p[i]);max[i]=Math.max(max[i],p[i])}};
    include(geo);
    for(let k=0;k<=7;k++)include(buildScene(s.spec.code,{value:k/7,phase:0}));
    s.companionBounds={min,max};
  }
  let {min,max}=s.companionBounds;
  const isNewton=s.spec.code==='1000019-M';
  if(isNewton){min=[-1.36,-.79,-.25];max=[1.36,1.10,.25]}
  const sc=Math.min(1.48/(max[0]-min[0]||1),1.55/(max[1]-min[1]||1),1.45/(max[2]-min[2]||1));
  const T=p=>[(p[0]-(min[0]+max[0])/2)*sc+.91,(p[1]-min[1])*sc+.12,(p[2]-(min[2]+max[2])/2)*sc];
  return {f:geo.f.map(f=>({...f,v:f.v.map(T)})),lines:geo.lines.map(l=>({...l,a:T(l.a),b:T(l.b)})),labels:geo.labels.map(l=>({...l,p:T(l.p)})),h:geo.h.map(T),character:true};
 }
 function paint(s){
  if(s.w<1||s.h<1)return;let {ctx,w,h}=s,character=s.spec.kind==='character';let profile=MOTION_PROFILES[s.spec.code],isSpecial=SPECIAL.has(s.spec.code);
  let value=motionValue(profile,s.value,s.autoClock,s.gain);
  let t=s.autoClock/3.4,turn=s.turn+(s.spec.code==='3006993'?s.gain*(Math.floor(t)+smoothstep(clamp((t%1-.24)/.52,0,1))):0);
  const phase=LIVE.has(s.spec.code)?s.phase:0;
  const timeKey=((isSpecial&&s.spec.code!=='3006993')||LIVE.has(s.spec.code))?Math.round(s.autoClock*15):0;
  const valKey=profile?.kind==='step'&&s.gain===1?Math.round(value*profile.steps)/profile.steps:Math.round(value*120)/120,turnKey=Math.round(turn*120)/120;
  let key=valKey+'|'+(s.spec.code==='3006993'?turnKey:'')+'|'+timeKey+'|'+(isSpecial&&s.spec.code!=='3006993'?Math.round(s.gain*20):0);
  if(!s.geometry||s.geometryKey!==key){
    let geo;
    if(s.spec.code==='3006993'){
      const base=s.baseGeo??(s.baseGeo=buildScene(s.spec.code,{value:0,phase:0,turn:0}));
      const a=turnKey*Math.PI/2,axis=[0,-Math.sin(.25),Math.cos(.25)],center=[.93,1.02,.04],co=Math.cos(a),si=Math.sin(a);
      const rotate=p=>add(add(mul(p,co),mul(cross(axis,p),si)),mul(axis,dot(axis,p)*(1-co)));
      const T=p=>add(center,rotate(sub(p,center)));
      geo={...base,f:base.f.slice(0,base.fixedCount).concat(base.f.slice(base.fixedCount).map(f=>({...f,n:rotate(f.n),v:f.v.map(T)}))),labels:base.labels.map(l=>({...l,p:T(l.p)})),h:base.h.map(T)};
    }else if(s.spec.code==='1000018-M'){
      if(!s.baseGeo||s.baseKey!==valKey){s.baseGeo=buildScene(s.spec.code,{value:valKey,phase:0});s.baseKey=valKey;}
      const base=s.baseGeo,k=.35+valKey*.65,a=phase*(1.05/(1+k*.3))+.8,orbit=.47,
       x=orbit*Math.cos(a),z=orbit*Math.sin(a),target=[.93+x,.78-.59*k*Math.exp(-(x*x+z*z)/.22)-.33*z+.12,z],
       delta=sub(target,base.h[1]);
      geo={...base,f:base.f.slice(0,base.fixedCount).concat(base.f.slice(base.fixedCount).map(f=>({...f,v:f.v.map(p=>add(p,delta))}))),h:[base.h[0],target]};
    }else geo=buildScene(s.spec.code,{value:valKey,phase,turn:turnKey,auto:s.autoClock,gain:s.gain});
    s.geometry=transformed(s,geo);s.geometryKey=key;
  }
  else if(!s.dirty)return;
  s.visualValue=value;s.visualTurn=turn;
  const geo=s.geometry,projectP=p=>project(s,p,character);
  ctx.clearRect(0,0,w,h);
  function shadow(pos,rx,ry){let q=projectP(pos),scale=q[3];ctx.save();ctx.translate(q[0],q[1]);ctx.scale(scale*rx,scale*ry);let g=ctx.createRadialGradient(0,0,.04,0,0,1);g.addColorStop(0,'#353a262a');g.addColorStop(1,'#353a2600');ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore()}
  if(character){shadow([-.8,0,0],.61,.21);shadow([.91,0,0],.72,.20);let view=clamp(Math.round(1-s.yaw/.49),0,2),im=imageFor(s.spec.code,view);if(!im.complete||!im.naturalWidth)im=[0,1,2].map(v=>images.get(s.spec.code+'/'+v)).find(i=>i?.complete&&i.naturalWidth)??im;if(im.complete&&im.naturalWidth){let q=projectP([-.8,0,0]),H=q[3]*2.91,W=H*im.naturalWidth/im.naturalHeight;ctx.drawImage(im,q[0]-W/2,q[1]-H,W,H)}}
  else shadow([0,-1.25,0],1.4,.20);
  let a=s.yaw,b=s.pitch,draws=[],light=unit([-.55,.85,.9]);
  const camNormal=n=>{let [x,y,z]=ry(n,a);return [x,y*Math.cos(b)-z*Math.sin(b),y*Math.sin(b)+z*Math.cos(b)]};
  for(let face of geo.f){let n=camNormal(face.n);if(n[2]<-.035)continue;let p=face.v.map(projectP),z=p.reduce((s,p)=>s+p[2],0)/p.length,shade=clamp(.82+dot(unit(n),light)*.27,.56,1.15);let col=face.col.map(v=>Math.round(clamp(v*shade,0,255)));draws.push({p,z,col})}
  for(let l of geo.lines){let p=[projectP(l.a),projectP(l.b)];draws.push({p,z:(p[0][2]+p[1][2])/2+.008,col:l.c,width:l.width})}
  for(let l of geo.labels){let p=projectP(l.p);draws.push({p,z:p[2]+.04,text:l.text})}
  draws.sort((a,b)=>a.z-b.z);
  for(let d of draws){if(d.text!==undefined){ctx.font='600 10px monospace';ctx.textAlign='center';ctx.textBaseline='middle';ctx.strokeStyle='#fbfbf5';ctx.lineWidth=2.2;ctx.strokeText(String(d.text),d.p[0],d.p[1]);ctx.fillStyle='#30342a';ctx.fillText(String(d.text),d.p[0],d.p[1]);continue}ctx.beginPath();for(const [i,p] of d.p.entries()){if(i)ctx.lineTo(p[0],p[1]);else ctx.moveTo(p[0],p[1]);}let color='rgb('+d.col.join(',')+')';ctx.strokeStyle=color;if(d.width){ctx.lineWidth=d.width;ctx.stroke()}else{ctx.closePath();ctx.fillStyle=color;ctx.fill();ctx.lineWidth=.5;ctx.stroke()}}
  s.hit=geo.h.map(projectP);s.prop=projectP(character?[.91,.8,0]:[0,0,0]);s.dirty=false;
 }
 function request(){if(!raf&&!disposed&&!document.hidden&&[...states.values()].some(s=>s.visible&&(active||s.dirty)))raf=requestAnimationFrame(tick)}
 function tick(now){raf=0;if(disposed||document.hidden)return;if(last&&now-last<49){request();return}let dt=last?Math.min(.08,(now-last)/1000):.04;last=now;for(let s of states.values())if(s.visible){if(active){s.visibleClock+=dt;const want=!s.interacting&&s.visibleClock>=s.holdUntil?1:0;if(s.spec.code==='3006993'&&!want){/* freeze at current orientation until the manual turn */}else s.gain+=(want-s.gain)*Math.min(1,dt*3.2);if(Math.abs(want-s.gain)<.015)s.gain=want;
        if(want||s.gain>0&&s.spec.code!=='3006993'){s.autoClock+=dt*s.gain;s.phase+=dt*s.gain;}
        s.turn+=(s.turnTarget-s.turn)*Math.min(1,dt*9);}
       if(active||s.dirty)paint(s)}request()}
 const io=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{for(let e of entries){let s=states.get(e.target);if(s){s.visible=e.isIntersecting;if(s.visible)resize(s);else{s.canvas.width=0;s.canvas.height=0;s.w=s.h=0;}}}if(![...states.values()].some(s=>s.visible)&&raf){cancelAnimationFrame(raf);raf=0;last=0}request()}):null;
 const ro=typeof ResizeObserver==='function'?new ResizeObserver(entries=>{for(let e of entries){let s=states.get(e.target);if(s)resize(s)}}):null;
 function resize(s){if(!s.visible)return;let r=s.canvas.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,1.5);s.w=r.width;s.h=r.height;s.canvas.width=Math.round(r.width*d);s.canvas.height=Math.round(r.height*d);s.ctx.setTransform(d,0,0,d,0,0);s.dirty=true;if(s.visible&&!document.hidden)paint(s);request()}
 const visibility=()=>{if(document.hidden){if(raf)cancelAnimationFrame(raf);raf=0}else{last=0;request()}};
 document.addEventListener('visibilitychange',visibility);const motionChange=()=>applyPlaying();motion.addEventListener?.('change',motionChange);
 function setPlaying(v){requested=!!v;applyPlaying()}
 function applyPlaying(){active=requested&&!motion.matches;last=0;if(!active){if(raf)cancelAnimationFrame(raf);raf=0;for(let s of states.values()){s.dirty=true;if(motion.matches)s.gain=0;if(s.visible&&!document.hidden)paint(s)}}else request()}
 function mount(canvas,{code,onChange}={}){
  if(disposed)throw Error('Runtime destruido');const spec=courseSpec(code);if(!spec)throw Error('Código desconocido: '+code);
  if(spec.kind==='legacy')throw Error('Usar la figura original: '+code);
  if(states.has(canvas))throw Error('Canvas ya montado');const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas 2D no disponible');const s={canvas,ctx,spec,visible:!io,w:0,h:0,autoClock:0,visibleClock:0,holdUntil:0,interacting:false,gain:active?1:0,visualValue:.5,value:spec.code==='3006993'?0:.5,phase:0,turn:0,turnTarget:0,yaw:spec.kind==='character'?-.36:.48,pitch:spec.kind==='character'?.24:.42,dirty:true,hit:[],prop:null};states.set(canvas,s);
  function change(v,turnDelta){s.holdUntil=s.visibleClock+2.1;s.gain=0;let old=s.value;s.value=clamp(Number(v)||0,0,1);if(spec.code==='3006993'){s.turn=s.visualTurn??s.turn;s.turnTarget=Math.round(s.turn)+(turnDelta??Math.round((s.value-old)*4));s.autoClock=0;if(!active)s.turn=s.turnTarget;else s.turn+=.1*(s.turnTarget-s.turn)}s.dirty=true;if(s.visible&&!document.hidden)paint(s);onChange?.({value:s.value,code:spec.code,concept:spec.concept});request()}
  function tap(){if(spec.code==='3006993')change((s.value+.25)%1,1);else change((s.value+.125)%1.001)}
  let drag=null;
  const handlers={
    pointerdown(e){let r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;let near=s.hit.some(p=>Math.hypot(x-p[0],y-p[1])<26),prop=spec.kind==='character'?x>(s.prop?.[0]??s.w*.7)-23:near||Math.hypot(x-s.w*.5,y-s.h*.49)<Math.min(s.w,s.h)*.29;s.interacting=true;s.holdUntil=s.visibleClock+2.1;drag={x:e.clientX,y:e.clientY,value:s.visualValue,yaw:s.yaw,pitch:s.pitch,prop,moved:false,step:0};if(e.pointerType!=='touch')canvas.setPointerCapture?.(e.pointerId);drag.touch=e.pointerType==='touch'},
    pointermove(e){if(!drag)return;let dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(drag.touch&&!drag.moved&&Math.abs(dy)>9&&Math.abs(dy)>Math.abs(dx)){drag=null;s.interacting=false;s.holdUntil=s.visibleClock+2.1;return}if(Math.hypot(dx,dy)>5){if(!drag.moved&&drag.touch)canvas.setPointerCapture?.(e.pointerId);drag.moved=true;}if(!drag.moved)return;if(drag.prop){if(spec.code==='3006993'){let step=Math.round(dx/23);if(step!==drag.step){change((s.value+(step-drag.step)*.25+1)%1,step-drag.step);drag.step=step}}else change(drag.value+dx/Math.max(85,s.w*.55)-dy/Math.max(100,s.h*1.4))}else{s.yaw=clamp(drag.yaw+dx*.013,spec.kind==='character'?-.65:-Math.PI,spec.kind==='character'?.65:Math.PI);s.pitch=clamp(drag.pitch-dy*.004,.08,.65);s.dirty=true;if(s.visible)paint(s);request()}},
    pointerup(){if(drag&&!drag.moved)tap();drag=null;s.interacting=false;s.holdUntil=s.visibleClock+2.1},pointercancel(){drag=null;s.interacting=false;s.holdUntil=s.visibleClock+2.1},lostpointercapture(){drag=null;s.interacting=false;s.holdUntil=s.visibleClock+2.1},
    keydown(e){if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();change(s.value+(e.key==='ArrowRight'?.125:-.125),e.key==='ArrowRight'?1:-1)}else if(e.key===' '||e.key==='Enter'){e.preventDefault();tap()}}
  };
  for(let k in handlers)canvas.addEventListener(k,handlers[k]);canvas.tabIndex=0;canvas.setAttribute('role','img');canvas.setAttribute('aria-label',spec.name+'. '+spec.concept+'. '+spec.interaction+' Toca o arrastra para modificar; flechas para cambiar el parámetro.');io?.observe(canvas);ro?.observe(canvas);resize(s);if(!io)s.visible=true;request();
  s.cleanup=()=>{for(let k in handlers)canvas.removeEventListener(k,handlers[k]);canvas.removeAttribute('tabindex');io?.unobserve(canvas);ro?.unobserve(canvas);states.delete(canvas);if(!states.size&&raf){cancelAnimationFrame(raf);raf=0}};return {setValue:change,getValue:()=>s.value,destroy:s.cleanup};
 }
 function destroy(){if(disposed)return;disposed=true;if(raf)cancelAnimationFrame(raf);for(let s of [...states.values()]){s.cleanup?.()}states.clear();io?.disconnect();ro?.disconnect();document.removeEventListener('visibilitychange',visibility);motion.removeEventListener?.('change',motionChange);images.clear()}
 return {mount,setPlaying,destroy};
}
