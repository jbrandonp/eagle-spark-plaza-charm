import {writeFileSync} from "node:fs"
const RATE=24000,DURATION=32;
const tracks={
  "veyre": {
    "root": 38,
    "mode": [
      0,
      7,
      3,
      10,
      5,
      3,
      2,
      0,
      7,
      5,
      3,
      0
    ],
    "pace": 0,
    "texture": 0
  },
  "crypts": {
    "root": 36,
    "mode": [
      0,
      3,
      7,
      2,
      0,
      10,
      3,
      2,
      0,
      5,
      3,
      0
    ],
    "pace": 0,
    "texture": 1
  },
  "ashworks": {
    "root": 40,
    "mode": [
      0,
      5,
      7,
      3,
      0,
      8,
      7,
      5,
      3,
      2,
      5,
      0
    ],
    "pace": 1,
    "texture": 2
  },
  "belfry": {
    "root": 33,
    "mode": [
      0,
      7,
      6,
      3,
      0,
      10,
      7,
      6,
      3,
      2,
      1,
      0
    ],
    "pace": 0,
    "texture": 3
  },
  "sacristan": {
    "root": 33,
    "mode": [
      0,
      1,
      0,
      6,
      3,
      0,
      7,
      6,
      3,
      1,
      0,
      0
    ],
    "pace": 2,
    "texture": 3
  },
  "flooded": {
    "root": 35,
    "mode": [
      0,
      7,
      10,
      3,
      5,
      10,
      7,
      2,
      0,
      3,
      5,
      0
    ],
    "pace": 0,
    "texture": 4
  },
  "tide_warden": {
    "root": 35,
    "mode": [
      0,
      5,
      6,
      0,
      3,
      8,
      7,
      3,
      0,
      6,
      5,
      0
    ],
    "pace": 2,
    "texture": 4
  },
  "archive": {
    "root": 37,
    "mode": [
      0,
      3,
      6,
      10,
      7,
      3,
      0,
      1,
      6,
      3,
      2,
      0
    ],
    "pace": 0,
    "texture": 5
  },
  "hollow_regent": {
    "root": 32,
    "mode": [
      0,
      7,
      1,
      0,
      6,
      3,
      7,
      1,
      0,
      3,
      6,
      0
    ],
    "pace": 3,
    "texture": 5
  }
};
function frequency(n){return 440*Math.pow(2,(n-69)/12)}
function render(spec){
 const total=RATE*DURATION,L=new Float32Array(total),R=new Float32Array(total),tau=2*Math.PI;
 let noise=0x456789ab+spec.texture*379,low=0,air=0;
 const chord=[0,3,7],base=frequency(spec.root);
 const panning=[-.42,.12,.43],edge=t=>Math.max(0,Math.min(1,t/.35,(DURATION-t)/.55));
 for(let i=0;i<total;i++){
  const t=i/RATE,bar=Math.min(15,Math.floor(t/2)),local=t%2;
  const section=bar<4?0:bar<12?1:2;
  const progression=bar<12?spec.mode[bar]:[spec.mode[4],spec.mode[6],spec.mode[2],0][bar-12];
  const note=frequency(spec.root+progression),env=Math.max(0,Math.min(1,local/.38,(2-local)/.42)),f=edge(t);
  noise=(Math.imul(noise,1664525)+1013904223)>>>0;const white=noise/2147483648-1;low=.982*low+.018*white;air=.86*air+.14*white;
  let left=.034*Math.sin(tau*base*.5*t)+.014*Math.sin(tau*base*t),right=left;
  for(let k=0;k<chord.length;k++){
   const h=note*Math.pow(2,(chord[k]+(section===1&&k===2?12:0))/12),ph=tau*h*local+.09*Math.sin(tau*(.32+k*.07)*t);
   const texture=(.035/(1+k*.45))*env*(Math.sin(ph)+.28*Math.sin(ph*2.002)+.085*Math.sin(ph*3.012));
   left+=texture*Math.sqrt((1-panning[k])/2);right+=texture*Math.sqrt((1+panning[k])/2);
  }
  const pluckT=local%(section===1?.5:1),index=(bar+(local>1?2:1))%12,mel=frequency(spec.root+12+spec.mode[index]);
  const pluck=(spec.texture===4?.032:.021)*Math.exp(-pluckT*5.2)*Math.min(1,pluckT/.009)*(Math.sin(tau*mel*pluckT)+.32*Math.sin(tau*mel*2.008*pluckT)+.12*Math.sin(tau*mel*3.003*pluckT));
  const pan=Math.sin(bar*1.7)*.5;left+=pluck*(1-pan);right+=pluck*(1+pan);
  const bell=local,ring=note*(spec.texture===3?4:3);
  if(bar%4===0||section===1&&bar%3===0){const bellValue=.035*Math.exp(-bell*3.1)*Math.min(1,bell/.008)*(Math.sin(tau*ring*bell)+.28*Math.sin(tau*ring*1.52*bell)+.13*Math.sin(tau*ring*2.17*bell));left+=bellValue*.72;right+=bellValue*1.18}
  const step=t%(spec.pace>=2?.5:1);
  if(spec.pace>0){const pulse=.048*(spec.pace/2)*Math.exp(-step*11)*Math.sin(tau*(54*step-14*step*step));const scrape=.016*air*Math.exp(-step*24)*(section===1?1:.4);left+=pulse+scrape;right+=pulse-scrape}
  const ambience=low*(spec.texture===4?.11:.045)*(0.5+.5*Math.sin(tau*.17*t+spec.texture));
  left+=ambience;right+=ambience*.75+air*.006*Math.sin(t*.6);
  L[i]=left*f;R[i]=right*f;
 }
 const out=new Float32Array(total*2);let dcL=0,dcR=0,ss=0,peak=0,cross=0,sl=0,sr=0;
 for(let i=0;i<total;i++){
  let l=L[i],r=R[i];for(const [ms,gain] of [[37,.11],[83,.10],[151,.085],[271,.055],[419,.034]]){const delay=Math.floor(RATE*ms/1000);if(i>=delay){l+=R[i-delay]*gain;r+=L[i-delay]*gain}}
  dcL=.9995*dcL+.0005*l;dcR=.9995*dcR+.0005*r;l-=dcL;r-=dcR;
  const fade=Math.max(0,Math.min(1,(total-i-1)/(RATE*.3)));
  l=Math.tanh(l*1.4)/1.4*fade;r=Math.tanh(r*1.4)/1.4*fade;
  out[2*i]=l;out[2*i+1]=r;ss+=l*l+r*r;peak=Math.max(peak,Math.abs(l),Math.abs(r));
 }
 const gain=Math.min(.125/Math.sqrt(ss/(2*total)),.79/peak);ss=0;peak=0;let clips=0;
 for(let i=0;i<total;i++){const l=out[2*i]*gain,r=out[2*i+1]*gain;out[2*i]=l;out[2*i+1]=r;ss+=l*l+r*r;peak=Math.max(peak,Math.abs(l),Math.abs(r));cross+=l*r;sl+=l*l;sr+=r*r;if(Math.abs(l)>=1||Math.abs(r)>=1)clips++}
 return {samples:out,peakDb:20*Math.log10(peak),rmsDb:20*Math.log10(Math.sqrt(ss/(2*total))),correlation:cross/Math.sqrt(sl*sr),clips};
}
function wav(samples){const a=new Uint8Array(44+samples.length*2),v=new DataView(a.buffer);const word=(i,s)=>{for(let k=0;k<s.length;k++)a[i+k]=s.charCodeAt(k)};word(0,"RIFF");v.setUint32(4,a.length-8,true);word(8,"WAVE");word(12,"fmt ");v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,2,true);v.setUint32(24,RATE,true);v.setUint32(28,RATE*4,true);v.setUint16(32,4,true);v.setUint16(34,16,true);word(36,"data");v.setUint32(40,samples.length*2,true);for(let i=0;i<samples.length;i++)v.setInt16(44+2*i,Math.round(Math.max(-1,Math.min(1,samples[i]))*32767),true);return a}
const manifest=[];
for(const [name,spec] of Object.entries(tracks)){const result=render(spec);writeFileSync(new URL(name+".wav",import.meta.url),wav(result.samples));manifest.push({name,seconds:DURATION,sample_rate:RATE,channels:2,peak_dbfs:+result.peakDb.toFixed(2),rms_dbfs:+result.rmsDb.toFixed(2),stereo_correlation:+result.correlation.toFixed(4),clipped_frames:result.clips})}
writeFileSync(new URL("mastering.json",import.meta.url),JSON.stringify(manifest,null,2)+"\n");
