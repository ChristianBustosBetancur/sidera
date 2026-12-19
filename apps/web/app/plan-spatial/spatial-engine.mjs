// Adaptado del motor Canvas autónomo de Sidera_3D_Integration.
const FACES = [[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]];
const clamp = (v,a,b) => Math.min(b,Math.max(a,v));
export function mountSpatial(canvas, initial={}) {
  const ctx=canvas.getContext('2d');
  const view=canvas.ownerDocument.defaultView;
  if(!ctx||!view) throw new Error('Canvas 2D no disponible');
  const reduced=view.matchMedia('(prefers-reduced-motion: reduce)');
  let config={completed:0,total:0,inProgress:0,mode:'blocks',preset:'original',playing:false,visible:true,...initial};
  let ax=.65,ay=.48,drag=false,lx=0,ly=0,frameId=0,lastTime=null,phase=0,disposed=false,size=.43,positions=[],pts=[],preset;
  let pointerId=null;
  let ratio=null,projected=null;
  function invalidate(){
    if(!frameId && !disposed && config.visible) frameId=view.requestAnimationFrame(draw);
  }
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
    ay=.48; size=.43; positions=pts.map(p=>[...p]);
  }
  init();
  function target(i){
    const p=pts[i], n=pts.length;
    switch(config.mode){
      case 'exploded':return p.map(v=>v*1.55);
      case 'helix':return [Math.cos(i*.62)*1.42,(i-(n-1)/2)*.12,Math.sin(i*.62)*1.42];
      case 'wave':return [(i%8-3.5)*.52,Math.sin(i%8*.8+phase)*.65+(Math.floor(i/8)-1.5)*.65,Math.cos(i%8*.7)*.7];
      default:return p;
    }
  }
  function draw(time){
    frameId=0;
    if(disposed)return;
    const dt=lastTime===null?1:clamp((time-lastTime)/16.6667,0,3);
    lastTime=time;
    const {width:w,height:h}=canvas.getBoundingClientRect(),d=Math.min(view.devicePixelRatio||1,2);
    const bw=Math.round(w*d),bh=Math.round(h*d);
    if(canvas.width!==bw||canvas.height!==bh){canvas.width=bw;canvas.height=bh;}
    let transitioning=false;
    if(w>0&&h>0){
      ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,h);
      const original=preset==='original', playing=config.playing&&!reduced.matches;
      if(playing){phase+=dt/60;if(!drag)ax+=(original?.003:.0035)*dt;}
      const cosX=Math.cos(ax),sinX=Math.sin(ax),cosY=Math.cos(ay),sinY=Math.sin(ay);
      function rotate(x,y,z){
        const X=x*cosX-z*sinX,Z=x*sinX+z*cosX;
        return [X,y*cosY-Z*sinY,y*sinY+Z*cosY];
      }
      const scale=original?Math.min(w,h)*.21:Math.min(w*.18,h*.17);
      const shades=original?[.72,.92,1,.62,.84,1.13]:[.65,.9,.78,.96,.62,1.14];
      const targetRatio=config.total>0?clamp(config.completed/config.total,0,1):0;
      const targetProjected=config.total>0?clamp((config.completed+config.inProgress)/config.total,targetRatio,1):0;
      const n=pts.length,faces=[],ease=reduced.matches?1:1-Math.pow(1-.055,dt);
      const approach=(value,target)=>value===null||Math.abs(value-target)<.001?target:value+(target-value)*ease;
      ratio=approach(ratio,targetRatio);
      projected=approach(projected,targetProjected);
      transitioning=ratio!==targetRatio||projected!==targetProjected;
      const palette=original?[[183,226,79],[169,145,244],[203,207,197]]:[[183,225,78],[167,145,239],[191,195,182]];
      const targetSize=config.mode==='helix'||config.mode==='wave'?.245:.43;
      size=approach(size,targetSize);
      transitioning ||= size!==targetSize;
      for(let i=0;i<n;i++){
        const q=positions[i],tar=target(i);
        for(let j=0;j<3;j++){
          q[j]=approach(q[j],tar[j]);
          transitioning ||= q[j]!==tar[j];
        }
        const float=playing?Math.sin(phase*(original?1.5:1.8)+i*(original?.23:.3))*(original?.06:.035):0;
        const vs=[];
        for(let z of [-size,size])for(let y of [-size,size])for(let x of [-size,size])vs.push(rotate(q[0]+x,q[1]+y+float,q[2]+z));
        // Los bloques son proporciones. El borde parcial se mezcla sin
        // adelantar un bloque íntegro de aprobados por el redondeo.
        // Colorea primero el frente de cada nivel de Blocks para que incluso
        // un avance pequeño se aprecie desde el ángulo inicial.
        const rank=original?i:i-i%8+7-i%8;
        const complete=clamp(ratio*n-rank,0,1);
        const underway=clamp(projected*n-rank,0,1)-complete;
        const base=palette[0].map((value,c)=>value*complete+palette[1][c]*underway+palette[2][c]*(1-complete-underway));
        for(let j=0;j<6;j++){
          const v=FACES[j].map(k=>vs[k]);
          faces.push({v,z:v.reduce((s,p)=>s+p[2],0)/4,c:base.map(c=>Math.min(255,Math.round(c*shades[j])))});
        }
      }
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
    if(transitioning || (config.playing && !reduced.matches)) invalidate();
    else lastTime=null;
  }
  const down=e=>{
    if(pointerId!==null || e.button!==0)return;
    pointerId=e.pointerId;
    drag=true;lx=e.clientX;ly=e.clientY;
    canvas.setPointerCapture(e.pointerId);
  };
  const move=e=>{
    if(e.pointerId!==pointerId)return;
    const original=preset==='original', limit=original?1.2:1.3;
    ax+=(e.clientX-lx)*.012;ay=clamp(ay+(e.clientY-ly)*(original?.009:.01),-limit,limit);
    lx=e.clientX;ly=e.clientY;invalidate();
  };
  const up=e=>{if(e.pointerId===pointerId){pointerId=null;drag=false;invalidate()}};
  const key=e=>{
    const k={ArrowLeft:[-.15,0],ArrowRight:[.15,0],ArrowUp:[0,-.12],ArrowDown:[0,.12]}[e.key];
    if(k){const limit=preset==='original'?1.2:1.3;e.preventDefault();ax+=k[0];ay=clamp(ay+k[1],-limit,limit);invalidate()}
  };
  const listeners=[['pointerdown',down],['pointermove',move],['pointerup',up],['pointercancel',up],['lostpointercapture',up],['keydown',key]];
  listeners.forEach(([event,fn])=>canvas.addEventListener(event,fn));
  const resize=new view.ResizeObserver(invalidate);
  resize.observe(canvas);
  reduced.addEventListener('change',invalidate);
  invalidate();
  return {
    update(next){
      config={...config,...next};
      if(config.preset!==preset)init();
      if(!config.visible){view.cancelAnimationFrame(frameId);frameId=0;lastTime=null;}
      else invalidate();
    },
    destroy(){
      disposed=true;view.cancelAnimationFrame(frameId);resize.disconnect();
      reduced.removeEventListener('change',invalidate);
      listeners.forEach(([event,fn])=>canvas.removeEventListener(event,fn));
    }
  };
}
