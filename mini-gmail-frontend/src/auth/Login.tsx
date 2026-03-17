import { type FormEvent, useState } from "react";
import { authApi, type User } from "../api";

type LoginProps = {
  onSuccess: (user: User) => void;
  onSwitchRegister: () => void;
  onGoogleLogin: () => void;
};

export function Login({ onSuccess, onSwitchRegister, onGoogleLogin }: LoginProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);

    try {
      const response = await authApi.login(email, password);
      onSuccess(response.user);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Login failed");
    }
  };

  return (
    <div className="auth-card">
      <p className="eyebrow">Welcome back</p>
      <h2>Login</h2>
      <p className="auth-copy">Access your inbox, drafts, and account activity from one workspace.</p>
      <form onSubmit={onSubmit} className="auth-form">
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        {error && <p className="error">{error}</p>}
        <button className="button button-primary" type="submit">Login</button>
      </form>
      <div className="auth-divider">
        <span>or</span>
      </div>
      <button className="button button-google" type="button" onClick={onGoogleLogin}>
        Continue with Google
      </button>
      <p className="auth-switch">
        New here?{" "}
        <button className="button button-link" type="button" onClick={onSwitchRegister}>
          Create account
        </button>
      </p>
    </div>
  );
}
