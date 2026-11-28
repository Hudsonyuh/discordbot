const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const MARKET='1258584994658386032';
const FREE='1258585162703179806';
const PURCHASE='1258581305676005428';
const PRODUCTS={
 coding:['1570107260972040313','Hudson Academy',['One-Time Purchase — $29.99']],
 discord:['1288417650447224875','Discord',null],
 minecraft:['1517534038603333665','Minecraft Private',['Weekly — $7.99','Monthly — $14.99','Lifetime — $39.99']],
 roblox:['1519061745715511296','Roblox Private',['Weekly — $7.99','Monthly — $14.99','Lifetime — $39.99']],
 amongus:['1517534259341037898','Among Us Private',['Weekly — $7.99','Monthly — $14.99','Lifetime — $39.99']],
 mecha:['1524170051819929680','Mecha Private',['Weekly — $7.99','Monthly — $14.99','Lifetime — $39.99']],
 fivem:['1519061666359283893','FiveM Private',['Weekly — $14.99','Monthly — $29.99','Lifetime — $79.99']],
 fortnite:['1517533845690253342','Fortnite Private',['Weekly — $14.99','Monthly — $29.99','Lifetime — $79.99']],
 cs2:['1519062065237590146','CS2',null],
 r6:['1519061587665748058','R6',null],
 valorant:['1517533906575032412','Valorant',null],
 allaccess:['1522404230642536458','Hudson All Access',['Monthly — $59.99','Lifetime — $199.00']]
};
const PAYMENT_EMOJI='<:1716_PAYPAL:1258727572838285374> PayPal · <:6329cashapp:1258727574025146398> Cash App · <:7252venmologo:1258727571940577340> Venmo · 💳 Credit/Debit · <:Bitcoin:1258727571181277234> Bitcoin';

function parseFeatures(desc){
 const text=String(desc||'').split(/\*\*Features:?\*\*/i)[1]?.split(/\*\*Prices?:?/i)[0]||'';
 const out=[]; let category='Features';
 for(const line of text.split(/\r?\n/)){
   const title=line.trim().match(/^\*\*([^*]+)\*\*$/);
   if(title) category=title[1].trim();
   if(/^\[\+\]\s+/.test(line.trim()))out.push({category,feature:line.trim().replace(/^\[\+\]\s*/, '')});
 }
 return out;
}
function buildPreview(product,source,sitePrices){
 const [id,name]=product;
 const old=String(source.description||'');
 const opening=old.split(/\*\*Purchase here:?\*\*/i)[0].trim();
 const features=parseFeatures(old);
 const blocks=[];
 for(const feature of features){
   if(!blocks.length||blocks[blocks.length-1].category!==feature.category)blocks.push({category:feature.category,lines:[]});
   blocks[blocks.length-1].lines.push('[+] '+feature.feature);
 }
 const cleanOpening=opening.replace(/undetectable on every server and every anti cheat[^.!]*[.!]*/gi,'')
   .replace(/works? on \*\*EVERY\*\*[^.!]*[.!]*/gi,'')
   .replace(/fully undetected/gi,'').replace(/undetected/gi,'').trim();
 const lines=[
   '**'+name+'**',cleanOpening||'See product details at Hudson Shop.','',
   '**Purchase:** <#'+PURCHASE+'>','',
   '**Payment Methods**',PAYMENT_EMOJI,'',
   '**Features**',...blocks.flatMap(b=>['**'+b.category+'**',...b.lines,'']),
   ...(blocks.length?[]:['Feature details not verified.','']),
   '**Live Website Pricing**',
   ...(sitePrices.status==='coming_soon'?['Coming Soon — no active checkout pricing.']:sitePrices.lines),
   '','**Purchase Ticket:** <#'+PURCHASE+'>'
 ];
 const embed=new EmbedBuilder().setTitle(name).setColor(0x7628BE)
   .setDescription(lines.join('\n').slice(0,4050))
   .setFooter({text:'DRAFT PREVIEW ONLY — not published'});
 if(source.image?.url)embed.setImage(source.image.url);
 if(source.thumbnail?.url)embed.setThumbnail(source.thumbnail.url);
 return embed;
}
async function inspect(guild,id,botId){
 const channel=await guild.channels.fetch(id).catch(()=>null);
 if(!channel||channel.parentId!==MARKET||channel.parentId===FREE||!channel.isTextBased())return {status:'NOT_ACCESSIBLE_OR_NOT_MARKET'};
 try{
   const fetched=await channel.messages.fetch({limit:100});
   const first=[...fetched.values()].filter(m=>m.embeds?.length).sort((a,b)=>b.createdTimestamp-a.createdTimestamp)[0];
   if(!first)return {status:'NO_EMBED_IN_LAST_100'};
   return {status:first.author.id===botId?'BOT_OWNED':'OTHER_BOT_OR_USER',message:first};
 }catch(e){return {status:'READ_ERROR: '+e.message};}
}
async function handleMarket(interaction,client){
 if(!interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild))return interaction.reply({content:'Manage Server required.',ephemeral:true});
 await interaction.deferReply({ephemeral:true});
 if(interaction.guildId!=='1258581305453711503')return interaction.editReply('This command is restricted to Hudson Shop.');
 const sub=interaction.options.getSubcommand();
 if(sub==='status'){
   const lines=[];
   for(const [key,product] of Object.entries(PRODUCTS)){
     const info=await inspect(interaction.guild,product[0],client.user.id);
     lines.push(product[1]+': '+info.status+(info.message?' ('+info.message.id+')':''));
   }
   return interaction.editReply('**Market embed audit**\n'+lines.join('\n')+'\n\nWebsite prices are synchronized hourly. This status command makes no changes.');
 }
 if(sub==='preview'){
   const channel=interaction.options.getChannel('channel',true);
   const product=Object.values(PRODUCTS).find(p=>p[0]===channel.id);
   if(!product)return interaction.editReply('That channel is not one of the 12 Market product channels. Free channels are excluded.');
   const info=await inspect(interaction.guild,product[0],client.user.id);
   if(!info.message)return interaction.editReply('Cannot prepare preview without a source embed: '+info.status);
   const { DEFINITIONS, getPrices } = require('./market-sync');
   const definition=DEFINITIONS.find(d=>d.channel===channel.id);
   if(!definition)return interaction.editReply('Website product mapping not found.');
   let livePrices;
   try{
     let storeText='';
     if(definition.type==='soon'){
       const { visibleText } = require('./market-price-probe');
       const response=await fetch('https://thehudsonshop.com/store',{signal:AbortSignal.timeout(12000)});
       if(!response.ok)throw Error('Store HTTP '+response.status);
       storeText=visibleText(await response.text());
     }
     livePrices=await getPrices(definition,storeText);
   }catch(error){return interaction.editReply('Website pricing could not be verified: '+error.message);}
   return interaction.editReply({content:'**Preview only** — current published author: '+info.status+'. Prices checked against the live website. No message was changed.',
     embeds:[buildPreview(product,info.message.embeds[0],livePrices)],allowedMentions:{parse:[]}});
 }
}
module.exports={PRODUCTS,parseFeatures,buildPreview,handleMarket};