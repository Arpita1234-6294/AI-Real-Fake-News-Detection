
import { Link } from "react-router-dom";

function Home() {
  const isLoggedIn = !!localStorage.getItem("token");

  return (
    <main className="home-page">

      {/* HERO SECTION */}
      <section className="home-hero" id="home">
        <div className="home-hero-content">

          <span className="home-tag">
            ✦ AI-POWERED NEWS VERIFICATION
          </span>

          <h1>
            Think Before
            <br />
            <span>You Believe.</span>
          </h1>

          <p>
            In a world full of information, knowing what
            to trust matters. NewsVerify AI helps you
            identify potentially fake or misleading news
            using Artificial Intelligence and Machine Learning.
          </p>

          <div className="home-hero-actions">
            <Link
              to={isLoggedIn ? "/analyzer" : "/login"}
              className="home-primary-btn"
            >
              {isLoggedIn ? "Analyze News →" : "Get Started →"}
            </Link>

            <a href="#about" className="home-secondary-btn">
              Learn More
            </a>
          </div>

          <div className="home-hero-note">
            <span>✓ Easy to Use</span>
            <span>✓ AI-Powered</span>
            <span>✓ Save Analysis History</span>
          </div>

        </div>

        <div className="home-hero-visual">
          <div className="home-preview-card">

            <div className="home-preview-top">
              <span className="home-preview-logo">
                ✦ NewsVerify AI
              </span>
              <span className="home-preview-status">
                AI Analysis
              </span>
            </div>

            <div className="home-preview-content">
              <div className="home-preview-icon">
                📰
              </div>

              <h3>News Verification</h3>
              <p>
                Paste a news headline or article
                to begin analysis.
              </p>

              <div className="home-preview-lines">
                <span></span>
                <span></span>
                <span></span>
              </div>

              <div className="home-preview-result">
                <span>AI-powered detection</span>
                <span>✦</span>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* FEATURES SECTION */}
      <section className="home-features">

        <div className="home-section-heading">
          <span className="home-section-tag">
            WHY CHOOSE US
          </span>

          <h2>Smarter Ways to Verify News</h2>

          <p>
            Explore the tools that make news analysis
            simple and accessible.
          </p>
        </div>

        <div className="home-feature-grid">

          <div className="home-feature-card">
            <div className="home-feature-icon">🛡️</div>
            <h3>AI-Based Detection</h3>
            <p>
              Analyze news content using a trained
              machine learning model to identify
              potentially misleading information.
            </p>
          </div>

          <div className="home-feature-card">
            <div className="home-feature-icon">⚡</div>
            <h3>Quick Analysis</h3>
            <p>
              Enter a headline or article and
              receive a prediction through a
              simple, user-friendly interface.
            </p>
          </div>

          <div className="home-feature-card">
            <div className="home-feature-icon">📊</div>
            <h3>Analysis History</h3>
            <p>
              Access your previous news analyses
              and review saved predictions
              whenever you need them.
            </p>
          </div>

        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="home-steps">

        <div className="home-section-heading">
          <span className="home-section-tag">
            SIMPLE PROCESS
          </span>

          <h2>How NewsVerify AI Works</h2>

          <p>
            Get started in three simple steps.
          </p>
        </div>

        <div className="home-steps-grid">

          <div className="home-step">
            <span className="home-step-number">01</span>
            <h3>Create an Account</h3>
            <p>
              Register or log in to access
              the News Analyzer.
            </p>
          </div>

          <div className="home-step">
            <span className="home-step-number">02</span>
            <h3>Enter News</h3>
            <p>
              Paste a news headline or complete
              article into the input box.
            </p>
          </div>

          <div className="home-step">
            <span className="home-step-number">03</span>
            <h3>Review Results</h3>
            <p>
              View the AI prediction and revisit
              your saved analysis history.
            </p>
          </div>

        </div>
      </section>

      {/* ABOUT SECTION */}
      <section className="home-about" id="about">

        <div className="home-about-content">
          <span className="home-section-tag">
            ABOUT OUR PROJECT
          </span>

          <h2>Building Awareness Through AI</h2>

          <p>
            NewsVerify AI is a web application
            designed to help users identify
            potentially fake or misleading news
            using Machine Learning.
          </p>

          <p>
            Our goal is to make news analysis
            accessible and encourage people
            to verify information before
            sharing or believing it.
          </p>

          <p className="home-about-disclaimer">
            AI predictions are not definitive fact checks.
            Always confirm important claims using
            reliable sources.
          </p>
        </div>

      </section>

      {/* FINAL CALL TO ACTION */}
      <section className="home-cta">
        <h2>Ready to Analyze News?</h2>

        <p>
          Start exploring AI-powered news verification.
        </p>

        <Link
          to={isLoggedIn ? "/analyzer" : "/login"}
          className="home-primary-btn"
        >
          {isLoggedIn ? "Go to Analyzer →" : "Get Started Now →"}
        </Link>
      </section>

    </main>
  );
}

export default Home;
