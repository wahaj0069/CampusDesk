import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import useAuth from "../hooks/useAuth";
import { formatRole } from "../utils/formatters";

const STORAGE_KEY = "campusdesk_preferences";

const defaultPreferences = {
    density: "comfortable",
    reducedMotion: false
};

function loadPreferences() {
    try {
        const saved = JSON.parse(
            localStorage.getItem(STORAGE_KEY)
        );

        return {
            density: saved?.density === "compact"
                ? "compact"
                : "comfortable",
            reducedMotion: saved?.reducedMotion === true
        };
    } catch {
        return { ...defaultPreferences };
    }
}

function applyPreferences(preferences) {
    document.documentElement.dataset.density =
        preferences.density;

    document.documentElement.dataset.reducedMotion =
        String(preferences.reducedMotion);
}

applyPreferences(loadPreferences());

export default function Settings() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const [preferences, setPreferences] = useState(
        loadPreferences
    );

    const [success, setSuccess] = useState("");
    const [error, setError] = useState("");
    const [confirmLogout, setConfirmLogout] = useState(false);

    function changePreference(name, value) {
        setPreferences(previous => ({
            ...previous,
            [name]: value
        }));

        setSuccess("");
        setError("");
    }

    function savePreferences(event) {
        event.preventDefault();

        setError("");
        setSuccess("");

        try {
            localStorage.setItem(
                STORAGE_KEY,
                JSON.stringify(preferences)
            );

            applyPreferences(preferences);

            setSuccess("Your preferences have been saved.");
        } catch {
            setError(
                "Unable to save preferences in this browser."
            );
        }
    }

    function resetPreferences() {
        setError("");
        setSuccess("");

        try {
            localStorage.removeItem(STORAGE_KEY);

            const defaults = { ...defaultPreferences };

            setPreferences(defaults);
            applyPreferences(defaults);

            setSuccess("Default preferences restored.");
        } catch {
            setError("Unable to reset browser preferences.");
        }
    }

    function handleLogout() {
        logout();

        navigate("/login", {
            replace: true
        });
    }

    return (
        <div className="page settings-page">
            <div className="page-heading">
                <div>
                    <span className="page-eyebrow">
                        WORKSPACE CONFIGURATION
                    </span>

                    <h1>Settings</h1>

                    <p>
                        Manage your workspace preferences and
                        account session.
                    </p>
                </div>
            </div>

            {error && (
                <div className="alert alert-error" role="alert">
                    {error}
                </div>
            )}

            {success && (
                <div className="alert alert-success" role="status">
                    {success}
                </div>
            )}

            <div className="settings-grid">
                <section className="content-card">
                    <div className="card-heading">
                        <div>
                            <h2>Display preferences</h2>

                            <p>
                                Personalise the appearance of
                                your workspace.
                            </p>
                        </div>
                    </div>

                    <form
                        className="standard-form"
                        onSubmit={savePreferences}
                    >
                        <div className="setting-row">
                            <div className="setting-description">
                                <label htmlFor="display-density">
                                    Display density
                                </label>

                                <p>
                                    Adjust the spacing of tables
                                    and workspace content.
                                </p>
                            </div>

                            <select
                                id="display-density"
                                value={preferences.density}
                                onChange={event =>
                                    changePreference(
                                        "density",
                                        event.target.value
                                    )
                                }
                            >
                                <option value="comfortable">
                                    Comfortable
                                </option>

                                <option value="compact">
                                    Compact
                                </option>
                            </select>
                        </div>

                        <div className="setting-row">
                            <div className="setting-description">
                                <label htmlFor="reduced-motion">
                                    Reduce motion
                                </label>

                                <p>
                                    Minimise decorative animations
                                    and interface transitions.
                                </p>
                            </div>

                            <label className="toggle-switch">
                                <input
                                    id="reduced-motion"
                                    type="checkbox"
                                    role="switch"
                                    checked={
                                        preferences.reducedMotion
                                    }
                                    onChange={event =>
                                        changePreference(
                                            "reducedMotion",
                                            event.target.checked
                                        )
                                    }
                                />

                                <span
                                    className="toggle-track"
                                    aria-hidden="true"
                                />
                            </label>
                        </div>

                        <small className="field-hint">
                            Display preferences are stored locally
                            in your browser.
                        </small>

                        <div className="form-actions">
                            <button
                                type="button"
                                className="btn btn-secondary"
                                onClick={resetPreferences}
                            >
                                Restore defaults
                            </button>

                            <button
                                type="submit"
                                className="btn btn-primary"
                            >
                                Save preferences
                            </button>
                        </div>
                    </form>
                </section>

                <section className="content-card">
                    <div className="card-heading">
                        <div>
                            <h2>Account and session</h2>

                            <p>
                                Manage your current authenticated session.
                            </p>
                        </div>
                    </div>

                    <div className="detail-items">
                        <div className="detail-item">
                            <span>Signed in as</span>
                            <strong>{user.fullName}</strong>
                        </div>

                        <div className="detail-item">
                            <span>Email address</span>
                            <strong>{user.email}</strong>
                        </div>

                        <div className="detail-item">
                            <span>Access level</span>
                            <strong>
                                {formatRole(user.role)}
                            </strong>
                        </div>

                        <div className="detail-item">
                            <span>Session status</span>
                            <strong className="account-status account-active">
                                Authenticated
                            </strong>
                        </div>
                    </div>

                    <div className="form-actions">
                        <Link
                            to="/profile"
                            className="btn btn-secondary"
                        >
                            Manage profile
                        </Link>

                        <button
                            type="button"
                            className="btn btn-danger"
                            onClick={() => setConfirmLogout(true)}
                        >
                            Sign out
                        </button>
                    </div>

                    {confirmLogout && (
                        <div className="close-confirmation">
                            <h3>End your session?</h3>

                            <p>
                                You will need to sign in again to
                                access your workspace.
                            </p>

                            <div className="form-actions">
                                <button
                                    type="button"
                                    className="btn btn-secondary"
                                    onClick={() =>
                                        setConfirmLogout(false)
                                    }
                                >
                                    Cancel
                                </button>

                                <button
                                    type="button"
                                    className="btn btn-danger"
                                    onClick={handleLogout}
                                >
                                    Confirm sign out
                                </button>
                            </div>
                        </div>
                    )}
                </section>

                <section className="content-card">
                    <div className="card-heading">
                        <div>
                            <h2>Privacy and data</h2>

                            <p>
                                Information about your workspace data.
                            </p>
                        </div>
                    </div>

                    <div className="settings-information">
                        <h3>Account information</h3>

                        <p>
                            Your account details and incident records
                            are stored in the CampusDesk database.
                        </p>

                        <h3>Browser storage</h3>

                        <p>
                            Your authentication token is stored for
                            the browser session. Display preferences
                            remain available on this browser after
                            signing out.
                        </p>

                        <h3>Access permissions</h3>

                        <p>
                            Access to incident records and administrative
                            functions depends on your assigned account role.
                        </p>

                        <h3>Incident records</h3>

                        <p>
                            Changes to incident records are recorded
                            in the incident activity history.
                        </p>
                    </div>
                </section>

                <section className="content-card">
                    <div className="card-heading">
                        <div>
                            <h2>About CampusDesk</h2>

                            <p>
                                Campus IT Service & Incident Management
                            </p>
                        </div>
                    </div>

                    <div className="settings-information">
                        <p>
                            CampusDesk provides a central platform for
                            reporting technical issues, managing support
                            requests and monitoring incident resolution.
                        </p>
                    </div>

                    <div className="detail-items">
                        <div className="detail-item">
                            <span>Application</span>
                            <strong>CampusDesk</strong>
                        </div>

                        <div className="detail-item">
                            <span>Frontend</span>
                            <strong>React & Vite</strong>
                        </div>

                        <div className="detail-item">
                            <span>Backend</span>
                            <strong>Node.js & Express</strong>
                        </div>

                        <div className="detail-item">
                            <span>Database</span>
                            <strong>MongoDB</strong>
                        </div>

                        <div className="detail-item">
                            <span>Developer</span>
                            <strong>Wahaj Ibn E Zahid</strong>
                        </div>

                        <div className="detail-item">
                            <span>Copyright</span>
                            <strong>
                                © {new Date().getFullYear()} CampusDesk
                            </strong>
                        </div>
                    </div>
                </section>
            </div>
        </div>
    );
}