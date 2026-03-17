import { type FormEvent, useState } from "react";
import { authApi, type User } from "../api";

type RegisterProps = {
  onSuccess: (user: User) => void;
  onSwitchLogin: () => void;
  onGoogleLogin: () => void;
};

export function Register({ onSuccess, onSwitchLogin, onGoogleLogin }: RegisterProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);

    try {
      const response = await authApi.register(name, email, password);
      onSuccess(response.user);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Register failed");
    }
  };

  return (
    <div className="auth-card">
      <p className="eyebrow">Create workspace</p>
      <h2>Register</h2>
      <p className="auth-copy">Set up a clean, focused mailbox experience for your team account.</p>
      <form onSubmit={onSubmit} className="auth-form">
        <input
          type="text"
          placeholder="Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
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
          minLength={6}
        />
        {error && <p className="error">{error}</p>}
        <button className="button button-primary" type="submit">Create account</button>
      </form>
      <div className="auth-divider">
        <span>or</span>
      </div>
      <button className="button button-google" type="button" onClick={onGoogleLogin}>
        Continue with Google
      </button>
      <p className="auth-switch">
        Already have an account?{" "}
        <button className="button button-link" type="button" onClick={onSwitchLogin}>
          Login
        </button>
      </p>
    </div>
  );
}
