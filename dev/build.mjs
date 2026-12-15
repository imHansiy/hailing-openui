import { build } from 'esbuild'
import fs from 'node:fs'
import { gzipSync } from 'node:zlib'
import { createHash } from 'node:crypto'
const common={bundle:true, target:'chrome110', minify:true, define:{'process.env.NODE_ENV':'"production"'}, legalComments:'eof',charset:'utf8'}
const result=await build({...common, entryPoints:['src/frame.jsx'],write:false,format:'iife',jsx:'automatic',outdir:'out'})
const js=result.outputFiles.find(f=>f.path.endsWith('.js')).text
const css=result.outputFiles.find(f=>f.path.endsWith('.css')).text
const data=gzipSync(JSON.stringify({css,js}),{level:9})
const hash=createHash('sha256').update(data).digest('hex')
fs.mkdirSync('../desktop',{recursive:true})
fs.writeFileSync('../dashboard/renderer.gz',data)
await build({...common,entryPoints:['src/plugin.js'],format:'esm',outfile:'../desktop/plugin.js',
external:['react','@hermes/plugin-sdk'],define:{PARTS:String(Math.ceil(data.length/262144)),HASH:JSON.stringify(hash)}})
console.log('OpenUI',data.length, hash,'loader',fs.statSync('../desktop/plugin.js').size)
