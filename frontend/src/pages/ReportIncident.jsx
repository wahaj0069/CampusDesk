import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import incidentService from "../services/incidentService";
import LoadingState from "../components/LoadingState";
import PriorityBadge from "../components/PriorityBadge";

const priorities = [
    {
        name: "Low",
        description: "Minor inconvenience with limited impact."
    },
    {
        name: "Medium",
        description: "An issue affecting normal daily activities."
    },
    {
        name: "High",
        description: "A significant disruption to work or study."
    },
    {
        name: "Critical",
        description: "A major failure requiring urgent attention."
    }
];

const initialForm = {
    title: "",
    description: "",
    category: "",
    priority: "Medium",
    location: ""
};

export default function ReportIncident() {
    const navigate = useNavigate();

    const [form, setForm] = useState(initialForm);
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [categoryError, setCategoryError] = useState("");
    const [retry, setRetry] = useState(0);

    useEffect(() => {
        let active = true;

        async function loadCategories() {
            setLoading(true);
            setCategoryError("");

            try {
                const data = await incidentService.getCategories();

                if (active) {
                    setCategories(
                        data.categories.filter(
                            category => category.isActive
                        )
                    );
                }
            } catch (error) {
                if (active) {
                    setCategoryError(error.message);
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
    }, [retry]);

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

        if (form.title.trim().length < 5) {
            setError("Please enter a title of at least five characters.");
            return;
        }

        if (form.description.trim().length < 10) {
            setError("Please provide a more detailed description.");
            return;
        }

        if (!form.category) {
            setError("Please select an incident category.");
            return;
        }

        const details = {
            title: form.title.trim(),
            description: form.description.trim(),
            category: form.category,
            priority: form.priority
        };

        if (form.location.trim()) {
            details.location = form.location.trim();
        }

        setSubmitting(true);

        try {
            const data = await incidentService.create(details);

            navigate(`/incidents/${data.incident._id}`, {
                state: {
                    success: `Incident ${data.incident.ticketNumber} reported successfully.`
                },
                replace: true
            });
        } catch (error) {
            setError(error.message);
        } finally {
            setSubmitting(false);
        }
    }

    function resetForm() {
        setForm({ ...initialForm });
        setError("");
    }

    return (
        <div className="page report-page">
            <div className="page-heading">
                <div>
                    <span className="page-eyebrow">
                        IT SERVICE REQUEST
                    </span>

                    <h1>Report an incident</h1>

                    <p>
                        Tell us about the technical issue you are
                        experiencing.
                    </p>
                </div>

                <Link
                    className="btn btn-secondary"
                    to="/incidents"
                >
                    Back to incidents
                </Link>
            </div>

            <div className="report-grid">
                <section className="content-card">
                    <div className="card-heading">
                        <div>
                            <h2>Incident information</h2>
                            <p>
                                Complete the details below to create
                                a support ticket.
                            </p>
                        </div>
                    </div>

                    {error && (
                        <div className="alert alert-error" role="alert">
                            {error}
                        </div>
                    )}

                    <form
                        className="standard-form"
                        onSubmit={handleSubmit}
                    >
                        <div className="form-group">
                            <label htmlFor="title">
                                Incident title *
                            </label>

                            <input
                                id="title"
                                name="title"
                                value={form.title}
                                onChange={handleChange}
                                placeholder="e.g. Unable to connect to campus Wi-Fi"
                                minLength={5}
                                maxLength={150}
                                required
                            />

                            <small className="field-hint">
                                {form.title.length}/150 characters
                            </small>
                        </div>

                        <div className="form-group">
                            <label htmlFor="category">
                                Category *
                            </label>

                            {loading ? (
                                <LoadingState
                                    message="Loading categories..."
                                />
                            ) : categoryError ? (
                                <div className="alert alert-error">
                                    <p>{categoryError}</p>

                                    <button
                                        type="button"
                                        className="btn btn-secondary"
                                        onClick={() =>
                                            setRetry(value => value + 1)
                                        }
                                    >
                                        Retry
                                    </button>
                                </div>
                            ) : (
                                <select
                                    id="category"
                                    name="category"
                                    value={form.category}
                                    onChange={handleChange}
                                    required
                                >
                                    <option value="">
                                        Select a category
                                    </option>

                                    {categories.map(category => (
                                        <option
                                            key={category._id}
                                            value={category._id}
                                        >
                                            {category.name}
                                        </option>
                                    ))}
                                </select>
                            )}
                        </div>

                        <fieldset className="priority-fieldset">
                            <legend>Incident priority *</legend>

                            <div className="priority-options">
                                {priorities.map(priority => (
                                    <label
                                        key={priority.name}
                                        className={`priority-option ${
                                            form.priority === priority.name
                                                ? "selected"
                                                : ""
                                        }`}
                                    >
                                        <input
                                            type="radio"
                                            name="priority"
                                            value={priority.name}
                                            checked={
                                                form.priority === priority.name
                                            }
                                            onChange={handleChange}
                                        />

                                        <div>
                                            <PriorityBadge
                                                priority={priority.name}
                                            />

                                            <small>
                                                {priority.description}
                                            </small>
                                        </div>
                                    </label>
                                ))}
                            </div>
                        </fieldset>

                        <div className="form-group">
                            <label htmlFor="location">
                                Location
                            </label>

                            <input
                                id="location"
                                name="location"
                                value={form.location}
                                onChange={handleChange}
                                placeholder="e.g. Library, Room 204"
                                maxLength={150}
                            />

                            <small className="field-hint">
                                Optional building, room or campus area.
                            </small>
                        </div>

                        <div className="form-group">
                            <label htmlFor="description">
                                Incident description *
                            </label>

                            <textarea
                                id="description"
                                name="description"
                                rows={7}
                                value={form.description}
                                onChange={handleChange}
                                placeholder="Describe the issue, when it started and any troubleshooting steps you have already attempted."
                                minLength={10}
                                maxLength={3000}
                                required
                            />

                            <small className="field-hint">
                                {form.description.length}/3000 characters
                            </small>
                        </div>

                        <div className="form-actions">
                            <button
                                type="button"
                                className="btn btn-secondary"
                                onClick={resetForm}
                                disabled={submitting}
                            >
                                Clear form
                            </button>

                            <button
                                type="submit"
                                className="btn btn-primary"
                                disabled={
                                    submitting ||
                                    loading ||
                                    Boolean(categoryError) ||
                                    categories.length === 0
                                }
                            >
                                {submitting
                                    ? "Submitting incident..."
                                    : "Submit incident"}
                            </button>
                        </div>
                    </form>
                </section>

                <aside className="report-sidebar">
                    <section className="content-card guidance-card">
                        <h3>Reporting guidelines</h3>

                        <p>
                            Providing accurate information helps the
                            support team investigate your issue.
                        </p>

                        <ul>
                            <li>Use a clear and meaningful title.</li>
                            <li>Select the most relevant category.</li>
                            <li>Explain how the issue affects you.</li>
                            <li>Include relevant error messages.</li>
                            <li>Describe any attempted solutions.</li>
                        </ul>
                    </section>

                    <section className="content-card guidance-card">
                        <h3>What happens next?</h3>

                        <ol className="incident-process">
                            <li>
                                <strong>Open</strong>
                                <span>Your incident is registered.</span>
                            </li>

                            <li>
                                <strong>In Progress</strong>
                                <span>A technician investigates the issue.</span>
                            </li>

                            <li>
                                <strong>Resolved</strong>
                                <span>A solution has been provided.</span>
                            </li>

                            <li>
                                <strong>Closed</strong>
                                <span>The support request is completed.</span>
                            </li>
                        </ol>
                    </section>

                    <section className="content-card guidance-card">
                        <h3>Privacy reminder</h3>

                        <p>
                            Never include passwords, financial
                            information or other sensitive personal
                            details in your incident description.
                        </p>
                    </section>
                </aside>
            </div>
        </div>
    );
}