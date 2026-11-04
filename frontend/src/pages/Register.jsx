import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../services/api";

function Register() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: ""
  });

  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const handleChange = (e) => {
    setFormData((previous) => ({
      ...previous,
      [e.target.name]: e.target.value
    }));
  };

  const passwordsMatch =
    formData.confirmPassword.length > 0 &&
    formData.password === formData.confirmPassword;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");
    setMessageType("");

    if (formData.password.length < 8) {
      setMessage("Password must contain at least 8 characters.");
      setMessageType("error");
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setMessage("Passwords do not match!");
      setMessageType("error");
      return;
    }

    setLoading(true);

    try {
      // Backend expects exact payload keys: { name, email, password }
      const payload = {
        name: formData.name.trim(),
        email: formData.email.trim(),
        password: formData.password
      };

      const response = await api.post("/auth/register", payload);

      // Support capturing token if returned on registration
      const token = response.data?.token || response.data?.data?.token;
      if (token) {
        localStorage.setItem("token", token);
        const user = response.data?.user || response.data?.data?.user;
        if (user) {
          localStorage.setItem("user", JSON.stringify(user));
        }
      }

      setMessage(
        response.data?.message || "Account created successfully!"
      );
      setMessageType("success");

      setTimeout(() => {
        navigate("/login");
      }, 1500);

    } catch (error) {
      setMessage(
        error.response?.data?.message ||
        "Registration failed. Please try again."
      );
      setMessageType("error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="register-container auth-page">
      <div className="auth-layout">

        {/* LEFT BRANDING PANEL */}
        <section className="auth-brand">
          <div className="auth-brand-content">

            <div className="auth-brand-logo">
              <span className="auth-logo-icon">✦</span>
              <span>NewsVerify AI</span>
            </div>

            <span className="auth-brand-tag">
              AI-POWERED NEWS VERIFICATION
            </span>

            <h1>
              Discover the truth.
              <br />
              <span>Stay informed.</span>
            </h1>

            <p>
              Join NewsVerify AI and explore a smarter
              way to analyze news using Artificial
              Intelligence and Machine Learning.
            </p>

            <div className="auth-brand-features">
              <div>
                <span className="auth-feature-check">✓</span>
                AI-powered news analysis
              </div>

              <div>
                <span className="auth-feature-check">✓</span>
                Save and review your analysis history
              </div>

              <div>
                <span className="auth-feature-check">✓</span>
                Simple and user-friendly dashboard
              </div>
            </div>

          </div>
        </section>

        {/* RIGHT REGISTRATION FORM */}
        <section className="auth-form-panel">

          <form
            className="register-form"
            onSubmit={handleSubmit}
          >
            <span className="auth-form-tag">
              GET STARTED
            </span>

            <h2>Create your account</h2>

            <p className="auth-form-subtitle">
              Join NewsVerify AI and start analyzing news.
            </p>

            <label htmlFor="register-name">
              Full Name
            </label>

            <input
              id="register-name"
              type="text"
              name="name"
              placeholder="Enter your full name"
              autoComplete="name"
              value={formData.name}
              onChange={handleChange}
              required
            />

            <label htmlFor="register-email">
              Email Address
            </label>

            <input
              id="register-email"
              type="email"
              name="email"
              placeholder="Enter your email"
              autoComplete="email"
              value={formData.email}
              onChange={handleChange}
              required
            />

            <label htmlFor="register-password">
              Password
            </label>

            <div className="auth-password-field">
              <input
                id="register-password"
                type={showPassword ? "text" : "password"}
                name="password"
                placeholder="Create a password"
                autoComplete="new-password"
                value={formData.password}
                onChange={handleChange}
                required
                minLength={8}
              />

              <button
                type="button"
                className="auth-password-toggle"
                onClick={() =>
                  setShowPassword(!showPassword)
                }
                aria-label={
                  showPassword
                    ? "Hide password"
                    : "Show password"
                }
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>

            <p className="auth-password-hint">
              Use at least 8 characters.
            </p>

            <label htmlFor="register-confirm">
              Confirm Password
            </label>

            <div className="auth-password-field">
              <input
                id="register-confirm"
                type={
                  showConfirmPassword ? "text" : "password"
                }
                name="confirmPassword"
                placeholder="Confirm your password"
                autoComplete="new-password"
                value={formData.confirmPassword}
                onChange={handleChange}
                required
              />

              <button
                type="button"
                className="auth-password-toggle"
                onClick={() =>
                  setShowConfirmPassword(
                    !showConfirmPassword
                  )
                }
                aria-label={
                  showConfirmPassword
                    ? "Hide confirm password"
                    : "Show confirm password"
                }
              >
                {showConfirmPassword ? "Hide" : "Show"}
              </button>
            </div>

            {formData.confirmPassword && (
              <p
                className={
                  passwordsMatch
                    ? "auth-match-success"
                    : "auth-match-error"
                }
              >
                {passwordsMatch
                  ? "✓ Passwords match"
                  : "Passwords do not match"}
              </p>
            )}

            <button
              type="submit"
              className="auth-submit-btn"
              disabled={loading}
            >
              {loading
                ? "Creating Account..."
                : "Create Account →"}
            </button>

            {message && (
              <p
                className={`form-message ${messageType}`}
                role="status"
              >
                {message}
              </p>
            )}

            <p className="auth-switch-text">
              Already have an account?{" "}
              <Link to="/login">
                Login here
              </Link>
            </p>

          </form>

        </section>
      </div>
    </main>
  );
}

export default Register;
