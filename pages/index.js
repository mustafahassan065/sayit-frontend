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
const FREE_CHARS = 250;            // guests and free accounts hear the first 250 characters
const CPM = 1000;                  // about 1,000 characters of speech = 1 minute
const FREE_TOTAL = 2;
const SEALS = 'data:image/png;base64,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';   // seals logo (also delivered as say-it-ai-seals.png)
const USAGE = '1,000 characters per day · Unlimited replays';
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
function minsText(chars, cpm = CPM) {      // the balance in minutes, which people understand better than characters
  if (chars <= 0) return 'No voice time left today';
  const m = chars / cpm;
  if (m < 0.5) return 'Less than 1 minute of voice generation';
  const n = Math.max(1, Math.round(m));
  return `About ${n} minute${n === 1 ? '' : 's'} of voice generation`;
}
const IPlay = () => <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M6 3.5v17l14-8.5z" fill="currentColor" /></svg>;
const IPause = () => <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M6 4h4v16H6zM14 4h4v16h-4z" fill="currentColor" /></svg>;
const IReplay = () => <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M12 5V1L7 6l5 5V7c3.31 0 6 2.69 6 6s-2.69 6-6 6-6-2.69-6-6H4c0 4.42 3.58 8 8 8s8-3.58 8-8-3.58-8-8-8z" fill="currentColor" /></svg>;
const IMic = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="9" y="2.5" width="6" height="12" rx="3" fill="currentColor" /><path d="M5.5 11.5a6.5 6.5 0 0013 0M12 18v3.5M8.5 21.5h7" /></svg>;
const IChat = () => <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 4h10a4 4 0 014 4v5a4 4 0 01-4 4h-6.5L6 20.5V17a4 4 0 01-3-3.9V8a4 4 0 014-4z" /><circle cx="8.5" cy="10.5" r=".9" fill="currentColor" stroke="none" /><circle cx="12" cy="10.5" r=".9" fill="currentColor" stroke="none" /><circle cx="15.5" cy="10.5" r=".9" fill="currentColor" stroke="none" /></svg>;
const IWhats = () => <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" /></svg>;
const dateFmt = ms => new Date(ms).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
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
  const [plan, setPlan] = useState('monthly');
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
    el.style.height = 'auto'; el.style.height = `${Math.min(el.scrollHeight + 2, 560)}px`;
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

  const loadMe = useCallback(async () => {
    if (!tok()) { setMe(null); return null; }
    try { const m = await api(`me?anon=${encodeURIComponent(anonId())}`, { method: 'GET', auth: true }); setMe(m); return m; }
    catch { setMe(null); return null; }
  }, []);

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
        else setNote(`You're all set! Your subscription is active.${pend && pend.text ? '\nYour sentence is ready.' : ''}`);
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
  const exhausted = !!me && !subscribed && freeLeft <= 0 && !pending;          // free sentences used: the subscription offer replaces the Academy banner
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
  function onEnded() {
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
      stopAudio(); setText(prev => (prev.trim() ? prev.replace(/\s+$/, '') + ' ' : '') + said);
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
    const ctxUse = opts.ctx || forced;            // a correction chosen by the user, or the AI's own choice
    const vUse = opts.voice || vc;                // a voice switch for the same sentence (the same plan, another voice)
    const fromCtx = opts.ctx ? lastCtx.current : '';
    setErr(''); setNote(''); setAcct(false); setGate(false); setPick(false); setPaused(false); setEnded(false); setPackOpen(false);
    t0.current = performance.now(); srv.current = null;
    if (!key) { setErr(MSG.empty); return; }
    const cKey = `${key}|${vUse}|${ctxUse}`;
    curCk.current = cKey;
    const a = audio.current;
    if (cache.current.has(cKey)) { play(cache.current.get(cKey)); return; }   // Play Again: instant, free, never touches the server
    if (a && lastCk.current === cKey && ended && a.src && !a.src.startsWith('data:')) { a.currentTime = 0; a.play().catch(() => setErr('Tap Play Again to play.')); return; }   // finished a moment ago: same recording
    if (a) { a.src = SILENT; a.play().catch(() => {}); }          // unlocks audio on mobile Safari so the voice can start by itself
    const guest = !me;
    let sameDemo = false;
    try { sameDemo = localStorage.getItem('vm_demo_key') === `${key}|${ctxUse}`; } catch {}
    const free2 = !!(opts.voice || fromCtx);                       // another voice or a corrected context for the sentence just heard is not a new sentence: the server decides
    if (guest && demoUsed && !free2 && !sameDemo) { setGate(true); return; }   // the first free sentence is used: sign up for the next one
    setBusy(true);
    setFound(null); setStep(0);                                    // "visible intelligence": real steps first, then the real findings
    clearInterval(stepTimer.current); clearInterval(foundTimer.current);
    stepTimer.current = setInterval(() => setStep(n => Math.min(n + 1, STEPS.length - 1)), 650);
    let streaming = false;
    try {
      const mode = guest ? 'demo' : subscribed ? 'generate' : 'free';
      const body = { sentence: key, context: ctxUse, voice: vUse, ...(fromCtx ? { fromCtx } : {}), ...(guest || mode === 'free' ? { anon: anonId() } : {}) };
      const d = await api(mode, { auth: !guest, body: { ...body, stream: true } });
      if (guest) { try { localStorage.setItem('vm_demo', '1'); if (!demoUsed) localStorage.setItem('vm_demo_key', `${key}|${ctxUse}`); } catch {} setDemoUsed(true); }
      else if (subscribed) setMe(m => (m ? { ...m, usedToday: d.usedToday, topupLeft: d.topupLeft ?? m.topupLeft } : m));
      else setMe(m => (m ? { ...m, freeLeft: d.left } : m));
      srv.current = d.timing || null;
      lastCtx.current = ctxUse;
      setHeard({ key: d.contextKey, label: d.context, tone: d.emotion });      // shown while the voice is being prepared
      // the thinking messages keep going until the voice starts; the list of findings is not shown any more
      if (d.stream) { streaming = true; startStream(d.stream, cKey, mode, body); }
      else { const url = toUrl(d.audio); cache.current.set(cKey, url); bump(n => n + 1); play(url); }
    } catch (e) {
      clearInterval(stepTimer.current); setFound(null);
      const wait = e.code === 'rate_limited' ? (e.retryAfter || 5) : e.code === 'unavailable' ? 4 : 0;       // a short wait: try again by ourselves, once
      if (wait && wait <= 45 && !opts.retried) { await waitFor(wait); return sayItRun({ ...opts, retried: true }); }
      if (e.code === 'login_required') { try { localStorage.setItem('vm_demo', '1'); } catch {} setDemoUsed(true); setGate(true); }
      else if (e.code === 'free_used') setMe(m => (m ? { ...m, freeLeft: 0 } : m));
      else if (e.code === 'daily_limit') { await loadMe(); openPacks('out'); }
      else if (e.code === 'rate_limited') setErr(e.retryAfter ? `Please wait about ${e.retryAfter > 90 ? `${Math.ceil(e.retryAfter / 60)} minutes` : `${e.retryAfter} seconds`} and try again.` : MSG.rate_limited);
      else if (e.code === 'too_long') setErr(`Please generate up to ${(me?.maxChars || 1000).toLocaleString()} characters at a time.`);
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

  async function subscribe() {
    if (!me) { login(`${PAGE_PATH}?plan=${plan}`, 'signup'); return; }
    if (subscribed || working) return;
    saveResume(); setWorking(true); setErr(''); setNote('');
    try {
      let m = null;                                       // already paid (another device, a lost session)? Then restore access instead of asking for a second payment
      try { m = await api('sync', { auth: true }); } catch (e) { if (e.code !== 'no_subscription' && e.code !== 'stripe_unavailable') throw e; }
      if (m && m.subscribed) { setMe(m); setNote("You're all set! Your subscription is active."); setWorking(false); return; }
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
    if (!tok() || !me) { login(`${PAGE_PATH}?plan=${plan}`); return; }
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
    setMe(null); setAcct(false); setConfirmCancel(false); setPackOpen(false);
  }
  function toPricing() { setAcct(false); if (!exhausted) setTimeout(() => pricingRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 30); }   // the customer pressed View plans: only then does the page move

  exhaustedRef.current = exhausted;
  const cpm = me?.charsPerMinute || CPM;
  const packs = (me?.packs && me.packs.length ? me.packs : DEFAULT_PACKS);
  const pack = packs[Math.min(packSel, packs.length - 1)];

  const offer = (
    <section id="pricing" className={`${s.paywall} ${exhausted ? s.offerIn : ''}`} ref={pricingRef} aria-label="Pricing">
      <div className={s.pwIn}>
        <h2 className={s.h2}>{exhausted ? 'You’ve used your free sentences.' : 'Pricing'}</h2>
        <p className={s.pwSub}>{exhausted ? 'You can replay your last sentence as often as you like. Choose a plan to hear new sentences.' : 'Choose a plan. Cancel anytime.'}</p>
        <div className={s.plans} role="radiogroup" aria-label="Plan">
          {Object.entries(PLANS).map(([k, p]) => (
            <button key={k} type="button" role="radio" aria-checked={plan === k} className={`${s.plan} ${plan === k ? s.planOn : ''}`} onClick={() => setPlan(k)}>
              <span className={s.planTop}><i className={s.radio} /> <span>{p.name}</span>{p.badge && <em className={s.badge}>{p.badge}</em>}</span>
              <span className={s.price}>{p.price}<small> / {p.per}</small></span>
            </button>
          ))}
        </div>
        <p className={s.feat}>{USAGE}</p>
        <button type="button" className={s.subscribe} onClick={subscribe} disabled={working}>
          Subscribe for {PLANS[plan].price}/{PLANS[plan].per}
        </button>
        <p className={s.fine}>USD · {PLANS[plan].note} · Cancel anytime · Secure payment by Stripe</p>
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
      <audio ref={audio} onPlaying={onPlaying} onPause={() => setPlaying(false)} onEnded={onEnded} onError={onError} />

      <div className={s.topbar}>
        <nav className={s.nav} aria-label="More">
          <a href="#mission" className={s.navLink} aria-expanded={missionOpen} aria-controls="mission" onClick={e => { e.preventDefault(); setAcct(false); setMissionOpen(o => !o); }}>Meet Our Mission</a>
          {!me && !pending && <><span className={s.navSep} aria-hidden="true" /><button type="button" className={s.navLink} onClick={() => login(PAGE_PATH)}>Log In</button>
            <span className={s.navSep} aria-hidden="true" /><button type="button" className={s.navLink} onClick={() => login(PAGE_PATH, 'signup')}>Sign Up</button></>}
          {me && <><span className={s.navSep} aria-hidden="true" />
            <button type="button" className={s.navLink} aria-expanded={acct} aria-controls="vm-account" onClick={() => setAcct(o => !o)}>My Account</button></>}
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
      <div id="vm-account" className={s.acct} role="region" aria-label="My Account">
        <p className={s.acctMail}>{me.email || 'Signed in'}</p>
        {subscribed ? (
          <>
            <p className={s.plain}>
              {PLANS[me.plan]?.name || 'Plan'} · {PLANS[me.plan]?.price}/{PLANS[me.plan]?.per}
              {me.renewsAt && (me.cancelAtPeriodEnd ? ` · access until ${dateFmt(me.renewsAt)}` : ` · renews on ${dateFmt(me.renewsAt)}`)}
            </p>
            <p className={s.plain}><b>{minsText(avail, cpm)}</b> remaining</p>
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
              onChange={e => { stopAudio(); setText(e.target.value); setErr(''); setGate(false); setForced('auto'); setHeard(null); setPick(false); setFound(null); setShowVoices(false); setPackOpen(false); }} />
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
          {!subscribed && key.length > FREE_CHARS && (
            <p className={s.longNote}>Preparing a longer speech? Preview the first {FREE_CHARS} characters for free, or unlock your entire speech.<br />
              <button type="button" className={s.link2} onClick={() => sayIt()} disabled={busy}>Free Preview</button>
              <span aria-hidden="true"> · </span>
              <button type="button" className={s.link2} onClick={subscribe}>Unlock Full Speech</button>
            </p>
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
              <button type="button" className={s.link2} aria-expanded={showVoices} onClick={() => setShowVoices(o => !o)}>Try another voice</button>
              {heard && <><span className={s.navSep} aria-hidden="true" /><button type="button" className={s.link2} aria-expanded={pick} onClick={() => setPick(o => !o)}>Not right? Change context</button></>}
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
          {err && <p className={s.err} role="alert">{err}</p>}
          {note && <p className={s.ok} role="status">{note}</p>}
        </section>


        {verifying && <div className={s.verify} role="status"><i className={s.recSpin} aria-hidden="true" /> {new URLSearchParams(typeof window !== 'undefined' ? window.location.search : '').get('topup') === '1' ? 'We\'re confirming your payment. Please wait a moment.' : 'We\'re confirming your subscription. Please wait a moment.'}</div>}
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
            {!me ? (demoUsed ? 'Your first sentence was free. Sign up to hear your second one.' : 'Try 2 sentences free. No credit card required.')
              : freeLeft > 0 ? `You have ${freeLeft} free sentence${freeLeft === 1 ? '' : 's'} remaining.` : ''}
          </p>
        )}
        {subscribed && <p className={s.free}><b>{minsText(avail, cpm)}</b> remaining · <button type="button" className={s.getMore} onClick={() => openPacks('more')}>Get more</button></p>}
        {exhausted && offer}
        {banner && !exhausted && !pending && (
          <aside className={s.banner} aria-label="Voice Control Academy">
            <h2>Want to sound like this in real life?</h2>
            <p>Discover the method behind <em>Voice Control</em>, developed through eight years of phonetic research.</p>
            <a href={ACADEMY_URL} target="_blank" rel="noopener noreferrer">Explore Voice Control Academy →</a>
          </aside>
        )}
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
            {packWhy === 'out' && <p className={s.mp}>You&rsquo;ve used today&rsquo;s included voice allowance.</p>}
            <p className={s.mq}>Need more time to prepare?</p>
            <div className={s.packs} role="radiogroup" aria-label="Extra practice">
              {packs.map((p, i) => (
                <button key={p.minutes} type="button" role="radio" aria-checked={packSel === i} className={`${s.pack} ${packSel === i ? s.packOn : ''}`} onClick={() => setPackSel(i)}>
                  <span><i className={s.radio} /> {p.minutes} minutes</span><b>{p.price}</b>
                </button>
              ))}
            </div>
            <button type="button" className={s.subscribe} onClick={() => buyPack(pack.minutes)}>Buy extra minutes</button>
            <p className={s.mwait}>Or wait until your daily allowance renews{me?.resetsAt ? ` (${timeFmt(me.resetsAt)})` : ''}.</p>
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