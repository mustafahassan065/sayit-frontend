/* SAYIT AI: log in / sign up   pages/login.js   (styles/SayItAuth.module.css, public/say-it-ai-seals.png)
   Opens as /login?mode=login|signup&next=/   The welcome email and the admin notice are sent by the server when the account is created. */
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
          <img className={s.seals} src="/say-it-ai-seals.png" alt="" width="130" height="82" />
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