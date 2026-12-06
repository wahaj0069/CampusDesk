import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import useAuth from "../hooks/useAuth";
import LoadingState from "../components/LoadingState";
import logo from "../assets/logo.svg";

export default function Register() {
    const { register, isAuthenticated, loading } = useAuth();

    const [form, setForm] = useState({
        fullName: "",
        email: "",
        department: "",
        phone: "",
        password: "",
        confirmPassword: ""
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
        setError("");

        if (form.password !== form.confirmPassword) {
            setError("Passwords do not match.");
            return;
        }

        if (
            form.password.length < 8 ||
            !/[A-Z]/.test(form.password) ||
            !/[a-z]/.test(form.password) ||
            !/[0-9]/.test(form.password)
        ) {
            setError(
                "Password must contain at least eight characters, an uppercase letter, a lowercase letter and a number."
            );
            return;
        }

        if (new TextEncoder().encode(form.password).length > 72) {
            setError("Your password is too long.");
            return;
        }

        setSubmitting(true);

        const details = {
            fullName: form.fullName.trim(),
            email: form.email.trim(),
            password: form.password
        };

        if (form.department.trim()) {
            details.department = form.department.trim();
        }

        if (form.phone.trim()) {
            details.phone = form.phone.trim();
        }

        try {
            await register(details);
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
        return <Navigate to="/dashboard" replace />;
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
                        Your campus.
                        <br />
                        Your support.
                    </h1>

                    <p>
                        Create your personal workspace and access
                        campus IT support from one central platform.
                    </p>

                    <div className="auth-features">
                        <div>
                            <span>01</span>
                            Personal incident dashboard
                        </div>

                        <div>
                            <span>02</span>
                            Incident status notifications
                        </div>

                        <div>
                            <span>03</span>
                            Direct access to technical support
                        </div>
                    </div>
                </div>

                <div className="auth-visual-footer">
                    Campus IT Service & Incident Management
                </div>
            </section>

            <section className="auth-form-section">
                <div className="auth-form-container register-container">
                    <div className="auth-form-heading">
                        <span className="auth-eyebrow">
                            GET STARTED
                        </span>

                        <h2>Create your account</h2>

                        <p>
                            Register to report and manage your IT incidents.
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
                            <label htmlFor="fullName">
                                Full name
                            </label>

                            <input
                                id="fullName"
                                name="fullName"
                                type="text"
                                value={form.fullName}
                                onChange={handleChange}
                                placeholder="Enter your full name"
                                autoComplete="name"
                                minLength={2}
                                maxLength={80}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="email">
                                Email address
                            </label>

                            <input
                                id="email"
                                name="email"
                                type="email"
                                value={form.email}
                                onChange={handleChange}
                                placeholder="Enter your email address"
                                autoComplete="email"
                                required
                            />
                        </div>

                        <div className="form-row">
                            <div className="form-group">
                                <label htmlFor="department">
                                    Department
                                </label>

                                <input
                                    id="department"
                                    name="department"
                                    type="text"
                                    value={form.department}
                                    onChange={handleChange}
                                    placeholder="Optional"
                                />
                            </div>

                            <div className="form-group">
                                <label htmlFor="phone">
                                    Phone number
                                </label>

                                <input
                                    id="phone"
                                    name="phone"
                                    type="tel"
                                    value={form.phone}
                                    onChange={handleChange}
                                    placeholder="Optional"
                                    autoComplete="tel"
                                />
                            </div>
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
                                    value={form.password}
                                    onChange={handleChange}
                                    placeholder="Create a password"
                                    autoComplete="new-password"
                                    aria-describedby="password-help"
                                    minLength={8}
                                    required
                                />

                                <button
                                    type="button"
                                    className="password-toggle"
                                    aria-controls="password confirmPassword"
                                    onClick={() =>
                                        setShowPassword(value => !value)
                                    }
                                >
                                    {showPassword ? "Hide" : "Show"}
                                </button>
                            </div>

                            <small
                                className="field-hint"
                                id="password-help"
                            >
                                At least 8 characters, including uppercase,
                                lowercase and a number.
                            </small>
                        </div>

                        <div className="form-group">
                            <label htmlFor="confirmPassword">
                                Confirm password
                            </label>

                            <input
                                id="confirmPassword"
                                name="confirmPassword"
                                type={showPassword ? "text" : "password"}
                                value={form.confirmPassword}
                                onChange={handleChange}
                                placeholder="Re-enter your password"
                                autoComplete="new-password"
                                required
                            />
                        </div>

                        <button
                            type="submit"
                            className="btn btn-primary auth-submit"
                            disabled={submitting}
                        >
                            {submitting
                                ? "Creating account..."
                                : "Create account"}
                        </button>
                    </form>

                    <div className="auth-switch">
                        Already have an account?{" "}
                        <Link to="/login">
                            Sign in
                        </Link>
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