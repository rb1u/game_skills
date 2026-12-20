import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';

const sources = new Map([
  ['dev','gamedev-skills/awesome-gamedev-agent-skills'],
  ['craft','ndragun92/gamedev-craft'],
  ['eng','obra/superpowers']
]);
const [action,source,topic='',...flags]=process.argv.slice(2);
const external=/^[a-z0-9][a-z0-9-]{0,38}\/[a-z0-9_.-]{1,100}$/i.test(source) && !source.endsWith('.');
const repo=sources.get(source) || (external ? source.toLowerCase() : null);
const cache=external ? 'gh-'+repo.replace('/','@') : source;
const offline=flags.includes('--offline'), refresh=flags.includes('--refresh');
const usage='node learn.mjs search "关键词" [--recent] 或 find|get dev|craft|eng|owner/repo <关键词、技能名或 @readme> [--refs] [--offline|--refresh]';
const check=(condition,message)=>{if(!condition) throw Error(message)};
const hash=s=>/^[a-f0-9]{40}$/.test(s);

function github(endpoint) {
  check(!offline,'离线缓存缺少此项');
  const body=execFileSync('gh',['api','--hostname','github.com',endpoint],{
    encoding:'utf8',timeout:30000,maxBuffer:10*1024*1024,env:{...process.env,GH_PROMPT_DISABLED:'1'}
  });
  return JSON.parse(body);
}
const api=route=>github(`repos/${repo}/${route}`);

function search() {
  check(source?.trim() && !source.startsWith('-') && source.length<=180 && !flags.length && (!topic || topic==='--recent'),usage);
  const query=encodeURIComponent(`${source.trim()} is:public archived:false fork:false`);
  const sort=topic==='--recent'?'&sort=updated&order=desc':'';
  const {items,incomplete_results}=github(`search/repositories?q=${query}&per_page=10${sort}`);
  const results=items.filter(r=>!r.private&&!r.archived&&!r.fork).map(r=>({
    repo:r.full_name,description:r.description?.slice(0,220),license:r.license?.spdx_id ?? 'unknown',
    pushed:r.pushed_at,stars:r.stargazers_count,url:r.html_url
  }));
  console.log(JSON.stringify({incomplete:incomplete_results,results},null,2));
}

function dir(...parts) {
  let cur=process.cwd();
  for(const part of ['.game-knowledge',...parts]) {
    cur=path.join(cur,part);
    const info=fs.lstatSync(cur,{throwIfNoEntry:false});
    if(!info) fs.mkdirSync(cur);
    else check(info.isDirectory()&&!info.isSymbolicLink(),`缓存目录无效：${cur}`);
  }
  return cur;
}
function save(file,text) {
  const tmp=`${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp,text,{flag:'wx'});
  fs.renameSync(tmp,file);
}
function catalog() {
  const index=path.join(dir(cache),'index.json');
  if(!refresh && fs.existsSync(index)) return JSON.parse(fs.readFileSync(index,'utf8'));
  if(external) {
    const meta=github(`repos/${repo}`);
    check(meta.visibility==='public' && meta.full_name.toLowerCase()===repo,'仅支持名称匹配的公开仓库');
  }
  const commit=api('commits/HEAD');
  check(hash(commit.sha),'无效提交');
  const {tree,truncated}=api(`git/trees/${commit.sha}?recursive=1`);
  check(!truncated,'上游目录过大，索引不完整');
  const files=tree.filter(f=>f.type==='blob' && f.mode!=='120000' && /(?:\.md$|^(LICENSE|NOTICE)(\.txt)?$)/i.test(f.path));
  const data={repo,sha:commit.sha,fetched:new Date().toISOString(),files};
  save(index,JSON.stringify(data));
  return data;
}
function run() {
  if(action==='search') return search();
  check(repo && ['find','get'].includes(action)&&topic && !topic.startsWith('-') && flags.every(x=>['--offline','--refresh','--refs'].includes(x)) && !(offline&&refresh),usage);
  const {sha,files,fetched,repo:origin}=catalog();
  check(origin===repo && hash(sha),'索引无效，请使用 --refresh');
  const skills=files.filter(f=>/(^|\/)SKILL\.md$/.test(f.path));
  const special={'@root':'SKILL.md','@readme':'README.md'};
  const single=Object.hasOwn(special,topic);
  const match=single ? files.filter(f=>f.path.toLowerCase()===special[topic].toLowerCase()) :
    skills.filter(f=>action==='find'? f.path.toLowerCase().includes(topic.toLowerCase()):f.path.split('/').at(-2)===topic);
  console.log(`${repo}@${sha} (${fetched})`);
  if(action==='find') return console.log(match.map(x=>x.path).join('\n')||'无匹配');
  check(match.length===1 && (single || /^[a-z0-9_][a-z0-9_-]*$/i.test(topic)),'需要唯一完整技能名，先用 find 查询');
  const prefix=match[0].path.slice(0,match[0].path.lastIndexOf('/')+1);
  const refs=files.filter(f=>f.path.startsWith(prefix+'references/'));
  const docs=[...files.filter(f=>/^(LICENSE|NOTICE)(\.(md|txt))?$/i.test(f.path)),match[0]];
  if(flags.includes('--refs')) docs.push(...refs);
  check(docs.length<=35 && docs.every(f=>f.size<=512*1024 && hash(f.sha)),'参考包过大或无效，请改用单篇查阅');
  const base=dir(cache,sha,topic);
  for(const f of docs) {
    const name=f.path.startsWith(prefix)?f.path.slice(prefix.length):f.path;
    const components=name.split('/');
    check(components.every(x=>/^[a-z0-9_][a-z0-9_.-]*$/i.test(x) && !x.endsWith('.')),'不支持的参考文件名');
    const leaf=components.pop();
    const file=path.join(dir(cache,sha,topic,...components),leaf);
    const stat=fs.lstatSync(file,{throwIfNoEntry:false});
    if(stat) check(stat.isFile() && stat.size===f.size,`缓存异常：${file}`);
    else {
      const blob=api(`git/blobs/${f.sha}`);
      check(blob.sha===f.sha && blob.encoding==='base64','上游文件不匹配');
      const data=Buffer.from(blob.content,'base64');
      check(data.length===f.size,'文件下载不完整');
      save(file,data);
    }
  }
  console.log(JSON.stringify({base,source:`https://github.com/${repo}/tree/${sha}/${prefix}`,read:docs.map(f=>f.path),references:refs.length},null,2));
}
try {run()} catch(err) {console.error(err.message);process.exitCode=1}
