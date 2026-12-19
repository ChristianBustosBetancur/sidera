// One representation and interaction per academic code. No academic state.
import {mesh,companion,C,add,sub,mul,cross,unit,clamp,lerp,ry} from './geometry.mjs';
const G=C.lime,L=C.lilac,N=C.gray,I=C.ink,P=C.cream,pi=Math.PI,sin=Math.sin,cos=Math.cos,exp=Math.exp,sqrt=Math.sqrt,abs=Math.abs;
const range=n=>Array.from({length:n},(_,i)=>i);
const lin=(a,b,n)=>range(n).map(i=>lerp(a,b,i/(n-1)));
const pts=(fn,a=-1.4,b=1.4,n=31)=>lin(a,b,n).map(fn);
const mix=(a,b,t)=>a.map((v,i)=>Math.round(lerp(v,b[i],t)));
// The attractor path is invariant: integrate once, move only the selected marker.
let lorenzPath;
function getLorenzPath(){if(lorenzPath)return lorenzPath;let x=.1,y=0,z=0,p=[];for(let i=0;i<6900;i++){[x,y,z]=[x+.007*10*(y-x),y+.007*(x*(28-z)-y),z+.007*(x*y-z*8/3)];if(i>900&&i%21===0)p.push([x/15,(z-25)/17,y/22])}return lorenzPath=p}
const rand=seed=>()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
export const APPROVED_CHARACTER_CODES=['3010393','3010435','3006993','1000018-M'];
export function buildScene(code,state={}){
 const value=clamp(state.value??.5,0,1),step=Math.round(value*7),t=state.phase??0,u=2*value-1;
 if(APPROVED_CHARACTER_CODES.includes(code)){
  const k=APPROVED_CHARACTER_CODES.indexOf(code);
  const s={kind:k,value:Math.round(value*11),turnView:state.turn??Math.round(value*4),curveView:.35+value*.65,phase:t,auto:state.auto??0,gain:state.gain??0};
  return {...companion(s),lines:[],character:true};
 }
 const m=mesh(),lines=[],labels=[],h=[];
 const box=(p,r=.12,c=G,tf)=>m.box(p,Array.isArray(r)?r:[r,r,r],c,tf);
 const sphere=(p,r=.12,c=G)=>m.ell(p,[r,r,r],c,{n:10,m:7});
 const line=(a,b,c=N,width=1)=>{lines.push({a,b,c,width})};
 const beam=(a,b,r=.045,c=G)=>{let d=sub(b,a),len=Math.hypot(...d);if(len<.0001)return;let v=unit(d),w=unit(cross(v,abs(v[1])>.9?[1,0,0]:[0,1,0])),z=cross(v,w),mid=mul(add(a,b),.5);box(mid,[len/2,r,r],c,p=>add(add(mul(v,p[0]),mul(w,p[1])),mul(z,p[2])))};
 const path=(p,c=G,r=.04)=>{for(let i=1;i<p.length;i++)beam(p[i-1],p[i],r,c)};
 const wire=(p,c=N,w=1)=>{for(let i=1;i<p.length;i++)line(p[i-1],p[i],c,w)};
 const label=(p,text)=>labels.push({p,text:String(text)});
 const handle=(p,r=.11)=>{box(p,r,L);h.push(p)};
 const floor=(y=-1.1)=>{for(let a of lin(-1.35,1.35,5)){line([-1.35,y,a],[1.35,y,a],N,.6);line([a,y,-1.35],[a,y,1.35],N,.6)}};
 const axes=(y=0)=>{line([-1.55,y,0],[1.55,y,0],I,.8);line([0,-1.45,0],[0,1.45,0],N,.75)};
 const poly=(p,c)=>{m.face(p,c);m.face(p.slice().reverse(),c)};
 const surface=(fn,c=G,n=8,rg=1.2,grid=true)=>{let xs=lin(-rg,rg,n),q=(x,z)=>[x,fn(x,z),z];for(let i=0;i<n-1;i++)for(let j=0;j<n-1;j++){let a=xs[i],b=xs[j],d=xs[i+1],e=xs[j+1];m.face([q(a,b),q(a,e),q(d,e),q(d,b)],mix(c,N,(i+j)%2*.11),[a,-3,b]);}if(grid){for(let a of xs){wire(xs.map(b=>q(a,b)),I,.6);wire(xs.map(b=>q(b,a)),I,.6)}}};
 const ring=(center,R=.87,r=.05,c=G,plane='xy',segments=30)=>{let f=(a,b)=>{let p=[(R+r*cos(b))*cos(a),(R+r*cos(b))*sin(a),r*sin(b)];if(plane==='xz')p=[p[0],p[2],p[1]];if(plane==='yz')p=[p[2],p[0],p[1]];return add(center,p)};for(let i=0;i<segments;i++)for(let j=0;j<6;j++){let a=i*2*pi/segments,b=(i+1)*2*pi/segments,d=j*pi/3,e=(j+1)*pi/3;let p=[R*cos((a+b)/2),R*sin((a+b)/2),0];if(plane==='xz')p=[p[0],p[2],p[1]];if(plane==='yz')p=[p[2],p[0],p[1]];m.face([f(a,d),f(b,d),f(b,e),f(a,e)],c,add(center,p));}};
 const curve=(fn,c=G,z=0,r=.037)=>path(pts(x=>[x,fn(x),z]),c,r);
 const arr=(a,b,c=G)=>{beam(a,b,.037,c);box(b,.089,c)};
 const graph=(p,e,active=[],nodeColors=null)=>{for(let i=0;i<e.length;i++){let [a,b]=e[i];beam(p[a],p[b],active.includes(i)?.046:.025,active.includes(i)?G:N)}p.forEach((q,i)=>box(q,.105,nodeColors?.[i]??(i===step%p.length?L:G)));h.push(p[step%p.length])};
 const bars=(hgt,c=G,z=0)=>{let d=2.65/hgt.length;hgt.forEach((hh,i)=>{hh=Math.max(.04,hh);box([(i-(hgt.length-1)/2)*d,-.95+hh/2,z],[d*.40,hh/2,.20],i===step%hgt.length?L:c)})};
 const lattice=(n,fn,col=()=>G)=>{for(let i=0;i<n;i++)for(let j=0;j<n;j++){let x=(i-(n-1)/2)*2.3/(n-1),z=(j-(n-1)/2)*2.3/(n-1),hh=Math.max(.06,fn(x,z,i,j));box([x,-.9+hh/2,z],[.82/(n-1),hh/2,.82/(n-1)],col(i,j))}};
 const r=rand(parseInt(code)),q=(a,b)=>lerp(a,b,r());
 const tree=(depth,mode=0)=>{let p=[],e=[];for(let k=0;k<depth;k++)for(let j=0;j<2**k;j++){p.push([(j-(2**k-1)/2)*2.7/2**k,1.15-k*2.15/(depth-1),mode===1?.28*(j%2):0]);if(k)e.push([2**(k-1)-1+Math.floor(j/2),p.length-1])}let leaf=2**(depth-1)-1+step%(2**(depth-1)),a=[];while(leaf>0){a.push(leaf-1);leaf=Math.floor((leaf-1)/2)}graph(p,e,a);return p};
 const net=(layers,mode=0)=>{let p=[],e=[],ids=[];layers.forEach((n,i)=>{ids.push([]);for(let j=0;j<n;j++){ids[i].push(p.length);p.push([(i-(layers.length-1)/2)*2.5/(layers.length-1),(j-(n-1)/2)*2.1/Math.max(2,n-1),mode?.23*(j%2):0])}});for(let i=1;i<ids.length;i++)for(let a of ids[i-1])for(let b of ids[i])e.push([a,b]);graph(p,e,e.map((_,i)=>i).filter(i=>(i+step)%5===0));return p};
 switch(code){
// ANALYSIS
case '1000006-M':{let f=(x,z)=>.34*(x*x-z*z),x=u,z=.45*sin(value*pi),y=f(x,z);surface(f,G);let a=.55,p=(dx,dz)=>[x+dx,y+.68*x*dx-.68*z*dz,z+dz];poly([p(-a,-a),p(a,-a),p(a,a),p(-a,a)],L);handle([x,y+.07,z]);break}
case '3010389':{axes();let l=1.25,k=.35+.52*value;box([l,0,0],.13,L);for(let i=0;i<10;i++)box([l-2.55*k**i,.7*k**i,0],Math.max(.055,.11-i*.005),G);break}
case '3006994':{let f=x=>.55*sin(2*x),e=.32*(1-value)+.04;curve(f,G);curve(x=>f(x)+e,N,-.12);curve(x=>f(x)-e,N,.12);curve(x=>f(x)+e*.75*cos(7*x),L,.03,.027);break}
case '3006905':{for(let i=0;i<3;i++)curve(x=>.37*sin((i+1+step%3)*x*2+value*pi)+(i-1)*.73,[N,L,G][i],(i-1)*.23);break}
case '3006892':{let rat=.42+.35*value,x=-1.25,y=-.82;for(let i=0;i<7;i++){let a=1.65*rat**i;box([x+a/2,y+a/2,0],[a/2,a/2,.14],i%2?L:G);x+=a*.72;y+=a*.3;}break}
case '3006735':{let f=(x,y)=>{let a=1+value,b=(x*x-y*y)*value+x*(1-value),c=2*x*y*value+y*(1-value);return [a*b,a*c,0]};for(let t of lin(-.68,.68,5)){wire(pts(x=>f(x,t),-.68,.68,22),G,1.5);wire(pts(y=>f(t,y),-.68,.68,22),L,1.5)}handle(f(.65,.24));break}
case '3006896':{curve(x=>.5*sin(2*x)-.66,N,-.32);curve(x=>.4*cos(3*x)+.66,L,.32);curve(x=>.5*sin(2*x)*(1-value)+.4*cos(3*x)*value,G,0,.06);break}
case '3006901':{for(let i=0;i<16;i++)box([q(-1.25,1.25),.15,q(-.5,.5)],.035,I);let n=3+step;for(let i=0;i<n;i++){let x=-1.35+(i+.5)*2.7/n;box([x,-.12,0],[1.35/n*.95,.12,.55],i%2?L:G)}break}
case '3006887':{for(let x of [-1,0,1])for(let y of [-.65,.25,.95])for(let z of [-.65,.65])arr([x,y,z],[x+.26*value+.08,y+.18,z-.16],N);ring([0,0,0],.65,.065,G,'xy');ring([0,0,0],.65,.045,L,'xz');handle([.65*u,.12,.45]);break}
// GEOMETRY
case '3010391':{let y=u*.76;box([0,0,0],[.82,.82,.82],G);poly([[-1.20,y,-1.20],[1.20,y,-1.20],[1.20,y,1.20],[-1.20,y,1.20]],L);path([[-.82,y,-.82],[.82,y,-.82],[.82,y,.82],[-.82,y,.82],[-.82,y,-.82]],I,.022);handle([1.2,y,1.2]);break}
case '3006888':{let A=[-1.35,-.7,0],B=[-.68,.45+value*1.1,.48],D=[1.35,.65,.1],E=[.65,-.65-.42*value,-.5];wire([A,B,E,D],N,1.4);path(pts(t=>A.map((v,i)=>(1-t)**3*v+3*(1-t)**2*t*B[i]+3*(1-t)*t*t*E[i]+t**3*D[i]),0,1,36),G,.061);[A,B,E,D].forEach(p=>handle(p));break}
case '3011474':{let p=[[-1.25,-.5,0],[-.85,.92,0],[.55,1.08,0],[1.29,.1,0],[.56,-.95,0]];p[step%5][0]*=.65+.65*value;path([...p,p[0]],G,.055);p.forEach(v=>handle(v,.09));for(let i=0;i<15;i++)box([q(-.65,.65),q(-.5,.5),0],.044,N);break}
case '3010594':{let f=(x,z)=>value*(.55-.32*(x*x+z*z));surface(f,N,8);let p=[[-.8,-.5],[.8,-.5],[0,.8],[-.8,-.5]];for(let i=1;i<p.length;i++){let a=p[i-1],b=p[i];path(pts(t=>{let x=lerp(a[0],b[0],t),z=lerp(a[1],b[1],t);return [x,f(x,z)+.035,z]},0,1,14),i===2?L:G,.055)}break}
case '3010767':{ring([0,0,0],1.35,.035,N);let count=6+step;for(let R of [.43,.90,1.3])for(let j=0;j<count;j++){let a=j*2*pi/count,b=(j+1)*2*pi/count;path([[R*cos(a),R*sin(a),0],[R*.85*cos((a+b)/2),R*.85*sin((a+b)/2),0],[R*cos(b),R*sin(b),0]],j%2?G:L,.034);if(R>.5)line([R*.46*cos(a),R*.46*sin(a),0],[R*cos(a),R*sin(a),0],N)}break}
case '3006890':{let f=(x,z)=>.5*sin(1.8*x)*cos(1.8*z),x=u,z=.15,y=f(x,z),dx=.9*cos(1.8*x)*cos(1.8*z),dz=-.9*sin(1.8*x)*sin(1.8*z);surface(f,G);let normal=unit([-dx,1,-dz]);arr([x,y,z],add([x,y,z],mul(normal,.85)),L);handle([x,y,z]);break}
case '3010588':{let f=(x,z)=>.85*exp(-x*x-z*z);for(let x of lin(-1.2,.8,6))for(let z of lin(-1.2,.8,6)){let p=(a,b)=>[a,f(a,b),b],a=p(x,z),b=p(x+.4,z),c=p(x+.4,z+.4),d=p(x,z+.4);poly([a,d,c],mix(G,L,clamp((x+1.2)/2*(.3+value),0,1)));poly([a,c,b],mix(G,N,.18+.3*value))}sphere([1.25*u,1.3,.55],.13,L);break}
case '3010589':{floor();ring([0,0,0],.72,.10,G,'xz');box([0,.55+.17*sin(t),0],.40,L,p=>ry(p,value*pi));box([-1.3,.45,0],[.18,.25,.18],N);for(let p of [[-.5,0,-.5],[.5,0,-.5],[.5,1,.5],[-.5,1,.5]])line([-1.15,.45,0],p,I);break}
case '3006893':{for(let i=0;i<3;i++)path(pts(a=>[1.15*cos(a),(.35+.27*i+.3*value)*sin(a),(i-1)*.52],0,2*pi,40),[N,G,L][i],.044);break}
case '3006988':{for(let i=0;i<3;i++)surface((x,z)=>.29*sin(2*x)*cos(2*z)+(i-1)*(.32+.52*value),[N,G,L][i],6,1.13,false);break}
// TOPOLOGY
case '3006902':{let rr=.20+.22*value;let pp=pts(a=>[(.83+rr*cos(3*a))*cos(2*a),(.83+rr*cos(3*a))*sin(2*a),rr*sin(3*a)],0,2*pi,92);path(pp,G,.075);handle(pp[step*11%pp.length],.13);break}
case '3006897':{for(let k=0;k<2;k++)for(let i=0;i<25;i++){let a=i*2*pi/25,b=(i+1)*2*pi/25,f=(a,r)=>[r*cos(a),.17*a+(k-.5)*(.13+.32*value)-.64,r*sin(a)];poly([f(a,.19),f(a,1.12),f(b,1.12),f(b,.19)],[G,L][k])}handle([1.12*cos(2*pi*value),.17*2*pi*value-.64,1.12*sin(2*pi*value)]);break}
case '3006913':{for(let [x,z,c] of [[-.65,0,G],[.4,.25,L],[.2,-.65,N]])ring([x,0,z],.48+.45*value,.047,c,'xz');for(let i=0;i<14;i++)sphere([q(-1.1,1.1),.04,q(-.8,.8)],.06,I);break}
case '3006912':{ring([0,0,0],.85,.245,G);let a=2*pi*value,center=[.85*cos(a),.85*sin(a),0];path(pts(t=>add(center,[.29*cos(t)*cos(a),.29*cos(t)*sin(a),.29*sin(t)]),0,2*pi,36),L,.047);path(pts(t=>[.85*cos(t),.85*sin(t),.255],0,2*pi,36),N,.032);handle(add(center,[0,0,.29]),.08);break}
case '3009597':{let f=(x,z)=>.45*(x*x-z*z),v=.12+value*.48;surface(f,N);poly([[-1.3,v,-1.3],[1.3,v,-1.3],[1.3,v,1.3],[-1.3,v,1.3]],L);for(let a of [-1,1])path(pts(x=>[a*x,v,sqrt(Math.max(0,x*x-v/.45))],sqrt(v/.45),1.31,20),G,.045);break}
case '3010586':{let p=[[-1,-.8,-.75],[1,-.8,-.75],[.2,-.8,1],[0,1.12,0],[-.1,.05,.15]],faces=[[0,1,3],[0,2,3],[1,2,4],[0,1,2]];faces.forEach((f,i)=>poly(f.map(j=>p[j]),i===step%4?L:G));graph(p,[[0,1],[1,2],[2,0],[0,3],[1,3],[2,3],[2,4],[1,4]],[step%8]);break}
// ALGEBRA
case '3009257':{let mod=2+step%6;for(let i=0;i<6;i++)for(let j=0;j<6;j++){let a=i+6*j;box([(i-2.5)*.42,(j-2.5)*.42,0],.13,a%mod===0?G:a%mod===1?L:N);if(a%mod===0&&i===0)label([(i-2.5)*.42,(j-2.5)*.42,.16],a)}break}
case '3006894':{let h=[1.65,1.05,.68,.35];for(let k=0;k<4;k++){let hh=h[k]*(k===0?1-value*.6:1);box([-.93+k*.59,-.95+hh/2,0],[.21,hh/2,.24],k===step%4?L:G);box([-.93+k*.59,-.95+hh/4,.72],[.21,hh/4,.17],N)}break}
case '3006884':{let rank=1+step%4;lattice(4,(x,z,i,j)=>.17+1.1*exp(-x*x-z*z)+(i-j===0&&i<rank?.36:0),(i,j)=>i<rank&&i===j?L:G);for(let j=0;j<4;j++)box([1.57,-.65,(j-1.5)*.47],[.14,j<rank?.43:.13,.16],j<rank?L:N);break}
case '3006903':{let a=value*2*pi,p=pts(t=>[1.02*cos(t+a),1.02*sin(t+a),0],0,2*pi,7);path(p,G,.075);arr([0,0,0],p[0],L);arr([0,0,0],p[2],N);break}
case '3009354':{let p=[[-1.35,-.7,0],[-.93,-.7,0],[-.51,-.7,0],[-1.14,.14,0],[-.72,.92,0],[.51,-.7,0],[.93,-.7,0],[1.35,-.7,0],[1.14,.14,0],[.72,.92,0]],e=[[0,3],[1,3],[3,4],[2,4],[6,8],[7,8],[8,9],[5,9]];graph(p,e,step%2?[4,5,6,7]:[0,1,2,3]);label(p[4],'(ab)c');label(p[9],'a(bc)');break}
case '3006895':{let a=1+step%3,b=1+Math.floor(step/3);for(let i=0;i<5;i++)for(let j=0;j<5;j++)box([(i-2)*.47,(j-2)*.47,0],.18,i>=a&&j>=b?G:N);handle([(a-2)*.47,(b-2)*.47,.22]);break}
case '3010789':case '3010590':{let pp=[];for(let i=0;i<7;i++)for(let j=0;j<7;j++){let p=[(i-3)*.37,(j-3)*.37,0];box(p,.031,N);if((j*j-i*i*i-2*i-1)%7===0)pp.push(p)}pp.forEach((p,i)=>box(p,.10,i===step%pp.length?L:G));if(code==='3010590')path(pp.slice(0,Math.max(2,step%pp.length+1)).map(p=>add(p,[0,0,.12])),L,.034);else{let p=pp[step%pp.length];label(add(p,[0,0,.14]),'P')}break}
case '3006885':{let k=step%3;for(let z=0;z<3;z++)for(let x=0;x<3;x++)for(let y=0;y<3;y++)box([(x-1)*.63,(y-1)*.63,(z-1)*.62],[.18,.18,.13],z===k?G:N);arr([1.4,-.7,0],[1.4,.7,0],L);break}
case '3006911':{let a=1+step%3;for(let i=0;i<4;i++)for(let j=0;j<4;j++){let k=(i*j)%4;box([(i-1.5)*.53,(j-1.5)*.53,0],.20,i===a?L:[N,G,P,G][k]);}break}
// DISCRETE STRUCTURES
case '3010334':{ring([-.55,0,0],.86,.055,G);ring([.55,0,0],.86,.055,L);for(let i=0;i<16;i++){let x=q(-1.23,1.23),y=q(-.62,.62),a=(x+.55)**2+y*y<.86**2,b=(x-.55)**2+y*y<.86**2;box([x,y,.08],.064,(step%3===0?a&&b:step%3===1?a||b:a&&!b)?G:N)}break}
case '3010390':{let p=[[-1.2,.75,0],[-1.2,-.75,0],[1.2,.75,0],[1.2,-.75,0],[0,0,.3]],e=[[0,2],[0,3],[1,3],[1,4],[4,2]];graph(p,e,[step%e.length,(step+2)%e.length]);p.forEach((p,i)=>label(add(p,[0,.17,0]),'ABCDE'[i]));break}
case '3010426':{let p=[[-1.12,.92,0],[0,.40,0],[1.12,.92,0],[-.68,-.48,0],[.68,-.48,0],[0,-1.04,.3]],e=[[0,1],[1,2],[1,3],[1,4],[3,5],[4,5]];graph(p,e,[step%6,(step+1)%6]);label(p[0],'if');label(p[2],'else');label(p[5],'AST');break}
case '3006898':{let head=step%8;for(let i=0;i<8;i++){let p=[(i-3.5)*.35,-.14,0];box(p,[.16,.17,.27],i===head?L:(i+step)%2?G:N);label(add(p,[0,0,.30]),(i+step)%2)}box([(head-3.5)*.35,.54,0],[.18,.28,.21],L);line([(head-3.5)*.35,.27,0],[(head-3.5)*.35,.04,0],I,1.5);break}
case '3006899':{let n=1+step%3;for(let k=0;k<2**n;k++){let row=Math.floor(k/4),col=k%4;let p=[(col-1.5)*.65,(row-.5)*.75,0];box(p,[.27,.24,.16],k===step%(2**n)?L:N);for(let i=0;i<n;i++)if(k&(1<<i))box(add(p,[(i-1)*.14,0,.19]),.06,G)}break}
case '3010635':{for(let k of [-.76,.76]){let p=[[k-.42,.67,0],[k+.42,.67,0],[k,-.61,0]],e=k<0?[[0,1],[1,2]]:[[0,1],[1,2],[2,0]];graph(p,e,[step%e.length]);label([k,-.91,0],k<0?'M₁':'M₂')}break}
case '3010670':{let p=[[-1.12,-.92,0],[0,-.92,0],[1.12,-.92,0],[-.56,.03,0],[.56,.03,0],[0,1.06,0]],e=[[0,3],[1,3],[1,4],[2,4],[3,5],[4,5]];graph(p,e,[step%4,step%2+4]);label(p[5],'∴');break}
case '3010671':{let p=tree(2+step%3,1);label(add(p[0],[0,.17,0]),'R');break}
case '3006904':{let a=step&1,b=(step>>1)&1,p=[[-1.3,.65,0],[-1.3,-.65,0],[-.2,0,0],[1.25,0,0]];graph(p,[[0,2],[1,2],[2,3]],a&&b?[0,1,2]:a?[0]:b?[1]:[]);box(p[2],[.24,.22,.18],L);label(add(p[0],[0,.2,0]),a);label(add(p[1],[0,.2,0]),b);label(add(p[2],[0,0,.22]),'∧');label(add(p[3],[0,.2,0]),a&b);break}
case '3011247':{let m=2+step%4;for(let i=0;i<5;i++)for(let j=0;j<5;j++)box([(i-2)*.47,0,(j-2)*.47],.19,[G,L,N,P,I][(i+2*j)%m]);break}
case '3010802':{tree(4,0);break}
// ALGORITHMS
case '3010392':{let a=[.48,1.60,.75,1.25,.32,1.0],k=Math.round(value*15),count=0;for(let pass=0;pass<5;pass++)for(let j=0;j<5-pass;j++){if(count++<k&&a[j]>a[j+1])[a[j],a[j+1]]=[a[j+1],a[j]]}bars(a);break}
case '3006995':{let p=[[-1,-.8,-.6],[1,-.8,-.6],[1,-.8,.65],[-1,-.8,.65],[-.7,.8,-.6],[.6,.48,-.6],[.6,.48,.4],[-.7,.8,.4]];for(let f of [[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]])m.face(f.map(i=>p[i]),G,[0,0,0]);let q=p[4+step%4];arr(q,add(q,[.6,.7,-.3]),L);break}
case '3010591':{let p=[[-1.3,0,0],[-.52,.85,-.2],[-.52,-.73,.2],[.52,.85,.2],[.52,-.73,-.2],[1.3,0,0]],e=[[0,1],[0,2],[1,3],[1,4],[2,3],[2,4],[3,5],[4,5]];let act=step%2?[0,2,6]:[1,5,7];graph(p,e,act);act.forEach(i=>beam(p[e[i][0]],p[e[i][1]],.055+.05*value,G));break}
case '3006886':{let f=x=>.42*(x*x-1),xx=1.55;curve(f,G);axes();for(let i=0;i<1+step%4;i++){let y=f(xx),d=.84*xx;beam([xx-.55,y-.55*d,.02],[xx+.4,y+.4*d,.02],.03,L);handle([xx,y,.04],.09);xx-=y/d}break}
case '3006909':{for(let layer=0;layer<3;layer++)for(let i=0;i<4;i++)for(let j=0;j<4;j++){let p=[(i-1.5)*.43+(layer-1)*.13,(j-1.5)*.43,(layer-1)*(.53+.32*value)];box(p,[.16,.16,.065],(i+j+layer+step)%5===0?L:layer===step%3?G:N)}break}
case '3006996':{let f=(x,z)=>.55*(x*x+z*z)-.8;surface(f,G);let pp=range(7).map(i=>{let x=1.05*(.85-.45*value)**i,z=x*.8;return [x,f(x,z)+.1,z]});path(pp,L,.05);handle(pp[step%7],.11);break}
case '3011475':{ring([0,0,0],1.21,.04,N);for(let i=0;i<18+step*6;i++){let x=q(-1.4,1.4),y=q(-1.4,1.4);box([x,y,.04],.049,x*x+y*y<=1.21**2?G:L)}break}
case '3008082':{for(let k=0;k<2;k++)for(let i=0;i<4;i++)for(let j=0;j<3;j++)box([(i-1.5)*.44,(j-1)*.45,(k-.5)*1.02],.18,[G,L,N][(i+j+k*(step+1))%3]);arr([-1.25,0,0],[1.25,0,0],I);break}
case '3010931':{tree(3,0);for(let j=0;j<4;j++)box([(j-1.5)*.62,-1.33,0],[.24,.1+.07*(j+step%3),.12],j===step%4?L:G);break}
// PROGRAMMING & SYSTEMS
case '3007744':{box([-1.02,.18,0],[.39,.50,.32],N);label([-1.02,.18,.36],'Class');for(let j=0;j<3;j++){let p=[.7,(j-1)*.82,0];beam([-.63,.18,0],p,.025,I);box(p,.29,j===step%3?L:G);label(add(p,[0,0,.32]),j+1)}break}
case '3007741':{let p=tree(3,0);p.forEach((p,i)=>label(add(p,[0,.13,.10]),[8,4,12,2,6,10,14][i]));break}
case '3007867':{ring([0,0,0],.95,.19,N,'xz');box([0,.28,0],[.42,.28,.40],G);for(let j=0;j<5;j++){let a=(j+step)*pi/6;box([.95*cos(a),.25,.95*sin(a)],.15,j===0?L:G)}break}
case '3007865':{let p=[[-1.12,-.55,.55],[-1.02,.67,-.5],[.95,.67,-.5],[1.12,-.55,.55],[0,-.15,0]];for(let i=0;i<4;i++){box(p[i],[.27,.18,.22],N);box(add(p[i],[0,.24,0]),[.23,.16,.09],i===step%4?L:G);beam(p[i],p[4],.035,N)}box(p[4],[.29,.15,.26],G);let a=step%4,f=state.phase%1||value;handle(add(mul(p[a],1-f),mul(p[4],f)),.10);break}
case '3007866':{let p=[[-1.25,-.55,.2],[-.55,.60,-.65],[-.55,-.45,.64],[.55,.65,.64],[.55,-.45,-.65],[1.25,.55,.1]],e=[[0,1],[0,2],[1,3],[1,4],[2,3],[2,4],[3,5],[4,5]],act=step%2?[0,2,6]:[1,5,7];graph(p,e,act);for(let i=1;i<5;i++){box(p[i],[.21,.16,.17],N);box(add(p[i],[0,.17,0]),[.16,.04,.13],i===step%4+1?L:G)}let a=e[act[step%3]],f=state.phase%1||value;handle(add(mul(p[a[0]],1-f),mul(p[a[1]],f)),.09);break}
case '3007847':{for(let k=0;k<2;k++)for(let i=0;i<3;i++)for(let j=0;j<4;j++)box([(i-1)*.4,(j-1.5)*.36,(k-.5)*1.2],[.16,.145,.09],j===step%4?G:N);for(let i of [-1,0,1])beam([i*.4,(step%4-1.5)*.36,-.6],[i*.4,(step%4-1.5)*.36,.6],.042,L);break}
case '3007848':{let p=[[0,1.03,0],[-.66,.28,0],[.66,.28,0],[-1.1,-.75,0],[-.37,-.75,0],[.37,-.75,0],[1.1,-.75,0]],e=[[0,1],[0,2],[1,3],[1,4],[2,5],[2,6]];graph(p,e,[step%2,2+step%4]);for(let i=3;i<7;i++){box(p[i],[.24,.12,.19],i===3+step%4?L:G);if(i<6)line(p[i],p[i+1],I,1.5)}break}
case '3011365':{box([0,0,0],[1.2,.11,.91],N);for(let i=0;i<4;i++){let p=[(i%2-.5)*1.15,.31,(Math.floor(i/2)-.5)*.82];box(p,[.36,.20,.28],i===step%4?L:G);for(let j=-2;j<=2;j++)line(add(p,[-.39,-.10,j*.1]),add(p,[-.52,-.1,j*.1]),I,.85)}for(let j of [-.3,0,.3])beam([-1.06,.13,j],[1.06,.13,j],.022,I);break}
case '3011093':{for(let j=0;j<4;j++){box([(j-1.5)*.65,-.76,0],[.24,.24,.31],N);let n=1+(j+step)%4;for(let i=0;i<n;i++)box([(j-1.5)*.65,-.33+i*.3,0],.12,j===step%4?L:G)}break}
case '3010121':{let p=[[-1.05,-.65,-.55],[0,-.65,-.55],[1.05,-.65,-.55],[-.55,-.65,.55],[.55,-.65,.55]];for(let i=0;i<2+step%4;i++){box(p[i],[.29,.27,.23],N);box(add(p[i],[0,.32,0]),[.27,.07,.22],G);box(add(p[i],[.16,0,.24]),.045,L);line([0,.8,0],p[i],N,1)}sphere([0,.8,0],.32,G);break}
// STATISTICS
case '3006934':{for(let y=0;y<5;y++)for(let x=0;x<=y;x++)sphere([(x-y/2)*.43,1.16-y*.31,0],.047,N);bars([.15,.35,.70,.95,.7,.35,.15],G,.13);let x=(step%5-2)*.22,y=1.12-((t*.85)%1)*1.34;sphere([x,y,.09],.085,L);break}
case '3006929':{let a=1.2+value*3;bars(lin(-1.4,1.4,9).map(x=>.12+1.45*exp(-a*x*x)));beam([-.85,-.84,.48],[.85,-.84,.48],.045,L);handle([u*.65,-.84,.48],.08);break}
case '3006918':{axes();for(let i=0;i<21;i++){let x=q(-1.3,1.3);sphere([x,.74*x+q(-.34,.34),q(-.07,.07)],.06,G)}let m=.35+.8*value;beam([-1.4,-m*1.4,0],[1.4,m*1.4,0],.046,L);break}
case '3006935':{for(let k=0;k<4;k++){let y=0,p=[];for(let i=0;i<17;i++){y+=q(-.24,.24)*(.5+value);p.push([(i-8)*.17,y,(k-1.5)*.22])}path(p,[N,L,G,G][k],.032);sphere(p[p.length-1],.08,[N,L,G,G][k])}break}
case '3006926':{curve(x=>1.1*exp(-((x+.55)**2)*1.4)-.7,N,-.43);curve(x=>.85*exp(-((x-.6)**2)*1.8)-.7,L,0);curve(x=>1.35*exp(-((x-lerp(-.4,.5,value))**2)*(1.8+value*3))-.7,G,.43);break}
case '3010394':{box([0,0,-.32],[1.32,.89,.09],N);ring([-.52,0,0],.74,.05,G);ring([.52,0,0],.74,.05,L);for(let i=0;i<12;i++){let x=q(-1.17,1.17),y=q(-.65,.65);box([x,y,.07],.063,x>u?G:N)}break}
// AI / DATA
case '3010476':{let p=[[-1.08,-.02,-1.08],[-1.08,-.02,.24],[-.24,-.02,.24],[-.24,-.02,.68],[.67,-.02,.68],[.67,-.02,1.10]];for(let i=0;i<6;i++)for(let j=0;j<6;j++){let x=(i-2.5)*.43,z=(j-2.5)*.43;box([x,-.2,z],[.205,.04,.205],P);if((i*j+2*i+j)%5===2&&i>0&&i<5&&j>0&&j<4)box([x,.05,z],.17,N)}path(p.slice(0,2+step%5),G,.052);handle(p[(1+step)%6]);break}
case '3007854':{for(let k of [-1,1])for(let j=0;j<20;j++)sphere([k*.72+q(-.41,.41),q(-1.0,1.0),q(-.42,.42)],.063,k<0?G:L);let x=u*.45;poly([[x-.24,-1.2,-.7],[x-.24,1.2,-.7],[x+.24,1.2,.7],[x+.24,-1.2,.7]],N);break}
case '3009150':{net([3,4,3,2],1);break}
case '3009151':{let a=.4+value*1.2,b=-.6+value*.9,p=[[-.77,-.95,0],[-.77,-.29,0],[-.77+.91*cos(a),-.29+.91*sin(a),0]];p.push(add(p[2],[.74*cos(b),.74*sin(b),.22]));p.push(add(p[3],[.17,-.43,.10]));box(p[0],[.43,.14,.38],N);path(p,G,.105);p.slice(1).forEach(p=>sphere(p,.15,L));for(let d of [-1,1])beam(p[4],add(p[4],[.27*d,-.18,0]),.047,G);break}
case '3011063':{let centers=[[-.9,-.48,0],[.75,-.28,.35],[0,.87,-.32]];for(let i=0;i<3;i++){let p=centers[i];for(let j=0;j<15;j++)sphere(add(p,[q(-.42,.42),q(-.34,.34),q(-.31,.31)]),.06,[G,L,N][i]);box(add(p,[u*.20,0,0]),.15,I)}break}
case '3010604':{let k=step%3;for(let i=0;i<4;i++)for(let j=0;j<4;j++)for(let z=0;z<3;z++)box([(i-1.5)*.49,(j-1.5)*.49,(z-1)*(.49+.35*value)],.20,z===k?L:(i+j+z)%3?G:N);break}
case '3011035':{for(let j=0;j<5;j++)for(let i=0;i<6;i++)box([(i-2.5)*.4,(j-2)*.42,0],[.16,.15,.08],(i===step%6||i===(step+2)%6)&&j!==0?G:j===step%5?L:N);break}
case '3011476':{let p=[[-1.24,-.37,0],[-.43,.35,0],[.43,-.37,0],[1.24,.35,0]];for(let i=0;i<3;i++)beam(p[i],p[i+1],.035,I);p.forEach((x,i)=>box(x,[.26,.31,.24],i===step%4?L:i%2?G:N));let i=step%3;handle(add(mul(p[i],.5),mul(p[i+1],.5)),.085);break}
// SCIENCES
case '1000019-M':{let a=(.2+value*.52)*sin(t*1.7+1.06),p=[1.55*sin(a),1.0-1.55*cos(a),0];beam([-1.23,1,0],[1.23,1,0],.075,N);beam([0,1,0],p,.032,I);sphere(p,.23,L);wire(pts(a=>[1.55*sin(a),1-1.55*cos(a),0],-.76,.76,30),G,1.6);break}
case '3006829':{let a=value*pi,base=[[0,0,0],[.94,.65,.65],[-.94,.65,-.65],[-.94,-.65,.65],[.94,-.65,-.65]],p=base.map(q=>ry(q,a));for(let i=1;i<5;i++){beam(p[0],p[i],.065,N);sphere(p[i],.20,G)}sphere(p[0],.27,L);break}
case '3006817':{let a=value*2*pi,aa=[],bb=[];for(let i=0;i<17;i++){let t=i*.52+a,y=(i-8)*.15,A=[.61*cos(t),y,.61*sin(t)],B=[-.61*cos(t),y,-.61*sin(t)];aa.push(A);bb.push(B);beam(A,B,.025,N);sphere(A,.077,G);sphere(B,.077,L)}path(aa,G,.035);path(bb,L,.035);break}
case '3007826':{let y=-.22+1.05*value;for(let x of [-.8,.8])for(let z of [-.61,.61])beam([x,-.95,z],[x,1,z],.024,N);box([0,-.94,0],[.8,.065,.61],N);box([0,y,0],[.8,.09,.61],L);beam([0,y,0],[0,1.4,0],.07,I);for(let i=0;i<27;i++)box([q(-.68,.68),q(-.81,y-.15),q(-.49,.49)],.061,G);break}
case '1000020-M':{for(let i=0;i<7;i++)for(let j=0;j<7;j++){let x=(i-3)*.38,z=(j-3)*.38,a=.27*(sin(4*sqrt((x-.76)**2+z*z)-t)+sin(4*sqrt((x+.76)**2+z*z)-t+value*pi));box([x,a,z],.119,a<0?L:G)}break}
case '1000017-M':{let d=.45+.65*value; sphere([-d,0,0],.24,G);sphere([d,0,0],.24,L);for(let k of [-1,-.65,-.35,.35,.65,1])path(pts(t=>[-d+2*d*t,k*sin(pi*t),.16*sin(pi*t)],0,1,26),N,.024);label([-d,0,.27],'+');label([d,0,.27],'−');break}
case '3009754':{let p=(i,j)=>[(i-2)*.52,.30*sin(i+j+t)*value,(j-2)*.52];for(let i=0;i<5;i++)for(let j=0;j<5;j++){let a=p(i,j);box(a,.10,i===2&&j===2?L:G);if(i<4)beam(a,p(i+1,j),.02,N);if(j<4)beam(a,p(i,j+1),.02,N)}break}
case '3006830':{let shift=step%3-1;for(let k=0;k<2;k++)for(let j=0;j<8;j++)box([(j-3.5)*.35+k*shift*.17,(k-.5)*.76,0],.14,[G,L,N][(j+(k&&[2,5].includes(j)?1:0))%3]);for(let j of [0,1,3,4,6,7])beam([(j-3.5)*.35,-.38,0],[(j-3.5)*.35+shift*.17,.38,0],.021,N);break}
// DYNAMICAL SYSTEMS AND FORMATION
case '3011075':{for(let k=0;k<3;k++)for(let i=0;i<4;i++)for(let j=0;j<3;j++)if((i+j+k+step)%3!==0||k===2)box([(i-1.5)*.38,(j-1)*.38,(k-1)*.88],.14,(i+j+k)%2?G:N);break}
case '3006908':{axes();for(let i=0;i<3;i++)path(pts(a=>[.36+(.26+.17*i)*cos(a),.05+(.29+.14*i)*sin(a),0],0,2*pi,34),[G,L,N][i],.034);handle([.36+.60*cos(value*2*pi),.05+.57*sin(value*2*pi),.05]);break}
case '3006889':{lattice(6,(x,z)=>.10+1.45/(1+value*1.8)*exp(-(3.8-2.7*value)*(x*x+z*z)),(i,j)=>abs(i-2.5)+abs(j-2.5)<2?L:G);break}
case '3006910':{let p=getLorenzPath();wire(p,G,2.25);handle(p[Math.round(value*(p.length-1))],.10);break}
case '3011112':{let p=[[-1,-.65,0],[1,-.65,0],[0,.98,0],[0,0,.45]];graph(p,[[0,1],[1,2],[2,0],[0,3],[1,3],[2,3]],[step%6,(step+2)%6]);p.slice(0,3).forEach((p,i)=>box(p,.29,[G,L,N][i]));break}
case '3010664':{for(let i=0;i<3;i++)for(let j=0;j<3;j++)for(let k=0;k<2;k++)box([(i-1)*.54,(j-1)*.54,(k-.5)*(.54+.3*value)],.21,[G,L,N][(i+j+k)%3]);handle([1.18,.65,0]);beam([.5,.55,0],[1.18,.65,0],.022,I);break}
case '3010665':{let p=tree(3,1);for(let j=0;j<4;j++)box(add(p[3+j],[0,-.25,0]),[.18,.10,.15],j===step%4?L:N);break}
case '3006946':{let n=2+step%3;for(let y=0;y<n;y++)for(let j=0;j<n-y;j++)box([(j-(n-y-1)/2)*.55,-.91+y*.55,0],.22,y===n-1?L:G);break}
default:throw new Error('Escena sin implementar: '+code);
 }
 return {f:m.f,lines,labels,h,character:false};
}
