import { useEffect, useState } from 'react';
import { getCurrentUser, subscribeToAuth } from './api.js';
import Login from './components/Login.jsx';
import Onboarding from './components/Onboarding.jsx';
import Dashboard from './components/Dashboard.jsx';

export default function App() {
  const [user, setUser] = useState(undefined);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    const refresh = () => getCurrentUser().then((current) => active && setUser(current)).catch(() => active && setUser(null));
    refresh();
    const unsubscribe = subscribeToAuth(refresh);
    return () => { active = false; unsubscribe(); };
  }, []);

  if (user === undefined) {
    return <main className="loading-screen"><span className="logo-mark">G</span><p>Finding your neighborhood…</p></main>;
  }

  if (!user) return <Login />;
  if (!user.role) return <Onboarding user={user} onComplete={(profile) => { setUser(profile); setNotice('Your profile is live.'); }} />;

  return <Dashboard user={user} setUser={setUser} notice={notice} clearNotice={() => setNotice('')} />;
}
