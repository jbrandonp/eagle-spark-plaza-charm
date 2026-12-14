import {writeFileSync} from "node:fs"
const RATE=16000,DURATION=24;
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
 const total=RATE*DURATION,raw=new Float64Array(total),tau=2*Math.PI;
 let noise=0x456789ab,filtered=0;
 const chord=[0,3,7],base=frequency(spec.root);
 const fade=t=>Math.min(1,t/.35,(DURATION-t)/.55);
 for(let i=0;i<total;i++){
  const t=i/RATE,bar=Math.min(11,Math.floor(t/2)),local=t%2,note=frequency(spec.root+spec.mode[bar]),env=Math.min(1,local/.45,(2-local)/.6),f=fade(t);
  noise=(Math.imul(noise,1664525)+1013904223)>>>0;filtered=.975*filtered+.025*(noise/2147483648-1);
  let sample=.026*Math.sin(tau*base*.5*t)+.018*Math.sin(tau*base*t);
  for(let k=0;k<chord.length;k++){
   const h=note*Math.pow(2,chord[k]/12),ph=tau*h*local+.12*Math.sin(tau*(.4+k*.08)*t);
   sample+=env*(.038/(1+k*.45))*(Math.sin(ph)+.25*Math.sin(ph*2.002)+.11*Math.sin(ph*3.01));
  }
  const pluckT=local%1,mel=frequency(spec.root+12+spec.mode[(bar+1)%12]);
  sample+=(spec.texture===4?.024:.014)*Math.exp(-pluckT*4.8)*Math.min(1,pluckT/.015)*(Math.sin(tau*mel*pluckT)+.32*Math.sin(tau*mel*2.008*pluckT));
  const bell=local,ring=note*(spec.texture===3?4:3);
  if(bar%3===0)sample+=.025*Math.exp(-bell*3.1)*Math.min(1,bell/.008)*(Math.sin(tau*ring*bell)+.28*Math.sin(tau*ring*1.52*bell));
  const step=t%(spec.pace>=2?.5:1);
  if(spec.pace>0)sample+=.045*(spec.pace/2)*Math.exp(-step*11)*Math.sin(tau*(54*step-14*step*step));
  sample+=filtered*(spec.texture===4?.10:.035)*(0.5+.5*Math.sin(tau*.17*t+spec.texture));
  raw[i]=sample*Math.max(0,f);
 }
 const wet=new Float64Array(total);let dc=0;
 for(let i=0;i<total;i++){
  let x=raw[i];for(const [ms,gain] of [[71,.13],[137,.11],[233,.07],[419,.045]]){const delay=Math.floor(RATE*ms/1000);if(i>=delay)x+=raw[i-delay]*gain}
  dc=.999*dc+.001*x;x-=dc;wet[i]=Math.tanh(x*1.6)/1.6*Math.max(0,Math.min(1,(total-i)/(RATE*.3)));
 }
 let ss=0,peak=0;for(const x of wet){ss+=x*x;peak=Math.max(peak,Math.abs(x))}
 const gain=Math.min(.13/Math.sqrt(ss/total),.8/peak);ss=0;peak=0;
 for(let i=0;i<total;i++){wet[i]*=gain;ss+=wet[i]*wet[i];peak=Math.max(peak,Math.abs(wet[i]))}
 return {samples:wet,peakDb:20*Math.log10(peak),rmsDb:20*Math.log10(Math.sqrt(ss/total))};
}
function wav(samples){const a=new Uint8Array(44+samples.length*2),v=new DataView(a.buffer);const word=(i,s)=>{for(let k=0;k<s.length;k++)a[i+k]=s.charCodeAt(k)};word(0,"RIFF");v.setUint32(4,a.length-8,true);word(8,"WAVE");word(12,"fmt ");v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,RATE,true);v.setUint32(28,RATE*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);word(36,"data");v.setUint32(40,samples.length*2,true);for(let i=0;i<samples.length;i++)v.setInt16(44+2*i,Math.round(Math.max(-1,Math.min(1,samples[i]))*32767),true);return a}
const manifest=[];
for(const [name,spec] of Object.entries(tracks)){const result=render(spec);writeFileSync(new URL(name+".wav",import.meta.url),wav(result.samples));manifest.push({name,seconds:DURATION,sample_rate:RATE,channels:1,peak_dbfs:+result.peakDb.toFixed(2),rms_dbfs:+result.rmsDb.toFixed(2)})}
writeFileSync(new URL("mastering.json",import.meta.url),JSON.stringify(manifest,null,2)+"\n");
