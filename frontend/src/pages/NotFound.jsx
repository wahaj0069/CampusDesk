import { Link, useNavigate } from "react-router-dom";
import useAuth from "../hooks/useAuth";
import logo from "../assets/logo.svg";

export default function NotFound() {
    const { isAuthenticated } = useAuth();
    const navigate = useNavigate();

    return (
        <div className="not-found-page">
            <div className="not-found-brand">
                <img src={logo} alt="" />
                <strong>CampusDesk</strong>
            </div>

            <div className="not-found-content">
                <span className="not-found-code">
                    404
                </span>

                <div className="not-found-icon">
                    <svg
                        width="85"
                        height="85"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                    >
                        <rect
                            x="3"
                            y="3"
                            width="18"
                            height="18"
                            rx="3"
                        />

                        <path d="M3 8h18" />

                        <circle
                            cx="12"
                            cy="14"
                            r="3"
                        />

                        <path d="m14.2 16.2 2 2" />
                        <path d="M6 5.5h.01M9 5.5h.01" />
                    </svg>
                </div>

                <span className="page-eyebrow">
                    PAGE NOT AVAILABLE
                </span>

                <h1>Page not found</h1>

                <p>
                    The page you are looking for may have been moved,
                    removed or entered incorrectly.
                </p>

                <div className="not-found-actions">
                    <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={() => navigate(-1)}
                    >
                        Go back
                    </button>

                    <Link
                        to={
                            isAuthenticated
                                ? "/dashboard"
                                : "/login"
                        }
                        className="btn btn-primary"
                    >
                        {isAuthenticated
                            ? "Return to dashboard"
                            : "Return to sign in"}
                    </Link>
                </div>
            </div>

            <footer className="not-found-footer">
                © {new Date().getFullYear()} CampusDesk
                — Developed by Wahaj Ibn E Zahid
            </footer>
        </div>
    );
}