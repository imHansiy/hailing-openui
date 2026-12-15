// Data-only short forms reduce generation latency. A free-form OpenUI Lang option
// uses the same real chat renderer. Values are quoted, never evaluated as JS.
const q=JSON.stringify
function check(ok) {if(!ok) throw Error('invalid input')}
const split=(x,sep=/[|｜]/)=>String(x??'').split(sep).map(x=>x.trim()).filter(Boolean)
const list=x=>split(x,/[|｜,，、]/)
function nums(x,limit=1e9) {
  const a=list(x).map(Number)
  check(a.length>0&&a.length<=60&&a.every(v=>Number.isFinite(v)&&Math.abs(v)<=limit))
  return a
}
function scalar(x,min,max){const n=Number(x);check(x!==''&&Number.isFinite(n)&&n>=min&&n<=max);return n}
const join=a=>'['+a.join(',')+']'
const make=(type,args)=>type+'('+args.join(',')+')'
function chart(labels,a,b,title,title2,kind){
  const series=[make('Series',[q(title),q(a)])]
  if(b)series.push(make('Series',[q(title2),q(b)]))
  return make(kind==='line'?'LineChart':'BarChart',[q(labels),join(series)])
}
function table(columns) {
  return make('Table',[join(columns.map(([k,vals])=>make('Col',[q(k),q(vals)])))])
}
function tabs(labels,parts){
  return make('Tabs',[join(parts.map((p,i)=>make('TabItem',[q('v'+i),q(labels[i]),join([p])])) )])
}
function asLang(raw){
  check(raw.length<=2020&&!/(?:__proto__|constructor|prototype|\b(?:Mutation|Query|Tool|OpenUrl)\s*\(|https?:|javascript:|data:|\bpassword\b)/i.test(raw))
  // Separate statements outside quoted strings. Braces aren't valid in a directive.
  let text='',quoted=false,esc=false
  for(const ch of raw){
    if(!esc&&ch==='"')quoted=!quoted
    text+=!quoted&&ch===';'?'\n':ch
    esc=!esc&&ch==='\\'
  }
  check(!quoted)
  if(text.startsWith('Card('))text='root = '+text
  check(/^root\s*=\s*Card\(/.test(text))
  return text
}
export function program(p) {
  const title=String(p.title||'').trim(),sub=String(p.sub||'').trim()
  const head=make('CardHeader',[q(title),q(sub)])
  const card=(...kids)=>'root = Card('+join(kids)+')'
  const form=(field,label)=>make('Form',['"panel"','Buttons([])',join([make('FormControl',[q(label),field])])])
  const k=p.kind||p.type
  if(p.code||p.lang)return {source:asLang(p.code||p.lang)}
  check(title.length>0)
  if(k==='check'||k==='checklist'){
    const items=list(p.items)
    check(items.length>0&&items.length<=50)
    const group=make('CheckBoxGroup',['"items"',join(items.map((s,i)=>make('CheckBoxItem',[q(s),'""',q('i'+i)])))])
    return {source:card(head,form(group,'逐项勾选')),count:items.length}
  }
  if(k==='cost'||k==='power'){
    const labels=list(p.labels),w=nums(p.watts,1e6),price=scalar(p.price,0,100),days=scalar(p.days,1,366),hours=scalar(p.hours,0,24)
    check(labels.length===w.length&&w.every(x=>x>=0)&&w.length<=8)
    const source=card(head,form('Slider("hours","discrete",0,24,0.5,['+hours+'],"小时")','每天使用时长'))
    const more=h=>{
      const amounts=w.map(v=>Number((v*price*days*h/1000).toFixed(2)))
      const total=amounts.reduce((s,v)=>s+v,0).toFixed(2)
      return card(make('CardHeader',[q(days+' 天合计 ¥'+total),q('每日 '+h+' 小时 · '+price+' 元/度 · 按额定功率估算')]),
        table([['设备',labels],['功率 (W)',w],['费用 (元)',amounts.map(x=>x.toFixed(2))]]))
    }
    return {source,more,hours}
  }
  if(['bar','line','chart','pie','weather'].includes(k)){
    const labels=list(p.labels),a=nums(p.values),b=p.values2?nums(p.values2):null
    check(labels.length===a.length&&(!b||b.length===a.length))
    const name=p.name||'数值',name2=p.name2||'对比'
    let graphic=k==='pie'?make('PieChart',[q(labels),q(a),'"donut"']):chart(labels,a,b,name,name2,k==='weather'?'line':k)
    const columns=[[p.axis||'项目',labels],[name,a]]
    if(b)columns.push([name2,b])
    if(p.notes&&list(p.notes).length===labels.length)columns.push(['备注',list(p.notes)])
    return {source:card(head,tabs(['图表','明细'],[graphic,table(columns)]))}
  }
  if(k==='table'){
    const rows=split(p.rows,/[;；]/).map(row=>split(row))
    const headers=split(p.headers)
    check(headers.length&&rows.length&&rows.every(r=>r.length===headers.length))
    return {source:card(head,table(headers.map((h,i)=>[h,rows.map(row=>row[i])])))}
  }
  if(['plan','tabs','steps'].includes(k)){
    const labels=split(p.labels),items=split(p.items)
    check(labels.length>0&&labels.length===items.length)
    const contents=items.map(t=>make('TextContent',[q(t)]))
    return {source:card(head,k==='steps'?make('Steps',[join(labels.map((s,i)=>make('StepsItem',[q(s),q(items[i])])))]):tabs(labels,contents))}
  }
  throw Error('unknown kind')
}
