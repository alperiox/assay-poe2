const assert=require('node:assert/strict')
const {checker,newer}=require('./updates')
async function test(){
 let calls=0
 const check=checker('1.2.0',async(url,opts)=>{
   calls++
   assert.equal(url,'https://api.github.com/repos/alperiox/assay-poe2/releases/latest')
   assert(!opts.body)
   return {ok:true,json:async()=>({tag_name:'v1.10.0'})}
 })
 assert.deepEqual(await Promise.all([check(),check()]),['v1.10.0','v1.10.0'])
 await check()
 assert.equal(calls,1)
 for(const tag of ['v1.2.0','v0.9.0','2.0.0-beta','bad'])assert(!newer('1.2.0',tag))
 for(const result of [{draft:true},{prerelease:true}])assert.equal(await checker('1.0.0',async()=>({ok:true,json:async()=>({...result,tag_name:'v2.0.0'})}))(),null)
 assert.equal(await checker('1.0.0',async()=>{throw Error('offline')})(),null)
 assert.equal(await checker('1.0.0',async()=>({ok:false,status:404}))(),null)
 console.log('Startup deduplication, version comparisons and offline behavior passed')
}
test().catch(e=>{console.error(e);process.exitCode=1})
