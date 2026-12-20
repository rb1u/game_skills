import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
import os from 'node:os';

const home=fileURLToPath(new URL('.',import.meta.url));
const tmp=fs.mkdtempSync(path.resolve(process.argv.slice(2).find(x=>!x.startsWith('--')) || os.tmpdir(),'game-kit-测试 '));
function execute(bin,args,status=0) {
  const r=spawnSync(bin,args,{cwd:tmp,encoding:'utf8',timeout:30000,maxBuffer:8*1024*1024});
  assert.equal(r.status,status,r.error?.message || r.stderr || r.stdout);
  return r.stdout;
}
const node=(script,args,status)=>execute(process.execPath,[script,...args],status);
try {
  const install=path.join(home,'install.mjs');
  node(install,['.']);
  assert.deepEqual(fs.readdirSync(tmp),[]);
  node(install,['.','--apply']);
  node(install,['.','--apply']);
  const kit=path.join(tmp,'.opencode','skills','game-studio');
  assert.deepEqual(fs.readdirSync(tmp),['.opencode']);
  const script=name=>path.join(kit,'scripts',name);
  const learn=script('learn.mjs');
  node(learn,['get','dev','game-feel','--offline'],1);
  node(learn,['get','../invalid','test','--offline'],1);
  node(learn,['search','godot','--offline'],1);
  if(process.argv.includes('--online')) {
    const found=JSON.parse(node(learn,['search','godot skills in:name']));
    assert.ok(found.results.length && found.results.every(r=>r.url.startsWith('https://github.com/')));
    const candidate='EL4CTEO/godot-skills';
    for(const name of ['@readme','godot-shaders-vfx']) {
      const args=['get',candidate,name];
      const output=node(learn,args);
      assert.equal(node(learn,[...args,'--offline']),output);
      console.log('External OK:',JSON.parse(output.slice(output.indexOf('{'))).source);
    }
    assert.match(node(learn,['find',candidate,'shader','--offline']),/godot-shaders-vfx/);
    for(const [source,name] of [['dev','game-feel'],['craft','gamedev-craft-loot'],['eng','systematic-debugging']]) {
      const args=['get',source,name,'--refs'];
      const output=node(learn,args);
      assert.equal(node(learn,[...args,'--offline']),output);
      assert.ok(node(learn,['find',source,name,'--offline']).includes(`${name}/SKILL.md`));
      const info=JSON.parse(output.slice(output.indexOf('{')));
      assert.ok(fs.statSync(path.join(info.base,'SKILL.md')).size>0);
      if(source==='dev') assert.ok(fs.existsSync(path.join(info.base,'references','feedback-recipes.md')));
      console.log('Online + offline OK:',info.source);
    }
  }
  const analyze=(...args)=>JSON.parse(node(script('analyze.mjs'),args));
  const skills=fs.readdirSync(path.join(tmp,'.opencode','skills'));
  assert.deepEqual(skills,['game-studio']);
  for(const skill of skills) {
    const md=fs.readFileSync(path.join(tmp,'.opencode','skills',skill,'SKILL.md'),'utf8');
    assert.ok(md.includes(`name: ${skill}`));
    const docs=fs.readdirSync(path.join(kit,'references'));
    assert.equal(docs.length,19);
    for(const ref of docs) assert.ok(md.includes(ref),ref);
    assert.ok(fs.existsSync(script('README.md')));
    console.log('Entry characters:',[...md].length,'on-demand guides:',docs.length);
  }
  const output=JSON.parse(node(script('run.mjs'),['.','5',process.execPath,'-e',"console.error('test error')"]));
  assert.equal(analyze('log',path.join(output.out,'run.log')).total,1);
  node(script('run.mjs'),['.','5',process.execPath,'-e','process.exit(7)'],7);
  node(script('run.mjs'),['.','1',process.execPath,'-e','setTimeout(()=>{},5000)'],124);
  fs.writeFileSync(path.join(tmp,'data.txt'),'10 10 10 30');
  assert.equal(analyze('frames','data.txt','60').overBudgetPercent,25);
  assert.equal(analyze('stats','data.txt').mean,15);
  assert.ok(Math.abs(analyze('drop','0.1','20').noDrop-.9**20)<1e-10);
  const wave=Buffer.from('524946462800000057415645666d74201000000001000100401f0000803e000002001000646174610400000000800000','hex');
  fs.writeFileSync(path.join(tmp,'sample.wav'),wave);
  assert.equal(analyze('wav','sample.wav').fullScaleSamples,1);
  if(process.platform==='win32') {
    fs.writeFileSync(path.join(tmp,'a.png'),Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=','base64'));
    execute('powershell.exe',['-NoProfile','-File',script('compare.ps1'),'a.png','a.png','pair.png']);
    assert.equal(fs.readFileSync(path.join(tmp,'pair.png')).readUInt32BE(16),2);
    execute('powershell.exe',['-NoProfile','-Command',"$ErrorActionPreference='Stop'; Get-Command './.opencode/skills/game-studio/scripts/record.ps1'"]);
  }
  if(process.argv.includes('--cli')) {
    const loaded=JSON.parse(execute('opencode',['debug','skill']));
    for(const name of skills) {
      const loc=loaded.find(s=>s.name===name)?.location;
      assert.ok(loc && !path.relative(tmp,loc).startsWith('..'),`${name}: ${loc} vs ${tmp}`);
    }
    console.log('OpenCode found game-studio');
  }
  const modified=path.join(kit,'references','GAME_QA.md');
  fs.writeFileSync(modified,'custom');
  node(install,['.','--apply'],1);
  assert.equal(fs.readFileSync(modified,'utf8'),'custom');
  console.log('PASS: local install, references, conflicts, runner, analysis and platform checks');
} finally { fs.rmSync(tmp,{recursive:true,force:true}); }
