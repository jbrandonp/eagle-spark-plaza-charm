import {readFileSync} from "node:fs"
const manifest=JSON.parse(readFileSync(new URL("../godot/audio/mastering.json",import.meta.url),"utf8"))
if(manifest.length!==9)throw new Error("Expected nine themes")
for(const entry of manifest){
 const file=readFileSync(new URL("../godot/audio/"+entry.name+".wav",import.meta.url))
 if(file.toString("ascii",0,4)!=="RIFF"||file.toString("ascii",8,12)!=="WAVE"||file.readUInt16LE(22)!==2||file.readUInt32LE(24)!==entry.sample_rate||file.readUInt32LE(40)!==file.length-44)throw new Error(entry.name+" invalid PCM header")
 const frames=(file.length-44)/4;let sum=0,peak=0,cross=0,sl=0,sr=0,clips=0
 for(let i=0;i<frames;i++){const l=file.readInt16LE(44+4*i)/32767,r=file.readInt16LE(46+4*i)/32767;sum+=l*l+r*r;peak=Math.max(peak,Math.abs(l),Math.abs(r));cross+=l*r;sl+=l*l;sr+=r*r;if(Math.abs(l)>=1||Math.abs(r)>=1)clips++}
 const rms=20*Math.log10(Math.sqrt(sum/(frames*2))),p=20*Math.log10(peak),corr=cross/Math.sqrt(sl*sr)
 if(frames!==entry.seconds*entry.sample_rate||clips!==0||Math.abs(rms-entry.rms_dbfs)>.1||Math.abs(p-entry.peak_dbfs)>.1||Math.abs(corr-entry.stereo_correlation)>.005||corr<0.1||corr>.999||p>-1)throw new Error(entry.name+" mastering mismatch")
 for(const ch of [0,1]){const first=file.readInt16LE(44+ch*2)/32767,last=file.readInt16LE(file.length-4+ch*2)/32767;if(Math.abs(first-last)>.02)throw new Error(entry.name+" loop endpoint discontinuity")}
 console.log(entry.name+": "+entry.seconds+"s stereo; peak "+p.toFixed(2)+" dBFS; RMS "+rms.toFixed(2)+" dBFS; correlation "+corr.toFixed(3))
}

for(const name of ["warning","hit","hurt","loot","dodge","death","descent","boss","step","cast","guard"]){
 const f=readFileSync(new URL("../godot/audio/"+name+".wav",import.meta.url));if(f.length<=44||f.toString("ascii",0,4)!=="RIFF"||f.toString("ascii",8,12)!=="WAVE"||f.readUInt16LE(20)!==1||f.readUInt16LE(22)!==1||f.readUInt16LE(34)!==16||f.readUInt32LE(40)!==f.length-44)throw new Error(name+" invalid SFX");let peak=0;for(let i=44;i<f.length;i+=2)peak=Math.max(peak,Math.abs(f.readInt16LE(i)/32768));if(peak===0||peak>=.999)throw new Error(name+" silent or clipped");console.log(name+" SFX peak "+(20*Math.log10(peak)).toFixed(2)+" dBFS")
}
