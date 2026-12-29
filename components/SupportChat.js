import { useCallback, useEffect, useRef, useState } from 'react';
import s from '../styles/SupportChat.module.css';

const API = process.env.NEXT_PUBLIC_API_URL || '';
const VID_KEY = 'sayit_support_vid';
const OPTIONS = ['Getting started with SAYIT', 'Subscription & payments', "Something isn't working", 'Talk to a person'];
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/;

function vid() {
  try {
    let v = localStorage.getItem(VID_KEY);
    if (!v || v.length < 16) {
      v = (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36) + Math.random().toString(36).slice(2)).replace(/[^A-Za-z0-9_-]/g, '');
      if (v.length < 16) v = (v + '0123456789abcdefgh').slice(0, 24);
      localStorage.setItem(VID_KEY, v);
    }
    return v;
  } catch { return 'anon' + Math.random().toString(36).slice(2) + 'xxxxxxxxxxxxxxxx'; }
}

/* Minimal support chat: slides in over the page, no sign-up. Props: open, onClose, knownEmail (logged-in users). */
export default function SupportChat({ open, onClose, knownEmail = '' }) {
  const [msgs, setMsgs] = useState([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [offer, setOffer] = useState(false);       // show the "Talk to a person" chip under the last answer
  const [human, setHuman] = useState(false);
  const [email, setEmail] = useState('');
  const [needEmail, setNeedEmail] = useState(false);
  const [err, setErr] = useState('');
  const [loaded, setLoaded] = useState(false);
  const [shown, setShown] = useState(false);       // keeps the panel mounted for the slide-out
  const id = useRef('');
  const body = useRef(null);
  const input = useRef(null);

  useEffect(() => { if (open) { setShown(true); } else if (shown) { const t = setTimeout(() => setShown(false), 260); return () => clearTimeout(t); } }, [open]); // eslint-disable-line
  useEffect(() => {
    if (!open || loaded) return;
    id.current = vid();
    fetch(`${API}/support/history?vid=${encodeURIComponent(id.current)}`).then(r => r.json()).then(d => {
      setMsgs(d.messages || []); setHuman(!!d.human); setEmail(d.email || knownEmail || ''); setLoaded(true);
    }).catch(() => { setLoaded(true); setEmail(knownEmail || ''); });
  }, [open, loaded, knownEmail]);
  useEffect(() => { if (body.current) body.current.scrollTop = body.current.scrollHeight; }, [msgs, busy, offer, needEmail, open]);
  useEffect(() => { if (open) setTimeout(() => input.current && input.current.focus(), 320); }, [open]);
  useEffect(() => { const k = e => { if (e.key === 'Escape' && open) onClose(); }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [open, onClose]);

  const send = useCallback(async (t, wantHuman = false) => {
    t = (t || '').trim();
    if ((!t && !wantHuman) || busy) return;
    setErr(''); setOffer(false); setBusy(true); setText('');
    const tmp = { id: 'tmp' + Date.now(), role: 'user', text: t };
    if (t) setMsgs(m => [...m, tmp]);
    try {
      const r = await fetch(`${API}/support/message`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ vid: id.current || vid(), text: t, human: wantHuman, email: email && EMAIL_RE.test(email) ? email : '' }) });
      if (!r.ok) {
        const j = await r.json().catch(() => ({}));
        throw new Error(r.status === 429 ? 'Please wait a minute and try again.' : j.detail === 'bad_email' ? 'That email address does not look right.' : 'Something went wrong. Please try again.');
      }
      const d = await r.json();
      setMsgs(m => [...m.filter(x => x.id !== tmp.id), ...(t ? [{ ...tmp, id: 'u' + Date.now() }] : []), ...d.messages.filter(x => x.role !== 'user')]);
      setHuman(!!d.human); if (d.email) setEmail(d.email);
      setNeedEmail(!!d.askEmail); setOffer(!!d.offerHuman && !d.human);
    } catch (e) {
      setMsgs(m => m.filter(x => x.id !== tmp.id)); setText(t); setErr(e.message || 'Something went wrong.');
    } finally { setBusy(false); }
  }, [busy, email]);

  const pick = o => (o === 'Talk to a person' ? send('Talk to a person', true) : send(o));
  const submit = e => { e.preventDefault(); send(text, false); };
  const empty = loaded && msgs.length === 0;

  if (!shown && !open) return null;
  return (
    <div className={`${s.wrap} ${open ? s.in : ''}`} role="dialog" aria-label="SAYIT Support" aria-modal="false">
      <div className={s.head}>
        <img src="/say-it-ai-seals.png" alt="" className={s.logo} />
        <div className={s.title}><b>SAYIT Support</b><span>We&rsquo;re here to help.</span></div>
        <button type="button" className={s.close} onClick={onClose} aria-label="Close chat">&times;</button>
      </div>
      <div className={s.body} ref={body} aria-live="polite">
        {empty && (
          <>
            <div className={s.bot}>
              <p><b>Hi there! <span aria-hidden="true">👋</span></b></p>
              <p>Whatever you need, we&rsquo;re here for you.</p>
              <p>How can we help you today?</p>
            </div>
            <div className={s.opts}>{OPTIONS.map(o => <button key={o} type="button" onClick={() => pick(o)}>{o}</button>)}</div>
          </>
        )}
        {msgs.map(m => (
          <div key={m.id} className={m.role === 'user' ? s.me : m.role === 'system' ? s.sys : s.bot}>
            {m.role === 'ai' && <span className={s.tag}>AI assistant</span>}
            {m.text.split('\n').map((l, i) => l ? <p key={i}>{l}</p> : null)}
          </div>
        ))}
        {busy && <div className={s.bot}><span className={s.dots}><i /><i /><i /></span></div>}
        {offer && !busy && <div className={s.opts}><button type="button" onClick={() => pick('Talk to a person')}>Talk to a person</button></div>}
      </div>
      {err && <p className={s.err} role="alert">{err}</p>}
      <form className={s.form} onSubmit={submit}>
        <input ref={input} value={text} onChange={e => setText(e.target.value)} maxLength={1000} disabled={busy}
          type={needEmail ? 'email' : 'text'} inputMode={needEmail ? 'email' : 'text'} autoComplete={needEmail ? 'email' : 'off'}
          placeholder={needEmail ? 'Your email address…' : human ? 'Add more details…' : 'Type your message…'} aria-label="Message" />
        <button type="submit" disabled={busy || !text.trim()} aria-label="Send"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M12 19V5M5 12l7-7 7 7" /></svg></button>
      </form>
    </div>
  );
}