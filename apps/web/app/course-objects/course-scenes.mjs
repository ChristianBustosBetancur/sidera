// Sidera course objects. Adaptation of approved Canvas 2D gallery.
// No academic data, framework, network, or external dependency.
/* global matchMedia, IntersectionObserver, ResizeObserver, requestAnimationFrame, cancelAnimationFrame, devicePixelRatio, document */
export { COURSE_SCENE_BY_CODE, sceneForCourseCode } from './course-scene-codes.mjs';
const C={acid:[183,225,78],lilac:[167,145,239],gray:[191,195,182],ink:[92,98,81],pale:[218,221,210]};
  const facesIdx=[[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]],shade=[.65,.9,.78,.96,.62,1.14];
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), add=(a,b)=>a.map((v,i)=>v+b[i]), sub=(a,b)=>a.map((v,i)=>v-b[i]), mul=(a,k)=>a.map(v=>v*k), norm=a=>Math.hypot(...a), unit=a=>mul(a,1/(norm(a)||1)), cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const fmt=(n,d=2)=>Number(n).toLocaleString('es-CO',{minimumFractionDigits:d,maximumFractionDigits:d});
  const specs=[
    {title:'Cálculo diferencial',sub:'Tangente',label:'Punto x',min:-1.5,max:1.5,step:.05,value:.75,hint:'Arrastra el cubo lila para mover la tangente.'},
    {title:'Cálculo integral',sub:'Sumas de Riemann',label:'Rectángulos n',min:3,max:24,step:1,value:8,hint:'Toca los bloques verdes para refinar la partición.'},
    {title:'Álgebra lineal',sub:'Transformación lineal',label:'Escala horizontal',min:.55,max:1.45,step:.05,value:1.25,hint:'Arrastra el segmento lila para transformar el círculo en una elipse.'},
    {title:'Geometría vectorial y analítica',sub:'Proyección ortogonal',label:'Ángulo θ',min:10,max:170,step:1,value:55,hint:'Arrastra el extremo lila para girar el vector.'},
    {title:'Ecuaciones diferenciales',sub:'Campo de direcciones',label:'Coeficiente k',min:-.65,max:.65,step:.05,value:.45,hint:'Arrastra el extremo lila para alterar el crecimiento.'},
    {title:'Introducción a la teoría de grafos',sub:'Camino mínimo',label:'Destino',min:2,max:7,step:1,value:6,hint:'Toca un vértice de B a G para buscar desde A.'}
  ];
export const COURSE_SCENE_IDS=Object.freeze(['differential','integral','linear-algebra','vector-geometry','differential-equations','graph-theory']);
export const COURSE_SCENE_SPECS=Object.freeze(Object.fromEntries(COURSE_SCENE_IDS.map((id,i)=>[id,Object.freeze({...specs[i]})])));
/** Create one runtime per panel; every canvas shares a single RAF and observers. */
export function createCourseSceneRuntime({playing:initialPlaying}={}){
  const motionMedia=matchMedia('(prefers-reduced-motion: reduce)');
  let requested=initialPlaying??true,playing=requested&&!motionMedia.matches,raf=0,last=0,disposed=false;
  const states=[];
  function publish(s){
    const detail={value:s.value,readout:s.readout??'',route:s.routeText??'',parameter:s.spec.label,displayValue:s.i===5?String.fromCharCode(64+Math.round(s.value)):fmt(s.value,s.spec.step===1?0:2)+(s.i===3?'°':'')};
    const key=JSON.stringify(detail);if(key!==s.lastPublished){s.lastPublished=key;s.onChange?.(detail)}
  }
  // Same cube face shading, depth sorting and perspective as Spatial Playground.
  function renderer(s){
    const ctx=s.ctx,w=s.w,h=s.h,scale=Math.min(w*.25,h*.265),primitives=[],handles=[],tracks=[],labels=[];
    const a=s.yaw,b=s.pitch;
    const project=p=>{let [x,y,z]=p;const X=x*Math.cos(a)-z*Math.sin(a),Z=x*Math.sin(a)+z*Math.cos(a),Y=y*Math.cos(b)-Z*Math.sin(b),D=y*Math.sin(b)+Z*Math.cos(b),k=1+D*.055;return [w*.5+X*scale*k,h*.47-Y*scale*k,D]};
    function poly(v,c,opacity=1,hit=null){const ps=v.map(project);primitives.push({kind:'face',p:ps,z:ps.reduce((sum,p)=>sum+p[2],0)/ps.length,c,opacity,hit})}
    function box(center,size,color,transform=p=>p,hit=null){const v=[];for(const z of [-1,1])for(const y of [-1,1])for(const x of [-1,1])v.push(transform(add(center,[x*size[0],y*size[1],z*size[2]])));for(let i=0;i<6;i++)poly(facesIdx[i].map(k=>v[k]),color.map(c=>Math.min(255,Math.round(c*shade[i]))),1,hit)}
    function beam(p,q,r,color){const d=sub(q,p);if(norm(d)<1e-4)return;const u=unit(d),v=unit(cross(u,Math.abs(u[1])<.9?[0,1,0]:[1,0,0])),n=cross(u,v),m=mul(add(p,q),.5);box([0,0,0],[norm(d)/2,r,r],color,l=>add(m,add(mul(u,l[0]),add(mul(v,l[1]),mul(n,l[2])))))}
    function line(p,q,color=C.gray,width=1,opacity=1){const ps=[project(p),project(q)];primitives.push({kind:'line',p:ps,z:(ps[0][2]+ps[1][2])/2,c:color,width,opacity})}
    function path(pts,color,r=.035){for(let i=1;i<pts.length;i++)beam(pts[i-1],pts[i],r,color)}
    function track(p,value){const q=project(p);tracks.push({x:q[0],y:q[1],value})}
    function target(p,id){const q=project(p);handles.push({x:q[0],y:q[1],id,depth:q[2]})}
    function marker(p,id,r=.12){box(p,[r,r,r],C.lilac);target(p,id)}
    function label(p,text,dx=0,dy=-14){const q=project(p);labels.push({p:q,text,dx,dy})}
    function floor(y=-1.05){for(let i=-2;i<=2;i++){const t=i*.7;line([-1.4,y,t],[1.4,y,t],C.gray,.7,.45);line([t,y,-1.4],[t,y,1.4],C.gray,.7,.45)}}
    function axes(y=-.95){line([-1.8,y,0],[1.8,y,0],C.ink,1.2,.75);line([0,y,0],[0,1.5,0],C.ink,1.2,.75)}
    function flush(){ctx.clearRect(0,0,w,h);ctx.beginPath();ctx.ellipse(w*.5,h*.91,scale*1.76,8,0,0,Math.PI*2);ctx.fillStyle='#232a1710';ctx.fill();primitives.sort((a,b)=>a.z-b.z);for(const f of primitives){ctx.beginPath();f.p.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.globalAlpha=f.opacity;const rgb='rgb('+f.c.join(',')+')';if(f.kind==='face'){ctx.closePath();ctx.fillStyle=rgb;ctx.fill();ctx.strokeStyle='#222a1918';ctx.lineWidth=.65;ctx.stroke()}else{ctx.strokeStyle=rgb;ctx.lineWidth=f.width;ctx.stroke()}}ctx.globalAlpha=1;ctx.font="bold 11px monospace";ctx.textAlign="center";ctx.textBaseline="middle";const occupied=[];for(const l of labels.sort((a,b)=>b.p[2]-a.p[2])){let x=clamp(l.p[0]+l.dx,10,w-10),y=clamp(l.p[1]+l.dy,8,h-8);for(const shift of [0,-12,12,-24,24]){const q=clamp(y+shift,8,h-8);if(!occupied.some(p=>Math.abs(p.x-x)<14&&Math.abs(p.y-q)<13)){y=q;break}}occupied.push({x,y});ctx.lineWidth=3;ctx.strokeStyle="#fbfbf5";ctx.strokeText(l.text,x,y);ctx.fillStyle="#171914";ctx.fillText(l.text,x,y)}s.handles=handles;s.tracks=tracks;s.hitFaces=primitives.filter(f=>f.hit!==null&&f.hit!==undefined);}
    return {box,beam,line,path,marker,target,track,label,floor,axes,poly,flush};
  }
  const graphPoints=[[-1.3,.75,.5],[-.45,1.1,-.65],[-.55,-.7,.8],[.45,.35,.05],[1.35,.9,-.7],[1.25,-.65,.65],[.3,-1,-.8]];
  const graphEdges=[[0,1],[0,2],[1,3],[1,4],[2,3],[2,6],[3,4],[3,5],[4,5],[5,6]];
  function shortest(dest){const parent=Array(7).fill(-1),q=[0];parent[0]=0;for(let i=0;i<q.length;i++){const u=q[i];for(const [a,b] of graphEdges){const v=a===u?b:b===u?a:-1;if(v>=0&&parent[v]<0){parent[v]=u;q.push(v)}}}const p=[dest];while(p[0]!==0)p.unshift(parent[p[0]]);return p}
  function draw(s){
    const R=renderer(s),periods=[.80,0,.66,.60,.53,0],amps=[.65,0,.22,35,.27,0],
      v=clamp(s.display+amps[s.i]*s.gain*Math.sin(s.phase*periods[s.i]),s.spec.min,s.spec.max);
    const {box,beam,line,path,marker,floor,axes,poly}=R;
    if(s.i===0){
      const f=x=>.55*x*x-.9;axes(-.9);floor(-.96);
      const curve=Array.from({length:27},(_,i)=>{const x=-1.65+i*3.3/26;return [x,f(x),0]});path(curve,C.acid,.05);
      const x=v,y=f(x),m=1.1*x,half=.86/Math.sqrt(1+m*m);
      beam([x-half,y-m*half,.025],[x+half,y+m*half,.025],.039,C.lilac);
      line([x,-.9,0],[x,y,0],C.ink,1.1,.6);marker([x,y,.04],0,.13);R.label([x,y,.04],'P',0,-16);for(let j=0;j<=60;j++){const u=-1.5+j*.05;R.track([u,f(u),.04],u)}
      s.readout='m = '+fmt(1.1*s.value);
    }else if(s.i===1){
      const base=-1.05,f=x=>.55+.34*(x+.15)*(x+.15);
      floor(base-.02);axes(base);
      for(let i=0;i<s.bars.length;i++){const bar=s.bars[i];const cursor=((s.phase*.18)%1)*s.bars.length, pulse=s.gain*Math.exp(-Math.pow((i-cursor)/.95,2));
        // Keep each Riemann height, width and partition; light travels across the top.
        box([bar.x,base+bar.h/2,0],[bar.w*.45,bar.h/2,.31],C.acid.map(c=>Math.round(c+(255-c)*.23*pulse)),p=>p,i);}
      path(Array.from({length:33},(_,i)=>{let x=-1.5+3*i/32;return [x,base+f(x),.03]}),C.ink,.022);
      s.readout='Partición: '+s.bars.length+' rectángulos';
    }else if(s.i===2){
      // Circulo unitario segmentado sometido a la transformación (x,y) -> (v*x,y).
      // Cada vértice del anillo, y no solo su centro, se transforma con la misma matriz.
      const T=p=>[v*p[0],p[1],p[2]],N=18,outer=1.18,inner=.80,thick=.19;
      floor(-1.32);
      line([-1.7,0,-.29],[1.7,0,-.29],C.gray,.9,.68);line([0,-1.4,-.29],[0,1.4,-.29],C.gray,.9,.68);
      for(let j=0;j<48;j++){const a=j*2*Math.PI/48,b=(j+1)*2*Math.PI/48;line([Math.cos(a),Math.sin(a),-.32],[Math.cos(b),Math.sin(b),-.32],C.ink,.9,.54)}
      for(let i=0;i<N;i++){
        const a=i*2*Math.PI/N,half=Math.PI/N-.022,verts=[];
        for(const z of [-thick,thick])for(const radius of [inner,outer])for(const angle of [a-half,a+half])verts.push(T([radius*Math.cos(angle),radius*Math.sin(angle),z]));
        const color=i===0?C.lilac:C.acid;
        for(let j=0;j<6;j++)poly(facesIdx[j].map(k=>verts[k]),color.map(c=>Math.min(255,Math.round(c*shade[j]))));
      }
      R.target(T([.99,0,thick]),0);
      for(let j=0;j<=18;j++){const k=.55+j*.05;R.track([.99*k,0,thick],k)}
      s.readout='Escala horizontal '+fmt(s.value);
    }else if(s.i===3){
      const theta=v*Math.PI/180,o=[-.55,-.42,-.42],a=add(o,[1.5,0,0]),b=add(o,[1.25*Math.cos(theta),0,1.25*Math.sin(theta)]),p=[b[0],o[1],o[2]],sum=add(a,sub(b,o));
      floor(-.61);poly([o,a,sum,b],C.acid,.18);line(a,sum,C.ink,1.15,.55);line(b,sum,C.ink,1.15,.55);line(b,p,C.ink,1.1,.8);
      beam(o,a,.065,C.acid);box(a,[.10,.10,.10],C.acid);R.label(a,'a',7,-12);beam(o,b,.065,C.lilac);marker(b,0,.14);R.label(b,'b',0,-15);for(let j=10;j<=170;j+=2){const t=j*Math.PI/180;R.track(add(o,[1.25*Math.cos(t),0,1.25*Math.sin(t)]),j)}beam(o,p,.043,C.gray);box(p,[.073,.073,.073],C.gray);box(o,[.08,.08,.08],C.ink);
      s.readout='a · b = '+fmt(1.5*1.25*Math.cos(s.value*Math.PI/180));
    }else if(s.i===4){
      line([-1.7,0,0],[1.7,0,0],C.ink,1.2,.7);line([0,-1.25,0],[0,1.5,0],C.ink,1.2,.7);floor(-1.28);
      for(let j=-2;j<=2;j++)for(let i=-3;i<=3;i++){const x=i*.49,y=j*.51,m=v*y,len=.15/Math.sqrt(1+m*m);beam([x-len,y-m*len,-.08],[x+len,y+m*len,-.08],.020,C.gray)}
      const f=x=>.5*Math.exp(v*x),pts=Array.from({length:28},(_,i)=>{const x=-1.55+3.1*i/27;return [x,f(x),.035]});path(pts,C.acid,.045);box([0,.5,.035],[.085,.085,.085],C.acid);marker([1.55,f(1.55),.035],0,.13);for(let j=0;j<=26;j++){const k=-.65+j*.05;R.track([1.55,.5*Math.exp(k*1.55),.035],k)}
      s.readout=s.value>0?'Crecimiento':s.value<0?'Decaimiento':'Constante';
    }else{
      const dest=Math.round(s.value)-1,p=shortest(dest),edgeSet=new Set(p.slice(1).map((v,i)=>[p[i],v].sort((a,b)=>a-b).join(',')));
      for(const [a,b] of graphEdges){const active=edgeSet.has([a,b].sort((a,b)=>a-b).join(','));beam(graphPoints[a],graphPoints[b],active?.055:.027,active?C.acid:C.gray)}
      const k=(s.phase*.40)%Math.max(1,p.length-1),i0=Math.min(p.length-2,Math.floor(k)),f=k-i0;
      if(s.gain>0.05&&p.length>1){const q=add(mul(graphPoints[p[i0]],1-f),mul(graphPoints[p[i0+1]],f));box(q,[.09,.09,.09],C.lilac);}
      graphPoints.forEach((q,i)=>{const col=i===dest?C.lilac:p.includes(i)?C.acid:C.gray;box(q,[.18,.18,.18],col);if(i!==0)R.target(q,i);R.label(q,String.fromCharCode(65+i),0,-15);});
      s.readout=p.map(i=>String.fromCharCode(65+i)).join(' → ');s.routeText=s.readout;
    }
    R.flush();
  }
  function schedule(){if(!disposed&&!raf&&!document.hidden&&states.some(s=>s.visible&&s.w>0&&s.h>0&&(playing||s.dirty)))raf=requestAnimationFrame(tick)}
  function tick(t){raf=0;if(disposed||document.hidden){last=0;return}if(last&&t-last<49){schedule();return}const dt=last?Math.min(3,(t-last)/16.667):1;last=t;for(const s of states){if(!s.visible||s.w<=0||s.h<=0)continue;if(!playing&&!s.dirty)continue;
      if(playing){s.clock+=dt/60;const goal=!s.drag&&s.clock>s.holdUntil?1:0;s.gain+=(goal-s.gain)*Math.min(1,dt*.08);s.phase+=dt/60*s.gain;}
      const ease=motionMedia.matches||!playing?1:1-Math.pow(1-.12,dt);s.display+=(s.value-s.display)*ease;
      if(Math.abs(s.value-s.display)<.002)s.display=s.value;
      let moving=false;if(s.i===1){for(const b of s.bars){for(const [key,target] of [['x',(b.l+b.r)/2],['w',b.r-b.l],['h',riemannF((b.l+b.r)/2)]]){b[key]+=(target-b[key])*ease;if(Math.abs(target-b[key])<.002)b[key]=target;else moving=true}}}
      draw(s);publish(s);s.dirty=s.display!==s.value||moving;
    }if(states.some(s=>s.visible&&s.w>0&&s.h>0&&(playing||s.dirty)))schedule();else last=0;
  }
  function invalidate(s){s.dirty=true;schedule()}
  const riemannF=x=>.55+.34*(x+.15)*(x+.15);
  function makeBars(n){return Array.from({length:n},(_,i)=>{const l=-1.5+3*i/n,r=-1.5+3*(i+1)/n,x=(l+r)/2;return {l,r,x,w:r-l,h:riemannF(x)}})}
  function splitBar(s,i){const b=s.bars[i];if(!b)return;if(s.bars.length<24&&b.r-b.l>.12){const m=(b.l+b.r)/2;s.bars.splice(i,1,{...b,r:m,w:(b.r-b.l)/2},{...b,l:m,w:(b.r-b.l)/2})}else if(s.bars.length>3){const k=i===s.bars.length-1?i-1:i,a=s.bars[k],c=s.bars[k+1];s.bars.splice(k,2,{l:a.l,r:c.r,x:(a.x+c.x)/2,w:a.w+c.w,h:(a.h+c.h)/2})}s.value=s.bars.length;s.display=s.value;s.gain=0;s.holdUntil=s.clock+2.1;invalidate(s)}
  function setValue(s,value){value=clamp(value,s.spec.min,s.spec.max);const step=s.spec.step;value=Number((Math.round(value/step)*step).toFixed(4));s.value=clamp(value,s.spec.min,s.spec.max);s.gain=0;s.holdUntil=s.clock+2.1;if(s.i===1)s.bars=makeBars(Math.round(s.value));invalidate(s)}
  const observer=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{
    for(const e of entries){const s=states.find(s=>s.canvas===e.target);if(s){s.visible=e.isIntersecting;if(s.visible)invalidate(s)}}
    if(!states.some(s=>s.visible)&&raf){cancelAnimationFrame(raf);raf=0;last=0}
  },{threshold:0}):null;
  function size(s,w,h){
    if(w<=0||h<=0)return;
    const d=Math.min(devicePixelRatio||1,1.5),bw=Math.round(w*d),bh=Math.round(h*d);
    s.w=w;s.h=h;
    if(s.canvas.width!==bw)s.canvas.width=bw;if(s.canvas.height!==bh)s.canvas.height=bh;
    s.ctx.setTransform(d,0,0,d,0,0);
    if(s.visible&&!document.hidden){draw(s);publish(s)}invalidate(s)
  }
  const resize=new ResizeObserver(entries=>{for(const e of entries){const s=states.find(s=>s.canvas===e.target);if(s)size(s,e.contentRect.width,e.contentRect.height)}});
  function visibility(){if(document.hidden){if(raf)cancelAnimationFrame(raf);raf=0;last=0}else states.forEach(invalidate)}
  function reduced(e){playing=requested&&!e.matches;if(e.matches)states.forEach(s=>s.gain=0);states.forEach(invalidate)}
  document.addEventListener('visibilitychange',visibility);
  motionMedia.addEventListener('change',reduced);
  function mount(canvas,{kind,onChange}){
    if(disposed)throw new Error('Runtime destruido');
    if(states.some(s=>s.canvas===canvas))throw new Error('Canvas ya montado');
    const i=COURSE_SCENE_IDS.indexOf(kind),spec=specs[i];
    if(!spec)throw new Error('Escena desconocida: '+kind);
    const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Canvas 2D no disponible');
    const s={spec,i,canvas,ctx,onChange,w:0,h:0,visible:!observer,dirty:true,value:spec.value,display:spec.value,yaw:i===3?-.63:.55,pitch:i===3?.72:.48,phase:0,clock:0,gain:playing?1:0,holdUntil:0,drag:null,handles:[],tracks:[],hitFaces:[],bars:i===1?makeBars(spec.value):[]};
    const oldCursor=canvas.style.cursor;
    canvas.style.cursor='grab';
    const handlers=[];function listen(event,fn){canvas.addEventListener(event,fn);handlers.push([event,fn])}
    states.push(s);
    function pos(e){const r=canvas.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]}
    function nearest(list,x,y,max=Infinity){return list.map(h=>({h,d:Math.hypot(h.x-x,h.y-y)})).filter(a=>a.d<max).sort((a,b)=>a.d-b.d)[0]?.h}
    function inside(poly,x,y){let yes=false;for(let a=0,b=poly.length-1;a<poly.length;b=a++){const [ax,ay]=poly[a],[bx,by]=poly[b];if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)yes=!yes}return yes}
    function barHit(x,y){return [...s.hitFaces].reverse().find(f=>inside(f.p,x,y))?.hit}
    listen('pointerdown',e=>{const [x,y]=pos(e),hit=nearest(s.handles,x,y,25),bar=i===1?barHit(x,y):undefined,track=i===0?nearest(s.tracks,x,y,15):null;s.drag={x,y,origX:x,origY:y,value:s.value,hit,bar,track,changed:false};s.drag.touch=e.pointerType==='touch';if(track&&!hit&&!s.drag.touch)setValue(s,track.value);s.holdUntil=s.clock+2.1;if(!s.drag.touch)canvas.setPointerCapture?.(e.pointerId)});
    listen('pointermove',e=>{const [x,y]=pos(e);if(!s.drag){canvas.style.cursor=(nearest(s.handles,x,y,25)||barHit(x,y)!==undefined||(i===0&&nearest(s.tracks,x,y,15)))?'pointer':'grab';return}const d=s.drag;if(d.touch&&!d.changed&&Math.abs(y-d.origY)>9&&Math.abs(y-d.origY)>Math.abs(x-d.origX)){s.drag=null;return}if(d.touch&&Math.abs(x-d.origX)>5)canvas.setPointerCapture?.(e.pointerId);
      if((d.hit||d.track)&&i!==5){const t=nearest(s.tracks,x,y);if(t)setValue(s,t.value)}
      else if(i===1&&d.bar!==undefined){if(Math.abs(x-d.origX)>18&&!d.changed){splitBar(s,d.bar);d.changed=true}}
      else{s.yaw+=(x-d.x)*.012;s.pitch=clamp(s.pitch+(y-d.y)*.009,-1.2,1.2);invalidate(s)}d.x=x;d.y=y});
    listen('pointerup',e=>{if(s.drag){const [x,y]=pos(e),d=s.drag,tap=Math.hypot(x-d.origX,y-d.origY)<10;if(i===0&&d.touch&&d.track&&!d.hit&&tap)setValue(s,d.track.value);if(i===5&&d.hit&&tap)setValue(s,d.hit.id+1);if(i===1&&d.bar!==undefined&&!d.changed&&tap)splitBar(s,d.bar)}s.drag=null;s.holdUntil=s.clock+2.1;invalidate(s)});
    listen('pointercancel',()=>{s.drag=null});listen('lostpointercapture',()=>{s.drag=null});
    const remove=()=>{
      if(!states.includes(s))return;
      observer?.unobserve(canvas);resize.unobserve(canvas);
      for(const [event,fn] of handlers)canvas.removeEventListener(event,fn);
      canvas.style.cursor=oldCursor;
      states.splice(states.indexOf(s),1);if(!states.some(s=>s.visible)&&raf){cancelAnimationFrame(raf);raf=0;last=0}
    };
    s.remove=remove;
    resize.observe(canvas);observer?.observe(canvas);
    const r=canvas.getBoundingClientRect();size(s,r.width,r.height);schedule();
    return {setValue(value){if(states.includes(s)&&Number.isFinite(value)){setValue(s,value);if(s.visible&&!document.hidden&&s.w&&s.h){draw(s);publish(s)}}},getValue(){return s.value},destroy:remove};
  }
  return {
    mount,
    getPlaying:()=>playing,
    setPlaying(value){if(!disposed){requested=Boolean(value);playing=requested&&!motionMedia.matches;states.forEach(invalidate)}},
    destroy(){if(disposed)return;disposed=true;[...states].forEach(s=>s.remove());if(raf)cancelAnimationFrame(raf);raf=0;observer?.disconnect();resize.disconnect();document.removeEventListener('visibilitychange',visibility);motionMedia.removeEventListener('change',reduced)}
  };
}
