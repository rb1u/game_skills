import {readFileSync} from 'node:fs';

function wav(b) {
  const tag = i => b.toString('ascii',i,i+4);
  if (tag(0)!=='RIFF' || tag(8)!=='WAVE') throw Error('需要 RIFF WAV');
  let fmt, samples;
  for(let i=12;i+8<=b.length;) {
    const n=b.readUInt32LE(i+4), end=i+8+n;
    if (end>b.length) throw Error('WAV 数据不完整');
    if(tag(i)==='fmt ') fmt=b.subarray(i+8,end);
    if(tag(i)==='data') samples=b.subarray(i+8,end);
    i=end+n%2;
  }
  if(!fmt || fmt.length<16 || fmt.readUInt16LE(0)!==1 || fmt.readUInt16LE(14)!==16 || !samples?.length) throw Error('仅支持非空的 16-bit PCM WAV');
  const channels=fmt.readUInt16LE(2), hz=fmt.readUInt32LE(4), count=samples.length/2;
  if(!channels || !hz || count%channels) throw Error('无效采样参数');
  let peak=0,squares=0,fullScaleSamples=0;
  for(let i=0;i<samples.length;i+=2) {
    const x=samples.readInt16LE(i);
    if(x===-32768 || x===32767) fullScaleSamples++;
    peak=Math.max(peak,Math.abs(x)); squares+=x*x;
  }
  const db=x=>x ? 20*Math.log10(x/32768) : '-inf';
  return {channels,hz,seconds:count/channels/hz,peakDbfs:db(peak),rmsDbfs:db(Math.sqrt(squares/count)),fullScaleSamples};
}

function analyze(mode,input,param) {
  if(!input) throw Error('缺少输入');
  if(mode==='drop') {
    const p=Number(input),n=Number(param);
    if(!(p>0 && p<=1 && Number.isSafeInteger(n) && n>=0)) throw Error('需要概率 (0,1] 和非负整数次数');
    const first=q=>p===1?1:Math.ceil(Math.log1p(-q)/Math.log1p(-p));
    return {p,n,noDrop:n===0?1:Math.exp(n*Math.log1p(-p)),meanAttempts:1/p,p50:first(.5),p95:first(.95)};
  }
  const data=readFileSync(input);
  if(mode==='wav') return wav(data);
  const text=data.toString('utf8').trim();
  if(mode==='log') {
    const hits=[];
    let total=0;
    for(const [i,line] of text.split(/\r?\n/).entries()) {
      if(/\b(error|exception|fatal|panic|crash|warning|failed)\b|\w+Exception\b|错误|异常|警告|崩溃/i.test(line)) {
        total++;
        if(hits.length<30) hits.push({line:i+1,sample:line.slice(0,200)});
      }
    }
    return {total,hits};
  }
  if(!['frames','stats'].includes(mode)) throw Error('模式：frames / stats / log / wav / drop');
  const v=text.split(/\s+/).map(Number),n=v.length;
  if(!text || !v.every(x=>Number.isFinite(x) && (mode!=='frames'||x>0))) throw Error('需要空白分隔的数字，帧时间必须为正');
  v.sort((a,b)=>a-b);
  const q=p=>v[Math.ceil(p*n)-1];
  const mean=v.reduce((a,b)=>a+b,0)/n;
  const stats={n,min:v[0],mean,p50:q(.5),p90:q(.9),p95:q(.95),p99:q(.99),max:v.at(-1)};
  if(mode==='stats') return stats;
  const fps=Number(param);
  if(!Number.isFinite(fps)||fps<=0) throw Error('请提供目标 FPS');
  return {...stats,unit:'ms',averageFps:1000/mean,budgetMs:1000/fps,overBudgetPercent:100*v.filter(x=>x>1000/fps).length/n};
}
try { console.log(JSON.stringify(analyze(...process.argv.slice(2)),null,2)); }
catch(e) { console.error(e.message); process.exitCode=2; }
