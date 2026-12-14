import {writeFileSync} from "node:fs"
const specs={"warning":[240,390,0.18,0.5],"hit":[130,60,0.12,0.75],"hurt":[85,45,0.2,0.65],"loot":[740,990,0.26,0.4],"dodge":[440,100,0.14,0.35],"death":[160,40,0.75,0.55],"descent":[110,82,0.65,0.45],"boss":[98,147,1.1,0.45]};
const rate=16000;
function wav(samples){const a=new Uint8Array(44+samples.length*2),v=new DataView(a.buffer);const word=(i,s)=>{for(let k=0;k<s.length;k++)a[i+k]=s.charCodeAt(k)};word(0,"RIFF");v.setUint32(4,a.length-8,true);word(8,"WAVE");word(12,"fmt ");v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);word(36,"data");v.setUint32(40,samples.length*2,true);for(let i=0;i<samples.length;i++)v.setInt16(44+2*i,Math.round(Math.max(-1,Math.min(1,samples[i]))*32767),true);return a}
function effect([f0,f1,dur,amp]){let phase=0;return Array.from({length:Math.floor(dur*rate)},(_,i)=>{const t=i/rate,x=t/dur,f=f0*Math.pow(f1/f0,x);phase+=2*Math.PI*f/rate;const env=Math.min(1,t/.012)*Math.pow(1-x,2);return amp*env*(.78*Math.sin(phase)+.16*Math.sin(2.003*phase)+.06*Math.sin(3.017*phase))})}
const melody=[73.416,110,87.307,82.407,73.416,97.999,65.406,82.407];
function score(){return Array.from({length:rate*16},(_,i)=>{const t=i/rate,beat=Math.floor(t/2),local=t%2,f=melody[beat],env=Math.sin(Math.PI*local/2)**2;const bed=.08*Math.sin(2*Math.PI*36.708*t)*Math.sin(Math.PI*t/16)**2;return bed+env*(.14*Math.sin(2*Math.PI*f*local)+.045*Math.sin(2*Math.PI*f*1.5*local)+.018*Math.sin(2*Math.PI*f*2.003*local))})}
for(const [name,spec] of Object.entries(specs))writeFileSync(new URL(name+".wav",import.meta.url),wav(effect(spec)))
writeFileSync(new URL("veyre.wav",import.meta.url),wav(score()))
