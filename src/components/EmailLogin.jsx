import React, { useState } from "react";

export default function EmailLogin({ request, onSession }) {
  const [mode, setMode] = useState("login");
  const [step, setStep] = useState("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [verificationToken, setVerificationToken] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function changeMode(next) {
    setMode(next);
    setStep("email");
    setOtp("");
    setPin("");
    setConfirmPin("");
    setVerificationToken("");
    setError("");
  }

  async function sendOTP(e) {
    e.preventDefault();
    setError("");
    setBusy(true);

    try {
      await request("/email/send-otp", {
        method: "POST",
        body: {
          email: email.trim().toLowerCase(),
          purpose: mode
        }
      });

      setOtp("");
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
      const result = await request("/email/verify-otp", {
        method: "POST",
        body: {
          email: email.trim().toLowerCase(),
          otp,
          purpose: mode 
        }
      });

      setVerificationToken(result.verification_token);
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
      const session = await request("/email/login", {
        method: "POST",
        body: {
          email: email.trim().toLowerCase(),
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
      const result = await request(
        mode === "register"
          ? "/email/register"
          : "/email/reset-pin",
        {
          method: "POST",
          body: {
            verification_token: verificationToken,
            pin
          }
        }
      );

      if (mode === "register") {
        onSession(result);
      } else {
        changeMode("login");
        setError("PIN changed. Please log in.");
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function pinInput(value, setter) {
    return (
      <input
        type="password"
        inputMode="numeric"
        maxLength={4}
        pattern="[0-9]{4}"
        placeholder="••••"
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

        {step === "email" && (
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
                Email address
                <input
                  type="email"
                  placeholder="Enter your email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </label>

              {mode === "login" && (
                <label>
                  4-digit PIN
                  {pinInput(pin, setPin)}
                </label>
              )}

              <button className="gold-button" disabled={busy}>
                {busy
                  ? "Please wait..."
                  : mode === "login"
                  ? "Open Gallery →"
                  : "Send Email OTP"}
              </button>
            </form>

            {mode === "login" ? (
              <>
                <button
                  className="create-link"
                  onClick={() => changeMode("forgot")}
                >
                  Forgot PIN?
                </button>

                <button
                  className="create-link"
                  onClick={() => changeMode("register")}
                >
                  Create new gallery
                </button>
              </>
            ) : (
              <button
                className="create-link"
                onClick={() => changeMode("login")}
              >
                Back to login
              </button>
            )}
          </>
        )}

        {step === "otp" && (
          <form onSubmit={verifyOTP}>
            <h2>Verify Email</h2>

            <p>Enter the OTP sent to {email}</p>

            <label>
              Email OTP
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                pattern="[0-9]{6}"
                placeholder="Enter 6-digit OTP"
                value={otp}
                onChange={(e) =>
                  setOtp(e.target.value.replace(/\D/g, ""))
                }
                required
              />
            </label>

            <button className="gold-button" disabled={busy}>
              {busy ? "Verifying..." : "Verify OTP"}
            </button>

            <button
              type="button"
              className="create-link"
              onClick={() => changeMode(mode)}
            >
              Change email / request again
            </button>
          </form>
        )}

        {step === "newPin" && (
          <form onSubmit={savePin}>
            <h2>Create New PIN</h2>

            <label>
              New 4-digit PIN
              {pinInput(pin, setPin)}
            </label>

            <label>
              Confirm PIN
              {pinInput(confirmPin, setConfirmPin)}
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