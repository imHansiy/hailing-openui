// Smoke test scaffold: local SDK stand-in with a real opaque iframe & REST asset parts.
import {build} from 'esbuild'
import {readFileSync,writeFileSync} from 'node:fs'
const f=readFileSync('../dashboard/renderer.gz')
const parts=[]
for(let i=0;i<f.length;i+=262144)parts.push(f.subarray(i,i+262144).toString('base64'))
const sdk=`import {createElement as h,forwardRef} from 'react'
export const TRANSCRIPT_DIRECTIVE_AREA='transcript.directives',host={}
export const SandboxedFrame=forwardRef((p,ref)=>h('iframe',{...p,sandbox:'allow-scripts',ref}))`
const out=await build({nodePaths:[process.cwd()+"/node_modules"],stdin:{resolveDir:process.cwd(),contents:`
import plugin from '../desktop/plugin.js'
import {createRoot} from 'react-dom/client'
const parts=${JSON.stringify(parts)}
let cold=true;plugin.register({register:obj=>{},storage:{get:()=>[],set:()=>{}},rest:async url=>{if(cold){cold=false;throw Error("Cold start")}return {payload:parts[+url.split('/').pop()]}},registerSettingsPage:obj=>createRoot(document.getElementById('demo')).render(obj.render())})
`},plugins:[{name:'stub',setup(b){b.onResolve({filter:/^@hermes/},()=>({path:'sdk',namespace:'stub'}));b.onLoad({filter:/.*/,namespace:'stub'},()=>({contents:sdk,resolveDir:process.cwd()}))}}],define:{'process.env.NODE_ENV':'"production"'},write:false,bundle:true})
writeFileSync('tests/mock.js',out.outputFiles[0].text)
writeFileSync('tests/mock.html','<!doctype html><meta charset="utf-8"><div id=demo></div><script src="mock.js"></script>')
