import React, { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "../components/ui/tabs";
import { toast } from "sonner";
import { Sparkles } from "lucide-react";
import api from "../lib/api";

const Login = () => {
  const { loginWithJwt, signup } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || "/";

  const [tab, setTab] = useState("login");
  const [loading, setLoading] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [newPwd, setNewPwd] = useState("");
  const [loginForm, setLoginForm] = useState({ email: "", password: "" });
  const [signupForm, setSignupForm] = useState({ name: "", email: "", password: "" });

  const onLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await loginWithJwt(loginForm.email, loginForm.password);
      toast("Welcome back 💕");
      navigate(from, { replace: true });
    } catch (err) {
      toast(err?.response?.data?.detail || "Invalid credentials");
    } finally {
      setLoading(false);
    }
  };

  const onSignup = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await signup(signupForm.name, signupForm.email, signupForm.password);
      toast("Welcome to Kawaii Store! 🌸");
      navigate(from, { replace: true });
    } catch (err) {
      toast(err?.response?.data?.detail || "Signup failed");
    } finally {
      setLoading(false);
    }
  };

  const onGoogle = () => {
    // REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
    const redirectUrl = window.location.origin + "/";
    window.location.href = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(redirectUrl)}`;
  };

  const onForgotSubmit = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post("/auth/forgot", { email: forgotEmail });
      if (data.dev_token) {
        setResetToken(data.dev_token);
        toast("Reset token generated (dev mode)");
      } else {
        toast("If the email exists, a reset link was sent.");
      }
    } catch {
      toast("Could not start reset");
    }
  };

  const onResetSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post("/auth/reset", { token: resetToken, new_password: newPwd });
      toast("Password updated. Please log in.");
      setForgotOpen(false);
      setResetToken(""); setNewPwd(""); setForgotEmail("");
    } catch (err) {
      toast(err?.response?.data?.detail || "Reset failed");
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 sm:px-6 py-12">
      <div className="text-center mb-8">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-[#FFB6C1] to-[#E6E6FA] flex items-center justify-center shadow-md">
          <Sparkles className="w-6 h-6 text-white" />
        </div>
        <h1 className="font-display font-extrabold text-3xl mt-4">Welcome to Kawaii</h1>
        <p className="text-sm text-kawaii-muted mt-1">Sign in or create your account 💕</p>
      </div>

      <div className="bg-white border border-[#FCE7F3] rounded-3xl p-6 sm:p-8">
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="grid grid-cols-2 w-full rounded-full bg-[#FFF5F7] p-1">
            <TabsTrigger value="login" data-testid="tab-login" className="rounded-full data-[state=active]:bg-white data-[state=active]:text-kawaii-primary font-bold">Login</TabsTrigger>
            <TabsTrigger value="signup" data-testid="tab-signup" className="rounded-full data-[state=active]:bg-white data-[state=active]:text-kawaii-primary font-bold">Sign up</TabsTrigger>
          </TabsList>

          <TabsContent value="login" className="mt-6">
            {!forgotOpen ? (
              <form onSubmit={onLogin} className="space-y-4">
                <div><Label>Email</Label><Input data-testid="login-email" type="email" required value={loginForm.email} onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })} className="rounded-2xl mt-1.5" /></div>
                <div><Label>Password</Label><Input data-testid="login-password" type="password" required value={loginForm.password} onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })} className="rounded-2xl mt-1.5" /></div>
                <button type="button" onClick={() => setForgotOpen(true)} data-testid="forgot-link" className="text-xs text-kawaii-primary font-semibold hover:underline">Forgot password?</button>
                <Button type="submit" disabled={loading} data-testid="submit-login" className="w-full rounded-full bg-kawaii-primary hover:bg-kawaii-primaryHover text-white font-semibold py-6">
                  {loading ? "Signing in…" : "Login"}
                </Button>
              </form>
            ) : (
              <div className="space-y-4">
                <p className="text-sm font-semibold">Reset password</p>
                <form onSubmit={onForgotSubmit} className="space-y-3">
                  <Input data-testid="forgot-email" type="email" placeholder="Your email" value={forgotEmail} onChange={(e) => setForgotEmail(e.target.value)} className="rounded-2xl" required />
                  <Button type="submit" data-testid="forgot-submit" className="w-full rounded-full bg-kawaii-primary hover:bg-kawaii-primaryHover text-white font-semibold">Generate reset token</Button>
                </form>
                {resetToken && (
                  <form onSubmit={onResetSubmit} className="space-y-3 border-t border-[#FCE7F3] pt-4">
                    <p className="text-xs text-kawaii-muted">Reset token (dev): <code className="bg-[#FFF5F7] px-2 py-1 rounded">{resetToken}</code></p>
                    <Input data-testid="reset-pwd" type="password" placeholder="New password" value={newPwd} onChange={(e) => setNewPwd(e.target.value)} className="rounded-2xl" required />
                    <Button type="submit" data-testid="reset-submit" className="w-full rounded-full bg-kawaii-primary hover:bg-kawaii-primaryHover text-white font-semibold">Update password</Button>
                  </form>
                )}
                <button onClick={() => setForgotOpen(false)} className="text-xs text-kawaii-muted">← Back to login</button>
              </div>
            )}
          </TabsContent>

          <TabsContent value="signup" className="mt-6">
            <form onSubmit={onSignup} className="space-y-4">
              <div><Label>Name</Label><Input data-testid="signup-name" required value={signupForm.name} onChange={(e) => setSignupForm({ ...signupForm, name: e.target.value })} className="rounded-2xl mt-1.5" /></div>
              <div><Label>Email</Label><Input data-testid="signup-email" type="email" required value={signupForm.email} onChange={(e) => setSignupForm({ ...signupForm, email: e.target.value })} className="rounded-2xl mt-1.5" /></div>
              <div><Label>Password</Label><Input data-testid="signup-password" type="password" required minLength={6} value={signupForm.password} onChange={(e) => setSignupForm({ ...signupForm, password: e.target.value })} className="rounded-2xl mt-1.5" /></div>
              <Button type="submit" disabled={loading} data-testid="submit-signup" className="w-full rounded-full bg-kawaii-primary hover:bg-kawaii-primaryHover text-white font-semibold py-6">
                {loading ? "Creating account…" : "Create account"}
              </Button>
            </form>
          </TabsContent>
        </Tabs>

        <div className="flex items-center gap-3 my-6">
          <div className="flex-1 h-px bg-[#FCE7F3]" />
          <span className="text-xs uppercase tracking-widest text-kawaii-muted font-bold">or</span>
          <div className="flex-1 h-px bg-[#FCE7F3]" />
        </div>

        <Button
          onClick={onGoogle}
          variant="outline"
          data-testid="google-login-btn"
          className="w-full rounded-full border-2 border-[#FCE7F3] hover:bg-[#FFF5F7] py-6 font-semibold"
        >
          <svg viewBox="0 0 24 24" className="w-5 h-5 mr-2"><path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.4-1.7 4.1-5.5 4.1-3.3 0-6-2.7-6-6.1S8.7 6 12 6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.4 14.6 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12s4.3 9.6 9.6 9.6c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-1.6H12z"/></svg>
          Continue with Google
        </Button>
      </div>

      <p className="text-center text-xs text-kawaii-muted mt-6">
        By continuing you agree to our terms and privacy policy.
      </p>
      <p className="text-center text-xs mt-2"><Link to="/" className="font-semibold text-kawaii-primary">← Back to store</Link></p>
    </div>
  );
};

export default Login;
