// Visual-only parameter envelopes. Code identity and user-controlled values never change.
// Periods in seconds; discrete profiles hold each state rather than rebuilding every frame.
const profiles={};
function group(codes,kind,period,amplitude=0,steps=7){
 for(const [i,code] of codes.split(' ').entries()) profiles[code]=Object.freeze({kind,period:period+(i%5)*.6,amplitude,steps,offset:(i*.137)%1});
}
// Surface movement, deformations and continuous changes in the represented parameter.
group('1000006-M 3006890 3010391 3009597 3006887 3010588','sweep',8.8,.38);
group('3010389 3006994 3006892 3006896 3006929 3006926 3006918','pulse',8.6,.35);
group('3006735 3010594 3006893 3006988 3006902 3006913 3006894 3006996 3006935 3010394 3007854 3011063 3010604 3007826 1000017-M 3010664','sway',8.4,.34);
group('3006905 3011474','step',10,0,7);
group('3006903 3006912 3006908 3006817','loop',10,0);
group('3006829','sway',10,.35);
group('3006910','sweep',14,.49);
// Combinatorics, algebraic operations, search paths and traversal: distinct discrete states.
group('3006901 3010767 3006884 3006895 3006885 3006911 3011247 3010671 3011475 3010121 3006946','step',13,0,7);
group('3010586 3009257 3010789 3010590 3010390 3010426 3006898 3006899 3010635 3010670 3010802 3006995 3006886 3008082 3010931 3007744 3007741 3007867 3007847 3007848 3011365 3011093 3010476 3009150 3011035 3011476 3006830 3011075 3011112 3010665','step',9.6,0,7);
group('3009354 3010334 3006904 3010591','step',9.0,0,3);
group('3006909','sweep',10.4,.33);
group('3010392','step',15,0,15);
// Native time-driven simulations and precise companion animation.
group('1000019-M 1000018-M 1000020-M 3009754 3010589 3006934 3007865 3007866','live',0);
group('3010393 3010435 3006993','special',0);
// Approved examples remain identical.
profiles['3006888']=Object.freeze({kind:'sway',period:7.4,amplitude:.23,offset:0});
profiles['3009151']=Object.freeze({kind:'sway',period:8.5,amplitude:.35,offset:0});
profiles['3006889']=Object.freeze({kind:'sway',period:10.2,amplitude:.40,offset:0});
profiles['3006897']=Object.freeze({kind:'sway',period:9.8,amplitude:.25,offset:0});
export const MOTION_PROFILES=Object.freeze(profiles);
export function motionValue(profile,base,clock,gain){
 if(!profile||!gain||profile.kind==='live'||profile.kind==='special')return base;
 const p=clock/profile.period+(profile.offset||0),a=2*Math.PI*p;
 const clamp=x=>Math.max(0,Math.min(1,x));
 if(profile.kind==='step'){
  const n=profile.steps, k=Math.floor(p*(2*n)), b=((Math.round(base*n)+k)%(2*n)+2*n)%(2*n), target=(b<=n?b:2*n-b)/n;
  return clamp(base+(target-base)*gain);
 }
 if(profile.kind==='loop'){
  // Periodic geometry, or a marker traversing a closed path.
  const target=(base+p)%1;return clamp(base+(target-base)*gain);
 }
 let wave=profile.kind==='pulse'?(1-Math.cos(a))/2:profile.kind==='sweep'?Math.sin(a)*(.86+.14*Math.cos(a)):Math.sin(a);
 return clamp(base+profile.amplitude*gain*wave);
}
