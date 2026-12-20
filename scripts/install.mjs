import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import os from 'node:os';

const root = fs.realpathSync(fileURLToPath(new URL('../', import.meta.url)));
const [dest, flag, extra] = process.argv.slice(2);
if (!dest || dest.startsWith('-') || (flag && flag !== '--apply') || extra) {
  console.error('node install.mjs <已存在的游戏根目录> [--apply]');
  process.exit(2);
}
const target = fs.realpathSync(dest);
if (!fs.statSync(target).isDirectory() || [root, path.parse(target).root, os.homedir(), path.join(os.homedir(),'.config','opencode')].includes(target)) throw Error('请选择独立的游戏工程目录');
const skill = '.opencode/skills/game-studio';
const refs = 'ARCHITECTURE ASSETS AUTOMATION BALANCE CONTENT DESIGN FRESH_EYES IDEA LOCALIZATION MARKETING OPTIMIZATION POLISH PROTOTYPE QA RELEASE REVIEW UX'.split(' ').map(x => `GAME_${x}.md`);
const files = [
  'SKILL.md', ...[...refs,'ART_DIRECTION.md','OPEN_SOURCE.md'].map(x=>`references/${x}`),
  ...['PROJECT_STATE','DECISIONS','ROADMAP','KNOWN_ISSUES'].map(x => `templates/${x}.md`),
  ...['README.md','run.mjs','compare.ps1','record.ps1','analyze.mjs','learn.mjs'].map(x => `scripts/${x}`)
];
const pending = [], conflicts = [];
for (const name of files) {
  const rel = `${skill}/${name}`;
  const data = fs.readFileSync(path.join(root,rel));
  let out = target;
  for (const part of rel.split('/')) {
    out = path.join(out,part);
    if (fs.lstatSync(out,{throwIfNoEntry:false})?.isSymbolicLink()) throw Error(`跳过链接路径，未安装：${out}`);
  }
  if (!fs.existsSync(out)) pending.push({out,data});
  else if (!fs.readFileSync(out).equals(data)) conflicts.push(out);
}
if (conflicts.length) {
  console.error('以下文件有差异，请先手动合并。未写入：',conflicts);
  process.exit(1);
}
console.log({target,skill:'game-studio',add:pending.length,unchanged:files.length-pending.length});
if (!flag) console.log('仅预览。确认后加 --apply。');
else {
  for (const {out,data} of pending) {
    fs.mkdirSync(path.dirname(out),{recursive:true});
    fs.writeFileSync(out,data,{flag:'wx'});
  }
  console.log('请退出并重启 OpenCode，在目标游戏根目录使用。');
}
