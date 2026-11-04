
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

function Navbar() {
  const navigate = useNavigate();

  const [isLoggedIn, setIsLoggedIn] = useState(
    () => !!localStorage.getItem("token")
  );

  useEffect(() => {
    const updateAuth = () => {
      setIsLoggedIn(!!localStorage.getItem("token"));
    };

    window.addEventListener("authChange", updateAuth);

    return () => {
      window.removeEventListener("authChange", updateAuth);
    };
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("token");
    setIsLoggedIn(false);
    navigate("/login");
  };

  return (
    <nav className="navbar sticky top-0 left-0 w-full z-50">
      <Link to="/" className="navbar-brand flex items-center gap-2.5 text-white no-underline">
        <img
          src="/favicon.svg"
          alt="NewsVerify AI Logo"
          className="w-8 h-8 rounded-lg shadow-sm shrink-0"
          width="32"
          height="32"
        />
        <h2 className="text-xl font-bold tracking-tight text-white m-0">NewsVerify AI</h2>
      </Link>

<div className="nav-links">
  {isLoggedIn ? (
    <>
      <Link to="/analyzer">Analyzer</Link>
      <Link to="/history">History</Link>

      <button
        type="button"
        className="nav-logout"
        onClick={handleLogout}
      >
        Logout
      </button>
    </>
  ) : (
    <>
      <Link to="/">Home</Link>
      <Link to="/login">Login</Link>
      <Link to="/register">Register</Link>
    </>
  )}
</div>


    </nav>
  );
}

export default Navbar;
