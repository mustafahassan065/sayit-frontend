/* SAYIT AI: "How should I say this?"   pages/index.js (the home page of sayitai.tech)   (styles/HowToSay.module.css)
   Audio only. Free: the first sentence needs no account; the second needs the normal site sign-up. Then Weekly / Monthly plans (Stripe Payment Links).
   Subscribers can buy extra minutes (3 one-time packs). The account (plan, allowance, billing, log out) lives in My Account. */
import Head from 'next/head';
import Script from 'next/script';
import { useCallback, useEffect, useRef, useState } from 'react';
import SupportChat from '../components/SupportChat';
import s from '../styles/HowToSay.module.css';

const API = process.env.NEXT_PUBLIC_API_URL || '';
const YM_ID = Number(process.env.NEXT_PUBLIC_YM_ID) || 116044545;   // Yandex Metrika counter of sayitai.tech (SAIT); NEXT_PUBLIC_YM_ID overrides it

const YM_CODE = `(function(m,e,t,r,i,k,a){
  m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};
  m[i].l=1*new Date();
  for (var j = 0; j < document.scripts.length; j++) {if (document.scripts[j].src === r) { return; }}
  k=e.createElement(t),a=e.getElementsByTagName(t)[0],k.async=1,k.src=r,a.parentNode.insertBefore(k,a)
})(window, document,'script','https://mc.yandex.ru/metrika/tag.js?id=${YM_ID}', 'ym');
ym(${YM_ID}, 'init', {ssr:true, webvisor:true, clickmap:true, ecommerce:"dataLayer", referrer: document.referrer, url: location.href, accurateTrackBounce:true, trackLinks:true});`;

// ── Stripe Payment Links (Stripe → Payment links). Each link's success URL must be  https://sayitai.tech/?session_id={CHECKOUT_SESSION_ID} ──
const LINKS = {
  weekly: 'https://buy.stripe.com/test_6oU00igxF7nH0fk8MUgIo09',    // $4.99 / week (recurring)
  monthly: 'https://buy.stripe.com/test_7sY6oGdltdM59PU3sAgIo0a',  // $9.99 / month (recurring)
};
const PLANS = {
  weekly: { name: 'Weekly', price: '$4.99', per: 'week', note: 'Renews weekly' },
  monthly: { name: 'Monthly', price: '$9.99', per: 'month', note: 'Renews monthly', badge: 'BEST VALUE' },
};
// ── Extra voice time: three one-time Stripe Payment Links. Paste each link here. Success URL of each:  https://sayitai.tech/?topup=1&session_id={CHECKOUT_SESSION_ID} ──
const PACK_LINKS = {
  5: 'https://buy.stripe.com/test_cNi4gy95dbDXe6ad3agIo0b',      // $1.99
  15: 'https://buy.stripe.com/test_7sY3cubdl8rL1jofbigIo0c',    // $4.99
  30: 'https://buy.stripe.com/test_14A6oG6X523n6DIfbigIo0d',    // $7.99
};
const DEFAULT_PACKS = [{ minutes: 5, price: '$1.99' }, { minutes: 15, price: '$4.99' }, { minutes: 30, price: '$7.99' }];   // the server's own list (VM_PACKS) replaces this
const PAGE_PATH = '/';
const SUPPORT_EMAIL = 'support@sayitai.tech';
const WHATSAPP_HREF = 'https://wa.me/17786366633';
const ACADEMY_URL = 'https://voicecontrol.tech/academy';
const FREE_CHARS = 150;            // the free trial: at most 150 characters per sentence (the server's number, me.freeChars, replaces this)
const PAID_CHARS = 2000;           // a paid generation: at most 2,000 characters (me.maxChars replaces this)
const CPM = 1000;                  // about 1,000 characters of speech = 1 minute
const FREE_TOTAL = 2;
const SEALS = '/say-it-ai-seals.png';   // the logo in the public folder
const USAGE = '1 minute of voice per day · Unlimited replays';
const USAGE_WEEKLY = '5 minutes of voice per week · Unlimited replays';
const SILENT = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
const VOICE_OPTS = [['male', 'Male'], ['female', 'Female']];
const CTX_OPTS = [['business', 'Business meeting'], ['presentation', 'Presentation'], ['interview', 'Job interview'], ['romantic', 'Romantic date'],
  ['negotiation', 'Negotiation'], ['friendly', 'Friendly conversation'], ['ielts', 'IELTS speaking'], ['public', 'Public speaking']];
const ctxLabel = k => (CTX_OPTS.find(([x]) => x === k) || [k, k])[1];
const STEPS = ['Analyzing your sentence…', 'Understanding your communicative intention…', 'Identifying emotional context…', 'Applying Sevil Velsha’s Voice Control methodology…',
  'Selecting logical stress and strategic pauses…', 'Designing your intonation pattern…', 'Generating your vocal delivery…'];
const DEFAULT_VOICE = 'female';     // the warm, soft, mature coach voice; nobody has to choose before hearing a sentence
const cap = x => (x ? x.charAt(0).toUpperCase() + x.slice(1) : '');
const BARS = [3, 3, 4, 6, 9, 13, 18, 24, 31, 38, 30, 22, 16, 12, 9, 14, 19, 12, 8, 6, 9, 16, 26, 36, 44, 52, 44, 34, 24, 16, 12, 18, 28, 40, 48, 40, 28, 18, 12, 9, 13, 17, 12, 8, 6, 10, 20, 32, 44, 52, 44, 32, 20, 12, 9, 7, 5, 4, 3, 3];

const MSG = {
  empty: 'Type a sentence first.',
  not_allowed: 'Please try a different, friendlier sentence.',
  rate_limited: 'Please wait a moment and try again.',
  ip_limit: 'Too many free trials were used from this network today. Please subscribe, or try again tomorrow.',
  busy: 'The free demo is very busy right now. Please try again later.',
  daily_limit: 'You need more voice generation time to complete this request.',
  too_long: 'Your text is too long. Please shorten it to 2,000 characters or generate it in sections.',
  too_long_free: 'Your text is too long. Please shorten it to 150 characters, or subscribe to generate up to 2,000 characters.',
  paid_only: 'Different voices and speaking contexts are part of the SAYIT subscription.',
  unavailable: 'The voice is not available right now. Nothing was used. Please try again in a moment.',
  stripe_unavailable: 'We could not reach the payment system. Please try again in a moment.',
  no_subscription: 'We could not find an active subscription for your account.',
  not_paid: 'This payment is not complete yet.',
  not_yours: 'This payment belongs to a different account.',
};

const tok = () => { try { return localStorage.getItem('token'); } catch { return null; } };
let memAnon = '';
const anonId = () => {                       // anonymous browser id: lets the first free sentence work without an account
  try {
    let a = localStorage.getItem('vm_anon');
    if (!a) { a = (window.crypto?.randomUUID ? window.crypto.randomUUID() : `${Date.now()}${Math.random().toString(36).slice(2)}`).replace(/[^A-Za-z0-9_-]/g, ''); localStorage.setItem('vm_anon', a); }
    return a;
  } catch { memAnon = memAnon || `${Date.now()}${Math.random().toString(36).slice(2)}`; return memAnon; }
};
async function api(path, { method = 'POST', body, auth = false } = {}) {
  const t = auth ? tok() : null;
  const r = await fetch(`${API}/voice-model/${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(t ? { Authorization: `Bearer ${t}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(typeof d.detail === 'string' ? d.detail : 'error'); e.code = e.message; e.status = r.status; e.retryAfter = Number(r.headers.get('Retry-After')) || 0; throw e; }
  return d;
}
const toUrl = b64 => {
  const bin = atob(b64); const u8 = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  return URL.createObjectURL(new Blob([u8], { type: 'audio/mpeg' }));
};
const clock = n => `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`;
const h32 = str => { let h = 5381; for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0; return (h >>> 0).toString(36); };   // short fingerprint: the page remembers WHICH sentences were heard, never the text
const norm = t => t.trim().replace(/\s+/g, ' ');
const sleep = ms => new Promise(r => setTimeout(r, ms));
function fmtSecs(n) {                      // exact time: "42 seconds" under a minute, then "1 min 20 sec"
  n = Math.max(0, Math.round(n));
  if (n < 60) return `${n} second${n === 1 ? '' : 's'}`;
  const m = Math.floor(n / 60); const r = n % 60;
  return r ? `${m} min ${r} sec` : `${m} minute${m === 1 ? '' : 's'}`;
}
const remLine = n => (n <= 0 ? 'No voice time remaining' : `${fmtSecs(n)} of voice generation remaining`);
const dayLabel = ms => {
  const d = new Date(ms); const n = new Date(); const sod = x => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((sod(n) - sod(d)) / 864e5);
  return diff === 0 ? 'Today' : diff === 1 ? 'Yesterday' : dateFmt(ms);
};
const clip = (t, n = 90) => { const x = String(t || '').replace(/\s+/g, ' ').trim(); return x.length > n ? `${x.slice(0, n - 1).trimEnd()}…` : x; };
function changedWords(a, b) {            // the words a spelling correction changed, for the small note
  const x = String(a).split(/\s+/); const y = String(b).split(/\s+/); const out = [];
  x.forEach((w, i) => { if (y[i] && w !== y[i] && out.length < 3) out.push([w.replace(/^\W+|\W+$/g, ''), y[i].replace(/^\W+|\W+$/g, '')]); });
  return out;
}
const IPlay = () => <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M6 3.5v17l14-8.5z" fill="currentColor" /></svg>;
const IPause = () => <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M6 4h4v16H6zM14 4h4v16h-4z" fill="currentColor" /></svg>;
const IReplay = () => <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M12 5V1L7 6l5 5V7c3.31 0 6 2.69 6 6s-2.69 6-6 6-6-2.69-6-6H4c0 4.42 3.58 8 8 8s8-3.58 8-8-3.58-8-8-8z" fill="currentColor" /></svg>;
const IMic = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="9" y="2.5" width="6" height="12" rx="3" fill="currentColor" /><path d="M5.5 11.5a6.5 6.5 0 0013 0M12 18v3.5M8.5 21.5h7" /></svg>;
const IChat = () => <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 4h10a4 4 0 014 4v5a4 4 0 01-4 4h-6.5L6 20.5V17a4 4 0 01-3-3.9V8a4 4 0 014-4z" /><circle cx="8.5" cy="10.5" r=".9" fill="currentColor" stroke="none" /><circle cx="12" cy="10.5" r=".9" fill="currentColor" stroke="none" /><circle cx="15.5" cy="10.5" r=".9" fill="currentColor" stroke="none" /></svg>;
const IWhats = () => <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" /></svg>;
const dateFmt = ms => new Date(ms).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
function Countdown({ to }) {            // live countdown to the next replenishment
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const sec = Math.max(0, Math.floor(((to || now) - now) / 1000));
  const d = Math.floor(sec / 86400), h = Math.floor((sec % 86400) / 3600), m = Math.floor((sec % 3600) / 60), x = sec % 60;
  const p = n => String(n).padStart(2, '0');
  return <b>{d > 0 ? `${d}d ${p(h)}h ${p(m)}m` : `${p(h)}:${p(m)}:${p(x)}`}</b>;
}
const timeFmt = ms => new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

function Logo() {
  return (
    <span className={s.logo}>
      <img className={s.seals} src={SEALS} alt="" width="130" height="82" />
      <span className={s.logoDiv} aria-hidden="true" />
      <span className={s.logoText}><b>SAYIT AI</b><em>Every voice matters.</em></span>
    </span>
  );
}

export default function HowToSay() {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [err, setErr] = useState('');
  const [chatOpen, setChatOpen] = useState(false);
  useEffect(() => {
    try { setMicOk(!!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder)); } catch {}
    return () => { clearTimeout(recTimer.current); try { recStream.current?.getTracks().forEach(x => x.stop()); } catch {} };
  }, []);
  useEffect(() => { try { if (sessionStorage.getItem('sayit_banner') === '1') setBanner(true); } catch {} }, []);
  const [me, setMe] = useState(null);          // account + subscription (null = guest)
  const [planSel, setPlan] = useState('weekly');
  const [, bump] = useState(0);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [working, setWorking] = useState(false);
  const [note, setNote] = useState('');
  const [vc, setVc] = useState(DEFAULT_VOICE);   // default voice; "Try another voice" (after the first result) lets the visitor switch, and the choice is remembered
  const [showVoices, setShowVoices] = useState(false);
  const [step, setStep] = useState(0);             // thinking messages while the sentence is analysed
  const [found, setFound] = useState(null);        // findings of the real analysis: { items, shown }
  const stepTimer = useRef(null);
  const foundTimer = useRef(null);
  const [acct, setAcct] = useState(false);     // My Account panel
  const [suggest, setSuggest] = useState(null);  // an unfinished sentence: { text, original }  (nothing is generated or charged until the user chooses)
  const [corr, setCorr] = useState(null);        // an automatic spelling correction: { from, to }  (with Undo)
  const [short, setShort] = useState(false);     // not enough voice time for this text
  const [recsOpen, setRecsOpen] = useState(false);   // My Recordings panel
  const [recs, setRecs] = useState(null);            // { items, save }
  const [recQ, setRecQ] = useState(''); const [recCtx, setRecCtx] = useState(''); const [recFav, setRecFav] = useState(false); const [recFrom, setRecFrom] = useState('');
  const [recMenu, setRecMenu] = useState(0); const [recRen, setRecRen] = useState(null); const [recPlay, setRecPlay] = useState(0); const [recBusy, setRecBusy] = useState(0);
  const [recClear, setRecClear] = useState(false); const [recMsg, setRecMsg] = useState('');
  const keepText = useRef(''); const recAudio = useRef(null); const recUrls = useRef(new Map());
  const [missionOpen, setMissionOpen] = useState(false);   // Our Mission box, opened by the link under the button
  const [gate, setGate] = useState(false);     // guest used the first free sentence: sign up for the next one
  const [paused, setPaused] = useState(false);   // the customer pressed Pause (Resume continues from the same place)
  const [banner, setBanner] = useState(false);     // Academy banner: shown after the first successful playback, kept for the session
  const [rec, setRec] = useState('idle');         // voice dictation: idle | rec | work
  const [recSec, setRecSec] = useState(0);         // running recording timer (seconds)
  const [micOk, setMicOk] = useState(false);
  const [verifying, setVerifying] = useState(false);   // back from Stripe: confirming the payment (no sign-up or payment offer is shown meanwhile)
  const [booting, setBooting] = useState(false);       // a saved sign-in is being checked (a signed-in customer never sees the guest screen)
  const heardRef = useRef(new Set());                   // fingerprints of the sentences already heard on this browser (so Play Again is shown for them)
  const curCk = useRef(''); const lastCk = useRef('');
  useEffect(() => {                                      // running timer while recording
    if (rec !== 'rec') return undefined;
    setRecSec(0);
    const id = setInterval(() => setRecSec(n => n + 1), 1000);
    return () => clearInterval(id);
  }, [rec]);
  const mr = useRef(null); const recChunks = useRef([]); const recTimer = useRef(null); const recDrop = useRef(false); const recStream = useRef(null);
  const [ended, setEnded] = useState(false);       // the audio finished (button: Play Again)
  const [packOpen, setPackOpen] = useState(false); // "Keep practising" pop-up with the extra-time packs
  const [packWhy, setPackWhy] = useState('more');  // 'out' (allowance used up) | 'more' (the customer chose Get more)
  const [packSel, setPackSel] = useState(1);
  const [forced, setForced] = useState('auto');   // context chosen by the user as a correction ('auto' = the AI decides)
  const [heard, setHeard] = useState(null);       // what the AI inferred for the sentence being played: { key, label, tone }
  const [pick, setPick] = useState(false);        // context list open
  const [demoUsed, setDemoUsed] = useState(false);  // this browser already heard its first free sentence
  const cache = useRef(new Map());   // sentence+voice+context -> blob url: replays never touch the server
  const audio = useRef(null);
  const taRef = useRef(null);
  const pricingRef = useRef(null);
  const missionRef = useRef(null);
  const restored = useRef(false);
  const lock = useRef(false);        // one request at a time: a double click can never start two generations
  useEffect(() => {                  // the box grows with the text, so a whole speech can be pasted and read
    const el = taRef.current; if (!el) return;
    const max = window.innerWidth < 600 ? 230 : 320;            // the box stops growing here and scrolls inside, so a whole speech never pushes the page down
    el.style.height = 'auto'; el.style.height = `${Math.min(el.scrollHeight + 2, max)}px`;
  });
  const t0 = useRef(0);              // moment the button was pressed (to measure the time to the first spoken word)
  const srv = useRef(null);          // the server's own timing for that request
  const stm = useRef(null);          // the stream being played: { ckey, url, mode, body, started, fell }
  const fbTimer = useRef(null);
  const prepKey = useRef('');
  const lastCtx = useRef('auto');    // context used by the last request (for a free correction)
  const exhaustedRef = useRef(false);

  const subscribed = !!me?.subscribed;
  const freeLeft = me ? (me.freeLeft ?? FREE_TOTAL) : FREE_TOTAL;
  const avail = me ? Math.max(0, (me.dailyLimit || 0) - (me.usedToday || 0)) + (me.topupLeft || 0) : 0;
  const availSecs = me ? (me.remainingSeconds ?? Math.round(avail * 60 / (me.charsPerMinute || CPM))) : 0;   // exact seconds, from the server

  const loadMe = useCallback(async () => {
    if (!tok()) { setMe(null); return null; }
    try { const m = await api(`me?anon=${encodeURIComponent(anonId())}`, { method: 'GET', auth: true }); setMe(m); return m; }
    catch { setMe(null); return null; }
  }, []);

  // clicking anywhere outside the open panel (My Account / My Recordings) closes it; so does Escape
  useEffect(() => {
    if (!acct && !recsOpen) return undefined;
    const away = e => { const t = e.target; if (t && t.closest && t.closest('[data-keep]')) return; setAcct(false); setRecsOpen(false); setRecMenu(0); stopRecAudio(); };
    const esc = e => { if (e.key === 'Escape') { setAcct(false); setRecsOpen(false); setRecMenu(0); stopRecAudio(); } };
    document.addEventListener('pointerdown', away); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', esc); };
  }, [acct, recsOpen]);

  const authH = () => { const t = tok(); return t ? { Authorization: `Bearer ${t}` } : {}; };
  async function loadRecs() {
    const p = new URLSearchParams();
    if (recQ.trim()) p.set('q', recQ.trim());
    if (recCtx) p.set('ctx', recCtx);
    if (recFav) p.set('fav', '1');
    if (recFrom) { p.set('frm', recFrom); p.set('to', recFrom); }
    try { setRecs(await api(`recordings${p.toString() ? `?${p}` : ''}`, { method: 'GET', auth: true })); } catch (e) { if (e.status === 401) { setMe(null); setRecsOpen(false); } }
  }
  useEffect(() => {
    if (!recsOpen || !me) return undefined;
    const id = setTimeout(loadRecs, recs ? 250 : 0);
    return () => clearTimeout(id);
  }, [recsOpen, recQ, recCtx, recFav, recFrom, !!me]); // eslint-disable-line react-hooks/exhaustive-deps
  function stopRecAudio() { try { recAudio.current?.pause(); } catch {} setRecPlay(0); }
  async function recBlob(id) {
    if (recUrls.current.has(id)) return recUrls.current.get(id);
    const r = await fetch(`${API}/voice-model/recordings/${id}/audio`, { headers: authH() });
    if (!r.ok) throw new Error('audio');
    const u = URL.createObjectURL(await r.blob()); recUrls.current.set(id, u); return u;
  }
  async function playRec(id) {                       // replaying a saved recording never uses voice time
    const a = recAudio.current; if (!a) return;
    if (recPlay === id) { stopRecAudio(); return; }
    stopAudio(); setRecMsg(''); setRecBusy(id);
    try { const u = await recBlob(id); a.src = u; await a.play(); setRecPlay(id); } catch { setRecPlay(0); setRecMsg('We could not play that recording.'); }
    setRecBusy(0);
  }
  async function dlRec(it) {
    try { const u = await recBlob(it.id); const a = document.createElement('a'); a.href = u; a.download = `SAYIT-recording-${it.id}.mp3`; document.body.appendChild(a); a.click(); a.remove(); }
    catch { setRecMsg('We could not download that recording.'); }
  }
  async function favRec(it) {
    setRecs(r => (r ? { ...r, items: r.items.map(x => (x.id === it.id ? { ...x, favorite: !it.favorite } : x)) } : r));
    try { await api(`recordings/${it.id}`, { method: 'PATCH', auth: true, body: { favorite: !it.favorite } }); } catch { loadRecs(); }
  }
  async function renameRec() {
    const r = recRen; setRecRen(null); if (!r) return;
    try { await api(`recordings/${r.id}`, { method: 'PATCH', auth: true, body: { title: r.title } }); } catch { setRecMsg('We could not rename that recording.'); }
    loadRecs();
  }
  async function delRec(it) {
    setRecMenu(0); if (recPlay === it.id) stopRecAudio();
    try { await api(`recordings/${it.id}`, { method: 'DELETE', auth: true }); const u = recUrls.current.get(it.id); if (u) { URL.revokeObjectURL(u); recUrls.current.delete(it.id); } } catch { setRecMsg('We could not delete that recording.'); }
    loadRecs();
  }
  async function practice(it) {                      // reopen the text in SAYIT to practise it again
    setRecMenu(0);
    try {
      const d = await api(`recordings/${it.id}`, { method: 'GET', auth: true });
      stopAudio(); stopRecAudio(); setText(d.text || it.text); setErr(''); setNote(''); setSuggest(null); setCorr(null); setShort(false); setForced('auto'); setHeard(null); setFound(null); setShowVoices(false); setGate(false);
      setRecsOpen(false); window.scrollTo({ top: 0, behavior: 'smooth' }); setTimeout(() => taRef.current?.focus(), 350);
    } catch { setRecMsg('We could not open that recording.'); }
  }
  async function toggleSave() {
    const next = !(recs ? recs.save : true);
    setRecs(r => (r ? { ...r, save: next } : r));
    try { await api('recordings/settings', { auth: true, body: { save: next } }); setMe(m => (m ? { ...m, saveHistory: next } : m)); } catch { loadRecs(); }
  }
  async function clearRecs(keepFavorites) {
    setRecClear(false); stopRecAudio();
    try { await api('recordings/clear', { auth: true, body: { keepFavorites } }); recUrls.current.forEach(u => URL.revokeObjectURL(u)); recUrls.current.clear(); } catch { setRecMsg('We could not clear your history.'); }
    loadRecs();
  }

  useEffect(() => {
    let pend = null;
    try {                                      // the visitor left this page (sign in / payment) and came back: bring their sentence and voice back
      pend = JSON.parse(sessionStorage.getItem('vm_pending') || localStorage.getItem('vm_resume') || 'null');
      sessionStorage.removeItem('vm_pending'); localStorage.removeItem('vm_resume');
      if (pend) {
        restored.current = true;
        if (pend.text) setText(String(pend.text).slice(0, 20000));
        if (pend.vc === 'female' || pend.vc === 'male') setVc(pend.vc);
      }
    } catch {}
    try { setDemoUsed(localStorage.getItem('vm_demo') === '1'); const sv = localStorage.getItem('vm_voice'); if (sv === 'female' || sv === 'male') setVc(sv); } catch {}
    try { heardRef.current = new Set(JSON.parse(localStorage.getItem('vm_heard') || '[]')); bump(n => n + 1); } catch {}
    const q = new URLSearchParams(window.location.search);
    if (q.get('plan') === 'weekly' || q.get('plan') === 'monthly') setPlan(q.get('plan'));
    const sid = q.get('session_id');
    const isTopup = q.get('topup') === '1';
    const wantAcct = q.get('account') === '1';
    if (sid) setVerifying(true); else if (tok()) setBooting(true);
    (async () => {
      let m = await loadMe();
      setBooting(false);
      if (wantAcct) { if (m) setAcct(true); else login(`${PAGE_PATH}?account=1`); }
      if (m && !restored.current && (m.voicePref === 'female' || m.voicePref === 'male')) { setVc(m.voicePref); try { localStorage.setItem('vm_voice', m.voicePref); } catch {} }   // remembered voice
      if (!sid) return;
      if (!tok()) {                              // returned in a browser that is not signed in: sign in, then the payment is confirmed automatically
        try { sessionStorage.setItem('vm_pending', JSON.stringify(pend || {})); } catch {}
        window.location.href = `/login?mode=login&next=${encodeURIComponent(`${PAGE_PATH}?${isTopup ? 'topup=1&' : ''}session_id=${sid}`)}`;
        return;
      }
      setWorking(true);
      let done = false; let last = null;
      for (let i = 0; i < 6 && !done; i++) {     // Stripe may need a few seconds: ask again instead of failing
        try { m = isTopup ? await api('topup/claim', { auth: true, body: { sessionId: sid } }) : await api('claim', { auth: true, body: { sessionId: sid } }); setMe(m); done = true; }
        catch (e) { last = e; if (e.status === 401 || e.status === 403) break; await sleep(2000); }
      }
      if (!done && !isTopup) { try { m = await api('sync', { auth: true }); setMe(m); done = true; } catch (e) { last = e; } }
      if (done) {
        if (isTopup) setNote('Thank you. Your extra minutes were added.');
        else if (m && m.duplicateCancelled) setNote('You already had an active subscription, so the extra payment was cancelled automatically. If you were charged twice, please contact support.');
        else setNote(`Welcome to SAYIT!\nYour subscription is active. Start speaking with confidence.${m && m.remainingSeconds != null ? `\n${remLine(m.remainingSeconds)}.` : ''}${pend && pend.text ? '\nYour sentence is ready.' : ''}`);
        setBanner(true); try { sessionStorage.setItem('sayit_banner', '1'); } catch {}
      } else setErr(last && MSG[last.code] ? MSG[last.code] : (isTopup ? 'We could not confirm your payment yet. Please refresh this page in a minute.' : 'We could not confirm your payment yet. Open My Account and use “I already subscribed” in a minute.'));
      setVerifying(false); setWorking(false);
      try { window.history.replaceState({}, '', PAGE_PATH); } catch {}
    })();
    return () => { clearTimeout(fbTimer.current); clearInterval(stepTimer.current); clearInterval(foundTimer.current); cache.current.forEach(u => URL.revokeObjectURL(u)); };
  }, [loadMe]);

  const key = norm(text);
  const ck = `${key}|${vc}|${forced}`;        // a different voice or context = different audio
  const hasAudio = !!key && cache.current.has(ck);
  const pending = booting || verifying;
  const spent = !!me && subscribed && (me.remainingChars ?? 1) <= 0;
  const expired = !!me && !subscribed && !!me.plan;                                 // had a plan that has ended: a renewal offer
  const exhausted = !!me && !subscribed && (freeLeft <= 0 || expired) && !pending;          // free sentences used: the subscription offer replaces the Academy banner
  const playAgain = !!key && (ended || hasAudio || heardRef.current.has(h32(ck)));   // this exact sentence was already generated: Play Again (free, unlimited)
  function markHeard(k) {
    if (!k) return;
    const id = h32(k); const set = heardRef.current;
    if (set.has(id)) return;
    set.add(id);
    const arr = [...set].slice(-30); heardRef.current = new Set(arr);
    try { localStorage.setItem('vm_heard', JSON.stringify(arr)); } catch {}
    bump(n => n + 1);
  }

  // While the visitor is still typing: quietly analyse the sentence once they pause, so "Say It" has less to wait for. Costs nothing for the user.
  useEffect(() => {
    if (!key || key.split(' ').length < 3 || key.length > FREE_CHARS || forced !== 'auto') return undefined;
    const sig = `${key}|${vc}`;
    if (prepKey.current === sig) return undefined;
    const id = setTimeout(() => { prepKey.current = sig; api('prepare', { body: { sentence: key, voice: vc, context: 'auto' } }).catch(() => {}); }, 1200);
    return () => clearTimeout(id);
  }, [key, vc, forced]);

  // Real speech started (not the silent unlock clip): stop the waiting state and record the time to the first spoken word.
  function onPlaying(e) {
    const src = String(e.currentTarget.currentSrc || e.currentTarget.src || '');
    if (src.startsWith('data:')) return;               // the silent unlock clip is not the voice: keep "Preparing your voice…" showing
    setPlaying(true); setPaused(false); setEnded(false); setBusy(false);
    if (!exhaustedRef.current) { setBanner(true); try { sessionStorage.setItem('sayit_banner', '1'); } catch {} }
    markHeard(curCk.current);
    if (stm.current) { stm.current.started = true; clearTimeout(fbTimer.current); }
    if (!t0.current) return;
    const ms = Math.round(performance.now() - t0.current);
    t0.current = 0;
    try { console.debug('[SAIT] time to first spoken word:', ms, 'ms', srv.current ? `(server analysis ${srv.current.analysisMs} ms)` : '(replay)'); } catch {}
    try { if (window.ym) window.ym(YM_ID, 'params', { first_word_ms: ms, analysis_ms: srv.current?.analysisMs, streamed: !!stm.current }); } catch {}
  }
  function onEnded(e) {
    const src = String((e && e.currentTarget && (e.currentTarget.currentSrc || e.currentTarget.src)) || '');
    if (src.startsWith('data:')) return;                 // the silent unlock clip ended: that is not a finished recording
    setPlaying(false); setPaused(false); setEnded(true);
    const st = stm.current;
    if (st && st.started && !st.saved) {                 // the server now holds the whole recording: keep a copy so Replay is instant and free
      st.saved = true;
      fetch(st.url).then(r => (r.ok ? r.blob() : Promise.reject())).then(b => { cache.current.set(st.ckey, URL.createObjectURL(b)); bump(n => n + 1); }).catch(() => {});
    }
  }
  function onError() { if (stm.current && !stm.current.started) fetchWhole(); }

  function play(url) {
    const a = audio.current; if (!a) return;
    lastCk.current = curCk.current;
    a.src = url; a.currentTime = 0;
    a.play().then(() => setErr('')).catch(() => setErr('Tap Replay to play.'));
  }
  function startStream(path, ckey, mode, body) {         // playback begins while the recording is still being made
    const a = audio.current; if (!a) return;
    const url = `${API}${path}`;
    lastCk.current = ckey;
    stm.current = { ckey, url, mode, body, started: false, fell: false, saved: false };
    a.src = url;
    a.play().catch(() => {});
    clearTimeout(fbTimer.current);
    fbTimer.current = setTimeout(() => { if (stm.current && !stm.current.started) fetchWhole(); }, 9000);
  }
  async function fetchWhole() {                          // safety net: if streaming does not start, fetch the whole recording the normal way
    const st = stm.current; if (!st || st.fell) return;
    st.fell = true; clearTimeout(fbTimer.current);
    try { audio.current?.pause(); } catch {}
    try {
      const d = await api(st.mode, { auth: st.mode !== 'demo', body: { ...st.body, stream: false } });
      const url = toUrl(d.audio);
      cache.current.set(st.ckey, url); bump(n => n + 1);
      stm.current = null;
      play(url); setBusy(false);
    } catch (e) { stm.current = null; setBusy(false); setErr(MSG[e.code] || 'Something went wrong. Please try again.'); }
  }
  // ── voice dictation: record → text (never uses ElevenLabs); the recording is discarded right after it is converted ──
  function releaseMic() { try { recStream.current?.getTracks().forEach(x => x.stop()); } catch {} recStream.current = null; }
  async function startRec() {
    if (busy || rec !== 'idle') return;
    setErr(''); setNote(''); stopAudio();
    try {
      const st = await navigator.mediaDevices.getUserMedia({ audio: true });
      recStream.current = st;
      const type = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'].find(x => window.MediaRecorder.isTypeSupported(x)) || '';
      const r = new window.MediaRecorder(st, type ? { mimeType: type } : undefined);
      recChunks.current = []; recDrop.current = false;
      r.ondataavailable = e => { if (e.data && e.data.size) recChunks.current.push(e.data); };
      r.onstop = () => finishRec(r.mimeType || type || 'audio/webm');
      r.start(); mr.current = r; setRec('rec');
      recTimer.current = setTimeout(() => stopRec(false), 120000);
    } catch (e) {
      releaseMic(); setRec('idle');
      setErr(e && (e.name === 'NotAllowedError' || e.name === 'SecurityError') ? 'Microphone access is blocked. Please allow it in your browser settings, then try again.' : 'We could not use your microphone.');
    }
  }
  function stopRec(drop) {                               // drop = true: Delete (nothing is sent anywhere)
    clearTimeout(recTimer.current); recDrop.current = !!drop;
    const r = mr.current;
    if (r && r.state !== 'inactive') { if (!drop) setRec('work'); r.stop(); } else setRec('idle');
    releaseMic();
  }
  async function finishRec(type) {
    const blob = new Blob(recChunks.current, { type }); recChunks.current = [];
    if (recDrop.current) { setRec('idle'); return; }
    if (blob.size < 1500) { setRec('idle'); setErr('We did not hear anything. Please try again.'); return; }
    try {
      const r = await fetch(`${API}/voice-model/transcribe`, { method: 'POST', headers: { 'Content-Type': type }, body: blob });
      if (!r.ok) throw new Error(r.status === 429 ? 'Please wait a moment and try again.' : 'We could not turn that into text. Please try again, or type it.');
      const d = await r.json(); const said = String(d.text || '').trim();
      if (!said) throw new Error('We did not hear anything. Please try again.');
      stopAudio(); setText(prev => (prev.trim() ? prev.replace(/\s+$/, '') + ' ' : '') + said); setSuggest(null); setCorr(null); setShort(false);
      setForced('auto'); setHeard(null); setPick(false); setFound(null); setShowVoices(false); setErr(''); setGate(false);
    } catch (e) { setErr(e.message || 'We could not turn that into text.'); }
    setRec('idle');
  }
  function stopAudio() {                                 // the text was edited: playback stops and the button is Say It again
    clearTimeout(fbTimer.current); stm.current = null;
    try { audio.current?.pause(); } catch {}
    setPlaying(false); setPaused(false); setEnded(false);
  }
  function mainClick() {                                 // Say It / Pause / Resume / Play Again
    const a = audio.current;
    if (busy || working) return;
    if (playing && a) { a.pause(); setPaused(true); return; }
    if (paused && a) { setPaused(false); a.play().catch(() => setErr('Tap Resume to continue.')); return; }
    sayIt();
  }
  async function waitFor(sec) { for (let n = sec; n > 0; n--) { setNote(`Please wait ${n} second${n === 1 ? '' : 's'}…`); await sleep(1000); } setNote(''); }
  function saveResume() { try { localStorage.setItem('vm_resume', JSON.stringify({ text, vc })); } catch {} }
  function login(next, mode = 'login') {            // Say It's own sign in / sign up page
    saveResume();
    try { sessionStorage.setItem('vm_pending', JSON.stringify({ text, vc })); } catch {}
    window.location.href = `/login?mode=${mode}&next=${encodeURIComponent(next)}`;
  }

  async function sayIt(opts = {}) {
    if (lock.current) return;
    lock.current = true;
    try { await sayItRun(opts); } finally { lock.current = false; }
  }
  async function sayItRun(opts = {}) {
    const kk = opts.text != null ? norm(opts.text) : key;      // a chosen suggestion is used at once (the text box updates a moment later)
    const ctxUse = opts.ctx || forced;            // a correction chosen by the user, or the AI's own choice
    const vUse = opts.voice || vc;                // a voice switch for the same sentence (the same plan, another voice)
    const fromCtx = opts.ctx ? lastCtx.current : '';
    setErr(''); setNote(''); setShort(false); setSuggest(null); setCorr(null); setAcct(false); setRecsOpen(false); stopRecAudio(); setGate(false); setPick(false); setPaused(false); setEnded(false); setPackOpen(false);
    t0.current = performance.now(); srv.current = null;
    if (!kk) { setErr(MSG.empty); return; }
    const lim = subscribed ? (me?.maxChars || PAID_CHARS) : (me?.freeChars || FREE_CHARS);       // nothing is ever cut: a text over the limit is refused here and again on the server
    if (kk.length > lim) { setErr(subscribed ? MSG.too_long.replace('2,000', lim.toLocaleString('en-US')) : MSG.too_long_free.replace('150', String(lim))); return; }
    const cKey = `${kk}|${vUse}|${ctxUse}`;
    curCk.current = cKey;
    const a = audio.current;
    if (cache.current.has(cKey)) { play(cache.current.get(cKey)); return; }   // Play Again: instant, free, never touches the server
    if (a && lastCk.current === cKey && ended && a.src && !a.src.startsWith('data:')) { a.currentTime = 0; a.play().catch(() => setErr('Tap Play Again to play.')); return; }   // finished a moment ago: same recording
    if (a) { a.src = SILENT; a.play().catch(() => {}); }          // unlocks audio on mobile Safari so the voice can start by itself
    const guest = !me;
    let sameDemo = false;
    try { sameDemo = localStorage.getItem('vm_demo_key') === `${kk}|${ctxUse}`; } catch {}
    const free2 = !!(opts.voice || fromCtx);                       // another voice or a corrected context for the sentence just heard is not a new sentence: the server decides
    if (guest && demoUsed && !free2 && !sameDemo) { setGate(true); return; }   // the first free sentence is used: sign up for the next one
    setBusy(true);
    setFound(null); setStep(0);                                    // "visible intelligence": real steps first, then the real findings
    clearInterval(stepTimer.current); clearInterval(foundTimer.current);
    stepTimer.current = setInterval(() => setStep(n => Math.min(n + 1, STEPS.length - 1)), 650);
    let streaming = false;
    try {
      const mode = guest ? 'demo' : subscribed ? 'generate' : 'free';
      const body = { sentence: kk, context: ctxUse, voice: vUse, ...(opts.noSuggest ? { noSuggest: true } : {}), ...(keepText.current && keepText.current === kk ? { keep: true } : {}), ...(fromCtx ? { fromCtx } : {}), ...(guest || mode === 'free' ? { anon: anonId() } : {}) };
      const d = await api(mode, { auth: !guest, body: { ...body, stream: true } });
      if (d.validate) {                                              // the text looks unfinished: nothing was generated or charged; the user chooses
        clearInterval(stepTimer.current); setFound(null); setBusy(false);
        setSuggest({ text: d.validate.suggestion, original: d.validate.original });
        return;
      }
      let ckUse = cKey;
      if (d.corrected && d.corrected.to) {                           // obvious typos were corrected: the box shows the corrected text, with a small Undo
        ckUse = `${norm(d.corrected.to)}|${vUse}|${ctxUse}`; curCk.current = ckUse;
        setText(d.corrected.to); setCorr({ from: d.corrected.from, to: d.corrected.to });
      }
      if (guest) { try { localStorage.setItem('vm_demo', '1'); if (!demoUsed) localStorage.setItem('vm_demo_key', `${kk}|${ctxUse}`); } catch {} setDemoUsed(true); }
      else if (subscribed) { setMe(m => (m ? { ...m, usedToday: d.usedToday, topupLeft: d.topupLeft ?? m.topupLeft, remainingChars: d.remainingChars ?? m.remainingChars, remainingSeconds: d.remainingSeconds ?? m.remainingSeconds } : m)); if (recsOpen) loadRecs(); }
      else setMe(m => (m ? { ...m, freeLeft: d.left } : m));
      srv.current = d.timing || null;
      lastCtx.current = ctxUse;
      setHeard({ kk: d.contextKey, label: d.context, tone: d.emotion });      // shown while the voice is being prepared
      // the thinking messages keep going until the voice starts; the list of findings is not shown any more
      if (d.stream) { streaming = true; startStream(d.stream, ckUse, mode, body); }
      else { const url = toUrl(d.audio); cache.current.set(ckUse, url); bump(n => n + 1); play(url); }
    } catch (e) {
      clearInterval(stepTimer.current); setFound(null);
      const wait = e.code === 'rate_limited' ? (e.retryAfter || 5) : e.code === 'unavailable' ? 4 : 0;       // a short wait: try again by ourselves, once
      if (wait && wait <= 45 && !opts.retried) { await waitFor(wait); return sayItRun({ ...opts, retried: true }); }
      if (e.code === 'login_required') { try { localStorage.setItem('vm_demo', '1'); } catch {} setDemoUsed(true); setGate(true); }
      else if (e.code === 'free_used') setMe(m => (m ? { ...m, freeLeft: 0 } : m));
      else if (e.code === 'daily_limit') { await loadMe(); setShort(true); }
      else if (e.code === 'rate_limited') setErr(e.retryAfter ? `Please wait about ${e.retryAfter > 90 ? `${Math.ceil(e.retryAfter / 60)} minutes` : `${e.retryAfter} seconds`} and try again.` : MSG.rate_limited);
      else if (e.code === 'no_subscription') { await loadMe(); setErr(MSG.no_subscription); }
      else if (e.status === 401) { setMe(null); setErr('Please sign in again, then press Say It.'); }
      else setErr(MSG[e.code] || 'Something went wrong. Please try again.');
    }
    if (!streaming) setBusy(false);       // while streaming, "Preparing your voice…" stays until the first word is heard
  }
  function pickVoice(k) {
    if (busy || k === vc) return;
    setVc(k);
    try { localStorage.setItem('vm_voice', k); } catch {}
    if (key) sayIt({ voice: k });                                    // the same sentence, no retyping; the plan is the same, only the voice changes
  }
  function correct(k) { setForced(k); sayIt({ ctx: k }); }
  function useSuggestion() { const t = suggest?.text; if (!t) return; setSuggest(null); setText(t); sayIt({ text: t, noSuggest: true }); }
  function keepOriginal() { setSuggest(null); sayIt({ noSuggest: true }); }
  function undoCorrection() {
    if (!corr) return;
    keepText.current = norm(corr.from);
    stopAudio(); setText(corr.from); setCorr(null); setErr(''); setForced('auto'); setHeard(null); setFound(null); setShowVoices(false);
  }

  async function subscribe(pk) {
    const plan = pk === 'weekly' || pk === 'monthly' ? pk : planSel;
    if (!me) { login(`${PAGE_PATH}?plan=${plan}`, 'signup'); return; }
    if (subscribed || working) return;
    saveResume(); setWorking(true); setErr(''); setNote('');
    try {
      let m = null;                                       // already paid (another device, a lost session)? Then restore access instead of asking for a second payment
      try { m = await api('sync', { auth: true }); } catch (e) { if (e.code !== 'no_subscription' && e.code !== 'stripe_unavailable') throw e; }
      if (m && m.subscribed) { setMe(m); setNote(`Welcome to SAYIT!\nYour subscription is active. Start speaking with confidence.${m.remainingSeconds != null ? `\n${remLine(m.remainingSeconds)}.` : ''}`); setWorking(false); return; }
      if (me.checkout) { const d = await api('checkout', { auth: true, body: { kind: 'plan', plan } }); if (d.url) { window.location.href = d.url; return; } }
      window.location.href = `${LINKS[plan]}?client_reference_id=${encodeURIComponent(me.userId)}&prefilled_email=${encodeURIComponent(me.email || '')}`;
    } catch (e) {
      if (e.code === 'already_subscribed') { await loadMe(); setNote("You're all set! Your subscription is active."); }
      else if (e.status === 401) { setMe(null); setErr('Please sign in again.'); }
      else setErr(MSG[e.code] || 'Something went wrong. Please try again.');
      setWorking(false);
    }
  }
  function openPacks(why = 'more') { setPackWhy(why); setPackOpen(true); setAcct(false); }
  async function buyPack(minutes) {                      // the text stays safe: it is saved before the customer leaves for payment
    const link = PACK_LINKS[minutes];
    if (!me || (!link && !me.checkout)) { setPackOpen(false); setErr('Extra minutes are not available yet. Please try again later.'); return; }
    saveResume();
    if (me.checkout) {
      try { const d = await api('checkout', { auth: true, body: { kind: 'pack', minutes } }); if (d.url) { window.location.href = d.url; return; } } catch {}
    }
    if (!link || link.startsWith('PASTE_')) { setPackOpen(false); setErr('Extra minutes are not available yet. Please try again later.'); return; }
    window.location.href = `${link}?client_reference_id=${encodeURIComponent(me.userId)}&prefilled_email=${encodeURIComponent(me.email || '')}`;
  }
  async function already() {
    if (!tok() || !me) { login(`${PAGE_PATH}?plan=${planSel}`); return; }
    setWorking(true); setErr('');
    try { const m = await api('sync', { auth: true }); setMe(m); setNote("You're all set! Your subscription is active."); setAcct(false); }
    catch (e) { setErr(MSG[e.code] || 'Something went wrong. Please try again.'); setAcct(false); }
    setWorking(false);
  }
  async function manage(kind) {
    setWorking(true); setErr('');
    try { const m = await api(kind, { auth: true }); setMe(m); setConfirmCancel(false); }
    catch (e) { setErr(MSG[e.code] || 'Something went wrong. Please try again.'); }
    setWorking(false);
  }
  function signOut() {
    try { localStorage.removeItem('token'); } catch {}
    setMe(null); setAcct(false); setConfirmCancel(false); setPackOpen(false); setRecsOpen(false); setRecs(null); stopRecAudio(); recUrls.current.forEach(u => URL.revokeObjectURL(u)); recUrls.current.clear();
  }
  function toPricing() { setAcct(false); if (!exhausted) setTimeout(() => pricingRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 30); }   // the customer pressed View plans: only then does the page move

  exhaustedRef.current = exhausted;
  const packs = (me?.packs && me.packs.length ? me.packs : DEFAULT_PACKS);
  const pack = packs[Math.min(packSel, packs.length - 1)];

  const offer = (
    <section id="pricing" className={`${s.paywall} ${exhausted ? s.offerIn : ''}`} ref={pricingRef} aria-label="Subscription offer">
      <div className={s.pwIn}>
        {expired ? <p className={s.pwKick}>Welcome back. Your subscription has ended.</p> : exhausted && <p className={s.pwKick}>You&rsquo;ve used your two free sentences. Continue speaking with confidence.</p>}
        <h2 className={s.h2}>Sound confident when it matters most.</h2>
        <p className={s.pwSub}>Prepare for your next interview, presentation, important meeting or date.</p>
        <ul className={s.offerList}>
          <li>✓ 5 minutes of voice generation every week</li>
          <li>✓ Approximately 60 short sentences</li>
          <li>✓ Different voices and speaking contexts</li>
          <li>✓ Save and replay your recordings</li>
        </ul>
        <button type="button" className={s.subscribe} onClick={() => subscribe('weekly')} disabled={working}>
          {expired ? 'Renew with SAYIT' : 'Continue with SAYIT'} — US$4.99/week
        </button>
        <p className={s.fine}>Renews weekly. Cancel anytime.</p>
        <button type="button" className={s.link} onClick={() => subscribe('monthly')} disabled={working}>Prefer monthly? US$9.99/month · 1 minute of voice per day</button>
        {exhausted && <p className={s.fine}>You can replay your free sentences as often as you like.</p>}
        {me && <button type="button" className={s.link} onClick={already} disabled={working}>I already subscribed. Check my payment</button>}
      </div>
    </section>
  );

  return (
    <div className={s.page}>
      <Head>
        <title>How should I say this? | SAYIT AI</title>
        <meta name="description" content="Hear how to say it before you say it." />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link href="https://fonts.googleapis.com/css2?family=Source+Serif+4:ital,opsz,wght@0,8..60,400;0,8..60,600;0,8..60,700;1,8..60,600;1,8..60,700&family=Great+Vibes&display=swap" rel="stylesheet" />
      </Head>
      {YM_ID ? <Script id="yandex-metrika" strategy="afterInteractive" dangerouslySetInnerHTML={{ __html: YM_CODE }} /> : null}
      {YM_ID ? <noscript><div><img src={`https://mc.yandex.ru/watch/${YM_ID}`} style={{ position: 'absolute', left: '-9999px' }} alt="" /></div></noscript> : null}
      <audio ref={recAudio} onEnded={() => setRecPlay(0)} onPause={() => setRecPlay(0)} />
      <audio ref={audio} onPlaying={onPlaying} onPause={() => setPlaying(false)} onEnded={onEnded} onError={onError} />

      <div className={s.topbar}>
        <nav className={s.nav} aria-label="More">
          <a href="#mission" className={s.navLink} aria-expanded={missionOpen} aria-controls="mission" onClick={e => { e.preventDefault(); setAcct(false); setRecsOpen(false); setMissionOpen(o => !o); }}>Meet Our Mission</a>
          {!me && !pending && <><span className={s.navSep} aria-hidden="true" /><button type="button" className={s.navLink} onClick={() => login(PAGE_PATH)}>Log In</button>
            <span className={s.navSep} aria-hidden="true" /><button type="button" className={s.navLink} onClick={() => login(PAGE_PATH, 'signup')}>Sign Up</button></>}
          {me && <><span className={s.navSep} aria-hidden="true" />
            <button type="button" data-keep className={s.navLink} aria-expanded={recsOpen} aria-controls="vm-recs" onClick={() => { setAcct(false); setMissionOpen(false); setRecMenu(0); stopRecAudio(); setRecsOpen(o => !o); }}>My Recordings</button>
            <span className={s.navSep} aria-hidden="true" />
            <button type="button" data-keep className={s.navLink} aria-expanded={acct} aria-controls="vm-account" onClick={() => { setRecsOpen(false); stopRecAudio(); setAcct(o => !o); }}>My Account</button></>}
        </nav>
      </div>
        {missionOpen && (
        <section id="mission" className={s.mission} ref={missionRef} aria-labelledby="mission-h">
          <div className={s.msIn}>
            <p className={s.msBrand}>SAYIT AI</p>
            <p className={s.msTag}>One sentence. One button.</p>
            <h2 id="mission-h" className={s.h2}>Our Mission</h2>
            <p>One evening, while running along the shores of the Pacific Ocean, I suddenly felt someone watching me.</p>
            <p>A mother seal and her baby were swimming among debris in murky water. They looked at me, then at each other. For twenty seconds, our eyes met.</p>
            <p>They couldn’t speak my language, yet I felt they were begging for help.</p>
            <p>I couldn’t forget their eyes. Protecting them became my obsession.</p>
            <p>That is why two seals became the symbol of SAYIT AI. My dream is to use the success of our technology to protect these beautiful creatures and their natural habitats.</p>
            <p className={s.msEnd}>Helping people find their voice.<br />Giving a voice to those who cannot speak.</p>
            <p className={s.msLast}>Because every voice matters.</p>
            <p className={s.sign}>Sevil Velsha</p>
            <p className={s.signRole}>Founder &amp; CEO, SAYIT AI</p>
            <img className={s.msSeals} src={SEALS} alt="Say It AI, two seals" width="130" height="82" />
          </div>
        </section>
        )}
    {me && acct && (
      <div id="vm-account" data-keep className={s.acct} role="region" aria-label="My Account">
        <p className={s.acctMail}>{me.email || 'Signed in'}</p>
        {subscribed ? (
          <>
            <p className={s.plain}>
              {PLANS[me.plan]?.name || 'Plan'} · {PLANS[me.plan]?.price}/{PLANS[me.plan]?.per}
              {me.renewsAt && (me.cancelAtPeriodEnd ? ` · access until ${dateFmt(me.renewsAt)}` : ` · renews on ${dateFmt(me.renewsAt)}`)}
            </p>
            <p className={s.plain}><b>{remLine(availSecs)}</b></p>
            <button type="button" className={s.acctMain} onClick={() => openPacks('more')}>Get more minutes</button>
            {me.cancelAtPeriodEnd ? (
              <>
                <p className={s.plain}>Your subscription is cancelled and will not renew. You can keep using it until the date above.</p>
                <button type="button" className={s.ghost} disabled={working} onClick={() => manage('resume')}>Keep my subscription</button>
              </>
            ) : confirmCancel ? (
              <div className={s.confirm}>
                <p>Cancel your subscription? You will keep access until {me.renewsAt ? dateFmt(me.renewsAt) : 'the end of this period'} and you will not be charged again.</p>
                <div>
                  <button type="button" className={s.danger} disabled={working} onClick={() => manage('cancel')}>Yes, cancel</button>
                  <button type="button" className={s.ghost} onClick={() => setConfirmCancel(false)}>Keep it</button>
                </div>
              </div>
            ) : (
              <button type="button" className={s.link} onClick={() => setConfirmCancel(true)}>Cancel subscription</button>
            )}
          </>
        ) : (
          <>
            <p className={s.plain}>No active plan · {freeLeft > 0 ? `${freeLeft} free sentence${freeLeft === 1 ? '' : 's'} left` : 'your free sentences are used'}</p>
            <button type="button" className={s.acctMain} onClick={toPricing}>View plans</button>
            <button type="button" className={s.link} onClick={already} disabled={working}>I already subscribed. Check my payment</button>
          </>
        )}
        <button type="button" className={s.link} onClick={signOut}>Log Out</button>
      </div>
    )}

    {me && recsOpen && (
      <div id="vm-recs" data-keep className={s.mrPanel} role="region" aria-label="My Recordings">
        <div className={s.mrHead}><b>My Recordings</b><button type="button" className={s.mrX} aria-label="Close" onClick={() => { setRecsOpen(false); stopRecAudio(); }}>×</button></div>
        <div className={s.mrTools}>
          <input className={s.mrIn} type="search" placeholder="Search your recordings" aria-label="Search recordings" value={recQ} onChange={e => setRecQ(e.target.value)} />
          <select className={s.mrIn} aria-label="Filter by context" value={recCtx} onChange={e => setRecCtx(e.target.value)}>
            <option value="">All contexts</option>
            {CTX_OPTS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
          <input className={s.mrIn} type="date" aria-label="Filter by date" value={recFrom} onChange={e => setRecFrom(e.target.value)} />
          <button type="button" className={`${s.mrChip} ${recFav ? s.mrChipOn : ''}`} aria-pressed={recFav} onClick={() => setRecFav(f => !f)}>{recFav ? '♥' : '♡'} Favourites</button>
        </div>
        {recMsg && <p className={s.err} role="alert">{recMsg}</p>}
        {!recs ? <p className={s.mrEmpty}>Loading…</p> : recs.items.length === 0 ? (
          <p className={s.mrEmpty}>{recQ || recCtx || recFav || recFrom ? 'No recordings match.' : recs.save ? 'Your recordings will appear here.' : 'Saving is switched off. Turn it on below to keep your recordings.'}</p>
        ) : (() => {
          const groups = []; recs.items.forEach(it => { const l = dayLabel(it.at); const g = groups[groups.length - 1]; if (g && g.l === l) g.items.push(it); else groups.push({ l, items: [it] }); });
          return groups.map(g => (
            <section key={g.l} className={s.mrGroup}>
              <h3 className={s.mrDay}>{g.l}</h3>
              {g.items.map(it => (
                <div key={it.id} className={s.mrRow}>
                  <div className={s.mrMain}>
                    {recRen && recRen.id === it.id ? (
                      <form onSubmit={e => { e.preventDefault(); renameRec(); }}><input className={s.mrIn} autoFocus maxLength={120} aria-label="Recording name" value={recRen.title} onChange={e => setRecRen({ id: it.id, title: e.target.value })} onBlur={renameRec} /></form>
                    ) : <p className={s.mrTitle}>{it.title ? it.title : `“${clip(it.text)}”`}</p>}
                    <p className={s.mrMeta}>{it.ctx}{it.ctx ? ' · ' : ''}{it.seconds} sec</p>
                  </div>
                  <div className={s.mrBtns}>
                    <button type="button" className={`${s.mrBtn} ${recPlay === it.id ? s.mrOn : ''}`} disabled={recBusy === it.id} aria-label={recPlay === it.id ? 'Stop' : 'Play'} title={recPlay === it.id ? 'Stop' : 'Play'} onClick={() => playRec(it.id)}>{recPlay === it.id ? '■' : '▶'}</button>
                    <button type="button" className={s.mrBtn} aria-label="Download" title="Download" onClick={() => dlRec(it)}>↓</button>
                    <button type="button" className={`${s.mrBtn} ${it.favorite ? s.mrOn : ''}`} aria-pressed={it.favorite} aria-label={it.favorite ? 'Remove from favourites' : 'Save to favourites'} title="Save" onClick={() => favRec(it)}>{it.favorite ? '♥' : '♡'}</button>
                    <span className={s.mrMore}>
                      <button type="button" className={s.mrBtn} aria-haspopup="menu" aria-expanded={recMenu === it.id} aria-label="More" title="More" onClick={() => setRecMenu(m => (m === it.id ? 0 : it.id))}>⋯</button>
                      {recMenu === it.id && (
                        <span className={s.mrMenu} role="menu">
                          <button type="button" role="menuitem" onClick={() => practice(it)}>Practise this text</button>
                          <button type="button" role="menuitem" onClick={() => { setRecMenu(0); setRecRen({ id: it.id, title: it.title || '' }); }}>Rename</button>
                          <button type="button" role="menuitem" onClick={() => delRec(it)}>Delete</button>
                        </span>
                      )}
                    </span>
                  </div>
                </div>
              ))}
            </section>
          ));
        })()}
        <div className={s.mrFoot}>
          <label className={s.mrSwitch}><input type="checkbox" checked={recs ? recs.save : true} onChange={toggleSave} /> Save my recordings automatically</label>
          {recClear ? (
            <p className={s.mrConfirm}>Clear your history? <button type="button" className={s.link2} onClick={() => clearRecs(true)}>Keep favourites</button> · <button type="button" className={s.link2} onClick={() => clearRecs(false)}>Delete everything</button> · <button type="button" className={s.link2} onClick={() => setRecClear(false)}>Cancel</button></p>
          ) : <button type="button" className={s.link2} onClick={() => setRecClear(true)}>Clear history</button>}
          <p className={s.mrNote}>Only you can hear your recordings. Replaying them never uses voice time.</p>
        </div>
      </div>
    )}

      <header className={s.header}>
        <a href="/" aria-label="SAYIT AI"><Logo /></a>
      </header>

      <main className={s.main}>
        <h1 className={s.h1}>How should I say <em>this</em>?</h1>
        <p className={s.sub}>Hear how to say it before you say it.</p>

        <section className={s.card}>
          <div className={s.field}>
            <label className={s.sr} htmlFor="vm-text">Your sentence</label>
            <textarea id="vm-text" ref={taRef} className={s.input} rows={2} value={text} readOnly={busy || rec !== 'idle'} placeholder="Type or paste anything — from a sentence to an entire speech."
              onChange={e => { stopAudio(); setText(e.target.value); setErr(''); setShort(false); setSuggest(null); setCorr(null); setGate(false); setForced('auto'); setHeard(null); setPick(false); setFound(null); setShowVoices(false); setPackOpen(false); }} />
            {micOk && (
              <>
                {rec !== 'idle' && (
                  <div className={s.recBar} role="status" aria-live="polite">
                    {rec === 'rec'
                      ? <><span className={s.recWave} aria-hidden="true"><i /><i /><i /><i /><i /></span><b className={s.recTxt}>Listening… <span className={s.recTime}>{clock(recSec)}</span></b>
                        <button type="button" className={s.recDel} onClick={() => stopRec(true)}>Delete</button>
                        <button type="button" className={s.stopBtn} onClick={() => stopRec(false)} aria-label="Stop recording"><i className={s.stopSq} aria-hidden="true" /> Stop Recording</button></>
                      : <><i className={s.recSpin} aria-hidden="true" /><b className={s.recTxt}>Transcribing…</b></>}
                  </div>
                )}
                {rec === 'idle' && (
                  <button type="button" className={s.mic} onClick={startRec} disabled={busy} aria-label="Speak instead of typing"><IMic /></button>
                )}
              </>
            )}
          </div>
          {suggest && (
            <div className={s.suggest} role="status">
              <span>Did you mean <b>“{suggest.text}”</b>?</span>
              <span className={s.sugBtns}><button type="button" className={s.link2} onClick={useSuggestion}>Use suggestion</button><span aria-hidden="true"> · </span><button type="button" className={s.link2} onClick={keepOriginal}>Keep original</button></span>
            </div>
          )}
          {corr && !suggest && (
            <p className={s.corr} role="status">Spelling corrected{changedWords(corr.from, corr.to).length ? `: ${changedWords(corr.from, corr.to).map(([a, b]) => `${a} → ${b}`).join(', ')}` : ''}. <button type="button" className={s.link2} onClick={undoCorrection}>Undo</button></p>
          )}
          <div className={`${s.wave} ${playing || busy ? s.waveOn : ''}`} aria-hidden="true">
            {BARS.map((h, i) => <i key={i} style={{ height: h, '--i': i % 12 }} />)}
          </div>
          <button type="button" className={s.hear} onClick={mainClick} disabled={busy || working || rec !== 'idle'}>
            {busy ? <><i className={s.spin} aria-hidden="true" /> Preparing…</>
              : playing ? <><IPause /> Pause</>
              : paused ? <><IPlay /> Resume</>
              : playAgain ? <><IReplay /> Play Again</>
              : <><IPlay /> Say It</>}
          </button>
          {(busy || found) && (
            <div className={s.think} aria-live="polite">
              {!found && (
                <div className={s.steps}>
                  {step > 0 && <p key={`p${step - 1}`} className={s.stepOld}>✓ {STEPS[step - 1]}</p>}
                  <p key={`c${step}`} className={s.stepNow}><i className={s.dot} aria-hidden="true" />{STEPS[step]}</p>
                </div>
              )}
              {found && (
                <ul className={s.finds}>
                  {found.items.slice(0, found.shown).map(f => (
                    <li key={f.k} className={s.find}><span className={s.tick} aria-hidden="true">✓</span><b>{f.label}</b> <span>{f.value}</span></li>
                  ))}
                  {busy && found.shown >= found.items.length && <li className={s.stepNow}><i className={s.dot} aria-hidden="true" />{STEPS[STEPS.length - 1]}</li>}
                </ul>
              )}
            </div>
          )}
          {!busy && hasAudio && (
            <div className={s.after}>
              {subscribed ? (<>
                <button type="button" className={s.link2} aria-expanded={showVoices} onClick={() => setShowVoices(o => !o)}>Try another voice</button>
                {heard && <><span className={s.navSep} aria-hidden="true" /><button type="button" className={s.link2} aria-expanded={pick} onClick={() => setPick(o => !o)}>Not right? Change context</button></>}
              </>) : (
                <button type="button" className={s.link2} onClick={() => pricingRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>Other voices and speaking contexts are available with a subscription</button>
              )}
              {showVoices && (
                <div className={s.segRow}>
                  <div className={s.seg} role="radiogroup" aria-label="Voice">
                    {VOICE_OPTS.map(([k, l]) => (
                      <button key={k} type="button" role="radio" aria-checked={vc === k} className={`${s.segBtn} ${vc === k ? s.segOn : ''}`} onClick={() => pickVoice(k)}>{l}</button>
                    ))}
                  </div>
                </div>
              )}
              {pick && heard && (
                <div className={s.ctxList} role="group" aria-label="Choose the situation">
                  {CTX_OPTS.map(([k, l]) => (
                    <button key={k} type="button" className={`${s.ctxBtn} ${(forced === k || (forced === 'auto' && heard.key === k)) ? s.ctxOn : ''}`} onClick={() => correct(k)}>{l}</button>
                  ))}
                </div>
              )}
            </div>
          )}
          {short && (
            <div className={s.short} role="alert">
              <b>{MSG.daily_limit}</b>
              <button type="button" className={s.gateMain} onClick={() => openPacks('out')}>Get More Minutes</button>
            </div>
          )}
          {err && <p className={s.err} role="alert">{err}</p>}
          {note && <p className={s.ok} role="status">{note}</p>}
        </section>


        {verifying && <div className={s.verify} role="status"><i className={s.recSpin} aria-hidden="true" /> {new URLSearchParams(typeof window !== 'undefined' ? window.location.search : '').get('topup') === '1' ? 'We\'re confirming your payment. Please wait a moment.' : 'We\'re activating your subscription. Please wait…'}</div>}
        {gate && !pending && (
          <div className={s.gate} role="status">
            <b>Create your free account to hear your next sentence.</b>
            <span>It takes a minute. Your sentence and voice will be waiting for you.</span>
            <div>
              <button type="button" className={s.gateMain} onClick={() => login(PAGE_PATH, 'signup')}>Sign up free</button>
              <button type="button" className={s.link} onClick={() => login(PAGE_PATH)}>I already have an account</button>
            </div>
          </div>
        )}
        {!subscribed && !pending && (
          <p className={s.free}>
            {!me ? (demoUsed ? '1 free sentence remaining. Sign up free to use it.' : 'Try 2 sentences free. No credit card required.')
              : freeLeft > 0 ? `${freeLeft} free sentence${freeLeft === 1 ? '' : 's'} remaining` : ''}
          </p>
        )}
        {subscribed && <p className={s.free}><b>{remLine(availSecs)}</b> · <button type="button" className={s.getMore} onClick={() => openPacks('more')}>Get more</button></p>}
        {exhausted && offer}
        {subscribed && me?.cancelAtPeriodEnd && me?.renewsAt && <p className={s.free}>Your plan is cancelled. You can keep using SAYIT until {dateFmt(me.renewsAt)}.</p>}
        {subscribed && spent && (
          <div className={s.short} role="status">
            <b>You&rsquo;ve reached your {me.window === 'week' ? 'weekly' : 'daily'} allowance.</b>
            <span>Your characters will be replenished in <Countdown to={me.resetsAt} />.</span>
            <button type="button" className={s.gateMain} onClick={() => openPacks('out')}>Buy More Characters</button>
          </div>
        )}
        <aside className={s.banner} aria-label="Voice Control Academy">
          <p className={s.bnKick}>VOICE CONTROL ACADEMY</p>
          <h2>Learn to control your voice.</h2>
          <p>Discover the science behind confident, persuasive and influential speech with Sevil Velsha, phonetics researcher and author of <em>Voice Control</em>.</p>
          <a href={ACADEMY_URL} target="_blank" rel="noopener noreferrer">Start Your First Lesson Free →</a>
        </aside>
        <div className={s.ctaRow}>
          <div className={s.ctCol}>
            <button type="button" className={s.ctSupport} onClick={() => setChatOpen(o => !o)} aria-expanded={chatOpen}><IChat /> Chat with Support</button>
          </div>
          <div className={s.ctCol}>
            <a className={s.ctWa} href={WHATSAPP_HREF} target="_blank" rel="noopener noreferrer"><IWhats /> Talk to the Founder</a>
            <div className={s.founder}>
              <p className={s.founderAsk}>I&rsquo;d love to hear from you.</p>
              <p className={s.founderName}>Sevil Velsha</p>
              <p className={s.founderRole}>Founder &amp; CEO, SAYIT AI</p>
            </div>
          </div>
        </div>
      </main>

      {packOpen && (
        <div className={s.modalBg} role="dialog" aria-modal="true" aria-labelledby="pk-h" onClick={e => { if (e.target === e.currentTarget) setPackOpen(false); }}>
          <div className={s.modal}>
            <button type="button" className={s.x} aria-label="Close" onClick={() => setPackOpen(false)}>×</button>
            <h2 id="pk-h" className={s.mh}>Keep practising</h2>
            {packWhy === 'out' && <p className={s.mp}>You&rsquo;ve used your included voice time.</p>}
            <p className={s.mq}>Need more time to prepare?</p>
            <div className={s.packs} role="radiogroup" aria-label="Extra practice">
              {packs.map((p, i) => (
                <button key={p.minutes} type="button" role="radio" aria-checked={packSel === i} className={`${s.pack} ${packSel === i ? s.packOn : ''}`} onClick={() => setPackSel(i)}>
                  <span><i className={s.radio} /> {p.minutes} minutes</span><b>{p.price}</b>
                </button>
              ))}
            </div>
            <button type="button" className={s.subscribe} onClick={() => buyPack(pack.minutes)}>Buy extra minutes</button>
            <p className={s.mwait}>Or wait until your allowance renews{me?.resetsAt ? ` (${timeFmt(me.resetsAt)})` : ''}.</p>
            <ul className={s.perks}>
              <li>No additional subscription required.</li>
              <li>Purchased minutes carry over.</li>
              <li>Unlimited replay of generated audio.</li>
              <li>Immediate access after payment.</li>
            </ul>
          </div>
        </div>
      )}

      {!subscribed && !exhausted && !pending && offer}

      <SupportChat open={chatOpen} onClose={() => setChatOpen(false)} knownEmail={(me && me.email) || ''} />

      <footer className={s.footer}>
        <p className={s.copy}>© {new Date().getFullYear()} SAYIT AI</p>
        <p className={s.legalLinks}><a href="/privacy">Privacy Policy</a> · <a href="/terms">Terms of Service</a></p>
      </footer>
    </div>
  );
}