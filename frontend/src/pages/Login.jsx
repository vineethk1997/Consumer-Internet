import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const Login = () => {
  const { login, register } = useAuth();
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleChange = (event) => {
    setForm((prev) => ({ ...prev, [event.target.name]: event.target.value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      if (mode === "login") {
        await login({ email: form.email, password: form.password });
      } else {
        await register({ name: form.name, email: form.email, password: form.password });
      }
      navigate("/genres");
    } catch (err) {
      setError(err?.response?.data?.detail || "Unable to continue.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-stone-50">
      <div className="mx-auto flex max-w-3xl flex-col gap-10 px-4 py-16 sm:px-6">
        <div className="space-y-3">
          <p data-testid="login-kicker" className="font-ui text-xs uppercase tracking-[0.25em] text-stone-500">
            ReaderDebate
          </p>
          <h1 data-testid="login-title" className="font-heading text-4xl leading-tight text-stone-950">
            A quiet place to argue with books.
          </h1>
          <p data-testid="login-subtitle" className="text-lg text-stone-600">
            Join a genre, open a book page, and keep the best arguments at the top.
          </p>
        </div>

        <div className="flex flex-col gap-6 border border-stone-200 bg-white p-6 sm:p-10">
          <div className="flex gap-3">
            <button
              data-testid="auth-mode-login-button"
              className={`font-ui text-xs uppercase tracking-wider ${
                mode === "login" ? "text-stone-950" : "text-stone-500"
              }`}
              type="button"
              onClick={() => setMode("login")}
            >
              Sign in
            </button>
            <span className="text-stone-300">/</span>
            <button
              data-testid="auth-mode-register-button"
              className={`font-ui text-xs uppercase tracking-wider ${
                mode === "register" ? "text-stone-950" : "text-stone-500"
              }`}
              type="button"
              onClick={() => setMode("register")}
            >
              Create account
            </button>
          </div>

          <form data-testid="auth-form" className="space-y-5" onSubmit={handleSubmit}>
            {mode === "register" && (
              <div className="space-y-2">
                <label
                  data-testid="auth-name-label"
                  className="font-ui text-xs uppercase tracking-wider text-stone-500"
                >
                  Name
                </label>
                <Input
                  data-testid="auth-name-input"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Ada Lovelace"
                  required
                />
              </div>
            )}
            <div className="space-y-2">
              <label
                data-testid="auth-email-label"
                className="font-ui text-xs uppercase tracking-wider text-stone-500"
              >
                Email
              </label>
              <Input
                data-testid="auth-email-input"
                name="email"
                type="email"
                value={form.email}
                onChange={handleChange}
                placeholder="reader@club.com"
                required
              />
            </div>
            <div className="space-y-2">
              <label
                data-testid="auth-password-label"
                className="font-ui text-xs uppercase tracking-wider text-stone-500"
              >
                Password
              </label>
              <Input
                data-testid="auth-password-input"
                name="password"
                type="password"
                value={form.password}
                onChange={handleChange}
                placeholder="••••••••"
                required
              />
            </div>
            {error && (
              <div data-testid="auth-error-text" className="text-sm text-red-600">
                {error}
              </div>
            )}
            <Button data-testid="auth-submit-button" type="submit" disabled={loading}>
              {loading ? "Please wait" : mode === "login" ? "Enter" : "Join"}
            </Button>
          </form>
        </div>

        <div className="space-y-2 text-sm text-stone-600">
          <p data-testid="demo-credentials-title" className="font-ui text-xs uppercase tracking-wider text-stone-500">
            Demo access
          </p>
          <p data-testid="demo-credentials-info">Email: demo@reader.com</p>
          <p data-testid="demo-credentials-password">Password: password123</p>
        </div>
      </div>
    </div>
  );
};

export default Login;