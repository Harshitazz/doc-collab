import { Sparkles } from "lucide-react";

export function AuthScreen({
  mode,
  form,
  error,
  onChange,
  onSubmit,
  onToggleMode,
}) {
  const isLogin = mode === "login";

  return (
    <div className="auth-screen">
      <form className="auth-card" onSubmit={onSubmit}>
        <div className="brand auth-brand">
          <div className="brand-mark">
            <Sparkles size={16} />
          </div>
          <span>folio</span>
          <span className="brand-dot">.</span>
        </div>
        <span className="eyebrow">PRIVATE WORKSPACE</span>
        <h1>{isLogin ? "Welcome back" : "Create your account"}</h1>
        <p>Sign in to access your documents and shared rooms.</p>
        {!isLogin && (
          <input
            required
            placeholder="Your name"
            value={form.name}
            onChange={(event) => onChange("name", event.target.value)}
          />
        )}
        <input
          required
          type="email"
          placeholder="Email address"
          value={form.email}
          onChange={(event) => onChange("email", event.target.value)}
        />
        <input
          required
          minLength="8"
          type="password"
          placeholder="Password (8+ characters)"
          value={form.password}
          onChange={(event) => onChange("password", event.target.value)}
        />
        {error && <div className="auth-error">{error}</div>}
        <button className="auth-submit">
          {isLogin ? "Sign in" : "Create account"}
        </button>
        <button type="button" className="auth-switch" onClick={onToggleMode}>
          {isLogin
            ? "New to Folio? Create an account"
            : "Already have an account? Sign in"}
        </button>
      </form>
    </div>
  );
}
