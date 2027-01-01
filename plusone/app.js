{
const $=i=>document.getElementById(i),TOTAL=365,START=[2027,0,1];
const CH=["Three seconds down on every rep","Hands together, thumbs and fingers touching","Hold the bottom of the last rep for 10 seconds","Clap your chest at the top of every fifth rep","Feet up on a chair or sofa for all of them","Finish with a 45 second plank","No stopping: one set if you can, two at most","Wide hands on every rep","Finish with 20 squats","Pause for one second at the bottom of every rep","Say the alphabet backwards while you do them","Finish with 10 burpees","Switch every five reps: normal, close, wide","Finish with a 60 second wall sit","Do them to a song your mate picks","Lift one foot off the floor, swapping halfway","Finish with 30 mountain climbers","Beat your mate’s time from first rep to last"];
const IC={today:["Today",'<path d="M4 9h16M7 3v4m10-4v4M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z"/>'],reel:["Videos",'<rect x="4" y="3" width="16" height="18" rx="3"/><path d="M10 8.500l5 3.500-5 3.500z"/>'],forfeits:["Forfeits",'<path d="M12 3l9.500 17h-19zM12 10v4m0 3v.1"/>'],year:["Year",'<path d="M5 20v-6m7 6V4m7 16v-9"/>']};
const PLUS='<svg viewBox="0 0 68 68" aria-hidden="true"><circle cx="34" cy="34" r="34" fill="#0d0c0c"/><path d="M34 21v26M21 34h26" stroke="#f3eee6" stroke-width="5" stroke-linecap="round"/></svg>',PLAY='<svg viewBox="0 0 68 68" aria-hidden="true"><circle cx="34" cy="34" r="34" fill="#000" opacity=".5"/><path d="M27 21l22 13-22 13z" fill="#fff"/></svg>';
const el=(t,x,c)=>{const e=document.createElement(t);if(x!=null)e.textContent=x;if(c)e.className=c;return e};
const btn=(x,fn,c)=>{const b=el("button",x,c);b.type="button";b.onclick=()=>fn(b);return b};
const today=()=>{const n=new Date();return Math.round((Date.UTC(n.getFullYear(),n.getMonth(),n.getDate())-Date.UTC(...START))/864e5)+1};
const dateOf=d=>new Date(START[0],START[1],START[2]+d-1);
const ups=n=>n+(n===1?" push-up":" push-ups"),live=()=>{const t=today();return t>=1&&t<=TOTAL},okId=a=>!!a;
const still=matchMedia("(prefers-reduced-motion:reduce)").matches;
let token,me,S=null,players={},logs={},done={},over={},pool=[],FF=[],ready=false,busy=false,tab="today",job=null,spin=null,sayT,lastDay,sigs={};
const say=t=>{$("say").textContent=t;$("say").hidden=false;clearTimeout(sayT);sayT=setTimeout(()=>$("say").hidden=true,6000)};
const fail=e=>say(e?.message||"That didn’t work. Try again.");
const order=()=>Object.keys(players).sort((a,b)=>(b===me)-(a===me)||(a<b?-1:1)).slice(0,2);
const name=u=>players[u]?.nick||"Someone";
const missed=u=>{const r=[],t=Math.min(today()-1,TOTAL);for(let d=Math.max(1,players[u].joined||1);d<=t;d++)if(!logs[u]?.[d])r.push(d);return r};
const owed=u=>missed(u).filter(d=>!done[u]?.[d]);
const streak=u=>{let d=Math.min(today(),TOTAL),n=0;if(!logs[u]?.[d])d--;while(d>0&&logs[u]?.[d]){n++;d--}return n};
const sure=(b,t,fn)=>{b.onclick=()=>{if(b.dataset.s)fn();else{b.dataset.s=1;const o=b.textContent;b.textContent=t;setTimeout(()=>{delete b.dataset.s;b.textContent=o},4000)}}};
const same=(k,v)=>{v=JSON.stringify(v);if(sigs[k]===v)return true;sigs[k]=v};
const allF=()=>[...FF,...pool.map(p=>p.text)];

function hero(){
 const t=today(),d=Math.min(Math.max(t,1),TOTAL),h=Math.ceil((new Date().setHours(24,0,0,0)-Date.now())/36e5);
 $("num").textContent=d;$("unit").textContent=t<1?"push-up on 1 January":t>TOTAL?"push-ups. Year done.":(d===1?"push-up":"push-ups")+" today";
 $("date").textContent=new Date().toLocaleDateString(undefined,{weekday:"long",day:"numeric",month:"long"});
 $("clock").textContent=!live()||logs[me]?.[d]?"Day "+d+" of 365":h+(h===1?" hour left":" hours left");
}
function videoTile(u,d,asset){const b=el("button",null,"tile on"),v=el("video");v.playsInline=true;v.loop=true;v.preload="metadata";load(v,asset);b.type="button";b.ariaLabel="Play "+name(u)+"’s video";b.append(v);b.insertAdjacentHTML("beforeend",PLAY);const ic=b.lastChild;
 b.append(el("span",name(u),"nm"),el("span","Done","ft"));b.onclick=()=>v.paused?v.play().catch(()=>say("That video won’t play yet. Give it a minute.")):v.pause();v.onplay=()=>ic.style.display="none";v.onpause=()=>ic.style.display="";return b}
function pair(){
 const o=order(),d=today(),box=$("pair");box.hidden=!ready||!players[me];if(box.hidden||same("pair",[o.map(u=>[u,name(u),logs[u]?.[d]?.asset,S.nudged]),d]))return;
 const col=(...k)=>{const c=el("div");c.append(...k);return c};box.replaceChildren();
 const mine=logs[me]?.[d];
 if(mine&&!okId(mine.asset)){const t=el("div",null,"tile");t.append(el("span",name(me),"nm"),el("span","Done","ft"));box.append(col(t))}else if(mine){const r=el("button","Delete and redo","under");r.type="button";sure(r,"Tap again to delete",()=>run("undo"));box.append(col(videoTile(me,d,mine.asset),r))}
 else{const b=btn(null,()=>!live()?say("It starts on 1 January."):pick({kind:"day",d}),"tile mine");b.insertAdjacentHTML("beforeend",PLUS);b.append(el("span",name(me),"nm"),el("span",live()?"Tap to post yours":"Not today","ft"));box.append(col(b))}
 const m=o.find(u=>u!==me),ml=m&&logs[m]?.[d];
 if(!m){const t=el("div",null,"tile");t.append(el("span","Your mate","nm"),el("span","Not in yet. Tap to send the invite.","ft"));t.onclick=invite;t.style.cursor="pointer";t.tabIndex=0;t.role="button";t.onkeydown=e=>e.key==="Enter"&&invite();box.append(col(t))}
 else if(ml&&okId(ml.asset))box.append(col(videoTile(m,d,ml.asset)));
 else{const t=el("div",null,"tile");t.append(el("span",name(m),"nm"),el("span",ml?"Done":"Nothing yet","ft"));const sent=S.nudged,n=btn(sent?"Nudged":"Tell them to hurry up",async b=>{b.disabled=true;const r=await run("nudge");if(r)say(r.reached?"Nudge sent.":name(m)+" hasn’t turned notifications on yet.")},"under");n.disabled=sent;box.append(live()&&!ml?col(t,n):col(t))}
}
function todayBits(){
 const d=today(),o=order(),m=o.find(u=>u!==me),mine=logs[me]?.[d],c=live()&&d%5===0;
 $("chal").hidden=!c;if(c)$("chalt").textContent=CH[(d/5-1)%CH.length]+". Same video.";
 const n=players[me]?owed(me).length:0;$("owe").hidden=!n;if(n)$("owe").replaceChildren(el("h2",n===1?"You owe a forfeit":"You owe "+n+" forfeits"),el("span",m?name(m)+" is waiting. Go and face it.":"Go and face it."));
 $("rem").hidden=!ready||!S.subs;bell();$("stats").hidden=!ready||!o.length;
 const g=el("div",null,"st");g.append(el("span"),...[0,1].map(i=>el("span",o[i]?name(o[i]):"Your mate","h")));
 for(const [k,f] of [["Streak",streak],["Total",u=>Object.keys(logs[u]||{}).reduce((a,b)=>a+ +b,0).toLocaleString()],["Missed",u=>missed(u).length]])g.append(el("span",k,"mute"),...[0,1].map(i=>el("b",o[i]?f(o[i]):"0")));$("stats").replaceChildren(g);
}
const io=self.IntersectionObserver&&new IntersectionObserver(es=>es.forEach(e=>{const v=e.target.querySelector("video");if(!v)return;if(e.isIntersecting&&!v.src)load(v,v.dataset.path);if(e.intersectionRatio>.6&&tab==="reel")v.play().catch(()=>{});else v.pause()}),{root:$("reel"),rootMargin:"60% 0px",threshold:[0,.6]});
function reel(){
 const all=order().flatMap(u=>[...Object.entries(logs[u]||{}).map(([d,v])=>({u,d:+d,a:v.asset,at:v.at,x:v.speed})),...Object.entries(done[u]||{}).map(([d,v])=>({u,d:+d,a:v.asset,at:v.at,x:v.speed,f:v.text||"Forfeit"}))]).filter(v=>okId(v.a)).sort((a,b)=>b.at-a.at);
 if(same("reel",[all,order().map(name)]))return;const box=$("reel"),y=box.scrollTop;io?.disconnect();box.querySelectorAll("video").forEach(v=>v.pause());box.replaceChildren();
 if(!all.length){const e=el("div",null,"empty");e.append(el("h1","No videos yet"),el("p","Post today’s and it shows up here. Your mate’s land here too.","mute"),btn("Go to today",()=>go("today")));return box.append(e)}
 for(const v of all){const a=el("article"),m=el("video"),c=el("div",null,"cap");m.playsInline=m.muted=m.loop=true;m.preload="metadata";m.dataset.path=v.a;if(!io)load(m,v.a);m.onclick=()=>m.paused?m.play().catch(()=>{}):m.pause();
  c.append(el("span",name(v.u),"top"),el("h2",v.f||ups(v.d)),el("span",(v.f?"Forfeit for day ":"Day ")+v.d+(!v.f&&v.d%5===0?", challenge day":"")+(v.x>1?", sped up "+v.x+"x":""),"mute"));a.append(m,c);box.append(a);io?.observe(a)}
 box.scrollTop=y}
async function doSpin(u,d,slot,b){if(spin)return;spin=1;b.disabled=true;let t;try{t=(await api("spin",{player:u,day:d})).text}catch(e){spin=null;b.disabled=false;return fail(e)}
 const L=allF(),r=el("div"),n=22;r.style.cssText="height:auto;display:block;padding:0";for(let i=0;i<n;i++)r.append(el("div",L[Math.floor(Math.random()*L.length)]));r.append(el("div",t));slot.replaceChildren(r);
 const end=()=>{spin=null;sigs.f="";refresh()};if(still||!r.animate)return end();r.animate([{transform:"translateY(0)"},{transform:"translateY(-"+n*112+"px)"}],{duration:3200,easing:"cubic-bezier(.1,.7,.1,1)",fill:"forwards"});setTimeout(end,4000)}
function forfeits(){
 const rows=order().flatMap(u=>owed(u).map(d=>[u,d,over[u+"-"+d]?.text,name(u)]));
 if(!spin&&!same("f",rows)){const box=$("flist");box.replaceChildren();
  if(!rows.length){const c=el("div",null,"card cream");c.append(el("h2","Nobody owes one"),el("p","Miss a day and you spin for one. Then you film it and it goes on TikTok."));box.append(c)}
  for(const [u,d,txt,nm] of rows){const c=el("div",null,"card"),r=el("div",null,"row");c.append(el("p",nm+" missed day "+d,"due"));
   if(!txt){const s=el("div",null,"slot");s.append(el("div",u===me?"Your fate’s in here":"Their fate’s in here"));c.append(s);if(players[me])c.append(btn("Spin it",b=>doSpin(u,d,s,b),"go"))}
   else{c.append(el("h2",txt,"ft2"));if(u===me){c.append(btn("Post the proof",()=>pick({kind:"forfeit",d,txt}),"go"),btn("Copy a TikTok caption",()=>navigator.clipboard.writeText("Missed day "+d+" of our 365 day push-up challenge, so this is my forfeit 😭 #forfeit #pushupchallenge #fyp").then(()=>say("Caption copied."),()=>say("Couldn’t copy that here."))))}
    else if(players[me])c.append(btn("Swap it for something worse",()=>{job={kind:"swap",u,d};sheet("Pick "+nm+"’s forfeit","Replaces: "+txt,"Lock it in");$("swap").hidden=false;$("swap").focus()}))}
   box.append(c)}}
 if(!same("pool",pool))$("pool").replaceChildren(...pool.map(p=>{const l=el("li");l.append(el("span",p.text));const b=el("button","Remove");b.type="button";sure(b,"Sure?",()=>run("remove",{id:p.id}));l.append(b);return l}),...FF.map(t=>el("li",t)));
}
function year(){
 const t=today(),[a,b]=order(),g=$("grid");if(!g.children.length){for(let m=0,d=1;m<12;m++){const r=el("div",null,"m");r.append(el("span",new Date(2027,m,1).toLocaleDateString(undefined,{month:"short"})));for(let k=new Date(2027,m+1,0).getDate();k--;d++){const i=el("i");i.dataset.d=d;i.title="Day "+d;r.append(i)}g.append(r)}}
 const col=(u,d)=>!u?"var(--up2)":logs[u]?.[d]?"var(--ink)":d<t&&d>=(players[u].joined||1)?"var(--bad)":d%5===0?"#57504b":"var(--up2)";
 g.querySelectorAll("i").forEach(i=>{const d=+i.dataset.d;i.style.setProperty("--a",col(a,d));i.style.setProperty("--b",col(b,d));i.classList.toggle("now",d===t)});
 $("key").textContent=(a?name(a):"You")+" on top, "+(b?name(b):"your mate")+" underneath. Cream is done, red is missed, lighter grey is a challenge day.";
 g.ariaLabel=order().map(u=>name(u)+": "+Object.keys(logs[u]||{}).length+" days done, "+missed(u).length+" missed").join(". ")}
function nav(){if(!$("nav").children.length)for(const k in IC){const b=btn(null,()=>go(k));b.id="t-"+k;b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+IC[k][1]+"</svg>"+IC[k][0];$("nav").append(b)}
 for(const k in IC){$(k).hidden=k!==tab;k===tab?$("t-"+k).setAttribute("aria-current","page"):$("t-"+k).removeAttribute("aria-current")}
 const n=players[me]?owed(me).length:0,b=$("t-forfeits");b.querySelector("i")?.remove();if(n)b.append(el("i",n))}
function go(k){tab=k;$("say").hidden=true;document.querySelectorAll("#pair video,#reel video").forEach(v=>v.pause());nav();scrollTo(0,0);if(k==="reel"){const r=$("reel"),i=Math.round(r.scrollTop/(r.clientHeight||1)),v=r.querySelectorAll("video")[i];if(v){load(v,v.dataset.path).then(()=>v.play()).catch(()=>{})}}}
let q;const draw=()=>{if(!q)q=requestAnimationFrame(()=>{q=0;lastDay=today();if(!token)return;hero();if(ready){pair();todayBits();reel();forfeits();year()}nav()})};

let purl;const close=()=>{if(busy)return;$("sheet").hidden=true;$("prev").pause();$("prev").removeAttribute("src");if(purl)URL.revokeObjectURL(purl);purl=null;job=null;$("file").value="";$("swap").value="";$("swap").hidden=$("prev").hidden=$("bar").hidden=true};
const sheet=(h,p,g)=>{$("sh").textContent=h;$("sp").textContent=p;$("sgo").textContent=g;$("sheet").hidden=false};
const pick=j=>{job=j;$("file").value="";$("file").click()};
$("sno").onclick=close;$("sheet").onclick=e=>e.target===$("sheet")&&close();addEventListener("keydown",e=>e.key==="Escape"&&close());
$("file").onchange=e=>{const f=e.target.files[0];if(!f||!job)return;job.file=f;purl=URL.createObjectURL(f);$("prev").src=purl;$("prev").hidden=false;$("prev").play().catch(()=>{});
 sheet(job.kind==="day"?ups(job.d):"Forfeit, day "+job.d,job.kind==="day"?(job.d%5===0?"Challenge in there too?":"All of them in there?"):job.txt,"Post it")};
$("sgo").onclick=async()=>{const j=job;if(!j||busy)return;
 if(j.kind==="swap"){const v=$("swap").value.trim();if(!v)return $("swap").focus();if(await run("swap",{player:j.u,day:j.d,text:v})){close();say("Locked in.")}return}
 if(j.kind==="day"&&j.d!==today()){close();return say("It’s gone midnight. That day’s closed.")}
 busy=true;$("sgo").disabled=$("sno").disabled=true;$("bar").hidden=false;$("bar").value=0;$("prev").pause();let ok;
 try{$("sp").textContent="Getting it ready. Keep this open.";const r=await shrink(j.file,p=>$("bar").value=Math.min(1,p||0));$("sp").textContent="Posting…";$("bar").removeAttribute("value");const u=await api("upload",{kind:j.kind,day:j.d,type:r.blob.type}),p=await fetch(u.url,{method:"PUT",headers:{"content-type":r.blob.type},body:r.blob});if(!p.ok)throw Error("The upload didn’t go through. Try again.");
  await api("commit",{path:u.path,speed:r.speed});ok=true;await refresh()
 }catch(e){fail(e);$("sp").textContent="Didn’t post. Try again."}finally{busy=false;$("sgo").disabled=$("sno").disabled=false;$("bar").hidden=true}
 if(ok){close();say(j.kind==="day"?"Posted. "+ups(j.d)+" in the bank.":"Forfeit served. Now stick it on TikTok.")}draw()};
$("join").onsubmit=async e=>{e.preventDefault();const b=e.submitter;if(b)b.disabled=true;try{const r=await api("join",{name:$("nick").value,code:$("code").value});token=r.token;store.set(token);$("code").value="";await refresh();shell()}catch(x){fail(x)}finally{if(b)b.disabled=false}};
$("addf").onsubmit=async e=>{e.preventDefault();const t=$("mine").value.trim();if(t&&await run("add",{text:t})){$("mine").value="";say("In the spin.")}};
$("owe").onclick=()=>go("forfeits");
$("save").onclick=async()=>{if(await run("prefs",{remind:$("when").value}))say("Saved.")};
// iPhone clips arrive as .mov, which the store doesn't take, so they are re-encoded small here.
async function shrink(f,onp){
 const mp4=f.type==="video/mp4"||f.type==="video/webm";if(mp4&&f.size<3e6)return{blob:f,speed:1};
 const type=["video/mp4;codecs=avc1.42E01E","video/mp4","video/webm;codecs=vp8","video/webm"].find(t=>self.MediaRecorder?.isTypeSupported(t)),c=document.createElement("canvas");
 if(!type||!c.captureStream){if(mp4&&f.size<32e6)return{blob:f,speed:1};throw Error("This browser can’t shrink that video. Try a shorter clip or an up-to-date browser.")}
 const v=document.createElement("video"),url=URL.createObjectURL(f);v.muted=v.playsInline=true;v.src=url;v.style.cssText="position:fixed;width:2px;height:2px;opacity:.01;pointer-events:none;bottom:0";document.body.append(v);
 let raf,rec,guard;try{
  await new Promise((ok,no)=>{v.onloadeddata=ok;v.onerror=()=>no(Error("That video won’t open here. Try another clip."));setTimeout(()=>no(Error("That video took too long to open. Try again.")),30000);v.load()});
  const dur=isFinite(v.duration)?v.duration:60,speed=Math.min(4,Math.max(1,Math.ceil(dur/45))),k=Math.min(1,640/Math.max(v.videoWidth,v.videoHeight));
  c.width=Math.round(v.videoWidth*k/2)*2;c.height=Math.round(v.videoHeight*k/2)*2;const x=c.getContext("2d");x.drawImage(v,0,0,c.width,c.height);
  const chunks=[];rec=new MediaRecorder(c.captureStream(30),{mimeType:type,videoBitsPerSecond:Math.min(8e5,Math.floor(8e7/(dur/speed)))});rec.ondataavailable=e=>e.data.size&&chunks.push(e.data);
  const stopped=new Promise((ok,no)=>{rec.onstop=ok;rec.onerror=()=>no(Error("Couldn’t process that video. Try again."))});
  const paint=()=>{x.drawImage(v,0,0,c.width,c.height);onp(v.currentTime/dur);raf=requestAnimationFrame(paint)};
  rec.start(1000);v.playbackRate=speed;await v.play();paint();
  await new Promise((ok,no)=>{let last=-1,still=0;v.onended=ok;guard=setInterval(()=>{if(document.hidden){no(Error("Keep this page open while your video posts, then try again."));return}if(v.currentTime===last){if(++still>15)no(Error("The video got stuck. Try again."))}else{still=0;last=v.currentTime}},1000)});
  rec.stop();await stopped;const blob=new Blob(chunks,{type:type.split(";")[0]});if(!blob.size)throw Error("Couldn’t process that video. Try again.");return{blob,speed}
 }finally{cancelAnimationFrame(raf);clearInterval(guard);if(rec?.state==="recording")rec.stop();v.remove();URL.revokeObjectURL(url)}
}

// Server, sign-in, install and notifications.
const store={get:()=>{try{return localStorage.getItem("po-token")}catch{}},set:v=>{try{v?localStorage.setItem("po-token",v):localStorage.removeItem("po-token")}catch{}}};
const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1,home=navigator.standalone||matchMedia("(display-mode:standalone)").matches;
async function api(a,b={}){let r;try{r=await fetch(API,{method:"POST",headers:{"content-type":"application/json",...(token?{authorization:"Bearer "+token}:{})},body:JSON.stringify({...b,a,tz:Intl.DateTimeFormat().resolvedOptions().timeZone})})}catch{throw Error("Can’t reach the server. Check your signal.")}
 const j=await r.json().catch(()=>({}));if(r.status===401&&a!=="join"){token=null;store.set();ready=false;shell()}if(!r.ok)throw Error(j.error||"That didn’t work. Try again.");return j}
const run=async(a,b)=>{try{const r=await api(a,b);await refresh();return r}catch(e){fail(e);await refresh()}};
const links={};let want=new Map,wt;
const link=p=>links[p]?.at>Date.now()-18e6?Promise.resolve(links[p].u):new Promise((ok,no)=>{want.set(p,[...(want.get(p)||[]),[ok,no]]);clearTimeout(wt);wt=setTimeout(async()=>{const w=want;want=new Map;try{const r=await api("urls",{paths:[...w.keys()]});for(const [k,f] of w){if(r[k])links[k]={u:r[k],at:Date.now()};f.forEach(([y,n])=>r[k]?y(r[k]):n(Error("gone")))}}catch(e){w.forEach(f=>f.forEach(x=>x[1](e)))}},30)});
const load=async(v,p)=>{if(v.src)return;try{const u=await link(p);if(!v.src)v.src=u+"#t=0.1"}catch{}};
let seq=0;async function refresh(){if(!token)return;const n=++seq;let s;try{s=await api("state")}catch(e){if(!ready&&token){$("msg").hidden=false;$("msg").textContent=e.message}return}if(n!==seq)return;
 const first=!ready;S=s;me=s.me;FF=s.base;pool=s.pool;players=Object.fromEntries(s.players.map(p=>[p.id,{nick:p.name,joined:p.joined}]));logs={};done={};over={};
 for(const p of s.posts)((p.kind==="day"?logs:done)[p.player]??={})[p.day]={asset:p.path,at:+new Date(p.at),speed:p.speed,text:p.text};for(const f of s.forfeits)over[f.player+"-"+f.day]=f;
 $("store").textContent="Video space: "+(s.used/1e6).toFixed(0)+" of "+(s.keep/1e6).toFixed(0)+" MB. When it’s full the oldest daily clips go. The days still count.";$("msg").hidden=true;ready=true;if(first)$("when").value=s.players.find(p=>p.id===me)?.remind||"19:00";draw()}
const invite=async()=>{const t="Get on Plus One: "+location.origin+location.pathname+"\nAdd it to your home screen, then use the crew code I send you.";try{if(navigator.share)await navigator.share({text:t});else{await navigator.clipboard.writeText(t);say("Invite copied. Send them the crew code too.")}}catch{}};
const canPush="serviceWorker"in navigator&&"PushManager"in self&&"Notification"in self;
function bell(){const b=$("bell");b.hidden=!ready||(canPush?Notification.permission==="granted"&&S.subs>0:false);if(b.hidden)return;const no=canPush&&Notification.permission==="denied";$("bellb").hidden=!canPush||no;if(!canPush)$("bellt").textContent=ios?"Add this to your home screen and open it from there first.":"This browser can’t do them.";else if(no)$("bellt").textContent="They’re blocked. Turn them on for Plus One in your phone’s settings."}
const b64=s=>Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0));
async function subscribe(hello){const r=await navigator.serviceWorker.ready,s=await r.pushManager.getSubscription()||await r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64(S.push)});await api("sub",{sub:s.toJSON(),hello})}
$("bellb").onclick=async()=>{$("bellb").disabled=true;try{if(await Notification.requestPermission()==="granted"){await subscribe(true);await refresh();say("You’re on. A test one’s on its way.")}bell()}catch(e){fail(e)}finally{$("bellb").disabled=false}};
let skip=false,inst;
function shell(){const out=!token;$("hello").hidden=!out;$("nav").hidden=out;if(out){for(const k in IC)$(k).hidden=true;const gate=ios&&!home&&!skip;$("inst").hidden=$("anyway").hidden=!gate;$("join").hidden=gate;$("andr").hidden=!inst||home}else draw()}
$("anyway").onclick=()=>{skip=true;shell()};
addEventListener("beforeinstallprompt",e=>{e.preventDefault();inst=e;shell()});$("andr").onclick=async()=>{const i=inst;inst=null;await i?.prompt();shell()};
const tabs=t=>IC[t]&&token&&go(t);
if("serviceWorker"in navigator){navigator.serviceWorker.register("sw.js").catch(()=>{});navigator.serviceWorker.addEventListener("message",e=>{refresh();if(e.data?.tab)tabs(e.data.tab)})}
document.addEventListener("visibilitychange",()=>{if(!document.hidden)refresh();else document.querySelectorAll("video").forEach(v=>v.pause())});
token=store.get();shell();
refresh().then(()=>{if(!ready)return;tabs(location.hash.slice(1));history.replaceState(null,"",location.pathname);if(canPush&&Notification.permission==="granted")subscribe().catch(()=>{})});
setInterval(()=>{if(token&&ready&&!document.hidden){hero();if(!busy&&!spin)refresh()}},20000);
}
