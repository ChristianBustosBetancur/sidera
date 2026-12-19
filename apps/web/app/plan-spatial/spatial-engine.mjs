// Adaptado del motor Canvas suministrado en Sidera_Motion_Update.
/* global matchMedia, IntersectionObserver, ResizeObserver, requestAnimationFrame, cancelAnimationFrame, devicePixelRatio, document */
export const MODES = ['helix','wave','orbit','mobius','sphere','knot'];
const FACES = [[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]];
const clamp = (v,a,b) => Math.min(b,Math.max(a,v));
export function mountSpatial(canvas, initial={}) {
  const ctx=canvas.getContext('2d');
  if(!ctx) throw new Error('Canvas 2D no disponible');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let config={completed:0,total:0,inProgress:0,mode:'helix',preset:'playground',playing:!reduced.matches,autoCycle:true,interval:5000,...initial};
  let ax=.65,ay=.48,drag=false,lx=0,ly=0,frameId=0,lastTime=null,phase=0,disposed=false,size=.43,positions=[],pts=[],preset,cycleMs=0,morphFrom=null,morphElapsed=0,morphSize=.245;
  function init(){
    preset=config.preset;
    if(preset==='original'){
      pts=[];
      for(let y=0;y<4;y++)for(let z=0;z<3;z++)for(let x=0;x<3;x++)
        if(!(y===3&&(x+z)%2===0)&&!(y===2&&x===1&&z===1))pts.push([(x-1)*1.04,(y-1.5)*1.04,(z-1)*1.04]);
      ax=.7;
    }else{
      pts=Array.from({length:32},(_,i)=>[i%4-1.5,Math.floor(i/8)-1.5,Math.floor(i/4)%2-.5]);ax=.65;
    }
    ay=.48; size=.245; positions=pts.map((_,i)=>target(i));
  }
  config.mode=MODES.includes(config.mode)?config.mode:'helix';init();size=.245;positions=pts.map((_,i)=>target(i));
  function target(i){
    const n=pts.length;
    switch(config.mode){
      case 'helix':return [Math.cos(i*.62)*1.42,(i-(n-1)/2)*.12,Math.sin(i*.62)*1.42];
      case 'wave':return [(i%8-3.5)*.52,Math.sin(i%8*.8+phase)*.65+(Math.floor(i/8)-1.5)*.65,Math.cos(i%8*.7)*.7];
      case 'orbit':{
        const split=Math.ceil(n/2),first=i<split,a=2*Math.PI*(first?i/split:(i-split)/(n-split))+.16;
        return first?[1.48*Math.cos(a),1.48*Math.sin(a)*.40,1.48*Math.sin(a)*.92]:[1.76*Math.cos(a)*.38,1.76*Math.sin(a),1.76*Math.cos(a)*.92];
      }
      case 'mobius':{
        const pairs=Math.ceil(n/2),a=2*Math.PI*Math.floor(i/2)/pairs,v=(i%2?1:-1)*.38,R=1.40;
        return [(R+v*Math.cos(a*.5))*Math.cos(a),v*Math.sin(a*.5),(R+v*Math.cos(a*.5))*Math.sin(a)];
      }
      case 'sphere':{
        const y=1-2*(i+.5)/n,a=i*Math.PI*(3-Math.sqrt(5)),r=Math.sqrt(1-y*y);
        return [1.65*r*Math.cos(a),1.65*y,1.65*r*Math.sin(a)];
      }
      case 'knot':{
        const a=2*Math.PI*i/n,R=1.10+.47*Math.cos(3*a);
        return [R*Math.cos(2*a),.63*Math.sin(3*a),R*Math.sin(2*a)];
      }
      default:return [Math.cos(i*.62)*1.42,(i-(n-1)/2)*.12,Math.sin(i*.62)*1.42];
    }
  }
  function selectMode(next){
    if(!MODES.includes(next))next='helix';
    cycleMs=0;if(next===config.mode)return;
    morphFrom=positions.map(p=>p.slice());morphSize=size;morphElapsed=0;config.mode=next;settling=true;
    config.onModeChange?.(next,MODES.indexOf(next));invalidate();
  }
  let visible=typeof IntersectionObserver!=='function',dirty=true,settling=true;
  const shouldRun=()=>!disposed&&visible&&!document.hidden&&(config.playing&&!reduced.matches||settling||dirty);
  function schedule(){if(!frameId&&shouldRun())frameId=requestAnimationFrame(draw)}
  function invalidate(){dirty=true;schedule()}
  function draw(time){
    frameId=0;if(disposed||!visible||document.hidden)return;
    if(lastTime!==null&&time-lastTime<32){schedule();return}
    const elapsed=lastTime===null?0:Math.min(100,Math.max(0,time-lastTime));
    const dt=lastTime===null?1:clamp(elapsed/16.6667,0,3);
    lastTime=time;
    const {width:w,height:h}=canvas.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);
    const bw=Math.round(w*d),bh=Math.round(h*d);
    if(canvas.width!==bw||canvas.height!==bh){canvas.width=bw;canvas.height=bh;}
    if(w>0&&h>0){
      ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,h);
      const original=preset==='original', playing=config.playing&&!reduced.matches;settling=false;dirty=false;
      if(playing){
        phase+=dt/60;if(!drag){ax+=(original?.003:.0035)*dt;if(config.autoCycle){cycleMs+=elapsed;if(cycleMs>=config.interval)selectMode(MODES[(MODES.indexOf(config.mode)+1)%MODES.length]);}}
      }
      const scale=original?Math.min(w,h)*.21:Math.min(w*.18,h*.17);
      const shades=original?[.72,.92,1,.62,.84,1.13]:[.65,.9,.78,.96,.62,1.14];
      const ratio=config.total>0?clamp(config.completed/config.total,0,1):0;
      const projected=config.total>0?clamp((config.completed+config.inProgress)/config.total,ratio,1):0;
      const cosX=Math.cos(ax),sinX=Math.sin(ax),cosY=Math.cos(ay),sinY=Math.sin(ay);
      function rotate(x,y,z){const X=x*cosX-z*sinX,Z=x*sinX+z*cosX;return [X,y*cosY-Z*sinY,y*sinY+Z*cosY];}
      const n=pts.length,faces=[],targetSize=({helix:.245,wave:.245,orbit:.22,mobius:.215,sphere:.245,knot:.21})[config.mode]??.245;
      let ease=1;
      if(morphFrom){morphElapsed+=elapsed;const a=reduced.matches?1:clamp(morphElapsed/1150,0,1);ease=a*a*a*(a*(a*6-15)+10);size=morphSize+(targetSize-morphSize)*ease;if(a<1)settling=true;}
      else {size=targetSize;}
      for(let i=0;i<n;i++){
        const q=positions[i],tar=target(i);
        for(let j=0;j<3;j++)q[j]=morphFrom?morphFrom[i][j]+(tar[j]-morphFrom[i][j])*ease:tar[j];
        const float=playing?Math.sin(phase*(original?1.5:1.8)+i*(original?.23:.3))*(original?.06:.035):0;
        const vs=[];
        for(let z of [-size,size])for(let y of [-size,size])for(let x of [-size,size])vs.push(rotate(q[0]+x,q[1]+y+float,q[2]+z));
        const palette=original?[[183,226,79],[169,145,244],[203,207,197]]:[[183,225,78],[167,145,239],[191,195,182]];
        const complete=clamp(ratio*n-i,0,1);
        const underway=clamp(projected*n-i,0,1)-complete;
        const base=palette[0].map((value,c)=>value*complete+palette[1][c]*underway+palette[2][c]*(1-complete-underway));
        for(let j=0;j<6;j++){
          const v=FACES[j].map(k=>vs[k]);
          faces.push({v,z:v.reduce((s,p)=>s+p[2],0)/4,c:base.map(c=>Math.min(255,Math.round(c*shades[j])))});
        }
      }
      if(morphFrom&&!settling)morphFrom=null;
      faces.sort((a,b)=>a.z-b.z);
      ctx.beginPath();ctx.ellipse(w*.5,h*.91,scale*(original?1.7:2.15),original?13:10,0,0,Math.PI*2);
      ctx.fillStyle=original?'#0000000d':'#232a1710';ctx.fill();
      for(const f of faces){
        ctx.beginPath();f.v.forEach((v,i)=>{
          const k=1+v[2]*(original?.045:.055),x=w*.5+v[0]*scale*k,y=h*(original?.49:.47)-v[1]*scale*k;
          if(i===0)ctx.moveTo(x,y);
          else ctx.lineTo(x,y);
        });ctx.closePath();ctx.fillStyle='rgb('+f.c.join(',')+')';ctx.fill();
        ctx.strokeStyle=original?'#26301b18':'#222a1918';ctx.lineWidth=original?.7:.65;ctx.stroke();
      }
    }
    if(!shouldRun())lastTime=null;
    schedule();
  }
  let touch=false,owned=false;const down=e=>{drag=true;lx=e.clientX;ly=e.clientY;touch=e.pointerType==='touch';owned=!touch;if(owned)canvas.setPointerCapture?.(e.pointerId)};
  const move=e=>{if(drag){if(touch&&!owned){const dx=e.clientX-lx,dy=e.clientY-ly;if(Math.abs(dy)>9&&Math.abs(dy)>Math.abs(dx)){drag=false;return}if(Math.abs(dx)<6)return;owned=true;canvas.setPointerCapture?.(e.pointerId)}ax+=(e.clientX-lx)*.012;ay=clamp(ay+(e.clientY-ly)*.01,-1.3,1.3);lx=e.clientX;ly=e.clientY;invalidate()}};
  const up=()=>{drag=false;cycleMs=0};
  const key=e=>{const k={ArrowLeft:[-.15,0],ArrowRight:[.15,0],ArrowUp:[0,-.12],ArrowDown:[0,.12]}[e.key];if(k){e.preventDefault();ax+=k[0];ay=clamp(ay+k[1],-1.3,1.3);invalidate()}};
  const listeners=[['pointerdown',down],['pointermove',move],['pointerup',up],['pointercancel',up],['lostpointercapture',up],['keydown',key]];
  listeners.forEach(([event,fn])=>canvas.addEventListener(event,fn));
  const io=typeof IntersectionObserver==='function'?new IntersectionObserver(es=>{visible=es[0]?.isIntersecting??false;lastTime=null;if(!visible&&frameId){cancelAnimationFrame(frameId);frameId=0}if(visible)invalidate()}):null;io?.observe(canvas);
  const ro=typeof ResizeObserver==='function'?new ResizeObserver(invalidate):null;ro?.observe(canvas);
  const visibility=()=>{lastTime=null;if(document.hidden&&frameId){cancelAnimationFrame(frameId);frameId=0}else invalidate()};document.addEventListener('visibilitychange',visibility);
  const motionChanged=()=>{invalidate()};reduced.addEventListener?.('change',motionChanged);schedule();
  return {
    update(next){const requested=next.mode,other={...next};delete other.mode;config={...config,...other};if(config.preset!==preset){init();morphFrom=null;}if(requested!==undefined)selectMode(requested);lastTime=null;invalidate()},
    destroy(){disposed=true;cancelAnimationFrame(frameId);io?.disconnect();ro?.disconnect();document.removeEventListener('visibilitychange',visibility);reduced.removeEventListener?.('change',motionChanged);listeners.forEach(([event,fn])=>canvas.removeEventListener(event,fn));}
  };
}
