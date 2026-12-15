import React,{useState} from 'react'
import {createRoot} from 'react-dom/client'
import {Renderer} from '@openuidev/react-lang'
import {openuiChatLibrary as library} from '@openuidev/react-ui/genui-lib'
import '@openuidev/react-ui/index.css'
import './skin.css'
import {program} from './program.js'
const emit=(type,data)=>parent.postMessage({hl:'openui-1',type,data},'*')
const app=document.querySelector('#app')
const err=()=>emit('error','format')
class Boundary extends React.Component{
  state={failed:false}
  static getDerivedStateFromError(){return {failed:true}}
  componentDidCatch(){err()}
  render(){return this.state.failed?null:this.props.children}
}
const Props={library,toolProvider:null,publishObservability:false}
function Widget({input,remember}){
  const model=React.useMemo(()=>program(input),[input])
  const [hours,setHours]=useState(model.hours)
  const [progress,setProgress]=useState(()=>Array.isArray(remember)?remember.filter(Boolean).length:0)
  const [draft,setDraft]=useState('')
  const onStateUpdate=React.useCallback(s=>{
    const fields=s?.panel??{}
    const hrs=fields.hours?.value??fields.hours
    if(model.more&&Array.isArray(hrs)&&Number.isFinite(hrs[0]))setHours(hrs[0])
    const items=fields.items?.value??fields.items
    if(model.count&&items){
      setProgress(Object.values(items).filter(x=>x===true).length)
      emit('checks',Array.from({length:model.count},(_,i)=>!!items['i'+i]))
    }
  },[model])
  const onAction=React.useCallback(e=>{
    const x=[e?.params?.message,e?.params?.text,e?.humanFriendlyMessage,e?.params?.label,e?.params?.value].find(x=>typeof x==='string'&&x.trim())
    if(x&&x.length<=460)setDraft(x)
  },[])
  const initial=React.useMemo(()=>model.count&&Array.isArray(remember)?{panel:{items:Object.fromEntries(remember.map((v,i)=>['i'+i,!!v]))}}:undefined,[remember,model])
  return <>
    <Renderer {...Props} response={model.source} initialState={initial} onStateUpdate={onStateUpdate} onAction={onAction}/>
    {model.count>0&&<footer><progress value={progress} max={model.count}/><span>已完成 {progress} / {model.count}</span></footer>}
    {model.more&&<div className="result"><Renderer {...Props} response={model.more(hours)}/></div>}
    {draft&&<div className="draft"><span>{draft}</span><button onClick={()=>{emit('draft',draft);setDraft('')}}>填入对话框</button></div>}
  </>
}
const {input,night,remember}=window.hailingData
document.documentElement.dataset.openuiTheme=night?'dark':'light'
createRoot(app).render(<Boundary><Widget input={input} remember={remember}/></Boundary>)
let last=0
function report(){
  const h=Math.ceil(app.getBoundingClientRect().height)
  if(h>20&&h!==last){last=h;emit('height',h+4)}
}
new ResizeObserver(report).observe(app)
setTimeout(()=>{if(!app.innerText.trim()&&!app.querySelector('canvas,svg'))err();else report()},2400)
