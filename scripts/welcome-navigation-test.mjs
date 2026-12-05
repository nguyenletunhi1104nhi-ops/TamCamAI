import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';
import * as React from 'react';
import * as jsxRuntime from 'react/jsx-runtime';
import * as Router from 'react-router-dom';
import {act,create} from 'react-test-renderer';
import {transformWithOxc} from 'vite';

globalThis.IS_REACT_ACT_ENVIRONMENT=true;
let user={uid:'navigation-test'};
const modules=new Map();
function synthetic(name,exports){
  if(!modules.has(name))modules.set(name,new vm.SyntheticModule(Object.keys(exports),function(){for(const [key,value]of Object.entries(exports))this.setExport(key,value);}));
  return modules.get(name);
}
async function load(filename){
  filename=path.resolve(filename);
  if(modules.has(filename))return modules.get(filename);
  let code=await fs.readFile(filename,'utf8');
  if(filename.endsWith('.jsx'))code=(await transformWithOxc(code,filename,{jsx:{runtime:'automatic'}})).code;
  const module=new vm.SourceTextModule(code,{identifier:filename});modules.set(filename,module);
  await module.link(async(specifier,parent)=>{
    if(specifier==='react')return synthetic(specifier,React);
    if(specifier==='react/jsx-runtime')return synthetic(specifier,jsxRuntime);
    if(specifier==='react-router-dom')return synthetic(specifier,Router);
    if(specifier.endsWith('/hooks/useAuthUser'))return synthetic('auth',{useAuthUser:()=>user});
    if(specifier.endsWith('/BrandContents'))return synthetic('brand',{default:()=>null});
    if(specifier==='./SlideToStart')return synthetic('slider',{default:({onComplete})=>React.createElement('button',{onClick:onComplete},'Bắt đầu')});
    if(/\.(css|png)$/.test(specifier))return synthetic(specifier,{default:''});
    const target=path.resolve(path.dirname(parent.identifier),specifier);
    if(path.extname(target))return load(target);
    try{await fs.access(`${target}.js`);return load(`${target}.js`);}catch{return load(`${target}.jsx`);}
  });return module;
}
const guest=await load('src/routes/GuestRoute.jsx');await guest.evaluate();
const welcome=await load('src/pages/Welcome/Welcome.jsx');await welcome.evaluate();
const gate=await load('src/routes/WelcomeGate.jsx');await gate.evaluate();
const Guest=guest.namespace.default,Welcome=welcome.namespace.default,Gate=gate.namespace.default;
const h=React.createElement;
function Page(){const location=Router.useLocation();return h('div',null,h('output',null,`${location.pathname}${location.search}${location.hash}`),...['/tasks','/calendar','/','/unknown','/welcome'].map(to=>h(Router.Link,{key:to,to},to)));}
function App({initial}){return h(Router.MemoryRouter,{initialEntries:[initial]},h(Router.Routes,null,
  h(Router.Route,{path:'/',element:h(Guest,null,h('p',null,'Login'))}),
  h(Router.Route,{path:'/login',element:h(Guest,null,h('p',null,'Login'))}),
  h(Router.Route,{path:'/welcome',element:h(Welcome)}),
  h(Router.Route,{element:h(Gate,null,h(Router.Outlet))},...['/dashboard','/tasks','/calendar'].map(route=>h(Router.Route,{key:route,path:route,element:h(Page)}))),
  h(Router.Route,{path:'*',element:h(Router.Navigate,{to:'/dashboard',replace:true})})
));}
let renderer;
await act(async()=>{renderer=create(h(App,{initial:'/calendar?focus=abc#item'}));});
assert.equal(renderer.root.findAllByType('button').length,1,'first entry shows the welcome control');
await act(async()=>renderer.root.findByType('button').props.onClick());
assert.equal(renderer.root.findByType('output').children.join(''),'/calendar?focus=abc#item');
for(const target of ['/tasks','/calendar','/','/unknown']){
  await act(async()=>renderer.root.findAllByType('a').find(node=>node.props.href===target).props.onClick({button:0,preventDefault(){},defaultPrevented:false}));
  assert.equal(renderer.root.findAllByType('button').length,0,`navigation to ${target} must not show welcome again`);
  assert.equal(renderer.root.findByType('output').children.join(''),target==='/'||target==='/unknown'?'/dashboard':target);
}
await act(async()=>renderer.unmount());
await act(async()=>{renderer=create(h(App,{initial:'/welcome'}));});
assert.equal(renderer.root.findByType('output').children.join(''),'/dashboard','direct welcome visit is skipped after entry');
await act(async()=>renderer.unmount());
user=undefined;
await act(async()=>{renderer=create(h(App,{initial:'/welcome'}));});
assert.equal(renderer.root.findAllByType('button').length,0,'welcome cannot be completed before restored user is known');
assert.ok(renderer.root.findByProps({role:'status'}));
await act(async()=>renderer.unmount());
user={uid:'new-tab-test'};
await act(async()=>{renderer=create(h(App,{initial:'/tasks'}));});
assert.equal(renderer.root.findAllByType('button').length,1,'an unentered session still shows welcome');
await act(async()=>renderer.unmount());
console.log('PASS welcome entry, internal navigation, root and unknown routes, direct welcome skip, restoration wait and return query/hash');