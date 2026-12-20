import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const [parent,seconds,cmd,...args] = process.argv.slice(2);
if (!cmd || !Number.isInteger(+seconds) || +seconds<1 || +seconds>86400 || !fs.statSync(parent).isDirectory()) {
  console.error('node run.mjs <已有输出目录> <超时秒数> <程序> [参数...]');
  process.exit(2);
}
const out = fs.mkdtempSync(path.resolve(parent,'game-run-'));
const log = fs.openSync(path.join(out,'run.log'),'wx');
const start = Date.now();
const result = spawnSync(cmd,args,{stdio:['ignore',log,log],timeout:+seconds*1000,killSignal:'SIGKILL',env:{...process.env,GAME_TEST_OUTPUT:out}});
fs.closeSync(log);
const report = {out,cwd:process.cwd(),cmd,start:new Date(start).toISOString(),elapsedMs:Date.now()-start,status:result.status,signal:result.signal,error:result.error?.message};
fs.writeFileSync(path.join(out,'result.json'),JSON.stringify(report,null,2));
console.log(JSON.stringify(report));
process.exitCode = result.error?.code==='ETIMEDOUT' ? 124 : result.status ?? 1;
