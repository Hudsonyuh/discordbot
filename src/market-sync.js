const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const crypto = require('node:crypto');
const { visibleText } = require('./market-price-probe');
const { parseFeatures } = require('./market');

const GUILD = '1258581305453711503';
const MARKET = '1258584994658386032';
const PURCHASE = '1258581305676005428';
const ORIGIN = 'https://thehudsonshop.com';
const MARKER = 'Hudson Shop • Website synced';
const PAYMENT = '<:1716_PAYPAL:1258727572838285374> PayPal  •  <:6329cashapp:1258727574025146398> Cash App  •  <:7252venmologo:1258727571940577340> Venmo  •  💳 Credit/Debit  •  <:Bitcoin:1258727571181277234> Bitcoin';
const DEFINITIONS = [
  { key:'coding',channel:'1570107260972040313',name:'Hudson Academy',path:'/academy',type:'academy',
    summary:'Video lessons, setup tutorials, and AI coding resources for learning to build your own projects.',
    groups:[['Learning',['Six quick-start video lessons','Step-by-step setup tutorials','AI prompting lessons and examples','Downloadable resources']]] },
  { key:'discord',channel:'1288417650447224875',name:'Discord Members',path:'/order/discord-members',type:'members',old:'1288438286167310451',
    summary:'Choose a Discord members package for your community. Member activity may vary by server.' },
  { key:'minecraft',channel:'1517534038603333665',name:'Minecraft Private',path:'/order/minecraft-private',type:'game',old:'1519060679410323458',
    summary:'Premium private Minecraft access with a loader, license key delivery, and a competitive feature suite.' },
  { key:'roblox',channel:'1519061745715511296',name:'Roblox Private',path:'/order/roblox-private',type:'game',old:'1520128816352329914',
    summary:'Private Roblox tools with combat, movement, visual, and environment features.' },
  { key:'amongus',channel:'1517534259341037898',name:'Among Us Private',path:'/order/among-us-private',type:'game',old:'1522349542966690013',
    summary:'Premium Among Us menu with host, troll, visual, and movement tools.' },
  { key:'mecha',channel:'1524170051819929680',name:'Meccha Private',path:'/order/mecha-private',type:'game',old:'1524175162977685604',
    summary:'Meccha Chameleon private menu with aim, ESP, movement, and utility modules.' },
  { key:'fivem',channel:'1519061666359283893',name:'FiveM Private',path:'/order/fivem-private',type:'game',old:'1563129272581885973',
    summary:'FiveM private menu with aim, ESP, player, vehicle, and utility modules.' },
  { key:'fortnite',channel:'1517533845690253342',name:'Fortnite Private',path:'/order/fortnite-private',type:'game',old:'1568443889181007935',
    summary:'Fortnite private aiming tools with adjustable targeting and private access.' },
  { key:'cs2',channel:'1519062065237590146',name:'Counter-Strike 2 Private',type:'soon',path:'/order/cs2-private',soonName:'Counter-Strike 2 Private',
    summary:'This product is not yet available for purchase.' },
  { key:'r6',channel:'1519061587665748058',name:'Rainbow 6 Private',type:'soon',path:'/order/r6-private',soonName:'Rainbow 6 Private',
    summary:'This product is not yet available for purchase.' },
  { key:'valorant',channel:'1517533906575032412',name:'Valorant Private',type:'soon',path:'/order/valorant-private',soonName:'Valorant Private',
    summary:'This product is not yet available for purchase.' },
  { key:'allaccess',channel:'1522404230642536458',name:'Hudson All Access',type:'game',path:'/order/hudson-all-access',
    summary:'Premium access to the Hudson private menu collection in one package.',
    groups:[['Included Products',['Among Us Private','Minecraft Private','Roblox Private','Meccha Private','FiveM Private','Fortnite Private']],['Access',['Future private releases','Discord support','Downloads library access']]] }
];

function money(price){return '$'+Number(price).toFixed(2);}
function parseLivePrices(def,text,storeText=''){
  if(def.type==='soon'){
    const normalized=storeText.toLowerCase();
    const anchor=def.soonName.toLowerCase();
    if (!normalized.includes('coming soon') || !normalized.includes(anchor)) throw Error('Cannot verify Coming Soon status from website store');
    return {status:'coming_soon',lines:[]};
  }
  if(/Product not found/i.test(text))throw Error('Website product not found; pricing cannot be verified');
  if(def.type==='academy'){
    const match=text.match(/Hudson Academy\s*[·:]\s*\$\s*(\d+\.\d{2})/i);
    if(!match)throw Error('Academy one-time price missing');
    return {status:'available',lines:['One-Time Purchase — '+money(match[1])]};
  }
  const start=text.search(/Choose your access|Choose Your Plan/i);
  if(start<0)throw Error('Cannot find website checkout price section');
  let excerpt=text.slice(start);
  const end=excerpt.search(/Includes private access|Plan Select an option|Payment options are selected/i);
  if(end>=0)excerpt=excerpt.slice(0,end);
  const output=[];
  if(def.type==='members'){
    const regex=/(\d[\d,]*)\s+Members\s+\$\s*(\d+\.\d{2})/gi;
    for(const m of excerpt.matchAll(regex))output.push(m[1]+' Members — '+money(m[2]));
    if(output.length<3)throw Error('Not enough member packages verified');
  }else{
    const regex=/(1 Day|1 Week|1 Month|3 Months?|Lifetime|Monthly|Weekly)\s+\$\s*(\d+\.\d{2})/gi;
    const labels={ '1 day':'Daily','1 week':'Weekly','1 month':'Monthly','3 month':'3 Months','3 months':'3 Months','lifetime':'Lifetime','monthly':'Monthly','weekly':'Weekly' };
    for(const m of excerpt.matchAll(regex))output.push(labels[m[1].toLowerCase()]+' — '+money(m[2]));
    if(output.length<2)throw Error('Cannot verify all live checkout plans');
    if(new Set(output.map(x=>x.split(' — ')[0])).size!==output.length)throw Error('Duplicate website checkout plans');
  }
  return {status:'available',lines:output};
}
function safeIntro(text){return String(text||'').replace(/undetectable on every server and every anti cheat[^.!]*[.!]*/gi,'').replace(/works? on \*\*EVERY\*\*[^.!]*[.!]*/gi,'').replace(/fully undetected/gi,'').replace(/undetected/gi,'').trim();}
function featureGroups(def,oldEmbed){
 if(def.groups)return def.groups.map(([name,features])=>({name,features}));
 const original=oldEmbed?.description||'';
 const entries=parseFeatures(original);
 const groups=[];
 for(const {category,feature} of entries){
   if(/undetected|every server|ban.?proof|not detectable/i.test(feature))continue;
   let group=groups.find(g=>g.name===category);
   if(!group){group={name:category,features:[]};groups.push(group);}
   if(!group.features.includes(feature))group.features.push(feature);
 }
 return groups;
}
function buildEmbed(def,prices,oldEmbed){
 const featureLines=featureGroups(def,oldEmbed).flatMap(g=>['**'+g.name+'**',...g.features.map(f=>'[+] '+f),'']);
 const lines=['**'+def.name+'**',safeIntro(def.summary),'',
   '**Purchase Channel:** <#'+PURCHASE+'>','',
   '**Payment Methods**', PAYMENT,'',
   '**Features**',
   ...featureLines,
   ...(featureLines.length?[]:['See the website for full product details.','']),
   ...(prices.status==='coming_soon'?['**Availability**','Coming Soon — no active checkout or prices are listed.']:['**Website Prices**',...prices.lines]),
   '','**Purchase Ticket:** <#'+PURCHASE+'>'
 ];
 const embed=new EmbedBuilder().setColor(0x7628BE).setTitle(def.name)
   .setDescription(lines.join('\n').slice(0,4000)).setFooter({text:MARKER});
 if(oldEmbed?.image?.url)embed.setImage(oldEmbed.image.url);
 if(oldEmbed?.thumbnail?.url)embed.setThumbnail(oldEmbed.thumbnail.url);
 return embed;
}
async function getPrices(def,storeText){
 if(def.type==='soon')return parseLivePrices(def,'',storeText);
 const response=await fetch(ORIGIN+def.path,{signal:AbortSignal.timeout(16000),headers:{'cache-control':'no-cache'}});
 if(!response.ok)throw Error('Checkout HTTP '+response.status);
 const html=await response.text();
 const text=visibleText(html);
 return parseLivePrices(def,text);
}
function signature(embed){
 const text=JSON.stringify(embed.toJSON());
 return crypto.createHash('sha256').update(text).digest('hex');
}
function isLikelyProductEmbed(message,def){
  if(!message.embeds?.length)return false;
  const value=((message.embeds[0]?.title||'')+' '+(message.embeds[0]?.description||'').slice(0,230)).toLowerCase();
  const needles={
    coding:['academy','hudson academy'],discord:['discord members'],minecraft:['minecraft private'],roblox:['roblox private'],
    amongus:['among us private'],mecha:['meccha private','mecha private'],fivem:['fivem private'],
    fortnite:['fortnite private'],cs2:['counter-strike 2','cs2 private'],r6:['rainbow 6','rainbow six'],
    valorant:['valorant private'],allaccess:['all access','all-access']
  };
  return (needles[def.key]||[]).some(needle=>value.includes(needle));
}
async function findExistingChannelPost(channel,def,botId,firstPage){
  const existing=[...firstPage.values()];
  let page=firstPage;
  // Avoid duplicate posts: scan backward through channel history for older product embeds.
  for(let i=0;i<9&&page.size===100;i++){
    const oldest=page.last();
    if(!oldest)break;
    page=await channel.messages.fetch({limit:100,before:oldest.id});
    existing.push(...page.values());
  }
  const mine=existing.find(m=>m.author.id===botId&&
    m.embeds?.some(e=>e.footer?.text===MARKER&&e.title===def.name));
  const old=existing.find(m=>m.author.id!==botId&&isLikelyProductEmbed(m,def));
  if(page.size===100&&!mine&&!old)throw Error('Could not rule out older embeds after 1,000 messages; no duplicate posted');
  return {mine,old};
}

async function syncMarketOnce(client,store){
 const guild=client.guilds.cache.get(GUILD);
 if(!guild){console.warn('[market-sync] Hudson guild unavailable');return;}
 let storeText='';
 try{
   const response=await fetch(ORIGIN+'/store',{signal:AbortSignal.timeout(16000),headers:{'cache-control':'no-cache'}});
   if(!response.ok)throw Error('Store HTTP '+response.status);
   storeText=visibleText(await response.text());
 }catch(error){console.error('[market-sync] Store unavailable; no edits:',error.message);return;}
 const settings=store.getSettings(GUILD);
 const history={...(settings.marketSync||{})};
 const me=await guild.members.fetchMe();
 const results=[];
 for(const def of DEFINITIONS){
   try{
     const channel=await guild.channels.fetch(def.channel).catch(()=>null);
     if(!channel||channel.guildId!==GUILD||channel.parentId!==MARKET||!channel.isTextBased())
       throw Error('Channel missing or no longer in Market category');
     const required=[PermissionFlagsBits.ViewChannel,PermissionFlagsBits.ReadMessageHistory,PermissionFlagsBits.SendMessages,PermissionFlagsBits.EmbedLinks];
     const permissions=channel.permissionsFor(me);
     if(!permissions?.has(required))throw Error('Missing view/read/send/embed permissions');
     const prices=await getPrices(def,storeText); // website is the sole price authority
     if(def.key==='coding')console.log('[academy-price-check]',JSON.stringify({website:prices.lines,channel:channel.id}));
     const messages=await channel.messages.fetch({limit:100});
     let mine=[...messages.values()].find(m=>m.author.id===client.user.id&&m.embeds?.some(e=>e.footer?.text===MARKER&&e.title===def.name));
     if(!mine&&history[def.key]?.messageId)mine=await channel.messages.fetch(history[def.key].messageId).catch(()=>null);
     let old=null;
     if(def.old)old=await channel.messages.fetch(def.old).catch(()=>null);
     if(old&&old.author.id===client.user.id)old=null;
     if(!old&&!mine&&!def.old){
       const found=await findExistingChannelPost(channel,def,client.user.id,messages);
       mine=found.mine||null;
       old=found.old||null;
     }
     const original=old?.embeds?.[0]||mine?.embeds?.[0]||null;
     const embed=buildEmbed(def,prices,original);
     if(def.key==='coding')console.log('[academy-embed-check]',JSON.stringify({existing:mine?.embeds?.[0]?.description?.slice(-400),proposed:embed.data.description.slice(-400)}));
     const newSignature=signature(embed);
     if(mine){
       if(history[def.key]?.signature!==newSignature || mine.embeds?.[0]?.description!==embed.data.description){
         await mine.edit({embeds:[embed],allowedMentions:{parse:[]}});
         results.push(def.key+': UPDATED');
       }else results.push(def.key+': CURRENT');
       history[def.key]={messageId:mine.id,signature:newSignature,lastCheck:new Date().toISOString()};
     }else if(old){
       if(!permissions.has(PermissionFlagsBits.ManageMessages))
         throw Error('Old embed belongs to another bot; Manage Messages required to replace it');
       const posted=await channel.send({embeds:[embed],allowedMentions:{parse:[]}});
       try{await old.delete();}catch(error){
         await posted.delete().catch(()=>null);
         throw Error('Old embed deletion failed; replacement rolled back: '+error.message);
       }
       history[def.key]={messageId:posted.id,signature:newSignature,lastCheck:new Date().toISOString()};
       results.push(def.key+': REPLACED');
     }else{
       // No original message found. This is an explicit Market product channel.
       const posted=await channel.send({embeds:[embed],allowedMentions:{parse:[]}});
       history[def.key]={messageId:posted.id,signature:newSignature,lastCheck:new Date().toISOString()};
       results.push(def.key+': CREATED');
     }
     await store.updateSettings(GUILD,{marketSync:history});
   }catch(error){
     results.push(def.key+': SKIPPED — '+error.message);
     console.error('[market-sync]',def.key,error.message);
   }
   await new Promise(resolve=>setTimeout(resolve,350));
 }
 console.log('[market-sync-summary]',JSON.stringify(results));
}
function startMarketSync(client,store){
 let running=false;
 async function run(){
   if(running||!client.isReady())return;
   running=true;
   try{await syncMarketOnce(client,store);}
   catch(error){console.error('[market-sync] Error:',error.message);}
   finally{running=false;}
 }
 const timer=setInterval(run,60*60*1000);timer.unref();
 const initial=setTimeout(run,2500);initial.unref();
 return ()=>{clearInterval(timer);clearTimeout(initial);};
}
module.exports={DEFINITIONS,parseLivePrices,buildEmbed,getPrices,syncMarketOnce,startMarketSync};