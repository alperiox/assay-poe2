'use strict'
const repo='alperiox/assay-poe2'
const releases='https://github.com/'+repo+'/releases'
const coffee='assaypoe2' // Public Buy Me a Coffee handle. Empty hides the link.
const support=/^[A-Za-z0-9_-]{1,60}$/.test(coffee)?'https://buymeacoffee.com/'+coffee:null
function parse(tag){
  const m=typeof tag==='string'&&/^v?(\d{1,8})\.(\d{1,8})\.(\d{1,8})$/.exec(tag)
  return m?m.slice(1).map(Number):null
}
function newer(current,tag){
  const a=parse(current),b=parse(tag)
  if(!a||!b)return false
  for(let i=0;i<3;i++)if(b[i]!==a[i])return b[i]>a[i]
  return false
}
function checker(current,request=fetch){
  let once
  async function run(){
    try{
      const r=await request('https://api.github.com/repos/'+repo+'/releases/latest',{headers:{Accept:'application/vnd.github+json','User-Agent':'Assay-Release-Check'},signal:AbortSignal.timeout(6000),redirect:'error',credentials:'omit'})
      if(!r.ok)return null
      const info=await r.json()
      if(info.draft||info.prerelease||!newer(current,info.tag_name))return null
      return info.tag_name
    }catch{return null}
  }
  return ()=>once??=run()
}
module.exports={checker,newer,releases,support}
