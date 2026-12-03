import { Types } from "mongoose";
import Incident from "../models/incident.model";
import { IUser } from "../models/user.model";

type Actor = {
    id: string;
    role: IUser["role"];
};

type DailyCount = {
    _id: string;
    count: number;
};

type GroupCount = {
    _id: string;
    count: number;
};

function buildDailyTrends(
    records: DailyCount[],
    startDate: Date
) {
    const counts = new Map(
        records.map(item => [item._id, item.count])
    );

    return Array.from({ length: 30 }, (_, index) => {
        const date = new Date(startDate);
        date.setUTCDate(date.getUTCDate() + index);

        const key = date.toISOString().slice(0, 10);

        return {
            date: key,
            count: counts.get(key) || 0
        };
    });
}

export async function getDashboard(actor: Actor) {
    const userId = new Types.ObjectId(actor.id);

    const filter: Record<string, Types.ObjectId> = {};

    if (actor.role === "user") {
        filter.reportedBy = userId;
    }

    if (actor.role === "technician") {
        filter.assignedTo = userId;
    }

    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    const startDate = new Date(today);
    startDate.setUTCDate(startDate.getUTCDate() - 29);

    const [results, recentIncidents, reportedByMe] =
        await Promise.all([
            Incident.aggregate([
                { $match: filter },
                {
                    $facet: {
                        totals: [
                            {
                                $group: {
                                    _id: null,
                                    total: { $sum: 1 },
                                    open: {
                                        $sum: {
                                            $cond: [
                                                { $eq: ["$status", "Open"] },
                                                1, 0
                                            ]
                                        }
                                    },
                                    inProgress: {
                                        $sum: {
                                            $cond: [
                                                { $eq: ["$status", "In Progress"] },
                                                1, 0
                                            ]
                                        }
                                    },
                                    resolved: {
                                        $sum: {
                                            $cond: [
                                                { $eq: ["$status", "Resolved"] },
                                                1, 0
                                            ]
                                        }
                                    },
                                    closed: {
                                        $sum: {
                                            $cond: [
                                                { $eq: ["$status", "Closed"] },
                                                1, 0
                                            ]
                                        }
                                    },
                                    critical: {
                                        $sum: {
                                            $cond: [
                                                {
                                                    $and: [
                                                        {
                                                            $eq: [
                                                                "$priority",
                                                                "Critical"
                                                            ]
                                                        },
                                                        {
                                                            $in: [
                                                                "$status",
                                                                ["Open", "In Progress"]
                                                            ]
                                                        }
                                                    ]
                                                },
                                                1, 0
                                            ]
                                        }
                                    },
                                    unassigned: {
                                        $sum: {
                                            $cond: [
                                                {
                                                    $and: [
                                                        { $eq: ["$assignedTo", null] },
                                                        { $eq: ["$status", "Open"] }
                                                    ]
                                                },
                                                1, 0
                                            ]
                                        }
                                    }
                                }
                            }
                        ],

                        byStatus: [
                            {
                                $group: {
                                    _id: "$status",
                                    count: { $sum: 1 }
                                }
                            }
                        ],

                        byPriority: [
                            {
                                $group: {
                                    _id: "$priority",
                                    count: { $sum: 1 }
                                }
                            }
                        ],

                        byCategory: [
                            {
                                $group: {
                                    _id: "$category",
                                    count: { $sum: 1 }
                                }
                            },
                            {
                                $lookup: {
                                    from: "categories",
                                    localField: "_id",
                                    foreignField: "_id",
                                    as: "category"
                                }
                            },
                            {
                                $project: {
                                    _id: 0,
                                    name: {
                                        $ifNull: [
                                            {
                                                $arrayElemAt: [
                                                    "$category.name",
                                                    0
                                                ]
                                            },
                                            "Unknown"
                                        ]
                                    },
                                    count: 1
                                }
                            },
                            { $sort: { count: -1 } }
                        ],

                        dailyTrends: [
                            {
                                $match: {
                                    createdAt: { $gte: startDate }
                                }
                            },
                            {
                                $group: {
                                    _id: {
                                        $dateToString: {
                                            format: "%Y-%m-%d",
                                            date: "$createdAt",
                                            timezone: "UTC"
                                        }
                                    },
                                    count: { $sum: 1 }
                                }
                            },
                            { $sort: { _id: 1 } }
                        ],

                        resolutionTrends: [
                            {
                                $match: {
                                    status: {
                                        $in: ["Resolved", "Closed"]
                                    },
                                    resolvedAt: {
                                        $gte: startDate
                                    }
                                }
                            },
                            {
                                $group: {
                                    _id: {
                                        $dateToString: {
                                            format: "%Y-%m-%d",
                                            date: "$resolvedAt",
                                            timezone: "UTC"
                                        }
                                    },
                                    count: { $sum: 1 }
                                }
                            },
                            { $sort: { _id: 1 } }
                        ],

                        resolutionTime: [
                            {
                                $match: {
                                    status: {
                                        $in: ["Resolved", "Closed"]
                                    },
                                    resolvedAt: { $ne: null }
                                }
                            },
                            {
                                $group: {
                                    _id: null,
                                    averageHours: {
                                        $avg: {
                                            $divide: [
                                                {
                                                    $subtract: [
                                                        "$resolvedAt",
                                                        "$createdAt"
                                                    ]
                                                },
                                                3600000
                                            ]
                                        }
                                    }
                                }
                            }
                        ]
                    }
                }
            ]),

            Incident.find(filter)
                .select(
                    "ticketNumber title priority status category assignedTo reportedBy createdAt updatedAt resolvedAt"
                )
                .populate("category", "name")
                .populate("assignedTo", "fullName")
                .populate("reportedBy", "fullName")
                .sort({ updatedAt: -1, _id: -1 })
                .limit(6)
                .lean(),

            Incident.countDocuments({
                reportedBy: userId
            })
        ]);

    const data = results[0];

    const totals = data.totals[0] || {
        total: 0,
        open: 0,
        inProgress: 0,
        resolved: 0,
        closed: 0,
        critical: 0,
        unassigned: 0
    };

    const completed = totals.resolved + totals.closed;

    const resolutionRate = totals.total > 0
        ? Math.round(
            (completed / totals.total) * 100
        )
        : 0;

    const averageResolutionHours = Number(
        (
            data.resolutionTime[0]?.averageHours || 0
        ).toFixed(1)
    );

    const dailyTrends = buildDailyTrends(
        data.dailyTrends,
        startDate
    );

    const resolutionTrends = buildDailyTrends(
        data.resolutionTrends,
        startDate
    );

    const workload = actor.role === "admin"
        ? await Incident.aggregate([
            {
                $match: {
                    assignedTo: { $ne: null },
                    status: {
                        $in: ["Open", "In Progress"]
                    }
                }
            },
            {
                $group: {
                    _id: "$assignedTo",
                    activeIncidents: { $sum: 1 }
                }
            },
            {
                $lookup: {
                    from: "users",
                    localField: "_id",
                    foreignField: "_id",
                    as: "technician"
                }
            },
            {
                $project: {
                    _id: 0,
                    technicianId: "$_id",
                    fullName: {
                        $ifNull: [
                            {
                                $arrayElemAt: [
                                    "$technician.fullName",
                                    0
                                ]
                            },
                            "Unknown"
                        ]
                    },
                    activeIncidents: 1
                }
            },
            {
                $sort: {
                    activeIncidents: -1
                }
            }
        ])
        : [];

    return {
        role: actor.role,

        summary: {
            total: totals.total,
            open: totals.open,
            inProgress: totals.inProgress,
            resolved: totals.resolved,
            closed: totals.closed,

            outstanding:
                totals.open + totals.inProgress,

            completed,

            critical: totals.critical,
            unassigned: totals.unassigned,

            assigned: actor.role === "technician"
                ? totals.total
                : 0,

            reportedByMe,

            resolutionRate,
            averageResolutionHours
        },

        byStatus: [
            "Open",
            "In Progress",
            "Resolved",
            "Closed"
        ].map(status => ({
            name: status,
            count: data.byStatus.find(
                (item: GroupCount) =>
                    item._id === status
            )?.count || 0
        })),

        byPriority: [
            "Low",
            "Medium",
            "High",
            "Critical"
        ].map(priority => ({
            name: priority,
            count: data.byPriority.find(
                (item: GroupCount) =>
                    item._id === priority
            )?.count || 0
        })),

        byCategory: data.byCategory,

        dailyTrends,
        resolutionTrends,
        workload,
        recentIncidents
    };
}