/** Theme-aware artwork for the standard SillyTavern initialization overlay. */
const KEY='coliseum-splash-appearance';
const valid=value=>value==='camelot'||value==='coliseum';
export function splashAsset(appearance){return new URL('../../assets/startup/'+appearance+'-loading.png',import.meta.url).href;}
export function startStartupSplash(doc=document,storage=localStorage){
 const body=doc.body;if(!body)return;
 let stored='camelot';try{const v=storage.getItem(KEY);if(valid(v))stored=v;}catch{}
 let seen=false,children;
 function sync(){const current=body.dataset.colAppearance;if(valid(current)){stored=current;try{storage.setItem(KEY,current);}catch{}}
  const img=doc.querySelector('#loader.splash-screen .splash-logo, .splash-screen .splash-logo');
  if(!img){if(seen)children?.disconnect();return;}
  seen=true;const src=splashAsset(stored);if(img.getAttribute('src')!==src)img.setAttribute('src',src);
  const name=stored==='camelot'?'Камелот':'Колизей';img.alt=name;img.setAttribute('aria-label',name);
 }
 const theme=new MutationObserver(sync);theme.observe(body,{attributes:true,attributeFilter:['data-col-appearance']});
 children=new MutationObserver(sync);children.observe(body,{childList:true,subtree:true});sync();
 return ()=>{theme.disconnect();children.disconnect()};
}
if(typeof document!=='undefined'){
 if(document.body)startStartupSplash();else document.addEventListener('DOMContentLoaded',()=>startStartupSplash(),{once:true});
}
