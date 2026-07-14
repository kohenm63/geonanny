import { useState } from 'react';
import { HeartHandshake, Mail, MapPinned, ShieldCheck, Sparkles } from 'lucide-react';
import { sendMagicLink, signInWithGoogle } from '../api.js';
import { googleAuthEnabled, supabaseConfigured } from '../supabase.js';

export default function Login() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function googleLogin() {
    setBusy(true); setMessage('');
    try { await signInWithGoogle(); } catch (error) { setMessage(error.message); setBusy(false); }
  }

  async function magicLogin(event) {
    event.preventDefault(); setBusy(true); setMessage('');
    try {
      await sendMagicLink(email);
      setMessage('Check your inbox. Your secure sign-in link is on its way.');
    } catch (error) { setMessage(error.message); }
    finally { setBusy(false); }
  }

  return (
    <main className="login-shell">
      <section className="login-copy">
        <a className="brand" href="/"><span className="logo-mark">G</span>GeoNanny</a>
        <div className="eyebrow"><Sparkles size={15} /> Childcare, closer to home</div>
        <h1>Trusted care starts in your neighborhood.</h1>
        <p className="hero-text">GeoNanny helps families and childcare professionals discover the right match nearby—clearly, safely, and without the usual chaos.</p>
        <div className="benefit-grid">
          <div><MapPinned /><strong>Explore nearby</strong><span>See families and nannies on one private map.</span></div>
          <div><ShieldCheck /><strong>Protected access</strong><span>Managed authentication and owner-only profile editing.</span></div>
          <div><HeartHandshake /><strong>Better matches</strong><span>Compare experience, needs, and activities.</span></div>
        </div>
      </section>
      <section className="signin-panel">
        <div className="signin-card">
          <div className="mini-map" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
          <h2>Welcome to GeoNanny</h2>
          <p>Sign in, choose your profile type, and start exploring nearby childcare matches.</p>
          {!supabaseConfigured ? <div className="config-note">Add your Supabase project URL and publishable key to <code>.env</code> to enable sign-in.</div> : <>
            <form className="magic-form" onSubmit={magicLogin}><label>Email address<input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" /></label><button className="button secondary full" disabled={busy}><Mail size={17} />Email me a sign-in link</button></form>
            {googleAuthEnabled && <><div className="auth-divider"><span>or continue with OAuth</span></div><button className="google-auth-button" disabled={busy} onClick={googleLogin}><span>G</span>Continue with Google</button></>}
          </>}
          {message && <div className={message.startsWith('Check') ? 'success-message' : 'error-message'}>{message}</div>}
          <small>By continuing, you agree to keep profile information accurate and use it only for childcare matching.</small>
        </div>
      </section>
    </main>
  );
}
