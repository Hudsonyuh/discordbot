function visibleText(html) {
  return String(html)
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,' ')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi,' ')
    .replace(/<[^>]+>/g,' ')
    .replace(/&nbsp;/gi,' ')
    .replace(/&amp;/gi,'&')
    .replace(/\s+/g,' ').trim();
}
async function probeWebsite() {
  for (const [name,path] of [['Fortnite','/order/fortnite-private'],['FiveM','/order/fivem-private'],['Minecraft','/order/minecraft-private'],['Roblox','/order/roblox-private'],['Among Us','/order/among-us-private'],['Mecha','/order/mecha-private'],['Discord','/order/discord-members'],['Academy','/academy'],['All Access','/order/hudson-all-access'],['CS2','/order/cs2-private'],['R6','/order/r6-private'],['Valorant','/order/valorant-private']]) {
    try {
      const response=await fetch('https://thehudsonshop.com'+path,{signal:AbortSignal.timeout(12000),headers:{'cache-control':'no-cache'}});
      const html=await response.text();
      const content=visibleText(html);
      const position=Math.max(0,content.indexOf('Choose your access'));
      console.log('[website-price-probe]',JSON.stringify({name,status:response.status,htmlSize:html.length,contentSize:content.length,sample:content.slice(position,position+1300)}));
    }catch(error){console.error('[website-price-probe]',name,error.message);}
  }
}
module.exports={visibleText,probeWebsite};