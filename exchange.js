'use strict'
const {gzipSync}=require('node:zlib')
const tags=require('./exchange-tags.json')
const normalize=s=>s.trim().replace(/[’‘]/g,"'").replace(/\s+/g,' ').toLowerCase()
const names=Object.keys(tags).sort()
const byName=new Map(names.map(name=>[normalize(name),name]))
function identify(header,raw){
  const cls=header.find(x=>x.startsWith('Item Class: '))?.slice(12)
  const rarity=header.find(x=>x.startsWith('Rarity: '))?.slice(8)
  if(!cls&&!rarity)return
  if(['Rare','Magic','Unique'].includes(rarity)||/Quest Items?$/i.test(cls||''))return
  let name=header.at(-1).trim()
  if(!name||name.length>130||(name.includes(':')&&!byName.has(normalize(name))))return
  const lvl=raw.match(/^(?:Gem )?Level:\s*(\d+)/mi)?.[1]
  if(lvl&&/^Uncut .* Gem$/i.test(name))name+=' (Level '+lvl+')'
  const canonical=byName.get(normalize(name))
  if(!canonical&&!['Currency','Stackable Currency','Gem','Divination Card','Rune','Normal'].includes(rarity)&&!/(currenc|runes?|augments?|soul cores?|fragments?|omens?|essences?|gems?|catalysts?|splinters?)/i.test(cls||''))return
  if(!canonical&&rarity==='Normal'&&!/(currenc|runes?|augments?|soul cores?|fragments?|omens?|essences?|gems?|catalysts?|splinters?)/i.test(cls||''))return
  const base=canonical||name
  const count=Number((raw.match(/^Stack Size:\s*([\d,]+)/mi)?.[1]||'1').replaceAll(',',''))
  const quantity=Number.isSafeInteger(count)&&count>0?count:1
  return {base,raw,rarity:cls||rarity,props:[],groups:[],miss:[],display:base,name:'',exchange:true,quantity,tag:canonical?tags[canonical]:null}
}
function lookup(s){
  const name=byName.get(normalize(s))
  if(!name)throw Error('Select a name from the currency and rune list.')
  return 'Item Class: Exchange items\nRarity: Currency\n'+name+'\n--------\nStack Size: 1'
}
function reference(item,currency){
  const requested=currency==='All'?'exalted':currency.toLowerCase()
  return item.tag===requested?(requested==='exalted'?'chaos':'exalted'):requested
}
function url(item,league,currency,listed){
  const ref=reference(item,currency)
  const bulk=item.tag&&!listed
  const q=bulk?{status:{option:'online'},have:[ref],want:[item.tag]}:
    {status:{option:'securable'},type:item.base,stats:[{type:'and',filters:[]}],filters:currency==='All'?{}:{trade_filters:{filters:{price:{option:ref}}}}}
  return 'https://pathofexile2.com/trade/'+(bulk?'exchange':'search')+'/poe2/'+encodeURIComponent(league)+'/'+gzipSync(JSON.stringify(q)).toString('base64url')
}
const cache=new Map()
let loading=null,pause=0
async function prices(league){
  const old=cache.get(league)
  if(old&&old.at+3600000>Date.now())return old
  if(loading?.league===league)return loading.promise
  if(loading||pause>Date.now())throw Error('Price lookup cooling down. Try again shortly.')
  pause=Date.now()+10000
  const promise=(async()=>{
    const res=await fetch('https://api.poe2scout.com/poe2/Leagues/'+encodeURIComponent(league)+'/Items',{signal:AbortSignal.timeout(10000),headers:{'User-Agent':'AssayPriceCheck/1.1'}})
    if(!res.ok){
      const retry=res.headers.get('Retry-After')
      pause=Math.max(Date.now()+60000,Number(retry)>0?Date.now()+Number(retry)*1000:Date.parse(retry)||Date.now()+300000)
      throw Error('PoE2Scout unavailable. Use the trade pane.')
    }
    const data=await res.json()
    const values=new Map()
    for(const row of data){
      if(!row.ApiId||!row.Text||!Number.isFinite(row.CurrentPrice)||row.CurrentPrice<=0)continue
      values.set('id:'+row.ApiId,row.CurrentPrice)
      values.set('name:'+normalize(row.Text),row.CurrentPrice)
    }
    if(!values.size)throw Error('No exchange data for this league.')
    const result={values,at:Date.now()}
    cache.set(league,result)
    return result
  })()
  loading={league,promise}
  try{return await promise}finally{loading=null}
}
async function quote(item,league){
  const {values,at}=await prices(league)
  const unit=values.get('name:'+normalize(item.base))||values.get('id:'+item.tag)
  if(!unit)throw Error('No price for this item in the selected league.')
  const rows=[]
  for(const currency of ['Exalted','Chaos','Divine']){
    const ref=values.get('id:'+currency.toLowerCase())
    if(ref)rows.push({currency,unit:unit/ref})
  }
  if(!rows.length)throw Error('No exchange rates available.')
  return {rows,at}
}
module.exports={identify,names,lookup,url,quote,reference}
