// everything is saved on this phone only, in localStorage
const STORE=(()=>{
 const K='md-db';let st={};try{st=JSON.parse(localStorage.getItem(K)||'{}')}catch{}
 const subs=[],copy=v=>JSON.parse(JSON.stringify(v));
 const snap=k=>({id:k.split('/').pop(),exists:k in st,data:()=>copy(st[k]),metadata:{}});
 const kids=k=>({docs:Object.keys(st).filter(x=>x.startsWith(k+'/')&&!x.slice(k.length+1).includes('/')).map(snap),metadata:{}});
 const commit=n=>{localStorage.setItem(K,JSON.stringify(n));st=n;subs.forEach(f=>f())};
 const on=(get,f)=>{const g=()=>f(get());subs.push(g);g()};
 return{all:()=>copy(st),replace:n=>commit(copy(n)),
  doc:k=>({set:async v=>commit({...st,[k]:copy(v)}),delete:async()=>{const n={...st};delete n[k];commit(n)},onSnapshot:f=>on(()=>snap(k),f)}),
  collection:k=>({onSnapshot:f=>on(()=>kids(k),f)})};
})();
navigator.storage?.persist?.().catch(()=>{});
if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
const fit=()=>{const r=document.documentElement.style;if(navigator.standalone&&innerHeight>innerWidth)r.setProperty('--h',Math.max(innerHeight,screen.height)+'px');else r.removeProperty('--h')};
fit();addEventListener('resize',fit);
