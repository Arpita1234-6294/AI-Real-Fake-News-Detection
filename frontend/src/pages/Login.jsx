import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../services/api";

function Login() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    email: "",
    password: ""
  });

  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");
    setLoading(true);

    try {
      // Backend expects exact payload keys: { email, password }
      const response = await api.post("/auth/login", {
        email: formData.email.trim(),
        password: formData.password
      });

      // Seamlessly capture token from either res.data.token or res.data.data.token
      const token = response.data?.token || response.data?.data?.token;
      const user = response.data?.user || response.data?.data?.user;

      if (!token) {
        throw new Error("Authentication response did not contain a valid token.");
      }

      localStorage.setItem("token", token);
      if (user) {
        localStorage.setItem("user", JSON.stringify(user));
      }

      window.dispatchEvent(new Event("authChange"));

      setMessage("Login successful!");
      navigate("/analyzer");

    } catch (error) {
      setMessage(
        error.response?.data?.message ||
        error.message ||
        "Login failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="login-container auth-page">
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
              Stay informed.
              <br />
              <span>Stay aware.</span>
            </h1>

            <p>
              Analyze news using artificial intelligence
              and explore a smarter way to identify
              potentially misleading information.
            </p>

            <div className="auth-brand-features">
              <div>
                <span className="auth-feature-check">✓</span>
                AI-powered news analysis
              </div>

              <div>
                <span className="auth-feature-check">✓</span>
                Review your analysis history
              </div>

              <div>
                <span className="auth-feature-check">✓</span>
                Simple and easy-to-use interface
              </div>
            </div>

          </div>
        </section>

        {/* RIGHT LOGIN FORM */}
        <section className="auth-form-panel">

          <form
            className="login-form"
            onSubmit={handleSubmit}
          >
            <span className="auth-form-tag">
              WELCOME BACK
            </span>

            <h2>Login to your account</h2>

            <p className="auth-form-subtitle">
              Enter your details to continue to
              NewsVerify AI.
            </p>

            <label htmlFor="login-email">
              Email Address
            </label>

            <input
              id="login-email"
              type="email"
              name="email"
              placeholder="Enter your email"
              autoComplete="email"
              value={formData.email}
              onChange={handleChange}
              required
            />

            <label htmlFor="login-password">
              Password
            </label>

            <div className="auth-password-field">
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                name="password"
                placeholder="Enter your password"
                autoComplete="current-password"
                value={formData.password}
                onChange={handleChange}
                required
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

            <button
              type="submit"
              className="auth-submit-btn"
              disabled={loading}
            >
              {loading
                ? "Logging in..."
                : "Login to NewsVerify AI →"}
            </button>

            {message && (
              <p
                className="form-message"
                role="status"
              >
                {message}
              </p>
            )}

            <p className="auth-switch-text">
              Don't have an account?{" "}
              <Link to="/register">
                Create an account
              </Link>
            </p>

          </form>

        </section>
      </div>
    </main>
  );
}

export default Login;