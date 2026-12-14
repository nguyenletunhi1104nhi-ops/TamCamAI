// Export only source-controlled/source-visible app files, never local secrets/artifacts.
import fs from 'node:fs/promises';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
const root=process.cwd();
const target=path.resolve('C:/Users/ADMIN/.codex/worktrees/staging-20261206/TamCamAI');
const groups=['src','public','server','ai-service','scripts','package.json','package-lock.json','index.html','vite.config.js','eslint.config.js','.gitignore','firestore.rules','firestore.indexes.json'];
const files=[...new Set(execFileSync('git',['ls-files','--cached','--others','--exclude-standard','-z','--',...groups],{cwd:root}).toString().split('\0').filter(Boolean))];
const phase12Frontend=new Set(['src/firebase/firebase.js','src/pages/Chat/Chat.jsx','src/pages/Chat/components/ChatMarkdown.jsx','src/utils/chatRoutingPolicy.js','src/utils/productivityContext.js','src/utils/intentRouting.js']);
let copied=0;
for(const relative of files){
 assert.ok(!/(^|\/)\.env($|\.)/.test(relative)||relative.endsWith('.example'),'Secret environment file forbidden');
 assert.ok(!/(^|\/)(node_modules|artifacts|\.git|\.venv)(\/|$)/.test(relative),'Generated folder forbidden');
 const destination=path.resolve(target,relative);assert.ok(destination.startsWith(target+path.sep));
 if(relative.startsWith('src/')&&!phase12Frontend.has(relative)){
   let original;try{original=execFileSync('git',['show',`HEAD:${relative}`],{cwd:target,stdio:['ignore','pipe','ignore'],maxBuffer:64*1024*1024});}catch{}
   if(original){await fs.mkdir(path.dirname(destination),{recursive:true});await fs.writeFile(destination,original);}
   else await fs.rm(destination,{force:true}); // Only a file exported by this script into its dedicated checkout.
   continue;
 }
 const content=await fs.readFile(path.resolve(root,relative));
 assert.ok(!/(?:sk-(?:proj-)?[A-Za-z0-9_-]{35,}|-----BEGIN (?:RSA )?PRIVATE KEY-----\r?\n)/.test(content.toString()),`Secret pattern in ${relative}`);
 await fs.mkdir(path.dirname(destination),{recursive:true});await fs.writeFile(destination,content);copied++;
}
const chatPath=path.join(target,'src/pages/Chat/Chat.jsx');
await fs.writeFile(chatPath,(await fs.readFile(chatPath,'utf8')).replace('chat-basic rounded-2xl border border-gray-200 bg-white','chat-basic rounded-2xl border border-pink-100 bg-white'));
console.log(JSON.stringify({checkout:target,copied,secretPatternMatches:0,environmentFilesCopied:0}));
