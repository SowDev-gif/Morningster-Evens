import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api, setToken } from '../lib/api';
import { useAuth } from '../lib/auth';
import GoogleButton from '../components/GoogleButton';
import { ErrorNotice } from '../components/ui';
import { useToast } from '../components/Toast';

export default function Login() {
  const [sp] = useSearchParams();
  const nav = useNavigate();
  const toast = useToast();
  const { loginWithGoogle } = useAuth();
  const signup = sp.get('mode') === 'signup';
  const next = sp.get('next') || '/';
  const [err, setErr] = useState(null);
  const [admin, setAdmin] = useState(false);
  const [form, setForm] = useState({ email: '', password: '' });
  const [busy, setBusy] = useState(false);

  const onGoogle = async (credential) => {
    setErr(null);
    try { const u = await loginWithGoogle(credential); toast(`Bienvenue ${u.fullName || ''}`.trim()); nav(next, { replace: true }); }
    catch (e) { setErr(e); }
  };

  const adminLogin = async (e) => {
    e.preventDefault(); setBusy(true); setErr(null);
    try {
      const res = await api.post('/api/auth/admin-login', form);
      setToken(res.token);
      window.location.assign(next === '/' ? '/admin' : next); // recharge le contexte utilisateur
    } catch (x) { setErr(x); setBusy(false); }
  };

  return (
    <div className="login-wrap">
      <div className="login-side">
        <div className="logo" style={{ marginBottom: 28 }}><span className="logo-star">✦</span><span>MORNINGSTAR<small> EVENTS</small></span></div>
        <h1 style={{ fontSize: 'clamp(2rem,3.6vw,3rem)' }}>Chaque événement mérite son moment de gloire.</h1>
        <p className="muted" style={{ maxWidth: 420 }}>Achetez vos billets en toute confiance ou publiez votre propre événement : un seul compte pour tout faire.</p>
      </div>
      <div className="login-main">
        <div className="login-card">
          <h2>{signup ? 'Créer mon compte' : 'Se connecter'}</h2>
          <p className="muted">{signup ? "L'inscription se fait avec votre compte Google, en un clic. Aucun mot de passe à retenir." : 'Reprenez là où vous vous étiez arrêté.'}</p>
          <GoogleButton onCredential={onGoogle} text={signup ? 'signup_with' : 'signin_with'} />
          <ErrorNotice error={err} />
          <div className="divider">ou</div>
          {!admin ? (
            <button className="btn btn-ghost btn-block" onClick={() => setAdmin(true)}>Accès super utilisateur</button>
          ) : (
            <form onSubmit={adminLogin}>
              <div className="field"><label htmlFor="ae">Email</label><input id="ae" type="email" className="input" required autoComplete="username" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
              <div className="field"><label htmlFor="ap">Mot de passe</label><input id="ap" type="password" className="input" required autoComplete="current-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></div>
              <button className="btn btn-gold btn-block" disabled={busy}>{busy ? 'Connexion...' : 'Se connecter'}</button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
