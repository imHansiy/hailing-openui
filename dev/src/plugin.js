import {createElement as h,useState,useEffect,useRef} from 'react'
import {host,TRANSCRIPT_DIRECTIVE_AREA,SandboxedFrame} from '@hermes/plugin-sdk'

const id='hailing-openui', label='海灵 OpenUI'
const light={color:'var(--muted-foreground)',fontSize:13,padding:'10px 0'}
let pending
async function load(ctx){
  // A brand new Hermes plugin mounts its API on the first request.
  async function part(i){
    for(let attempt=0;;attempt++){
      try{
        const item=await ctx.rest('/engine/'+i)
        if(typeof item?.payload!=='string')throw Error('missing')
        return item
      }catch(err){
        if(attempt>=2)throw err
        await new Promise(r=>setTimeout(r,650*(attempt+1)))
      }
    }
  }
  const first=await part(0)
  const parts=[first,...await Promise.all(Array.from({length:PARTS-1},(_,i)=>part(i+1)))]
  const blob=new Blob(parts.map(p=>Uint8Array.from(atob(p.payload),c=>c.charCodeAt(0))))
  const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer()))
  if(Array.from(digest,x=>x.toString(16).padStart(2,'0')).join('')!==HASH)throw Error('version')
  return new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).json()
}
function runtime(ctx){return pending??=load(ctx).catch(e=>{pending=null;throw e})}
// Only the digest-verified, pinned local bundle is executable. Model content
// crosses the boundary as structured data, never interpolated into HTML.
const guest='data:text/html;charset=utf-8,'+encodeURIComponent(`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none';style-src 'unsafe-inline';script-src 'unsafe-inline';img-src data: blob:;font-src data:;connect-src 'none';form-action 'none';base-uri 'none'"></head><body><div id="app"></div><script>
addEventListener("click", e=>{if(e.target.closest?.('a'))e.preventDefault()},true);
function start(e){
  if(e.source!==parent||e.data?.hl!=="hl-init")return;
  removeEventListener("message",start);
  window.hailingData=e.data.props;
  const style=document.createElement('style');style.textContent=e.data.engine.css+"#app .openui-slider-container{box-sizing:border-box}";document.head.appendChild(style);
  const script=document.createElement('script');script.textContent=e.data.engine.js;document.body.appendChild(script);
}
addEventListener('message',start);
parent.postMessage({hl:'openui-1',type:'ready'},'*');
</script></body></html>`)
const digestKey=async text=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text))),x=>x.toString(16).padStart(2,'0')).join('').slice(0,28)
function Tile({ctx,attrs,sessionId}){
  const frame=useRef(null)
  const [height,setHeight]=useState(0),[fail,setFail]=useState(''),[retry,setRetry]=useState(0),[notice,note]=useState('')
  const raw=JSON.stringify(attrs)
  useEffect(()=>{
    let stopped=false,started=false,key
    const timer=setTimeout(()=>setFail('组件加载超时'),35000)
    const stop=msg=>{if(!stopped){clearTimeout(timer);setFail(msg)}}
    async function begin(){
      if(stopped||started)return
      started=true
      try {
        const engine=await runtime(ctx)
        key='check-'+await digestKey((sessionId||'demo')+'|'+raw)
        const remember=sessionId&&attrs.kind==='check'?ctx.storage.get(key,[]):[]
        const night=document.documentElement.classList.contains('dark')||getComputedStyle(document.documentElement).colorScheme==='dark'
        if(!stopped)frame.current?.contentWindow?.postMessage({hl:'hl-init',engine,props:{input:JSON.parse(raw),night,remember}},'*')
      }catch(e){stop(e?.message==='version'?'版本已更新，请刷新页面':'未能加载 OpenUI 资源')}
    }
    async function handle(e){
      if(stopped||!frame.current||e.source!==frame.current.contentWindow)return
      if(e.data?.type==='hermes-guest-loaded'){begin();return}
      const {hl,type,data}=e.data||{}
      if(hl!=='openui-1')return
      if(type==='ready')begin()
      if(type==='height'&&Number.isFinite(data)&&data>0){
        clearTimeout(timer);setHeight(Math.max(55,Math.min(2450,Math.ceil(data))))
      }
      if(type==='error')stop('这条卡片数据不完整，请参考文字回答')
      if(type==='checks'&&sessionId&&attrs.kind==='check'&&key&&Array.isArray(data)&&data.length<=50&&data.every(x=>typeof x==='boolean'))ctx.storage.set(key,data)
      if(type==='draft'&&typeof data==='string'&&data.length<=460&&sessionId){
        try{const done=await host.composer.insertText(sessionId,data,{mode:'block'});note(done?'已填入输入框，确认后可发送':'请回到原对话继续')}catch{note('请回到原对话继续')}
      }
    }
    window.addEventListener('message',handle)
    return ()=>{stopped=true;clearTimeout(timer);window.removeEventListener('message',handle)}
  },[ctx,sessionId,raw,retry])
  const reset=()=>{setHeight(0);setFail('');setRetry(v=>v+1)}
  return h('section',{'aria-label':label,style:{maxWidth:740,width:'100%',margin:'8px 0',minWidth:0}},
    fail?h('div',{style:light},fail,' ',h('button',{type:'button',onClick:reset,style:{textDecoration:'underline'}},'重试')):
    h('div',null,!height&&h('div',{role:'status',style:light},'正在载入交互卡片…'),
     h(SandboxedFrame,{key:retry,ref:frame,src:guest,title:label+' · '+(attrs.title||'交互卡片'),style:{width:'100%',height:height||48,border:'none',display:'block',background:'transparent'}})),
    notice&&h('div',{style:light},notice))
}
const examples=[
  ['用电试算',{kind:'cost',title:'取暖设备用电试算',labels:'取暖器|暖脚垫',watts:'1500|80',hours:'6',days:'30',price:'0.6'}],
  ['购物清单',{kind:'check',title:'晚饭要买的食材',items:'番茄|鸡蛋|小葱|大米'}],
  ['开销趋势',{kind:'line',title:'两周外卖开销',sub:'示例数据 · 元',labels:'周一|周二|周三|周四|周五|周六|周日',values:'21|28|19|25|32|45|36',values2:'26|32|29|38|41|59|42',name:'第一周',name2:'第二周'}],
  ['原生组合',{code:'root = Card([CardHeader("我的周末"),Tabs([TabItem("a","周六",[TextContent("上午逛花市，下午整理阳台。")]),TabItem("b","周日",[TextContent("上午骑行，下午和朋友喝茶。")])])])'}]
]
function Demo({ctx}){
 const [i,select]=useState(0)
 return h('div',{style:{padding:'16px 4px',maxWidth:650}},
   h('h2',{style:{fontSize:18,fontWeight:600}},label),
   h('p',{style:light},'直接问海灵电费、行程、收纳或消费趋势。以下示例仅供试用，不会发消息。'),
   h('div',{style:{display:'flex',gap:7,flexWrap:'wrap',paddingBottom:8}},examples.map(([s],j)=>h('button',{key:j,type:'button',onClick:()=>select(j),'aria-pressed':i===j,style:{padding:'6px 12px',borderRadius:12,background:i===j?'#2966a6':'var(--muted)',color:i===j?'white':'inherit',fontSize:13}},s))),
   h(Tile,{ctx,key:i,attrs:examples[i][1],sessionId:null}))
}
export default {id,name:label,version:'1.0.2',register(ctx){
 ctx.register({area:TRANSCRIPT_DIRECTIVE_AREA,id:'hailing-openui-inline',data:{name:'openui',render:props=>h(Tile,{ctx,...props,key:JSON.stringify(props.attrs)+'-'+props.sessionId})}})
 ctx.registerSettingsPage?.({id:'preview',title:label,icon:'graph',render:()=>h(Demo,{ctx})})
}}
