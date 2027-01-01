/* SAYIT AI: log in / sign up   pages/login.js   (styles/SayItAuth.module.css, public/say-it-ai-seals.png)
   Opens as /login?mode=login|signup&next=/   The welcome email and the admin notice are sent by the server when the account is created.
   "Continue with Google" appears only when the server has GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET; Google sends the person back here as /login#token=...&next=... */
import Head from 'next/head';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import s from '../styles/SayItAuth.module.css';

const API = process.env.NEXT_PUBLIC_API_URL || '';
const HOME = '/';

function safeNext(n) {                       // internal paths only (no open redirects)
  if (typeof n !== 'string' || !n.startsWith('/') || n.startsWith('//') || n.includes('\\')) return HOME;
  return n;
}
async function post(path, body) {
  let r;
  try { r = await fetch(`${API}${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); }
  catch { throw new Error('We could not reach the server. Please check your connection and try again.'); }
  const d = await r.json().catch(() => ({}));
  if (!r.ok) {
    const det = d.detail;
    const msg = typeof det === 'string' ? det : Array.isArray(det) ? String(det[0]?.msg || '').replace(/^Value error, /, '') : '';
    throw new Error(msg || 'Something went wrong. Please try again.');
  }
  return d;
}

export default function Login() {
  const router = useRouter();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '', marketing: false });
  const [show, setShow] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [googleOn, setGoogleOn] = useState(false);

  useEffect(() => {
    const h = new URLSearchParams(window.location.hash.replace(/^#/, ''));       // back from Google: sign in and go on
    if (h.get('token')) {
      try { localStorage.setItem('token', h.get('token')); } catch {}
      window.location.replace(safeNext(h.get('next')));
      return;
    }
    if (new URLSearchParams(window.location.search).get('error')) setErr('Google sign-in did not work. Please try again or use your email.');
    fetch(`${API}/auth/config`).then(r => r.json()).then(d => setGoogleOn(!!d.google)).catch(() => {});
  }, []);
  useEffect(() => { if (router.isReady) setMode(router.query.mode === 'signup' ? 'signup' : 'login'); }, [router.isReady, router.query.mode]);
  const signup = mode === 'signup';
  const next = () => safeNext(router.query.next);
  const set = k => e => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setErr('');
    try {
      const email = form.email.trim();
      let d;
      if (signup) {
        d = await post('/auth/register', { name: form.name.trim(), email, password: form.password, marketing: form.marketing });
      } else {
        d = await post('/auth/login', { email, password: form.password });
      }
      localStorage.setItem('token', d.access_token);
      if (d.user) localStorage.setItem('user', JSON.stringify(d.user));
      window.location.href = next();           // full load so the page reads the new sign-in at once
      return;
    } catch (x) { setErr(x.message || 'Something went wrong. Please try again.'); }
    setBusy(false);
  }
  function google() { window.location.href = `${API}/auth/google/start?next=${encodeURIComponent(next())}`; }
  function swap(m) { setMode(m); setErr(''); router.replace({ pathname: '/login', query: { ...router.query, mode: m } }, undefined, { shallow: true }); }

  return (
    <div className={s.page}>
      <Head>
        <title>{signup ? 'Sign up' : 'Log in'} | SAYIT AI</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="robots" content="noindex" />
        <link href="https://fonts.googleapis.com/css2?family=Source+Serif+4:ital,opsz,wght@0,8..60,400;0,8..60,600;0,8..60,700;1,8..60,600&display=swap" rel="stylesheet" />
      </Head>

      <header className={s.header}>
        <a href={HOME} aria-label="SAYIT AI" className={s.logo}>
          <img className={s.seals} src="/say-it-ai-seals2.png" alt="" width="130" height="82" />
          <span className={s.logoDiv} aria-hidden="true" />
          <span className={s.logoText}><b>SAYIT AI</b><em>Every voice matters.</em></span>
        </a>
      </header>

      <main className={s.main}>
        <div className={s.card}>
          <h1 className={s.h1}>{signup ? 'Create your free account' : 'Welcome back'}</h1>
          <p className={s.sub}>{signup ? 'Hear your next sentence. It takes a minute.' : 'Log in to keep hearing how to say it.'}</p>

          <div className={s.tabs} role="tablist">
            <button type="button" role="tab" aria-selected={!signup} className={`${s.tab} ${!signup ? s.tabOn : ''}`} onClick={() => swap('login')}>Log In</button>
            <button type="button" role="tab" aria-selected={signup} className={`${s.tab} ${signup ? s.tabOn : ''}`} onClick={() => swap('signup')}>Sign Up</button>
          </div>

          {err && <div className={s.error} role="alert">{err}</div>}

          {googleOn && (
            <>
              <button type="button" className={s.google} onClick={google}>
                <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" /><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" /><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" /><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" /></svg>
                Continue with Google
              </button>
              <div className={s.divider}>or</div>
            </>
          )}

          <form onSubmit={submit} className={s.form}>
            {signup && (
              <label className={s.field}><span>Name</span>
                <input type="text" autoComplete="name" placeholder="Your name" value={form.name} onChange={set('name')} required />
              </label>
            )}
            <label className={s.field}><span>Email</span>
              <input type="email" autoComplete="email" placeholder="you@example.com" value={form.email} onChange={set('email')} required />
            </label>
            <label className={s.field}><span>Password</span>
              <span className={s.pw}>
                <input type={show ? 'text' : 'password'} autoComplete={signup ? 'new-password' : 'current-password'} placeholder={signup ? 'At least 8 characters' : 'Your password'} minLength={signup ? 8 : undefined} value={form.password} onChange={set('password')} required />
                <button type="button" className={s.eye} onClick={() => setShow(o => !o)} aria-label={show ? 'Hide password' : 'Show password'}>{show ? 'Hide' : 'Show'}</button>
              </span>
            </label>
            {signup && (
              <label className={s.check}>
                <input type="checkbox" checked={form.marketing} onChange={e => setForm({ ...form, marketing: e.target.checked })} />
                <span>Send me occasional tips and offers. You can unsubscribe at any time.</span>
              </label>
            )}
            <button type="submit" className={s.go} disabled={busy}>{busy ? 'Please wait…' : signup ? 'Create account' : 'Log In'}</button>
          </form>

          <p className={s.switch}>
            {signup ? 'Already have an account? ' : 'New to SAYIT AI? '}
            <button type="button" onClick={() => swap(signup ? 'login' : 'signup')}>{signup ? 'Log in' : 'Sign up free'}</button>
          </p>
        </div>
        <a href={HOME} className={s.back}>← Back to SAYIT AI</a>
      </main>
    </div>
  );
}