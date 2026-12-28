'use strict'
const exchange=require('./exchange')
const {gzipSync}=require('node:zlib')
const [stats,bases]=require('./lookup.json')
const modes=['≤','=','>','Any']
const armour=['Boots','Helmet','Body Armour','Gloves','Shield','Focus','Buckler','Targe','CrestShield']
const number=/[+-]?\d+(?:\.\d+)?/g
const clean=x=>Number(x.toFixed(8))
function parse(raw){
  if(typeof raw!=='string'||raw.length>40000)throw Error('Copy a single item in English.')
  raw=raw.trim().replaceAll('\r','')
  const [header,...parts]=raw.split(/^-{6,}[ \t]*$/m)
  const head=header.trim().split('\n')
  const commodity=exchange.identify(head,raw)
  if(commodity)return commodity
  const rarity=head[1]?.match(/^Rarity: (Rare|Magic|Normal|Unique)$/)?.[1]
  if(!head[0]?.startsWith('Item Class: ')||!rarity||head.length<3||!parts.length)throw Error('Hover an English item in PoE 2, or copy it with Ctrl+C first.')
  let base=head.at(-1).trim()
  if(rarity==='Magic'){
    base=Object.keys(bases).filter(b=>(' '+base+' ').includes(' '+b+' ')).sort((a,b)=>b.length-a.length)[0]
    if(!base)throw Error('Unknown magic item base.')
  }
  if(rarity==='Unique'&&head.length<4)throw Error('Identify this unique first.')
  const cat=bases[base],scope=armour.includes(cat)?'ARMOUR':raw.includes('Attacks per Second:')||['Wand','Staff','Sceptre','Bow','Crossbow','Warstaff','Dagger','Spear'].includes(cat)?'WEAPON':''
  const props=raw.split('\n').filter(s=>/^(Armour|Evasion Rating|Energy Shield|Ward|Block Chance|Chance to Block|Quality|Physical Damage|Elemental Damage|Attacks per Second|Critical Hit Chance|Spirit|Grants Skill):/.test(s)).map(s=>s.replace(' (augmented)',''))
  const mods=[],seen=new Map(),miss=[]
  let level=false,group=0
  for(const part of parts){
    let kind='explicit',label='Explicit',advanced=false,tier=null
    for(let line of part.trim().split('\n')){
      line=line.trim()
      if(line.startsWith('Item Level:')){level=true;continue}
      if(!level||!line)continue
      if(line.startsWith('{')){
        group++;advanced=true
        tier=line.match(/\bTier:\s*(\d+)/i)?.[1]||null
        const tag=line.toLowerCase()
        kind=['implicit','rune','enchant','fractured','desecrated','crafted'].find(x=>tag.includes(x))||'explicit'
        label=tag.includes('prefix')?'Prefix':tag.includes('suffix')?'Suffix':kind[0].toUpperCase()+kind.slice(1)
        continue
      }
      if(/^(Note:|Corrupted|Mirrored|Unidentified|Sockets:|Requires:|Grants Skill:)/.test(line))continue
      const suffix=line.match(/ \((implicit|rune|enchant|fractured|desecrated|crafted|explicit)\)$/i)
      const k=suffix?suffix[1].toLowerCase():kind
      const stat=suffix?line.slice(0,suffix.index):line
      const rolls=[]
      const text=stat.replace(/([+-]?\d+(?:\.\d+)?)(%?)\s*\(([+-]?\d+(?:\.\d+)?)\s*[-–]\s*([+-]?\d+(?:\.\d+)?)\)(%?)/g,
        (_,actual,before,min,max,after)=>{
          const unit=before||after
          rolls.push({actual,min,max,unit})
          return actual+unit
        }).replace(/\([+-]?\d+(?:\.\d+)?(?:-[+-]?\d+(?:\.\d+)?)?\)/g,'').trim()
      const nums=text.match(number)||[],key=k+' '+text.toLowerCase().replace(number,'#')
      const entry=Object.hasOwn(stats,scope+' '+key)?stats[scope+' '+key]:stats[key]
      if(!entry){miss.push(line);continue}
      const [id,,neg]=entry
      const value=nums.length===1||nums.length===2&&key.includes('# to #')?clean(nums.reduce((sum,n)=>sum+Number(n),0)/nums.length*(neg?-1:1)):null
      const step=10**-Math.max(0,...nums.map(n=>n.split('.')[1]?.length||0))/Math.max(1,nums.length)
      if(!advanced)group++
      const source={tier,rolls,actual:nums[0]}
      if(seen.has(id)){
        const old=seen.get(id)
        if(nums.length===1&&old.key===key&&old.value!==null){
          old.value=clean(old.value+value)
          const shown=old.value*(neg?-1:1)
          old.text=text.replace(number,(text.startsWith('+')&&shown>=0?'+':'')+shown)
          old.sources.push(source)
          old.group=id;old.combined=true;old.step=Math.min(step,old.step)
        }else miss.push(line)
        continue
      }
      const m={id,sources:[source],text,key,value,step,group,kind:k,label:k===kind?label:k}
      mods.push(m);seen.set(id,m)
    }
  }
  const groups=Array.from(Map.groupBy(mods,m=>m.group).values(),lines=>({
    lines,label:lines[0].label,defaultOn:!['implicit','rune','enchant'].includes(lines[0].kind),numeric:lines.some(m=>m.value!==null)
  }))
  return {base,raw,rarity,props,groups,miss,display:head.length>=4?head[2]:base,name:rarity==='Unique'?head[2]:'',level:raw.match(/^Item Level: (\d+)/m)?.[1]}
}
function link(item,league,currency,choices,listed=false){
  if(item?.exchange)return exchange.url(item,league,currency,listed)
  if(!item||!Array.isArray(choices)||choices.length!==item.groups.length)throw Error('Check the item again.')
  const filters=[]
  item.groups.forEach(({lines},i)=>{
    const op=choices[i]
    if(op===null)return
    if(!modes.includes(op))throw Error('Invalid roll comparison.')
    for(const {id,value:x,step} of lines){
      const value=x===null||op==='Any'?{}:op==='≤'?{max:x}:op==='='?{min:x,max:x}:{min:clean(x+step)}
      filters.push({id,value})
    }
  })
  const q={status:{option:'securable'},type:item.base,stats:[{type:'and',filters}],filters:{}}
  if(item.name)q.name=item.name
  else q.filters.type_filters={filters:{rarity:{option:item.rarity.toLowerCase()}}}
  if(currency!=='All')q.filters.trade_filters={filters:{price:{option:currency.toLowerCase()}}}
  return home(league)+'/'+gzipSync(JSON.stringify(q)).toString('base64url')
}
function home(league){return 'https://pathofexile2.com/trade/search/poe2/'+encodeURIComponent(league)}
let pause=0
const cache=new Map()
async function scout(item,league){
  const {name,base}=item,cat=bases[base]
  if(!name)throw Error('Select an identified unique.')
  const group=['Ring','Amulet','Belt','Quiver'].includes(cat)?'accessory':armour.includes(cat)?'armour':['Flask','Charm'].includes(cat)?'flask':cat==='Jewel'?'jewel':'weapon'
  const url='https://api.poe2scout.com/poe2/Leagues/'+encodeURIComponent(league)+'/Uniques/ByCategory?'+new URLSearchParams({category:group,search:name,perPage:10,referenceCurrency:'exalted'})
  const hit=cache.get(url)
  if(hit?.until>Date.now())return hit.value
  if(pause>Date.now())throw Error('Scout is cooling down.')
  pause=Date.now()+10000
  const res=await fetch(url,{signal:AbortSignal.timeout(8000),headers:{'User-Agent':'AssayPriceCheck/1.0'}})
  if(!res.ok){
    const retry=res.headers.get('Retry-After')
    pause=Date.now()+Math.max(60,Number(retry)||300)*1000
    throw Error('Scout unavailable. Check trade listings.')
  }
  const row=(await res.json()).Items.find(r=>r.Name===name&&r.Type===base)
  if(!row?.CurrentPrice)throw Error('No matching Scout price.')
  const value=Number(row.CurrentPrice).toLocaleString('en-US',{maximumFractionDigits:2})+' Exalted  ·  all rolls'
  cache.set(url,{value,until:Date.now()+3600000})
  return value
}
module.exports={parse,link,home,scout}
