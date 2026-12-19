// Shared geometry from the approved portrait prototype, revised for modular usage.
const C={lime:[183,225,78],lilac:[167,145,239],gray:[191,195,182],ink:[60,63,54],cream:[235,228,202],skin:[220,180,141],hair:[67,52,43],dark:[52,47,44],white:[237,236,220],gold:[218,185,97]};
const add=(a,b)=>a.map((v,i)=>v+b[i]), sub=(a,b)=>a.map((v,i)=>v-b[i]), mul=(a,k)=>a.map(v=>v*k), dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0), cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], unit=a=>mul(a,1/(Math.hypot(...a)||1)), clamp=(x,l,h)=>Math.max(l,Math.min(h,x)), lerp=(a,b,t)=>a+(b-a)*t;
const ry=(p,a)=>[p[0]*Math.cos(a)-p[2]*Math.sin(a),p[1],p[0]*Math.sin(a)+p[2]*Math.cos(a)];
const rz=(p,a)=>[p[0]*Math.cos(a)-p[1]*Math.sin(a),p[0]*Math.sin(a)+p[1]*Math.cos(a),p[2]];
function mesh(){
 const f=[];
 function face(v,col,center){let n=unit(cross(sub(v[1],v[0]),sub(v[2],v[0])));if(center&&dot(n,sub(v[0],center))<0){v=v.slice().reverse();n=mul(n,-1)}if(Math.hypot(...n)<.1)return;f.push({v,n,col})}
 function ell(c,r,col,opt={}){
  const N=opt.n||20,M=opt.m||12,top=opt.top??0,bottom=opt.bottom??Math.PI,tf=opt.tf||((p)=>p);
  const pt=(i,j)=>{let u=i*2*Math.PI/N,v=lerp(top,typeof bottom==='function'?bottom(u):bottom,j/M);return add(c,tf([r[0]*Math.sin(v)*Math.sin(u),r[1]*Math.cos(v),r[2]*Math.sin(v)*Math.cos(u)]))};
  for(let i=0;i<N;i++)for(let j=0;j<M;j++){let v=[pt(i,j),pt(i+1,j),pt(i+1,j+1),pt(i,j+1)];if(j===0&&top===0)v=[v[0],v[2],v[3]];if(j===M-1&&bottom===Math.PI)v=[v[0],v[1],v[2]];face(v,col,c)}
 }
 function box(c,r,col,tf=p=>p){const v=[];for(const z of [-1,1])for(const y of [-1,1])for(const x of [-1,1])v.push(add(c,tf([x*r[0],y*r[1],z*r[2]])));for(const a of [[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]])face(a.map(i=>v[i]),col,c)}
 function limb(a,b,r,col,r2=r){const mid=mul(add(a,b),.5),d=unit(sub(b,a)),u=unit(cross(d,Math.abs(d[2])>.9?[1,0,0]:[0,0,1])),v=cross(u,d);ell(mid,[r,Math.hypot(...sub(a,b))*.5+r*.3,r2],col,{n:12,m:8,tf:p=>add(add(mul(u,p[0]),mul(d,p[1])),mul(v,p[2]))})}
 return {f,face,ell,box,limb};
}
function companion(s){
 const m=mesh(),{box,ell,limb}=m,A=C.lime,L=C.lilac,G=C.gray,I=C.ink,x=.93,labels=[],h=[];
 const P=(a,y,z)=>[x+a,y,z], value=s.value, auto=s.auto??0, gain=s.gain??0, v=Math.round(value);let fixedCount=0;
 if(s.kind===0){
   box(P(0,.17,0),[.64,.12,.39],G);box(P(0,.4,0),[.54,.10,.30],I);
   // Read head advances while the original tape oscillates by part of a cell.
   const tick=auto/3.2, cycle=Math.floor(tick), fraction=tick-cycle;
   const shuttle=.09*gain*Math.sin(Math.PI*2*fraction), word=v+(gain>.5?cycle%12:0);
   for(let j=0;j<5;j++){let xx=(j-2)*.25+shuttle;box(P(xx,.64,.06),[.117,.15,.23],(j+word)%2?A:L);labels.push({p:P(xx,.64,.298),text:String((j+word+Math.floor((j+word)/3))%2)})}
   for(const a of [-1,1]){ell(P(a*.65,.64,.06),[.10,.23,.23],G,{n:16,m:10});box(P(a*.53,1.07,-.19),[.07,.39,.07],G)}
   box(P(0,1.43,-.19),[.6,.07,.07],G);box(P(0,1.19,.02),[.19,.20,.18],A);box(P(0,.98-.10*gain*Math.pow(Math.max(0,Math.sin(Math.PI*2*(fraction-.28))),3),.09),[.105,.12,.12],L);
   h.push(P(0,.72,.31));
 } else if(s.kind===1){
   box(P(0,.16,0),[.62,.11,.42],G);box(P(0,.40,-.16),[.52,.15,.16],I);
   // Three punch cards showing different patterns.
   for(let j=0;j<3;j++){
    const tick=auto/2.9, running=(v+Math.floor(tick))%3, pulse=gain*Math.pow(Math.sin(Math.PI*(tick-Math.floor(tick))),2);
    const a=(j-1)*.27, yy=.53+j*.17+(j===running?.14*pulse:0), zz=.28-j*.18+(j===running?.085*pulse:0);box(P(a,yy+.33,zz),[.43,.31,.036],j===(gain>.5?running:v%3)?L:C.cream,p=>rz(p,-.10+j*.08));
    for(let r=0;r<3;r++)for(let k=0;k<4;k++)if((k*3+r+j+v)%4<2)box(P(a+(k-1.5)*.155,yy+.33+(r-1)*.15,zz+.04),[.043,.049,.01],I)
   }
   box(P(.43,.27,.25),[.13,.11,.13],A);h.push(P(0,.90,.32));
 } else if(s.kind===2){
   // A sculptural rotation-group instrument: the fixed halo records the four positions;
   // the asymmetric vertex of the square makes each quarter-turn legible.
   let theta=(s.turnView||0)*Math.PI/2, center=P(0,1.02,.04), tilt=.25;
   const T=(u,v,w=0)=>add(center,[u,v*Math.cos(tilt)-w*Math.sin(tilt),v*Math.sin(tilt)+w*Math.cos(tilt)]);
   const torus=(R,r,col)=>{
     let N=36,M=8;
     const point=(i,j)=>{let a=i*2*Math.PI/N,b=j*2*Math.PI/M;return T((R+r*Math.cos(b))*Math.cos(a),(R+r*Math.cos(b))*Math.sin(a),r*Math.sin(b))};
     for(let i=0;i<N;i++)for(let j=0;j<M;j++){
       let a=(i+.5)*2*Math.PI/N;
       m.face([point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1)],col,T(R*Math.cos(a),R*Math.sin(a),0));
     }
   };
   box(P(0,.10,.02),[.53,.08,.32],I);
   box(P(0,.21,.02),[.42,.045,.25],G);
   limb(P(-.29,.25,.03),T(-.40,-.49),.046,G);limb(P(.29,.25,.03),T(.40,-.49),.046,G);
   torus(.64,.052,[170,177,159]);torus(.53,.021,[223,224,211]);
   const pts=[];
   for(let i=0;i<4;i++){
      let a=Math.PI/4+i*Math.PI/2;let fixed=T(.64*Math.cos(a),.64*Math.sin(a),.018);
      box(fixed,[.055,.055,.055],G);
      a+=theta;pts.push(T(.47*Math.cos(a),.47*Math.sin(a),.05));
   }
   fixedCount=m.f.length;
   for(let i=0;i<4;i++){limb(pts[i],pts[(i+1)%4],.043,A,.046);limb(pts[i],pts[(i+2)%4],.013,[143,156,116]);}
   for(let i=0;i<4;i++){let q=pts[i];box(q,[.093,.093,.10],i===0?L:A,p=>rz(p,theta));labels.push({p:add(q,[0,.015,.13]),text:'ABCD'[i]});h.push(q)}
   ell(T(0,0,.04),[.10,.10,.085],L,{n:12,m:8});
   h.push(T(0,0,.20));
 } else {
   // Curved space-time surface: a mass bends the lattice; a small test particle
   // follows the visible circular trace. The sequence is an illustration, not a GR solver.
   const k=clamp(s.curveView??.60,.35,1.0),radius=.69, n=10;
   const Y=(u,z)=>.78-.59*k*Math.exp(-(u*u+z*z)/.22)-.33*z;
   const V=(u,z,offset=0)=>P(u,Y(u,z)+offset,z);
   const surface=[192,183,228], grid=[119,104,167], rim=[179,171,211];
   for(let j=0;j<n;j++)for(let i=0;i<n;i++){
      let a=-radius+2*radius*i/n,b=-radius+2*radius*j/n,d=2*radius/n;
      let q=[V(a,b),V(a+d,b),V(a+d,b+d),V(a,b+d)];
      let col=surface.map(c=>c+((i+j)%2?4:-3));
      m.face(q,col,P((a+a+d)/2,-1,(b+b+d)/2));
   }
   // Fine grid ribbons, laid directly onto the curved surface.
   const strip=(a,b,c,d,w=.009,col=grid)=>{
     const dx=c-a,dz=d-b,mag=Math.hypot(dx,dz)||1,ux=-dz/mag*w,uz=dx/mag*w;
     m.face([V(a+ux,b+uz,.014),V(c+ux,d+uz,.014),V(c-ux,d-uz,.014),V(a-ux,b-uz,.014)],col,P((a+c)/2,-1,(b+d)/2));
   };
   for(let i=0;i<=n;i++){let u=-radius+2*radius*i/n;for(let j=0;j<n;j++){let a=-radius+2*radius*j/n,b=a+2*radius/n;strip(u,a,u,b,i===0||i===n?.018:.007,i===0||i===n?rim:grid);strip(a,u,b,u,i===0||i===n?.018:.007,i===0||i===n?rim:grid)}}
   // A bright closed path and a movable mass make the curvature readable.
   const orbit=.47;for(let i=0;i<32;i++){let a=i*Math.PI/16,b=(i+1)*Math.PI/16;strip(orbit*Math.cos(a),orbit*Math.sin(a),orbit*Math.cos(b),orbit*Math.sin(b),.019,[151,189,57]);}
   for(const a of [-1,1])for(const z of [-1,1]){
      const q=V(a*.64,z*.64);limb(P(a*.64,.06,z*.64),add(q,[0,-.03,0]),.033,G);
   }
   box(P(0,.04,0),[.63,.055,.63],G);
   const mass=.19+.16*k,mc=P(0,Y(0,0)+mass+.055,0);
   ell(mc,[mass,mass,mass],A,{n:24,m:16});
   let a=s.phase*(1.05/(1+k*.3))+.8;let particle=V(orbit*Math.cos(a),orbit*Math.sin(a),.12);
   fixedCount=m.f.length;
   ell(particle,[.085,.085,.085],L,{n:14,m:9});
   h.push(mc,particle);
 }
 return {f:m.f,labels,h,fixedCount};
}

export {mesh,companion,C,add,sub,mul,dot,cross,unit,clamp,lerp,ry,rz};
