import { useState, useEffect, useRef } from "react";
import adminService from "../services/adminService";
import LoadingState from "../components/LoadingState";
import EmptyState from "../components/EmptyState";
import Pagination from "../components/Pagination";
import {
    formatDate,
    formatRole,
    getInitials
} from "../utils/formatters";

const defaultFilters = {
    search: "",
    role: "",
    isActive: "",
    page: 1,
    limit: 10
};

const emptyForm = {
    fullName: "",
    email: "",
    password: "",
    department: "",
    phone: "",
    role: "user",
    isActive: true
};

export default function Users() {
    const dialogRef = useRef(null);

    const [users, setUsers] = useState([]);
    const [filters, setFilters] = useState(defaultFilters);
    const [searchInput, setSearchInput] = useState("");

    const [pagination, setPagination] = useState({
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 1
    });

    const [mode, setMode] = useState("");
    const [selectedUser, setSelectedUser] = useState(null);
    const [form, setForm] = useState({ ...emptyForm });
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [formError, setFormError] = useState("");
    const [success, setSuccess] = useState("");
    const [refreshCount, setRefreshCount] = useState(0);

    useEffect(() => {
        const dialog = dialogRef.current;

        if (mode && !dialog.open) {
            dialog.showModal();
            dialog.scrollTop = 0;
        } else if (!mode && dialog.open) {
            dialog.close();
        }
    }, [mode]);

    useEffect(() => {
        const controller = new AbortController();

        async function loadUsers() {
            setLoading(true);
            setError("");

            try {
                const data = await adminService.getUsers(
                    filters,
                    controller.signal
                );

                if (!controller.signal.aborted) {
                    setUsers(data.users);
                    setPagination(data.pagination);
                }
            } catch (error) {
                if (!controller.signal.aborted) {
                    setError(error.message);
                    setUsers([]);
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        }

        loadUsers();

        return () => controller.abort();
    }, [filters, refreshCount]);

    function changeFilter(name, value) {
        setFilters(previous => ({
            ...previous,
            [name]: value,
            page: 1
        }));
    }

    function changeForm(name, value) {
        setForm(previous => ({
            ...previous,
            [name]: value
        }));
    }

    function handleSearch(event) {
        event.preventDefault();
        changeFilter("search", searchInput.trim());
    }

    function clearFilters() {
        setSearchInput("");
        setFilters({ ...defaultFilters });
    }

    function openCreate() {
        setMode("create");
        setSelectedUser(null);
        setForm({ ...emptyForm });
        setFormError("");
        setSuccess("");
    }

    function openEditor(user) {
        setMode("edit");
        setSelectedUser(user);

        setForm({
            fullName: user.fullName,
            email: user.email,
            password: "",
            department: user.department || "",
            phone: user.phone || "",
            role: user.role,
            isActive: user.isActive
        });

        setFormError("");
        setSuccess("");
    }

    function resetEditor() {
        setMode("");
        setSelectedUser(null);
        setForm({ ...emptyForm });
        setFormError("");
    }

    function closeEditor() {
        if (!saving) {
            resetEditor();
        }
    }

    async function handleSave(event) {
        event.preventDefault();

        setFormError("");
        setSuccess("");

        const details = {
            fullName: form.fullName.trim(),
            email: form.email.trim().toLowerCase(),
            department: form.department.trim(),
            phone: form.phone.trim(),
            role: form.role,
            isActive: form.isActive
        };

        if (details.fullName.length < 2) {
            setFormError("Enter a valid full name.");
            return;
        }

        if (!details.email) {
            setFormError("Enter an email address.");
            return;
        }

        if (mode === "create" || form.password) {
            const password = form.password;

            if (
                password.length < 8 ||
                !/[A-Z]/.test(password) ||
                !/[a-z]/.test(password) ||
                !/[0-9]/.test(password) ||
                new TextEncoder().encode(password).length > 72
            ) {
                setFormError(
                    "Password must contain at least 8 characters, an uppercase letter, a lowercase letter and a number, and must not exceed 72 bytes."
                );
                return;
            }

            details.password = password;
        }

        if (mode === "edit") {
            for (const key of Object.keys(details)) {
                if (
                    key !== "password" &&
                    details[key] === (selectedUser[key] ?? "")
                ) {
                    delete details[key];
                }
            }

            if (Object.keys(details).length === 0) {
                setFormError("No changes have been made.");
                return;
            }
        }

        setSaving(true);

        try {
            if (mode === "create") {
                await adminService.createUser(details);

                setSuccess(
                    `Account created successfully for ${details.fullName}.`
                );

                clearFilters();
            } else {
                await adminService.updateUser(
                    selectedUser._id || selectedUser.id,
                    details
                );

                setSuccess(
                    `Account updated successfully for ${form.fullName}.`
                );
            }

            resetEditor();
            setRefreshCount(value => value + 1);
        } catch (error) {
            setFormError(error.message);
        } finally {
            setSaving(false);
        }
    }

    async function handleDelete() {
        if (!selectedUser || saving) {
            return;
        }

        const confirmed = window.confirm(
            `Permanently delete the account for ${selectedUser.fullName}? This action cannot be undone.`
        );

        if (!confirmed) {
            return;
        }

        setSaving(true);
        setFormError("");
        setSuccess("");

        try {
            await adminService.deleteUser(
                selectedUser._id || selectedUser.id
            );

            setSuccess(
                `Account deleted successfully for ${selectedUser.fullName}.`
            );

            resetEditor();

            setFilters(previous => ({
                ...previous,
                page: 1
            }));

            setRefreshCount(value => value + 1);
        } catch (error) {
            setFormError(error.message);
        } finally {
            setSaving(false);
        }
    }

    return (
        <div className="page users-page">
            <div className="page-heading">
                <div>
                    <span className="page-eyebrow">
                        ADMINISTRATION
                    </span>

                    <h1>User management</h1>

                    <p>
                        Create and manage administrator, technician
                        and student accounts.
                    </p>
                </div>

                <div className="user-heading-actions">
                    <button
                        type="button"
                        className="btn btn-secondary"
                        disabled={loading || saving}
                        onClick={() =>
                            setRefreshCount(value => value + 1)
                        }
                    >
                        Refresh
                    </button>

                    <button
                        type="button"
                        className="btn btn-primary"
                        disabled={saving}
                        onClick={openCreate}
                    >
                        + Create account
                    </button>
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

            <dialog
                ref={dialogRef}
                className="user-account-dialog"
                aria-labelledby="account-dialog-title"
                onCancel={event => {
                    event.preventDefault();
                    closeEditor();
                }}
            >
                {mode && (
                    <div className="user-modal-content">
                        <div className="user-modal-header">
                            <div>
                                <h2 id="account-dialog-title">
                                    {mode === "create"
                                        ? "Create new account"
                                        : "Manage user account"}
                                </h2>

                                <p>
                                    {mode === "create"
                                        ? "Enter account details and access permissions."
                                        : selectedUser.email}
                                </p>
                            </div>

                            <button
                                type="button"
                                className="user-modal-close"
                                aria-label="Close window"
                                disabled={saving}
                                onClick={closeEditor}
                            >
                                ×
                            </button>
                        </div>

                        <div className="user-modal-body">
                            {mode === "edit" && (
                                <div className="user-editor-heading">
                                    <div className="user-avatar">
                                        {getInitials(selectedUser.fullName)}
                                    </div>

                                    <div>
                                        <strong>
                                            {selectedUser.fullName}
                                        </strong>

                                        <p>
                                            {formatRole(selectedUser.role)}
                                        </p>
                                    </div>
                                </div>
                            )}

                            {formError && (
                                <div
                                    className="alert alert-error"
                                    role="alert"
                                >
                                    {formError}
                                </div>
                            )}

                            <form
                                className="standard-form"
                                onSubmit={handleSave}
                            >
                                <div className="form-row">
                                    <div className="form-group">
                                        <label htmlFor="account-name">
                                            Full name
                                        </label>

                                        <input
                                            id="account-name"
                                            type="text"
                                            value={form.fullName}
                                            onChange={event =>
                                                changeForm(
                                                    "fullName",
                                                    event.target.value
                                                )
                                            }
                                            minLength={2}
                                            maxLength={80}
                                            placeholder="Enter full name"
                                            disabled={saving}
                                            required
                                        />
                                    </div>

                                    <div className="form-group">
                                        <label htmlFor="account-email">
                                            Email address
                                        </label>

                                        <input
                                            id="account-email"
                                            type="email"
                                            value={form.email}
                                            onChange={event =>
                                                changeForm(
                                                    "email",
                                                    event.target.value
                                                )
                                            }
                                            maxLength={254}
                                            placeholder="2511@stmarys.student"
                                            disabled={saving}
                                            required
                                        />
                                    </div>
                                </div>

                                <div className="form-row">
                                    <div className="form-group">
                                        <label htmlFor="account-department">
                                            Department
                                        </label>

                                        <input
                                            id="account-department"
                                            type="text"
                                            value={form.department}
                                            onChange={event =>
                                                changeForm(
                                                    "department",
                                                    event.target.value
                                                )
                                            }
                                            maxLength={100}
                                            placeholder="Enter department"
                                            disabled={saving}
                                        />
                                    </div>

                                    <div className="form-group">
                                        <label htmlFor="account-phone">
                                            Phone number
                                        </label>

                                        <input
                                            id="account-phone"
                                            type="tel"
                                            value={form.phone}
                                            onChange={event =>
                                                changeForm(
                                                    "phone",
                                                    event.target.value
                                                )
                                            }
                                            maxLength={30}
                                            placeholder="Optional"
                                            disabled={saving}
                                        />
                                    </div>
                                </div>

                                <div className="form-row">
                                    <div className="form-group">
                                        <label htmlFor="account-role">
                                            Account role
                                        </label>

                                        <select
                                            id="account-role"
                                            value={form.role}
                                            onChange={event =>
                                                changeForm(
                                                    "role",
                                                    event.target.value
                                                )
                                            }
                                            disabled={saving}
                                        >
                                            <option value="user">
                                                Student
                                            </option>

                                            <option value="technician">
                                                Technician
                                            </option>

                                            <option value="admin">
                                                Administrator
                                            </option>
                                        </select>
                                    </div>

                                    <div className="form-group">
                                        <label htmlFor="account-status">
                                            Account status
                                        </label>

                                        <select
                                            id="account-status"
                                            value={String(form.isActive)}
                                            onChange={event =>
                                                changeForm(
                                                    "isActive",
                                                    event.target.value === "true"
                                                )
                                            }
                                            disabled={saving}
                                        >
                                            <option value="true">Active</option>
                                            <option value="false">Inactive</option>
                                        </select>
                                    </div>
                                </div>

                                <div className="form-group">
                                    <label htmlFor="account-password">
                                        {mode === "create"
                                            ? "Password"
                                            : "Reset password"}
                                    </label>

                                    <input
                                        id="account-password"
                                        type="password"
                                        value={form.password}
                                        onChange={event =>
                                            changeForm(
                                                "password",
                                                event.target.value
                                            )
                                        }
                                        minLength={8}
                                        autoComplete="new-password"
                                        placeholder={
                                            mode === "create"
                                                ? "Enter a password"
                                                : "Leave blank to keep current password"
                                        }
                                        required={mode === "create"}
                                        disabled={saving}
                                    />

                                    <small className="muted-text">
                                        Minimum 8 characters, including uppercase,
                                        lowercase and a number.
                                    </small>
                                </div>

                                {mode === "edit" && (
                                    <div className="user-account-notice">
                                        <strong>Account protection</strong>

                                        <p>
                                            Accounts linked to incident history
                                            must be deactivated instead of deleted.
                                            The last active administrator is protected.
                                        </p>
                                    </div>
                                )}

                                <div className="user-form-actions">
                                    {mode === "edit" && (
                                        <button
                                            type="button"
                                            className="btn btn-danger"
                                            disabled={saving}
                                            onClick={handleDelete}
                                        >
                                            Delete account
                                        </button>
                                    )}

                                    <div className="user-save-actions">
                                        <button
                                            type="button"
                                            className="btn btn-secondary"
                                            disabled={saving}
                                            onClick={closeEditor}
                                        >
                                            Cancel
                                        </button>

                                        <button
                                            type="submit"
                                            className="btn btn-primary"
                                            disabled={saving}
                                        >
                                            {saving
                                                ? "Processing..."
                                                : mode === "create"
                                                    ? "Create account"
                                                    : "Save changes"}
                                        </button>
                                    </div>
                                </div>
                            </form>
                        </div>
                    </div>
                )}
            </dialog>

            <section className="content-card filter-card">
                <div className="card-heading">
                    <div>
                        <h2>Find users</h2>
                        <p>Search and filter registered accounts.</p>
                    </div>

                    <button
                        type="button"
                        className="btn btn-text"
                        onClick={clearFilters}
                    >
                        Clear filters
                    </button>
                </div>

                <form
                    className="search-form"
                    onSubmit={handleSearch}
                >
                    <input
                        type="search"
                        value={searchInput}
                        onChange={event =>
                            setSearchInput(event.target.value)
                        }
                        placeholder="Search by name or email..."
                        aria-label="Search users"
                    />

                    <button
                        type="submit"
                        className="btn btn-primary"
                    >
                        Search
                    </button>
                </form>

                <div className="filters-grid">
                    <div className="form-group">
                        <label htmlFor="user-role">
                            Account role
                        </label>

                        <select
                            id="user-role"
                            value={filters.role}
                            onChange={event =>
                                changeFilter("role", event.target.value)
                            }
                        >
                            <option value="">All roles</option>
                            <option value="admin">Administrator</option>
                            <option value="technician">Technician</option>
                            <option value="user">Student</option>
                        </select>
                    </div>

                    <div className="form-group">
                        <label htmlFor="user-status">
                            Account status
                        </label>

                        <select
                            id="user-status"
                            value={filters.isActive}
                            onChange={event =>
                                changeFilter("isActive", event.target.value)
                            }
                        >
                            <option value="">All accounts</option>
                            <option value="true">Active</option>
                            <option value="false">Inactive</option>
                        </select>
                    </div>
                </div>
            </section>

            <section className="content-card">
                <div className="card-heading">
                    <div>
                        <h2>Registered accounts</h2>

                        <p>
                            {loading
                                ? "Retrieving accounts..."
                                : `${pagination.total} matching accounts`}
                        </p>
                    </div>

                    <select
                        aria-label="Users per page"
                        value={filters.limit}
                        onChange={event =>
                            changeFilter(
                                "limit",
                                Number(event.target.value)
                            )
                        }
                    >
                        <option value={10}>10 per page</option>
                        <option value={20}>20 per page</option>
                        <option value={50}>50 per page</option>
                    </select>
                </div>

                {loading ? (
                    <LoadingState message="Loading user accounts..." />
                ) : users.length === 0 ? (
                    <EmptyState
                        title={
                            error
                                ? "Unable to load accounts"
                                : "No matching users"
                        }
                        description={
                            error
                                ? "Please try refreshing the records."
                                : "Create an account or adjust your filters."
                        }
                        actionLabel={error ? "Retry" : "Clear filters"}
                        onAction={
                            error
                                ? () => setRefreshCount(value => value + 1)
                                : clearFilters
                        }
                    />
                ) : (
                    <>
                        <div className="table-container">
                            <table className="data-table users-table">
                                <thead>
                                    <tr>
                                        <th>User</th>
                                        <th>Role</th>
                                        <th>Department</th>
                                        <th>Status</th>
                                        <th>Registered</th>
                                        <th>Action</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {users.map(user => (
                                        <tr key={user._id || user.id}>
                                            <td>
                                                <div className="table-user">
                                                    <div className="user-avatar">
                                                        {getInitials(user.fullName)}
                                                    </div>

                                                    <div>
                                                        <strong>
                                                            {user.fullName}
                                                        </strong>

                                                        <small>
                                                            {user.email}
                                                        </small>
                                                    </div>
                                                </div>
                                            </td>

                                            <td>
                                                <span
                                                    className={`role-badge role-${user.role}`}
                                                >
                                                    {user.role === "user"
                                                        ? "Student"
                                                        : formatRole(user.role)}
                                                </span>
                                            </td>

                                            <td>
                                                {user.department || "—"}
                                            </td>

                                            <td>
                                                <span
                                                    className={`account-status ${
                                                        user.isActive
                                                            ? "account-active"
                                                            : "account-inactive"
                                                    }`}
                                                >
                                                    {user.isActive
                                                        ? "Active"
                                                        : "Inactive"}
                                                </span>
                                            </td>

                                            <td>
                                                {formatDate(user.createdAt)}
                                            </td>

                                            <td>
                                                <button
                                                    type="button"
                                                    className="btn btn-secondary btn-small"
                                                    disabled={saving}
                                                    onClick={() => openEditor(user)}
                                                >
                                                    Manage
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <Pagination
                            {...pagination}
                            onPageChange={page =>
                                setFilters(previous => ({
                                    ...previous,
                                    page
                                }))
                            }
                        />
                    </>
                )}
            </section>
        </div>
    );
}