import { useState, useEffect } from "react";
import adminService from "../services/adminService";
import LoadingState from "../components/LoadingState";
import EmptyState from "../components/EmptyState";

const initialForm = {
    name: "",
    description: ""
};

export default function Categories() {
    const [categories, setCategories] = useState([]);
    const [form, setForm] = useState(initialForm);
    const [editingCategory, setEditingCategory] = useState(null);
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("");
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [changingStatus, setChangingStatus] = useState(null);
    const [confirmation, setConfirmation] = useState(null);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [refreshCount, setRefreshCount] = useState(0);

    useEffect(() => {
        let active = true;

        async function loadCategories() {
            setLoading(true);
            setError("");

            try {
                const data = await adminService.getCategories();

                if (active) {
                    setCategories(data.categories || []);
                }
            } catch (error) {
                if (active) {
                    setError(error.message);
                }
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        }

        loadCategories();

        return () => {
            active = false;
        };
    }, [refreshCount]);

    const filteredCategories = categories.filter(category => {
        const term = search.trim().toLowerCase();

        const matchesSearch =
            category.name.toLowerCase().includes(term) ||
            (category.description || "")
                .toLowerCase()
                .includes(term);

        const matchesStatus =
            statusFilter === "" ||
            String(category.isActive) === statusFilter;

        return matchesSearch && matchesStatus;
    });

    const activeCount = categories.filter(
        category => category.isActive
    ).length;

    const busy = saving || Boolean(changingStatus);

    function handleChange(event) {
        const { name, value } = event.target;

        setForm(previous => ({
            ...previous,
            [name]: value
        }));
    }

    function resetForm() {
        setEditingCategory(null);
        setForm({ ...initialForm });
    }

    function startEditing(category) {
        setEditingCategory(category);

        setForm({
            name: category.name,
            description: category.description || ""
        });

        setError("");
        setSuccess("");
        setConfirmation(null);
    }

    async function handleSubmit(event) {
        event.preventDefault();

        setError("");
        setSuccess("");

        if (form.name.trim().length < 2) {
            setError(
                "Category name must contain at least two characters."
            );
            return;
        }

        const details = {
            name: form.name.trim(),
            description: form.description.trim()
        };

        if (
            editingCategory &&
            details.name === editingCategory.name &&
            details.description ===
                (editingCategory.description || "")
        ) {
            setError("No changes have been made.");
            return;
        }

        setSaving(true);

        try {
            if (editingCategory) {
                await adminService.updateCategory(
                    editingCategory._id,
                    details
                );

                setSuccess("Category updated successfully.");
            } else {
                await adminService.createCategory(details);

                setSuccess("New category created successfully.");
            }

            resetForm();
            setRefreshCount(value => value + 1);
        } catch (error) {
            setError(error.message);
        } finally {
            setSaving(false);
        }
    }

    async function changeStatus(category) {
        setChangingStatus(category._id);
        setError("");
        setSuccess("");

        try {
            await adminService.setCategoryStatus(
                category._id,
                !category.isActive
            );

            setSuccess(
                `${category.name} has been ${
                    category.isActive ? "deactivated" : "activated"
                }.`
            );

            setConfirmation(null);
            setRefreshCount(value => value + 1);
        } catch (error) {
            setError(error.message);
        } finally {
            setChangingStatus(null);
        }
    }

    return (
        <div className="page categories-page">
            <div className="page-heading">
                <div>
                    <span className="page-eyebrow">
                        ADMINISTRATION
                    </span>

                    <h1>Incident categories</h1>

                    <p>
                        Organise support incidents into meaningful
                        service categories.
                    </p>
                </div>

                <button
                    type="button"
                    className="btn btn-secondary"
                    disabled={loading || busy}
                    onClick={() =>
                        setRefreshCount(value => value + 1)
                    }
                >
                    Refresh
                </button>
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

            <div className="category-summary">
                <article className="metric-card metric-total">
                    <span>Total categories</span>

                    <strong className="metric-value">
                        {loading ? "—" : categories.length}
                    </strong>

                    <small>Registered service categories</small>
                </article>

                <article className="metric-card metric-resolved">
                    <span>Active categories</span>

                    <strong className="metric-value">
                        {loading ? "—" : activeCount}
                    </strong>

                    <small>Available for incident reporting</small>
                </article>

                <article className="metric-card metric-closed">
                    <span>Inactive categories</span>

                    <strong className="metric-value">
                        {loading
                            ? "—"
                            : categories.length - activeCount}
                    </strong>

                    <small>Unavailable for new incidents</small>
                </article>
            </div>

            <div className="category-management-grid">
                <section className="content-card">
                    <div className="card-heading">
                        <div>
                            <h2>Category directory</h2>

                            <p>
                                {filteredCategories.length} matching
                                categories
                            </p>
                        </div>
                    </div>

                    <div className="category-filters">
                        <input
                            type="search"
                            placeholder="Search categories..."
                            value={search}
                            aria-label="Search categories"
                            onChange={event =>
                                setSearch(event.target.value)
                            }
                        />

                        <select
                            value={statusFilter}
                            aria-label="Filter category status"
                            onChange={event =>
                                setStatusFilter(event.target.value)
                            }
                        >
                            <option value="">All statuses</option>
                            <option value="true">Active</option>
                            <option value="false">Inactive</option>
                        </select>
                    </div>

                    {loading ? (
                        <LoadingState message="Loading categories..." />
                    ) : filteredCategories.length === 0 ? (
                        <EmptyState
                            title={error
                                ? "Unable to display categories"
                                : "No matching categories"}
                            description={error
                                ? "Try refreshing the category directory."
                                : "Adjust your search or create a category."}
                        />
                    ) : (
                        <div className="category-list">
                            {filteredCategories.map(category => (
                                <article
                                    key={category._id}
                                    className="category-item"
                                >
                                    <div className="category-icon">
                                        <svg
                                            width="24"
                                            height="24"
                                            viewBox="0 0 24 24"
                                            fill="none"
                                            stroke="currentColor"
                                            strokeWidth="1.6"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            aria-hidden="true"
                                        >
                                            <path d="M3 5h7l2 3h9v12H3Z" />
                                            <path d="M3 8h9" />
                                        </svg>
                                    </div>

                                    <div className="category-info">
                                        <div className="category-name">
                                            <h3>{category.name}</h3>

                                            <span
                                                className={`account-status ${
                                                    category.isActive
                                                        ? "account-active"
                                                        : "account-inactive"
                                                }`}
                                            >
                                                {category.isActive
                                                    ? "Active"
                                                    : "Inactive"}
                                            </span>
                                        </div>

                                        <p>
                                            {category.description ||
                                                "No description provided."}
                                        </p>

                                        {confirmation === category._id && (
                                            <div className="category-confirmation">
                                                <p>
                                                    Deactivating this category
                                                    prevents its selection
                                                    for new incidents.
                                                </p>

                                                <div className="form-actions">
                                                    <button
                                                        type="button"
                                                        className="btn btn-secondary btn-small"
                                                        disabled={busy}
                                                        onClick={() =>
                                                            setConfirmation(null)
                                                        }
                                                    >
                                                        Cancel
                                                    </button>

                                                    <button
                                                        type="button"
                                                        className="btn btn-danger btn-small"
                                                        disabled={busy}
                                                        onClick={() =>
                                                            changeStatus(category)
                                                        }
                                                    >
                                                        Confirm deactivation
                                                    </button>
                                                </div>
                                            </div>
                                        )}
                                    </div>

                                    <div className="category-actions">
                                        <button
                                            type="button"
                                            className="btn btn-secondary btn-small"
                                            disabled={busy}
                                            onClick={() =>
                                                startEditing(category)
                                            }
                                        >
                                            Edit
                                        </button>

                                        <button
                                            type="button"
                                            className={`btn btn-small ${
                                                category.isActive
                                                    ? "btn-danger"
                                                    : "btn-secondary"
                                            }`}
                                            disabled={busy}
                                            onClick={() => {
                                                if (category.isActive) {
                                                    setConfirmation(
                                                        category._id
                                                    );
                                                } else {
                                                    changeStatus(category);
                                                }
                                            }}
                                        >
                                            {changingStatus === category._id
                                                ? "Updating..."
                                                : category.isActive
                                                    ? "Deactivate"
                                                    : "Activate"}
                                        </button>
                                    </div>
                                </article>
                            ))}
                        </div>
                    )}
                </section>

                <aside className="category-side-column">
                    <section className="content-card">
                        <div className="card-heading">
                            <div>
                                <h2>
                                    {editingCategory
                                        ? "Edit category"
                                        : "Create category"}
                                </h2>

                                <p>
                                    {editingCategory
                                        ? "Update category information."
                                        : "Add a new incident classification."}
                                </p>
                            </div>
                        </div>

                        <form
                            className="standard-form"
                            onSubmit={handleSubmit}
                        >
                            <div className="form-group">
                                <label htmlFor="category-name">
                                    Category name *
                                </label>

                                <input
                                    id="category-name"
                                    name="name"
                                    value={form.name}
                                    onChange={handleChange}
                                    placeholder="e.g. Campus Applications"
                                    minLength={2}
                                    disabled={busy}
                                    required
                                />
                            </div>

                            <div className="form-group">
                                <label htmlFor="category-description">
                                    Description
                                </label>

                                <textarea
                                    id="category-description"
                                    name="description"
                                    rows={5}
                                    value={form.description}
                                    onChange={handleChange}
                                    placeholder="Describe the types of incidents covered by this category."
                                    disabled={busy}
                                />
                            </div>

                            <div className="form-actions">
                                <button
                                    type="button"
                                    className="btn btn-secondary"
                                    onClick={resetForm}
                                    disabled={busy}
                                >
                                    {editingCategory
                                        ? "Cancel"
                                        : "Clear"}
                                </button>

                                <button
                                    type="submit"
                                    className="btn btn-primary"
                                    disabled={busy}
                                >
                                    {saving
                                        ? "Saving..."
                                        : editingCategory
                                            ? "Save changes"
                                            : "Create category"}
                                </button>
                            </div>
                        </form>
                    </section>

                    <section className="content-card guidance-card">
                        <h3>Category management</h3>

                        <p>
                            Categories help technicians identify
                            and organise different types of IT issues.
                        </p>

                        <ul>
                            <li>Use clear and descriptive names.</li>
                            <li>Avoid duplicate classifications.</li>
                            <li>
                                Deactivate unused categories instead
                                of removing historical records.
                            </li>
                        </ul>
                    </section>
                </aside>
            </div>
        </div>
    );
}