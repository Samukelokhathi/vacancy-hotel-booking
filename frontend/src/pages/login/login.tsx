// OAUTH UI: useEffect + useRef added to size the Google button to the card
import { useEffect, useRef, useState } from "react";
// OAUTH FIX: re-enabled the Google button import
import { GoogleLogin, type CredentialResponse } from "@react-oauth/google";
import { NavLink, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";

import { Input } from "../../components/inputs/input";
import Button from "../../components/button/button";
import VideoBackground from "../../components/videoBackground/videoBackground";
// base look is shared with the Register page, login.module.css only adds the extras
import styles from "../register/registerPage.module.css";
import extra from "./login.module.css";

import type { RootState, AppDispatch } from "../../store/store";
// OAUTH FIX: googleLogin thunk added to the import
import { login, logout, googleLogin } from "../../store/loginSlice";

type Mode = "client" | "admin";

// the file lives in frontend/public/videos, so Vite serves it from "/videos/..."
const VIDEO_SRC = "/videos/hotel_promo.mp4";

// OAUTH FIX: only show the Google button when a real client ID is set.
// The committed .env holds a placeholder ("your-client-id..."), which makes
// Google show an "invalid client" error instead of the button.
const GOOGLE_CLIENT_ID: string = import.meta.env.VITE_GOOGLE_CLIENT_ID ?? "";
const GOOGLE_ENABLED =
  GOOGLE_CLIENT_ID.endsWith(".apps.googleusercontent.com") &&
  !GOOGLE_CLIENT_ID.startsWith("your-client-id");

// OAUTH UI: Google's button is an iframe that only accepts a fixed pixel width,
// and 400px is the most it allows
const GOOGLE_MAX_WIDTH = 400;

// OAUTH UI: say WHY the button is missing, instead of hiding it silently
if (!GOOGLE_ENABLED) {
  console.warn(
    "Google sign-in is off: set VITE_GOOGLE_CLIENT_ID to your real Web client ID " +
      "(…apps.googleusercontent.com) and restart Vite / redeploy.",
  );
}

function Login() {
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const { error, isLoading } = useSelector((state: RootState) => state.login);
  const [form, setForm] = useState({ email: "", password: "" });
  const [mode, setMode] = useState<Mode>("client");
  const [formError, setFormError] = useState("");

  // OAUTH UI: measure the card's inner width so the Google button fills it
  // like the "Login with Google" button in the reference design
  const googleWrapRef = useRef<HTMLDivElement>(null);
  const [googleWidth, setGoogleWidth] = useState(GOOGLE_MAX_WIDTH);

  useEffect(() => {
    const wrap = googleWrapRef.current;
    if (!wrap) return;

    const measure = () =>
      setGoogleWidth(Math.min(GOOGLE_MAX_WIDTH, Math.floor(wrap.clientWidth)));

    measure();
    // re-measure when the card changes size (phone rotation, window resize)
    const observer = new ResizeObserver(measure);
    observer.observe(wrap);
    return () => observer.disconnect();
  }, [mode]); // the wrap only exists on the Guest tab, so re-run when the tab changes

  // one handler for both inputs, it uses the input's `name`
  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [event.target.name]: event.target.value });
  };

  const changeMode = (newMode: Mode) => {
    setMode(newMode);
    setFormError("");
  };

  // admins go to the admin panel, everyone else to the home page
  const goToStart = (role: string) => {
    navigate(role === "admin" ? "/admin" : "/home", { replace: true });
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError("");

    try {
      const user = await dispatch(login(form)).unwrap();

      // the Admin tab only lets real admins in
      if (mode === "admin" && user.role !== "admin") {
        dispatch(logout());
        setFormError("This account is not an admin account.");
        return;
      }

      goToStart(user.role);
    } catch (error) {
      console.error("Login failed:", error);
    }
  };

  // OAUTH FIX: re-enabled. Google gives us a signed ID token ("credential"),
  // we send it to /auth/google and get our own JWT back (see googleLogin thunk)
  const handleGoogle = async (response: CredentialResponse) => {
    setFormError("");

    if (!response.credential) {
      setFormError("Google sign-in failed. Please try again.");
      return;
    }

    try {
      const user = await dispatch(googleLogin(response.credential)).unwrap();
      goToStart(user.role);
    } catch (error) {
      // the slice already puts the server's message in `error`, shown below the form
      console.error("Google login failed:", error);
    }
  };

  const message = formError || error;

  return (
    <>
      <VideoBackground src={VIDEO_SRC} />

      <div className={styles.page}>
        <div className={styles.container}>
          <NavLink to="/home" className={styles.logo}>
            Vacancy Hotels
          </NavLink>

          <div className={styles.welcomeText}>
            <p className={styles.subtitle}>
              {mode === "admin"
                ? "Manage hotels, rooms and reservations."
                : "Sign in to book your next stay."}
            </p>
          </div>

          {/* Guest / Admin switch */}
          <div
            className={extra.toggle}
            role="tablist"
            aria-label="Account type"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === "client"}
              className={`${extra.toggleButton} ${
                mode === "client" ? extra.toggleActive : ""
              }`}
              onClick={() => changeMode("client")}
            >
              Guest
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "admin"}
              className={`${extra.toggleButton} ${
                mode === "admin" ? extra.toggleActive : ""
              }`}
              onClick={() => changeMode("admin")}
            >
              Admin
            </button>
          </div>

          <form className={styles.card} onSubmit={handleSubmit}>
            <Input
              id="email"
              name="email"
              label="Email address"
              type="email"
              value={form.email}
              onChange={handleChange}
              required
            />
            <Input
              id="password"
              name="password"
              label="Password"
              type="password"
              value={form.password}
              onChange={handleChange}
              required
            />

            {message && (
              <p className={styles.error} role="alert">
                {message}
              </p>
            )}

            <Button
              type="submit"
              disabled={isLoading}
              className={styles.submit}
            >
              {isLoading ? "Signing in..." : "Sign in"}
            </Button>

            {/* Google is for guests only */}
            {mode === "client" && (
              <>
                {/* OAUTH UI: order is now Sign in → "or" → Google → New here,
                    so the divider sits between the two ways to sign in */}
                <div className={extra.divider}>
                  <span>or</span>
                </div>

                {/* OAUTH UI: full-width white button, like the reference design.
                    Only rendered when a real client ID is configured */}
                <div ref={googleWrapRef} className={extra.googleWrap}>
                  {GOOGLE_ENABLED && (
                    <GoogleLogin
                      onSuccess={handleGoogle}
                      onError={() =>
                        setFormError("Google sign-in failed. Please try again.")
                      }
                      theme="outline"
                      shape="rectangular"
                      size="large"
                      text="signin_with"
                      logo_alignment="center"
                      width={String(googleWidth)}
                    />
                  )}
                </div>

                {/* OAUTH UI: while developing, show why the button is missing */}
                {!GOOGLE_ENABLED && import.meta.env.DEV && (
                  <p className={extra.googleHint}>
                    Google sign-in is off. Add your real client ID to{" "}
                    <code>VITE_GOOGLE_CLIENT_ID</code> in <code>frontend/.env</code>{" "}
                    and restart <code>npm run dev</code>.
                  </p>
                )}

                <p className={styles.registerText}>
                  New here?{" "}
                  <NavLink to="/register" className={styles.registerLink}>
                    Create an account
                  </NavLink>
                </p>
              </>
            )}
          </form>
        </div>
      </div>
    </>
  );
}

export default Login;