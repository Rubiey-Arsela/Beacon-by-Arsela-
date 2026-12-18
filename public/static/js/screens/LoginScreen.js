/* Login — "Sign in with Arsela" (Arsela App Hub); Beacon has no passwords */
(function () {
  const { useState, useEffect } = React;

  const ArselaCreditLight = () => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <div style={{ fontSize: 10, fontWeight: 600, color: 'var(--arsela-text-muted)', letterSpacing: 1.2, textTransform: 'uppercase' }}>Powered by</div>
      <img src="/static/img/logo-secondary.png" alt="Arsela Resources" style={{ height: 18, width: 'auto' }}/>
    </div>
  );

  // Messages for the codes the server adds to #/login?sso_error=… after "Sign in with Arsela".
  const SSO_ERRORS = {
    no_account: 'You are signed in to Arsela, but there is no Beacon account for that email yet. Ask a Beacon administrator to add you, then try again.',
    inactive: 'Your Beacon account is inactive. Ask a Beacon administrator to turn it back on.',
    no_access: 'Your Arsela account does not have access to Beacon. Ask an Arsela App Hub administrator for access.',
    expired: 'That sign-in took too long or was already used. Please try again.',
    not_configured: 'Sign-in is not set up on this copy of Beacon yet. Contact your administrator.',
    failed: 'Sign-in did not finish. Please try again.',
  };

  function LoginScreen() {
    const [route, setRoute] = useState(window.Router.current());
    const [starting, setStarting] = useState(false);
    useEffect(() => window.Router.subscribe(setRoute), []);
    const code = route.params.sso_error;
    const error = code ? (SSO_ERRORS[code] || SSO_ERRORS.failed) : '';
    const signedOut = route.params.signed_out === '1';

    const start = () => {
      setStarting(true);
      window.Store.signInWithArsela();
    };

    return (
      <div className="arsela-app coplan-page coplan-login" style={{
        width: '100%', height: '100vh', display: 'flex', overflow: 'hidden', background: '#fff',
      }}>
        {/* Left: sign-in */}
        <div className="coplan-login-form" style={{
          flex: '0 0 52%', display: 'flex', flexDirection: 'column',
          padding: '48px 72px', background: '#fff', position: 'relative', overflowY: 'auto',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <BeaconWordmark color="var(--arsela-navy)" subColor="var(--arsela-text-muted)" />
          </div>

          <div style={{ marginTop: 64, maxWidth: 420 }}>
            <div style={{ fontSize: 32, fontWeight: 700, color: 'var(--arsela-navy)', letterSpacing: -0.4, lineHeight: 1.1 }}>Welcome back</div>
            <div style={{ fontSize: 15, color: 'var(--arsela-text-muted)', marginTop: 10, lineHeight: 1.5 }}>
              Sign in to plan budgets, track spend and route approvals across your organisation.
            </div>

            <div style={{ marginTop: 28, display: 'flex', flexDirection: 'column', gap: 16 }}>
              {error && (
                <div role="alert" style={{
                  fontSize: 12.5, color: 'var(--danger)', fontWeight: 600,
                  background: 'var(--danger-50)', border: '1px solid #F5C2C2',
                  borderRadius: 8, padding: '9px 12px', lineHeight: 1.5,
                }}>{error}</div>
              )}
              {signedOut && !error && (
                <div role="status" style={{
                  fontSize: 12.5, color: 'var(--arsela-navy)', fontWeight: 600,
                  background: 'var(--arsela-teal-50)', border: '1px solid rgba(0,168,150,0.18)',
                  borderRadius: 8, padding: '9px 12px', lineHeight: 1.5,
                }}>You have signed out of Beacon.</div>
              )}

              <ArsButton size="lg" full onClick={start} disabled={starting}>{starting ? 'Opening Arsela sign-in…' : 'Sign in with Arsela'}</ArsButton>

              <div style={{
                fontSize: 12, color: 'var(--arsela-text-muted)',
                background: 'var(--arsela-teal-50)', border: '1px solid rgba(0,168,150,0.18)',
                borderRadius: 10, padding: '10px 12px', lineHeight: 1.55,
              }}>
                Use your company email through the Arsela App Hub. If you are already signed in there, you go straight in.
                New to Beacon? Ask a Beacon administrator to add you.
              </div>
            </div>
          </div>

          <div style={{ marginTop: 40, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <ArselaCreditLight />
            <div style={{ display: 'flex', gap: 16, fontSize: 12, color: 'var(--arsela-text-muted)' }}>
              <a style={{ color: 'inherit', textDecoration: 'none' }}>Privacy</a>
              <a style={{ color: 'inherit', textDecoration: 'none' }}>Terms</a>
              <a style={{ color: 'inherit', textDecoration: 'none' }}>Support</a>
              <span>© 2026</span>
            </div>
          </div>
        </div>

        {/* Right: gradient panel */}
        <div className="coplan-login-hero" style={{
          flex: 1, position: 'relative', overflow: 'hidden',
          background: 'linear-gradient(160deg, #041B33 0%, #0B2A6E 40%, #0E6FA8 72%, #00A896 100%)',
          display: 'flex', flexDirection: 'column',
          justifyContent: 'space-between', padding: 56, color: '#fff',
        }}>
          <svg width="100%" height="100%" style={{ position: 'absolute', inset: 0, opacity: 0.35 }} preserveAspectRatio="none" viewBox="0 0 800 900">
            <defs>
              <linearGradient id="line" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stopColor="#00A896" stopOpacity="0.05"/><stop offset=".5" stopColor="#4FA8E8" stopOpacity="0.6"/><stop offset="1" stopColor="#12D6BE" stopOpacity="0.15"/></linearGradient>
            </defs>
            {[...Array(9)].map((_, i) => (
              <path key={i} d={`M -50 ${520 + i * 22} Q 200 ${420 + i * 30 + Math.sin(i) * 40} 400 ${500 + i * 20} T 900 ${480 + i * 22}`} stroke="url(#line)" strokeWidth="1" fill="none" opacity={0.4 - i * 0.03}/>
            ))}
            {[...Array(60)].map((_, i) => {
              const x = 100 + (i * 17) % 700; const y = 600 + Math.sin(i * 0.7) * 80 + (i * 3) % 80;
              return <circle key={i} cx={x} cy={y} r={((i * 37) % 16) / 10 + 0.4} fill="#8FD8E8" opacity={((i * 13) % 60) / 100 + 0.2}/>;
            })}
            <path d="M 80 620 L 180 560 L 260 590 L 360 500 L 460 540 L 560 460 L 680 420" stroke="#12D6BE" strokeWidth="2.5" fill="none" strokeLinecap="round" opacity="0.8" style={{ filter: 'drop-shadow(0 0 5px rgba(18,214,190,0.55))' }}/>
            {[[80, 620], [180, 560], [260, 590], [360, 500], [460, 540], [560, 460], [680, 420]].map((p, i) => (
              <circle key={i} cx={p[0]} cy={p[1]} r="4" fill="#12D6BE"/>
            ))}
          </svg>

          <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 8, fontSize: 11, fontWeight: 600, letterSpacing: 1.4, textTransform: 'uppercase', color: 'rgba(255,255,255,0.65)' }}>
            <span style={{ width: 6, height: 6, borderRadius: 999, background: '#12D6BE', boxShadow: '0 0 6px rgba(18,214,190,0.8)' }}/>
            {window.Store.fyLabel(window.Store.today())} · Australian Dollar (AUD)
          </div>

          <div style={{ position: 'relative', maxWidth: 500 }}>
            <div style={{ fontSize: 43, fontWeight: 700, letterSpacing: -0.6, lineHeight: 1.08 }}>
              From data<br/>
              <span style={{ color: '#7FC2F5' }}>to </span>
              <span style={{ color: '#12D6BE', filter: 'drop-shadow(0 0 10px rgba(18,214,190,0.35))' }}>decisions.</span>
            </div>
            <div style={{ fontSize: 15, color: 'rgba(255,255,255,0.72)', marginTop: 22, lineHeight: 1.55, maxWidth: 440 }}>
              Beacon brings your organisation's budgets, expenses and approvals into one clear view — so every dollar is planned, tracked and accountable.
            </div>

            <div style={{
              marginTop: 36, display: 'grid', gridTemplateColumns: 'repeat(3,1fr)',
              background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.14)',
              borderRadius: 16, padding: 20, backdropFilter: 'blur(8px)',
              boxShadow: '0 8px 28px rgba(0,10,25,0.25), inset 0 1px 0 rgba(255,255,255,0.08)',
            }}>
              {[['Budgets', 'Plan and track'], ['Approvals', 'Route and decide'], ['Reports', 'From your Xero data']].map(([v, l], i) => (
                <div key={l} style={{ borderLeft: i === 0 ? 'none' : '1px solid rgba(255,255,255,0.12)', paddingLeft: i === 0 ? 0 : 20 }}>
                  <div style={{ fontSize: 20, fontWeight: 700, color: '#fff', letterSpacing: -0.2 }}>{v}</div>
                  <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.62)', marginTop: 4, fontWeight: 500 }}>{l}</div>
                </div>
              ))}
            </div>
          </div>

          <div style={{ position: 'relative', fontSize: 13, color: 'rgba(255,255,255,0.55)', lineHeight: 1.55, maxWidth: 440 }}>
            <div style={{ fontSize: 30, lineHeight: 0.5, color: '#12D6BE', marginBottom: 6 }}>"</div>
            Beacon replaced eight spreadsheets and cut our monthly close from twelve days to three.
            <div style={{ marginTop: 10, fontSize: 12, color: 'rgba(255,255,255,0.75)', fontWeight: 600 }}>Aisha R. — Group Controller</div>
          </div>
        </div>
      </div>
    );
  }

  Object.assign(window, { LoginScreen });
})();
