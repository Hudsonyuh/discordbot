const {test}=require('node:test');
const assert=require('node:assert/strict');
const {parseLivePrices}=require('../src/market-sync');
test('live product prices preserve only checkout plans',()=>{
 const price=parseLivePrices({type:'game'},'Choose your access Fortnite Private 1 Week $14.99 7 days 1 Month $29.99 30 days Lifetime $79.99 Forever Includes private access');
 assert.deepEqual(price.lines,['Weekly — $14.99','Monthly — $29.99','Lifetime — $79.99']);
});
test('live discord price options are member bundles',()=>{
 const price=parseLivePrices({type:'members'},'Choose your access Discord Members 100 Members $4.99 200 Members $9.99 300 Members $13.99 500 Members $19.99 Plan Select an option');
 assert.deepEqual(price.lines,['100 Members — $4.99','200 Members — $9.99','300 Members — $13.99','500 Members — $19.99']);
});
test('Academy is a one-time purchase',()=>{
 const price=parseLivePrices({type:'academy'},'Get Hudson Academy · $ 29.99 One-time payment.');
 assert.deepEqual(price.lines,['One-Time Purchase — $29.99']);
});
test('Coming Soon products require website store evidence',()=>{
 const price=parseLivePrices({type:'soon',soonName:'Valorant Private'},'','COMING SOON Valorant Private');
 assert.equal(price.status,'coming_soon');
 assert.throws(()=>parseLivePrices({type:'soon',soonName:'Valorant Private'},'','Valorant Private now available'));
});