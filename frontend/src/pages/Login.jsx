import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import useAuth from "../hooks/useAuth";
import LoadingState from "../components/LoadingState";
import logo from "../assets/logo.svg";

export default function Login() {
    const { login, isAuthenticated, loading } = useAuth();

    const [form, setForm] = useState({
        email: "",
        password: ""
    });

    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    function handleChange(event) {
        const { name, value } = event.target;

        setForm(previous => ({
            ...previous,
            [name]: value
        }));
    }

    async function handleSubmit(event) {
        event.preventDefault();

        if (submitting) {
            return;
        }

        setError("");
        setSubmitting(true);

        try {
            await login({
                email: form.email.trim(),
                password: form.password
            });
        } catch (error) {
            setError(error.message);
        } finally {
            setSubmitting(false);
        }
    }

    if (loading) {
        return <LoadingState fullPage />;
    }

    if (isAuthenticated) {
        return (
            <Navigate
                to="/dashboard"
                replace
                state={null}
            />
        );
    }

    return (
        <div className="auth-page">
            <section className="auth-visual">
                <div className="auth-brand">
                    <img src={logo} alt="" />
                    <span>CampusDesk</span>
                </div>

                <div className="auth-visual-content">
                    <span className="auth-eyebrow">
                        CAMPUS IT SERVICES
                    </span>

                    <h1>
                        Better support.
                        <br />
                        Connected campus.
                    </h1>

                    <p>
                        A central workspace for reporting, managing
                        and resolving campus IT incidents.
                    </p>

                    <div className="auth-features">
                        <div>
                            <span>01</span>
                            Report technical issues
                        </div>

                        <div>
                            <span>02</span>
                            Track incident progress
                        </div>

                        <div>
                            <span>03</span>
                            Connect with IT support
                        </div>
                    </div>
                </div>

                <div className="auth-visual-footer">
                    Campus IT Service & Incident Management
                </div>
            </section>

            <section className="auth-form-section">
                <div className="auth-form-container">
                    <div className="auth-form-heading">
                        <span className="auth-eyebrow">
                            YOUR WORKSPACE
                        </span>

                        <h2>Welcome back</h2>

                        <p>
                            Sign in to access your CampusDesk account.
                        </p>
                    </div>

                    {error && (
                        <div className="alert alert-error" role="alert">
                            {error}
                        </div>
                    )}

                    <form
                        className="auth-form"
                        onSubmit={handleSubmit}
                    >
                        <div className="form-group">
                            <label htmlFor="email">
                                Email address
                            </label>

                            <input
                                id="email"
                                name="email"
                                type="email"
                                placeholder="Enter your email address"
                                value={form.email}
                                onChange={handleChange}
                                autoComplete="email"
                                disabled={submitting}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="password">
                                Password
                            </label>

                            <div className="password-field">
                                <input
                                    id="password"
                                    name="password"
                                    type={showPassword ? "text" : "password"}
                                    placeholder="Enter your password"
                                    value={form.password}
                                    onChange={handleChange}
                                    autoComplete="current-password"
                                    disabled={submitting}
                                    required
                                />

                                <button
                                    type="button"
                                    className="password-toggle"
                                    aria-controls="password"
                                    aria-label={
                                        showPassword
                                            ? "Hide password"
                                            : "Show password"
                                    }
                                    onClick={() =>
                                        setShowPassword(value => !value)
                                    }
                                >
                                    {showPassword ? "Hide" : "Show"}
                                </button>
                            </div>
                        </div>

                        <button
                            type="submit"
                            className="btn btn-primary auth-submit"
                            disabled={submitting}
                        >
                            {submitting ? "Signing in..." : "Sign in"}
                        </button>
                    </form>

                    <div className="auth-switch">
                        Don't have an account?{" "}
                        <Link to="/register">
                            Create an account
                        </Link>
                    </div>

                    <div className="auth-security">
                        Authorised campus users only
                    </div>
                </div>

                <footer className="auth-footer">
                    <span>
                        © {new Date().getFullYear()} CampusDesk
                    </span>

                    <span>
                        Developed by Wahaj Ibn E Zahid
                    </span>
                </footer>
            </section>
        </div>
    );
}