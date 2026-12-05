import { useId } from "react";
import { formatNumber } from "../utils/formatters";

const statusColours = {
    Open: "#3b82f6",
    "In Progress": "#f59e0b",
    Resolved: "#10b981",
    Closed: "#64748b"
};

const priorityColours = {
    Low: "#10b981",
    Medium: "#3b82f6",
    High: "#f59e0b",
    Critical: "#ef4444"
};

const categoryColours = [
    "#5379ad",
    "#32936b",
    "#bd882a",
    "#8266ab",
    "#c64754",
    "#478d9e",
    "#77889a",
    "#547a78"
];

function DistributionChart({
    title,
    data = [],
    colours = {}
}) {
    const total = data.reduce(
        (sum, item) => sum + item.count,
        0
    );

    return (
        <section className="chart-card compact-chart-card">
            <div className="chart-heading">
                <h3>{title}</h3>

                <span>
                    {formatNumber(total)} incidents
                </span>
            </div>

            {total === 0 ? (
                <div className="chart-empty">
                    No incident data available
                </div>
            ) : (
                <div className="distribution-chart">
                    {data.map((item, index) => {
                        const percentage =
                            item.count / total * 100;

                        return (
                            <div
                                className="distribution-row"
                                key={item.name}
                            >
                                <div className="distribution-label">
                                    <span>{item.name}</span>

                                    <strong>
                                        {item.count}
                                    </strong>
                                </div>

                                <div
                                    className="distribution-track"
                                    role="meter"
                                    aria-label={item.name}
                                    aria-valuemin={0}
                                    aria-valuemax={100}
                                    aria-valuenow={percentage}
                                >
                                    <div
                                        className="distribution-fill"
                                        style={{
                                            width: `${percentage}%`,
                                            background:
                                                colours[item.name] ||
                                                categoryColours[
                                                    index % categoryColours.length
                                                ]
                                        }}
                                    />
                                </div>

                                <span className="distribution-percentage">
                                    {percentage.toFixed(1)}%
                                </span>
                            </div>
                        );
                    })}
                </div>
            )}
        </section>
    );
}

function TrendChart({
    title,
    description,
    data = [],
    colour = "#3978c4"
}) {
    const gradientId = useId();

    const width = 680;
    const height = 190;
    const left = 40;
    const right = 30;
    const top = 15;
    const bottom = 35;

    const chartWidth = width - left - right;
    const chartHeight = height - top - bottom;

    const highest = Math.max(
        0,
        ...data.map(item => item.count)
    );

    const total = data.reduce(
        (sum, item) => sum + item.count,
        0
    );

    const maximum = Math.max(
        4,
        Math.ceil(highest / 4) * 4
    );

    const points = data.map((item, index) => ({
        ...item,

        x: left +
            index * chartWidth /
            Math.max(data.length - 1, 1),

        y: top + chartHeight -
            item.count / maximum * chartHeight
    }));

    const line = points.map((point, index) =>
        `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`
    ).join(" ");

    const area = points.length > 0
        ? `${line}
            L ${points[points.length - 1].x} ${height - bottom}
            L ${points[0].x} ${height - bottom} Z`
        : "";

    const labels = points.filter(
        (_, index) =>
            index % 7 === 0 ||
            (
                index === points.length - 1 &&
                index % 7 >= 3
            )
    );

    return (
        <section className="chart-card trend-chart-card compact-chart-card">
            <div className="chart-heading">
                <div>
                    <h3>{title}</h3>
                    <p>{description}</p>
                </div>

                <span className="chart-period">
                    30 days
                </span>
            </div>

            <div className="trend-summary">
                <strong>{formatNumber(total)}</strong>
                <span>Recorded in the last 30 days</span>
            </div>

            {points.length === 0 ? (
                <div className="chart-empty">
                    No activity recorded
                </div>
            ) : (
                <svg
                    className="trend-chart"
                    viewBox={`0 0 ${width} ${height}`}
                    role="img"
                    aria-label={`${title}. ${total} incidents over the last 30 days.`}
                >
                    <defs>
                        <linearGradient
                            id={gradientId}
                            x1="0"
                            y1="0"
                            x2="0"
                            y2="1"
                        >
                            <stop
                                offset="0%"
                                stopColor={colour}
                                stopOpacity="0.20"
                            />

                            <stop
                                offset="100%"
                                stopColor={colour}
                                stopOpacity="0.01"
                            />
                        </linearGradient>
                    </defs>

                    {[0, 1, 2, 3, 4].map(index => {
                        const y =
                            top + chartHeight / 4 * index;

                        return (
                            <g key={index}>
                                <line
                                    x1={left}
                                    y1={y}
                                    x2={width - right}
                                    y2={y}
                                    stroke="#e2e8f0"
                                    strokeDasharray="4 4"
                                />

                                <text
                                    x={left - 12}
                                    y={y + 4}
                                    textAnchor="end"
                                    fontSize="11"
                                    fill="#64748b"
                                >
                                    {maximum - maximum / 4 * index}
                                </text>
                            </g>
                        );
                    })}

                    <path
                        d={area}
                        fill={`url(#${gradientId})`}
                    />

                    <path
                        d={line}
                        fill="none"
                        stroke={colour}
                        strokeWidth="2.2"
                        strokeLinejoin="round"
                        strokeLinecap="round"
                    />

                    {points.map(point => (
                        <circle
                            key={point.date}
                            cx={point.x}
                            cy={point.y}
                            r={point.count > 0 ? 3.5 : 2}
                            fill="#ffffff"
                            stroke={colour}
                            strokeWidth="1.4"
                        >
                            <title>
                                {point.date}: {point.count} incidents
                            </title>
                        </circle>
                    ))}

                    {labels.map(point => (
                        <text
                            key={point.date}
                            x={point.x}
                            y={height - 10}
                            textAnchor="middle"
                            fontSize="10"
                            fill="#64748b"
                        >
                            {new Date(
                                point.date
                            ).toLocaleDateString(
                                "en-GB",
                                {
                                    day: "numeric",
                                    month: "short",
                                    timeZone: "UTC"
                                }
                            )}
                        </text>
                    ))}
                </svg>
            )}
        </section>
    );
}

function WorkloadChart({ data = [] }) {
    const maximum = Math.max(
        1,
        ...data.map(item => item.activeIncidents)
    );

    return (
        <section className="chart-card compact-chart-card">
            <div className="chart-heading">
                <h3>Technician workload</h3>
                <span>Active assignments</span>
            </div>

            {data.length === 0 ? (
                <div className="chart-empty">
                    No active assignments
                </div>
            ) : (
                <div className="workload-chart">
                    {data.map(item => (
                        <div
                            className="workload-row"
                            key={item.technicianId}
                        >
                            <div className="workload-label">
                                <span>{item.fullName}</span>

                                <strong>
                                    {item.activeIncidents}
                                </strong>
                            </div>

                            <div className="distribution-track">
                                <div
                                    className="distribution-fill"
                                    style={{
                                        width: `${
                                            item.activeIncidents /
                                            maximum * 100
                                        }%`,
                                        background: "#5379ad"
                                    }}
                                />
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </section>
    );
}

export default function DashboardCharts({
    statistics,
    role = "user"
}) {
    if (!statistics) {
        return null;
    }

    if (role === "technician") {
        return (
            <div className="dashboard-charts technician-charts">
                <TrendChart
                    title="My resolution activity"
                    description="Resolution dates of incidents currently assigned to you"
                    data={statistics.resolutionTrends}
                    colour="#32936b"
                />

                <div className="chart-grid">
                    <DistributionChart
                        title="My assignment status"
                        data={statistics.byStatus}
                        colours={statusColours}
                    />

                    <DistributionChart
                        title="My assignment priorities"
                        data={statistics.byPriority}
                        colours={priorityColours}
                    />
                </div>
            </div>
        );
    }

    if (role === "admin") {
        return (
            <div className="dashboard-charts administrator-charts">
                <TrendChart
                    title="Campus incident activity"
                    description="Incidents reported across the university"
                    data={statistics.dailyTrends}
                    colour="#3978c4"
                />

                <div className="chart-grid">
                    <DistributionChart
                        title="Incidents by status"
                        data={statistics.byStatus}
                        colours={statusColours}
                    />

                    <DistributionChart
                        title="Priority distribution"
                        data={statistics.byPriority}
                        colours={priorityColours}
                    />

                    <DistributionChart
                        title="Incidents by category"
                        data={statistics.byCategory}
                    />

                    <WorkloadChart
                        data={statistics.workload}
                    />
                </div>
            </div>
        );
    }

    return (
        <div className="dashboard-charts student-charts">
            <TrendChart
                title="My reporting activity"
                description="Your submitted support requests"
                data={statistics.dailyTrends}
                colour="#5379ad"
            />

            <div className="chart-grid">
                <DistributionChart
                    title="My request status"
                    data={statistics.byStatus}
                    colours={statusColours}
                />

                <DistributionChart
                    title="My request categories"
                    data={statistics.byCategory}
                />
            </div>
        </div>
    );
}