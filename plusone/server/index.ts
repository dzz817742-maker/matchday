// Plus One server: a Supabase edge function (deploy with JWT checks off; it does its own sign-in).
import postgres from "npm:postgres@3.4.5";
const env = (k) => Deno.env.get(k) || "";
const sql = postgres(env("SUPABASE_DB_URL"), { prepare: false, max: 3 });
const BASE = env("SUPABASE_URL") + "/storage/v1", TOTAL = 365, START = Date.UTC(2027, 0, 1), KEEP = 850e6;
const KEY = env("SUPABASE_SERVICE_ROLE_KEY") || Object.values(JSON.parse(env("SUPABASE_SECRET_KEYS") || "{}"))[0] || "";
const HOME = "https://dzz817742-maker.github.io/matchday/plusone/";
const FF = ["Milk mile. Four laps of the block, half a pint of milk before each one",
  "Bum shots. Bend over in goal while your mate takes 10 pens at you",
  "Egg roulette. Six eggs, one’s raw, smash them on your head till you find it",
  "Blend a full English and take a proper gulp",
  "Stand in town as a human statue for 10 minutes with a hat out for coins",
  "Go to the shop in full kit, shin pads and all, and buy one banana",
  "Do a sweaty post-match interview blaming the ref for your missed push-ups",
  "Get unveiled as the new signing outside your nearest Greggs, scarf and everything",
  "Sit in a paddling pool of baked beans and read out an apology",
  "Wear your rival’s shirt for a whole day out",
  "Hot wings press conference. Five questions, one wing each, no water",
  "Post on LinkedIn about what missing push-ups taught you about leadership",
  "Do the missed push-ups in the middle of town while your mate counts through a megaphone",
  "Full knee slide celebration after everything you do for an hour. Kettle on, knee slide",
  "Eat a raw onion like an apple and tell the camera it’s lovely",
  "Your mate does your hair. You go to the shop like that",
  "Black and white apology video with sad piano, like you’ve cheated on the fans",
  "Walk onto a pitch holding your mate’s hand like a mascot",
  "Busk one full song in public. Tips go to your mate",
  "One wax strip on the leg, and your mate pulls it",
  "Ice bucket over the head halfway through a weather report",
  "Your mate picks a TikTok dance and you do it in a supermarket car park",
  "Two minutes of stand-up for your family. Post the silence",
  "Wear a sign saying “I can’t do push-ups” for a full day",
  "Sprint the length of a football pitch in a full suit, then celebrate like it’s the World Cup final",
  "Sell a kitchen spoon on camera like it costs ten grand",
  "Commentate on a stranger’s Sunday league game like it’s the Champions League final",
  "Your mate writes the caption on your next TikTok. It stays up for 24 hours",
  "Order your whole meal in a Shakespeare voice",
  "Recreate a famous football celebration in five different public places"];

const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "authorization,content-type,apikey", "access-control-allow-methods": "POST,OPTIONS" };
const json = (v, status = 200) => new Response(JSON.stringify(v), { status, headers: { ...cors, "content-type": "application/json" } });
class Bad extends Error { constructor(m, s = 400) { super(m); this.status = s; } }
const te = new TextEncoder();
const b64 = (b) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const un64 = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const cat = (...a) => { const r = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { r.set(x, i); i += x.length; } return r; };
const sha = async (s) => b64(await crypto.subtle.digest("SHA-256", te.encode(s)));
const ups = (n) => n + (n === 1 ? " push-up" : " push-ups");

// Local day number and minutes past midnight in someone's time zone.
function local(tz, at = Date.now()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: tz, year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", hourCycle: "h23" }).formatToParts(new Date(at)).map((x) => [x.type, +x.value]));
  return { day: Math.round((Date.UTC(p.year, p.month - 1, p.day) - START) / 864e5) + 1, min: p.hour * 60 + p.minute };
}
const okTz = (z) => { try { local(z); return z; } catch { return "Europe/London"; } };
const text = (t) => { t = typeof t === "string" ? t.trim().slice(0, 140) : ""; if (!t) throw new Bad("Type something first."); return t; };

async function storage(path, method, body) {
  const r = await fetch(BASE + path, { method, headers: { apikey: KEY, ...(KEY.startsWith("eyJ") ? { authorization: "Bearer " + KEY } : {}), "content-type": "application/json" }, body: body && JSON.stringify(body) });
  if (!r.ok) throw new Error("storage " + method + " " + r.status + " " + (await r.text()).slice(0, 200));
  return r.json();
}
const wipe = (paths) => storage("/object/videos", "DELETE", { prefixes: paths });

// Web Push: VAPID (RFC 8292) and aes128gcm (RFC 8291), on built-in crypto.
let vapid;
async function keys() {
  if (vapid) return vapid;
  let [row] = await sql`select v from config where k='vapid'`;
  if (!row) {
    const k = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
    const v = JSON.stringify({ pub: b64(await crypto.subtle.exportKey("raw", k.publicKey)), jwk: await crypto.subtle.exportKey("jwk", k.privateKey) });
    await sql`insert into config values('vapid',${v}) on conflict do nothing`;
    [row] = await sql`select v from config where k='vapid'`;
  }
  const o = JSON.parse(row.v);
  return vapid = { pub: o.pub, key: await crypto.subtle.importKey("jwk", o.jwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]) };
}
async function hkdf(salt, ikm, info, n) {
  const k = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, k, n * 8));
}
async function seal(sub, msg) {
  const ua = un64(sub.p256dh), EC = { name: "ECDH", namedCurve: "P-256" };
  const me = await crypto.subtle.generateKey(EC, true, ["deriveBits"]), pub = new Uint8Array(await crypto.subtle.exportKey("raw", me.publicKey));
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: await crypto.subtle.importKey("raw", ua, EC, false, []) }, me.privateKey, 256));
  const ikm = await hkdf(un64(sub.auth), shared, cat(te.encode("WebPush: info\0"), ua, pub), 32), salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await crypto.subtle.importKey("raw", await hkdf(salt, ikm, te.encode("Content-Encoding: aes128gcm\0"), 16), "AES-GCM", false, ["encrypt"]);
  const iv = await hkdf(salt, ikm, te.encode("Content-Encoding: nonce\0"), 12);
  const box = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, cek, cat(te.encode(msg), new Uint8Array([2]))));
  return cat(salt, new Uint8Array([0, 0, 16, 0, 65]), pub, box);
}
async function push(player, title, body, tab = "today") {
  const v = await keys(), subs = await sql`select * from subs where player=${player}`;
  await Promise.all(subs.map(async (s) => {
    try {
      const head = b64(te.encode('{"typ":"JWT","alg":"ES256"}')) + "." + b64(te.encode(JSON.stringify({ aud: new URL(s.endpoint).origin, exp: Math.floor(Date.now() / 1000) + 43200, sub: HOME })));
      const sig = b64(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, v.key, te.encode(head)));
      const r = await fetch(s.endpoint, { method: "POST", headers: { authorization: `vapid t=${head}.${sig}, k=${v.pub}`, "content-encoding": "aes128gcm", "content-type": "application/octet-stream", ttl: "14400", urgency: "high" }, body: await seal(s, JSON.stringify({ title, body, tab })) });
      if (r.status === 404 || r.status === 410) await sql`delete from subs where endpoint=${s.endpoint}`;
      else if (!r.ok) console.error("push", r.status, (await r.text()).slice(0, 200));
    } catch (e) { console.error("push", e.message); }
  }));
  return subs.length;
}
const PUSH_HOST = /(^|\.)(push\.apple\.com|fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)$/;

// True once per person, day and slot.
const once = async (p, day, slot) => (await sql`insert into sent(player,day,slot) values(${p},${day},${slot}) on conflict do nothing returning 1`).length > 0;

async function tick() {
  const all = await sql`select * from players`, done = await sql`select player,day from posts where kind='day'`;
  const has = (p, d) => done.some((x) => x.player === p.id && x.day === d);
  for (const p of all) {
    const { day, min } = local(p.tz), mate = all.find((x) => x.id !== p.id), due = (m) => min >= m && min < m + 60;
    if (day >= 1 && day <= TOTAL && !has(p, day)) {
      const [h, m] = p.remind.split(":").map(Number), jab = mate && has(mate, local(mate.tz).day) ? ` ${mate.name}’s already done theirs.` : "", ch = day % 5 === 0 ? " It’s a challenge day too." : "";
      if (due(h * 60 + m) && await once(p.id, day, "remind")) await push(p.id, `Day ${day}: ${ups(day)}`, "Film it and get it posted." + ch + jab);
      else if (due(1260) && h * 60 + m < 1230 && await once(p.id, day, "three")) await push(p.id, "3 hours left", `Still no ${ups(day)} from you.` + jab);
      else if (due(1380) && await once(p.id, day, "last")) await push(p.id, "1 hour left", `${ups(day)} or it’s a forfeit.`);
    }
    const y = day - 1;
    if (y >= p.joined && y <= TOTAL && y >= 1 && due(540) && !has(p, y) && await once(p.id, y, "missed")) {
      await push(p.id, `You missed day ${y}`, "Come and spin for your forfeit.", "forfeits");
      if (mate) await push(mate.id, `${p.name} missed day ${y}`, "Forfeit time. Go and spin it for them.", "forfeits");
    }
  }
  // Unfinished uploads, then the oldest daily clips once the free storage is nearly full. The day still counts.
  const dead = await sql`select path from uploads where at < now()-interval '3 hours' limit 50`;
  if (dead.length) { await wipe(dead.map((x) => x.path)); await sql`delete from uploads where path in ${sql(dead.map((x) => x.path))}`; }
  let used = Number((await sql`select coalesce(sum(bytes),0) n from posts where path is not null`)[0].n);
  if (used > KEEP) for (const x of await sql`select player,day,path,bytes from posts where kind='day' and path is not null order by at limit 40`) {
    if (used <= KEEP) break;
    await wipe([x.path]); await sql`update posts set path=null,bytes=0 where player=${x.player} and kind='day' and day=${x.day}`; used -= Number(x.bytes);
  }
}

async function state(me) {
  const [players, posts, forfeits, pool, nudged, used, subs] = await Promise.all([
    sql`select id,name,joined,remind from players`, sql`select player,kind,day,path,speed,text,at from posts`, sql`select * from forfeits`, sql`select id,text from pool order by at desc`,
    sql`select 1 from sent where player=${me.id} and day=${local(me.tz).day} and slot='nudge'`, sql`select coalesce(sum(bytes),0) n from posts where path is not null`, sql`select 1 from subs where player=${me.id}`]);
  return { me: me.id, players, posts, forfeits, pool, base: FF, nudged: nudged.length > 0, used: Number(used[0].n), keep: KEEP, push: (await keys()).pub, subs: subs.length };
}
async function missed(pid, day) {
  const [p] = await sql`select * from players where id=${pid}`;
  if (!p || !Number.isInteger(day) || day < p.joined || day > TOTAL || day >= local(p.tz).day) throw new Bad("That day wasn’t missed.");
  if ((await sql`select 1 from posts where player=${pid} and day=${day}`).length) throw new Bad("Nothing owed for that day.");
  return p;
}

const act = {
  state: (me) => state(me),
  async prefs(me, b) { const r = /^([01]\d|2[0-3]):[0-5]\d$/.test(b.remind) ? b.remind : me.remind; await sql`update players set remind=${r},tz=${b.tz ? okTz(b.tz) : me.tz} where id=${me.id}`; },
  async sub(me, b) {
    const s = b.sub || {}, u = new URL(s.endpoint);
    if (u.protocol !== "https:" || !PUSH_HOST.test(u.hostname) || un64(s.keys.p256dh).length !== 65 || un64(s.keys.auth).length !== 16) throw new Bad("This browser’s notifications aren’t supported.");
    await sql`insert into subs values(${s.endpoint},${me.id},${s.keys.p256dh},${s.keys.auth}) on conflict(endpoint) do update set player=excluded.player,p256dh=excluded.p256dh,auth=excluded.auth`;
    if (b.hello) await push(me.id, "You’re on", "This is how we’ll hassle you.");
  },
  async upload(me, b) {
    const t = local(me.tz).day, kind = b.kind === "forfeit" ? "forfeit" : "day", day = kind === "day" ? t : b.day;
    if (kind === "day" && (t < 1 || t > TOTAL)) throw new Bad("The challenge isn’t on today.");
    if (kind === "day" && b.day !== t) throw new Bad("It’s gone midnight. That day’s closed.");
    if (kind === "forfeit") { await missed(me.id, day); if (!(await sql`select 1 from forfeits where player=${me.id} and day=${day}`).length) throw new Bad("Spin for it first."); }
    const path = `${me.id}/${kind}-${day}-${crypto.randomUUID().slice(0, 8)}.${b.type === "video/webm" ? "webm" : "mp4"}`;
    const r = await storage("/object/upload/sign/videos/" + path, "POST", {});
    await sql`insert into uploads(path,player,kind,day) values(${path},${me.id},${kind},${day})`;
    return { path, url: BASE + r.url };
  },
  async commit(me, b) {
    const [u] = await sql`select * from uploads where path=${b.path || ""} and player=${me.id} and at > now()-interval '2 hours'`;
    if (!u) throw new Bad("That upload ran out of time. Try again.");
    const f = (await storage("/object/list/videos", "POST", { prefix: me.id, search: u.path.split("/")[1], limit: 1 }))[0];
    if (!f) throw new Bad("The video didn’t arrive. Try again.");
    const [o] = await sql`select text from forfeits where player=${me.id} and day=${u.day}`, [old] = await sql`select path from posts where player=${me.id} and kind=${u.kind} and day=${u.day}`;
    const size = Number(f.metadata?.size) || 0, speed = Math.min(8, Math.max(1, Math.round(b.speed) || 1)), t = u.kind === "forfeit" ? o?.text || null : null;
    await sql`insert into posts(player,kind,day,path,bytes,speed,text) values(${me.id},${u.kind},${u.day},${u.path},${size},${speed},${t}) on conflict(player,kind,day) do update set path=excluded.path,bytes=excluded.bytes,speed=excluded.speed,at=now()`;
    await sql`delete from uploads where path=${u.path}`;
    if (old?.path) await wipe([old.path]).catch((e) => console.error(e.message));
    const [mate] = await sql`select * from players where id<>${me.id}`;
    if (mate) {
      const mt = local(mate.tz).day, d = (await sql`select 1 from posts where player=${mate.id} and kind='day' and day=${mt}`).length;
      if (u.kind === "day") await push(mate.id, `${me.name} did ${ups(u.day)}`, d ? "Go and check their form." : "Your turn.", d ? "reel" : "today");
      else await push(mate.id, `${me.name} did the forfeit`, t || "Go and watch it.", "reel");
    }
  },
  async undo(me) {
    const day = local(me.tz).day, [x] = await sql`delete from posts where player=${me.id} and kind='day' and day=${day} returning path`;
    if (x?.path) await wipe([x.path]);
  },
  async urls(me, b) {
    const want = (Array.isArray(b.paths) ? b.paths : []).filter((x) => typeof x === "string").slice(0, 60);
    const ok = want.length ? (await sql`select path from posts where path in ${sql(want)}`).map((x) => x.path) : [];
    if (!ok.length) return {};
    return Object.fromEntries((await storage("/object/sign/videos", "POST", { expiresIn: 21600, paths: ok })).filter((x) => x.signedURL).map((x) => [x.path, BASE + x.signedURL]));
  },
  async nudge(me) {
    const [m] = await sql`select * from players where id<>${me.id}`; if (!m) throw new Bad("Your mate isn’t in yet.");
    if (!await once(me.id, local(me.tz).day, "nudge")) throw new Bad("You’ve already nudged them today.");
    const d = local(m.tz).day; return { reached: await push(m.id, `${me.name} says hurry up`, `You still owe ${ups(Math.max(1, d))} today.`) };
  },
  async spin(me, b) {
    await missed(b.player, b.day); const list = [...FF, ...(await sql`select text from pool`).map((x) => x.text)], used = new Set((await sql`select text from forfeits`).map((x) => x.text));
    const fresh = list.filter((x) => !used.has(x)), from = fresh.length ? fresh : list, t = from[Math.floor(Math.random() * from.length)];
    await sql`insert into forfeits values(${b.player},${b.day},${t}) on conflict do nothing`;
    return { text: (await sql`select text from forfeits where player=${b.player} and day=${b.day}`)[0].text };
  },
  async swap(me, b) {
    if (b.player === me.id) throw new Bad("You can’t swap your own. Nice try.");
    const p = await missed(b.player, b.day), t = text(b.text);
    await sql`insert into forfeits values(${p.id},${b.day},${t}) on conflict(player,day) do update set text=excluded.text`;
    await push(p.id, `${me.name} changed your forfeit`, t, "forfeits");
  },
  async add(me, b) { const t = text(b.text); if ((await sql`select count(*)::int n from pool`)[0].n >= 200) throw new Bad("The spin’s full. Remove one first."); await sql`insert into pool(text) values(${t})`; },
  async remove(me, b) { await sql`delete from pool where id::text=${String(b.id)}`; },
};

async function join(b) {
  const [c] = await sql`select v from config where k='code'`;
  if (!c || String(b.code || "").trim().toUpperCase() !== c.v) throw new Bad("That code’s not right.");
  const name = text(b.name).slice(0, 16), tz = okTz(b.tz);
  const token = b64(crypto.getRandomValues(new Uint8Array(32))), hash = await sha(token);
  await sql.begin(async (q) => {
    await q`select pg_advisory_xact_lock(365)`;
    let [p] = await q`select * from players where lower(name)=lower(${name})`;
    if (!p) {
      if ((await q`select count(*)::int n from players`)[0].n >= 2) throw new Bad("There’s already two of you. To get back in, use the same name as before.");
      [p] = await q`insert into players(name,tz,joined) values(${name},${tz},${Math.max(1, local(tz).day)}) returning *`;
    }
    await q`insert into tokens(hash,player) values(${hash},${p.id})`;
  });
  return { token };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  try {
    if (req.method !== "POST") throw new Bad("Nothing here.", 404);
    const b = await req.json().catch(() => { throw new Bad("Bad request."); });
    if (b.a === "tick") { const [c] = await sql`select v from config where k='cron'`; if (!c || req.headers.get("x-cron") !== c.v) throw new Bad("No.", 401); await tick(); return json({ ok: 1 }); }
    if (b.a === "join") return json(await join(b));
    const t = (req.headers.get("authorization") || "").replace(/^Bearer /, "");
    const [me] = t ? await sql`select p.* from tokens t join players p on p.id=t.player where t.hash=${await sha(t)}` : [];
    if (!me) throw new Bad("Sign in again.", 401);
    if (!Object.hasOwn(act, b.a)) throw new Bad("Nothing here.", 404);
    return json((await act[b.a](me, b)) || { ok: 1 });
  } catch (e) {
    if (e instanceof Bad) return json({ error: e.message }, e.status);
    console.error(e); return json({ error: "Something broke on the server. Try again." }, 500);
  }
});
