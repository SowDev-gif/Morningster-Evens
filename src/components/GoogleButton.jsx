import { useEffect, useRef, useState } from 'react';

/** Bouton officiel « Se connecter avec Google » (Google Identity Services). */
export default function GoogleButton({ onCredential, text = 'continue_with' }) {
  const ref = useRef(null);
  const cb = useRef(onCredential);
  cb.current = onCredential;
  const [err, setErr] = useState('');

  useEffect(() => {
    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
    if (!clientId) {
      setErr('Ajoutez VITE_GOOGLE_CLIENT_ID dans le fichier .env du front-end.');
      return undefined;
    }
    let tries = 0;
    const timer = setInterval(() => {
      if (window.google?.accounts?.id) {
        clearInterval(timer);
        window.google.accounts.id.initialize({ client_id: clientId, callback: (r) => cb.current(r.credential) });
        window.google.accounts.id.renderButton(ref.current, { theme: 'filled_black', size: 'large', shape: 'pill', text, width: 300 });
      } else if (++tries > 60) {
        clearInterval(timer);
        setErr('Impossible de charger Google. Vérifiez votre connexion internet.');
      }
    }, 100);
    return () => clearInterval(timer);
  }, [text]);

  return (
    <>
      <div className="google-slot" ref={ref} />
      {err && <div className="notice bad">{err}</div>}
    </>
  );
}
