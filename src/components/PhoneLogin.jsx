import React, { useState, useRef, useEffect } from "react";
import {
  RecaptchaVerifier,
  signInWithPhoneNumber,
  signOut
} from "firebase/auth";

import { auth } from "../firebase";

export default function PhoneLogin({ request, onSession }) {
  const [mode, setMode] = useState("login");
  const [step, setStep] = useState("phone");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [confirmation, setConfirmation] = useState(null);
  const [idToken, setIdToken] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const verifier = useRef(null);

  useEffect(() => {
    return () => {
      if (verifier.current) {
        verifier.current.clear();
        verifier.current = null;
      }
    };
  }, []);

  function changeMode(next) {
    setMode(next);
    setStep("phone");
    setPhone("");
    setOtp("");
    setPin("");
    setConfirmPin("");
    setConfirmation(null);
    setIdToken("");
    setError("");

    if (verifier.current) {
      verifier.current.clear();
      verifier.current = null;
    }
  }

  async function sendOTP(e) {
    e.preventDefault();
    setError("");

    if (!/^[6-9][0-9]{9}$/.test(phone)) {
      setError("Enter a valid 10-digit Indian mobile number.");
      return;
    }

    setBusy(true);

    try {
      if (verifier.current) {
        verifier.current.clear();
        verifier.current = null;
      }

      verifier.current = new RecaptchaVerifier(
        auth,
        "recaptcha-container",
        { size: "normal" }
      );

      const result = await signInWithPhoneNumber(
        auth,
        "+91" + phone,
        verifier.current
      );

      setConfirmation(result);
      setStep("otp");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function verifyOTP(e) {
    e.preventDefault();
    setError("");
    setBusy(true);

    try {
      if (!confirmation) {
        throw new Error("Please request an OTP first.");
      }

      const result = await confirmation.confirm(otp);
      const token = await result.user.getIdToken();

      setIdToken(token);
      setStep("newPin");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function login(e) {
    e.preventDefault();
    setError("");
    setBusy(true);

    try {
      const session = await request("/phone/login", {
        method: "POST",
        body: {
          phone: "+91" + phone,
          pin
        }
      });

      onSession(session);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function savePin(e) {
    e.preventDefault();
    setError("");

    if (pin !== confirmPin) {
      setError("PINs do not match.");
      return;
    }

    setBusy(true);

    try {
      if (mode === "register") {
        const session = await request("/phone/register", {
          method: "POST",
          body: {
            id_token: idToken,
            pin
          }
        });

        await signOut(auth);
        onSession(session);
      } else {
        await request("/phone/reset-pin", {
          method: "POST",
          body: {
            id_token: idToken,
            new_pin: pin
          }
        });

        await signOut(auth);
        changeMode("login");
        setError("PIN changed. Please log in.");
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function pinInput(value, setter, placeholder) {
    return (
      <input
        type="password"
        inputMode="numeric"
        maxLength={4}
        pattern="[0-9]{4}"
        autoComplete="off"
        placeholder={placeholder}
        value={value}
        onChange={(e) =>
          setter(e.target.value.replace(/\D/g, ""))
        }
        required
      />
    );
  }

  return (
    <main className="gallery-login">
      <section className="login-card">
        <div className="gold-logo">◈</div>

        <h1>VaultSpace</h1>

        <p className="login-description">
          YOUR PRIVATE DIGITAL GALLERY
        </p>

        {step === "phone" && (
          <>
            <h2>
              {mode === "register"
                ? "Create Gallery"
                : mode === "forgot"
                ? "Forgot PIN"
                : "Login"}
            </h2>

            <form onSubmit={mode === "login" ? login : sendOTP}>
              <label>
                Mobile number (+91)
                <input
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  placeholder="Enter mobile number"
                  value={phone}
                  maxLength={10}
                  pattern="[6-9][0-9]{9}"
                  onChange={(e) =>
                    setPhone(e.target.value.replace(/\D/g, ""))
                  }
                  required
                />
              </label>

              {mode === "login" && (
                <label>
                  4-digit PIN
                  {pinInput(pin, setPin, "••••")}
                </label>
              )}

              <div id="recaptcha-container" />

              <button className="gold-button" disabled={busy}>
                {busy
                  ? "Please wait..."
                  : mode === "login"
                  ? "Open Gallery →"
                  : "Send OTP"}
              </button>
            </form>

            {mode === "login" ? (
              <>
                <button className="create-link"
                  onClick={() => changeMode("forgot")}>
                  Forgot PIN?
                </button>

                <button className="create-link"
                  onClick={() => changeMode("register")}>
                  Create new gallery
                </button>
              </>
            ) : (
              <button className="create-link"
                onClick={() => changeMode("login")}>
                Back to login
              </button>
            )}
          </>
        )}

        {step === "otp" && (
          <form onSubmit={verifyOTP}>
            <h2>Verify OTP</h2>
            <p>Enter the SMS code sent to +91 {phone}</p>

            <label>
              SMS OTP
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                pattern="[0-9]{6}"
                value={otp}
                onChange={(e) =>
                  setOtp(e.target.value.replace(/\D/g, ""))
                }
                placeholder="Enter 6-digit OTP"
                required
              />
            </label>

            <button className="gold-button" disabled={busy}>
              {busy ? "Verifying..." : "Verify OTP"}
            </button>

            <button type="button" className="create-link"
              onClick={() => changeMode(mode)}>
              Change number / request again
            </button>
          </form>
        )}

        {step === "newPin" && (
          <form onSubmit={savePin}>
            <h2>Create new PIN</h2>

            <label>
              New 4-digit PIN
              {pinInput(pin, setPin, "••••")}
            </label>

            <label>
              Confirm PIN
              {pinInput(confirmPin, setConfirmPin, "••••")}
            </label>

            <button className="gold-button" disabled={busy}>
              {busy
                ? "Saving..."
                : mode === "register"
                ? "Create Gallery"
                : "Reset PIN"}
            </button>
          </form>
        )}

        {error && <p className="login-error">{error}</p>}
      </section>
    </main>
  );
}