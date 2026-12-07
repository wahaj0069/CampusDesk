import { useState } from "react";
import useAuth from "../hooks/useAuth";
import {
    formatDate,
    formatRole,
    getInitials
} from "../utils/formatters";

export default function Profile() {
    const { user, updateProfile } = useAuth();

    const [form, setForm] = useState({
        fullName: user.fullName || "",
        department: user.department || "",
        phone: user.phone || ""
    });

    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    function handleChange(event) {
        const { name, value } = event.target;

        setForm(previous => ({
            ...previous,
            [name]: value
        }));

        setError("");
        setSuccess("");
    }

    function resetForm() {
        setForm({
            fullName: user.fullName || "",
            department: user.department || "",
            phone: user.phone || ""
        });

        setError("");
        setSuccess("");
    }

    async function handleSubmit(event) {
        event.preventDefault();

        setError("");
        setSuccess("");

        const details = {
            fullName: form.fullName.trim(),
            department: form.department.trim(),
            phone: form.phone.trim()
        };

        if (details.fullName.length < 2) {
            setError(
                "Please enter a valid full name."
            );
            return;
        }

        const changes = {};

        Object.entries(details).forEach(([key, value]) => {
            if (value !== (user[key] || "")) {
                changes[key] = value;
            }
        });

        if (Object.keys(changes).length === 0) {
            setError("No changes have been made.");
            return;
        }

        setSaving(true);

        try {
            const account = await updateProfile(changes);

            setForm({
                fullName: account.fullName || "",
                department: account.department || "",
                phone: account.phone || ""
            });

            setSuccess("Your profile has been updated successfully.");
        } catch (error) {
            setError(error.message);
        } finally {
            setSaving(false);
        }
    }

    return (
        <div className="page profile-page">
            <div className="page-heading">
                <div>
                    <span className="page-eyebrow">
                        ACCOUNT MANAGEMENT
                    </span>

                    <h1>My profile</h1>

                    <p>
                        View and update your personal account information.
                    </p>
                </div>
            </div>

            <div className="profile-banner">
                <div className="profile-avatar-large">
                    {getInitials(user.fullName)}
                </div>

                <div className="profile-banner-info">
                    <h2>{user.fullName}</h2>
                    <p>{user.email}</p>

                    <span className={`role-badge role-${user.role}`}>
                        {formatRole(user.role)}
                    </span>
                </div>

                <div className="profile-account-status">
                    <span>Account status</span>

                    <strong className="account-status account-active">
                        Active
                    </strong>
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

            <div className="profile-grid">
                <section className="content-card">
                    <div className="card-heading">
                        <div>
                            <h2>Personal information</h2>

                            <p>
                                Manage your name and contact details.
                            </p>
                        </div>
                    </div>

                    <form
                        className="standard-form"
                        onSubmit={handleSubmit}
                    >
                        <div className="form-group">
                            <label htmlFor="profile-name">
                                Full name *
                            </label>

                            <input
                                id="profile-name"
                                name="fullName"
                                value={form.fullName}
                                onChange={handleChange}
                                autoComplete="name"
                                minLength={2}
                                maxLength={80}
                                disabled={saving}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="profile-email">
                                Email address
                            </label>

                            <input
                                id="profile-email"
                                type="email"
                                value={user.email}
                                readOnly
                            />

                            <small className="field-hint">
                                Your registered email address cannot
                                be changed from this page.
                            </small>
                        </div>

                        <div className="form-group">
                            <label htmlFor="profile-department">
                                Department
                            </label>

                            <input
                                id="profile-department"
                                name="department"
                                value={form.department}
                                onChange={handleChange}
                                placeholder="Enter your department"
                                disabled={saving}
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="profile-phone">
                                Phone number
                            </label>

                            <input
                                id="profile-phone"
                                name="phone"
                                type="tel"
                                value={form.phone}
                                onChange={handleChange}
                                placeholder="Enter your phone number"
                                autoComplete="tel"
                                disabled={saving}
                            />

                            <small className="field-hint">
                                Optional contact information for
                                technical support.
                            </small>
                        </div>

                        <div className="form-actions">
                            <button
                                type="button"
                                className="btn btn-secondary"
                                onClick={resetForm}
                                disabled={saving}
                            >
                                Reset changes
                            </button>

                            <button
                                type="submit"
                                className="btn btn-primary"
                                disabled={saving}
                            >
                                {saving
                                    ? "Saving profile..."
                                    : "Save profile"}
                            </button>
                        </div>
                    </form>
                </section>

                <aside className="profile-side-column">
                    <section className="content-card">
                        <div className="card-heading">
                            <h2>Account information</h2>
                        </div>

                        <div className="detail-items">
                            <div className="detail-item">
                                <span>Account role</span>
                                <strong>
                                    {formatRole(user.role)}
                                </strong>
                            </div>

                            <div className="detail-item">
                                <span>Department</span>
                                <strong>
                                    {user.department || "Not specified"}
                                </strong>
                            </div>

                            <div className="detail-item">
                                <span>Member since</span>
                                <strong>
                                    {formatDate(user.createdAt)}
                                </strong>
                            </div>

                            <div className="detail-item">
                                <span>Account status</span>
                                <strong>Active</strong>
                            </div>
                        </div>
                    </section>

                    <section className="content-card guidance-card">
                        <h3>Account security</h3>

                        <p>
                            Keep your personal information accurate
                            and protect your account credentials.
                        </p>

                        <ul>
                            <li>Never share your account password.</li>

                            <li>
                                Sign out after using a shared computer.
                            </li>

                            <li>
                                Contact an administrator if you require
                                changes to your account permissions.
                            </li>
                        </ul>
                    </section>
                </aside>
            </div>
        </div>
    );
}