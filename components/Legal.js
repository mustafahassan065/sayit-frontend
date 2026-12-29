import Head from 'next/head';
import s from '../styles/Legal.module.css';

/* Shared layout of the Privacy Policy and Terms of Service pages (pages/privacy.js, pages/terms.js). */
export default function Legal({ title, updated, children, other }) {
  return (
    <div className={s.page}>
      <Head>
        <title>{title} | SAYIT AI</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link href="https://fonts.googleapis.com/css2?family=Source+Serif+4:ital,opsz,wght@0,8..60,400;0,8..60,600;0,8..60,700;1,8..60,600&display=swap" rel="stylesheet" />
      </Head>
      <header className={s.head}>
        <a href="/" className={s.logo} aria-label="SAYIT AI home">
          <img src="/say-it-ai-seals.png" alt="" width="84" height="53" />
          <span className={s.bar} aria-hidden="true" />
          <span><b>SAYIT AI</b><i>Every voice matters.</i></span>
        </a>
      </header>
      <main className={s.main}>
        <h1>{title}</h1>
        <p className={s.upd}>Last updated: {updated}</p>
        {children}
        <p className={s.back}><a href="/">← Back to SAYIT AI</a></p>
      </main>
      <footer className={s.foot}>
        <a href="/privacy">Privacy Policy</a> · <a href="/terms">Terms of Service</a> · <a href="mailto:support@sayitai.tech">support@sayitai.tech</a>
        <p>© {new Date().getFullYear()} SAYIT AI</p>
      </footer>
    </div>
  );
}