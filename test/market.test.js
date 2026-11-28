const {test}=require('node:test');
const assert=require('node:assert/strict');
const {PRODUCTS,parseFeatures,buildPreview}=require('../src/market');
test('only twelve exact Market product channels',()=>assert.equal(Object.keys(PRODUCTS).length,12));
test('features are read from existing content',()=>{
 assert.deepEqual(parseFeatures('**Features:**\n**Combat**\n[+] Aim Assist\n[+] Reach\n**Prices:**\nDaily - $1'),[
  {category:'Combat',feature:'Aim Assist'},{category:'Combat',feature:'Reach'}]);
});
test('preview retains artwork and labels prices unverified',()=>{
 const result=buildPreview(PRODUCTS.minecraft,{description:'**Features:**\n**Combat**\n[+] Reach\n**Prices:**\n1 Day - $4.99',image:{url:'https://example.com/old.png'}},{status:'available',lines:['Monthly — $14.99']});
 assert.equal(result.data.image.url,'https://example.com/old.png');
 assert.match(result.data.description,/Live Website Pricing/);
 assert.match(result.data.description,/Monthly — \$14.99/);
 assert.doesNotMatch(result.data.description,/1 Day - \$4.99/);
});