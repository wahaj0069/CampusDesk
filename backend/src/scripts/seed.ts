import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { connectDatabase } from "../config/database";
import User from "../models/user.model";
import Category from "../models/category.model";
import Incident from "../models/incident.model";
import Notification from "../models/notification.model";

const administrator = {
    fullName: "Daniel Morgan",
    email: "2501@stmarys.admin",
    role: "admin",
    department: "IT Services",
    phone: "",
    isActive: true
} as const;

const categories = [
    {
        name: "Network & Wi-Fi",
        description: "Internet connectivity and campus network issues"
    },
    {
        name: "Hardware",
        description: "Computers, monitors and physical equipment"
    },
    {
        name: "Software",
        description: "Application installation and software errors"
    },
    {
        name: "Account Access",
        description: "Login, password and account access problems"
    },
    {
        name: "Printing",
        description: "Printers, scanners and printing services"
    },
    {
        name: "Learning Systems",
        description: "Moodle and online learning platforms"
    },
    {
        name: "Cybersecurity",
        description: "Suspicious emails and security incidents"
    },
    {
        name: "Other",
        description: "General IT support requests"
    }
];

async function seed(): Promise<void> {
    const reset = process.argv.includes("--reset");

    if (
        reset &&
        process.env.MONGODB_URI !==
        "mongodb://127.0.0.1:27017/campusdesk"
    ) {
        throw new Error(
            "Reset is only permitted on the local CampusDesk database"
        );
    }

    await connectDatabase();

    await Promise.all([
        User.init(),
        Category.init(),
        Incident.init(),
        Notification.init()
    ]);

    const password = await bcrypt.hash("Campus123!", 12);

    const account = new User({
        ...administrator,
        password
    });

    await account.validate();

    if (reset) {
        await Notification.deleteMany({});
        await Incident.deleteMany({});
        await User.deleteMany({});

        console.log("Old accounts and incident records removed");
    }

    const existingUsers = await User.countDocuments();

    if (existingUsers === 0) {
        await User.updateOne(
            { email: administrator.email },
            {
                $setOnInsert: {
                    ...administrator,
                    password
                }
            },
            {
                upsert: true,
                runValidators: true
            }
        );

        console.log("Initial administrator created");
    } else {
        console.log("Existing accounts preserved");
    }

    for (const category of categories) {
        await Category.findOneAndUpdate(
            { name: category.name },
            {
                $setOnInsert: {
                    ...category,
                    isActive: true
                }
            },
            {
                upsert: true,
                returnDocument: "after",
                runValidators: true,
                collation: {
                    locale: "en",
                    strength: 2
                }
            }
        );
    }

    console.log("CampusDesk database setup completed");
    console.log("Users:", await User.countDocuments());
    console.log("Categories:", await Category.countDocuments());
    console.log("Incidents:", await Incident.countDocuments());
    console.log("Notifications:", await Notification.countDocuments());
}

seed()
    .catch(error => {
        console.error("Database setup failed:", error);
        process.exitCode = 1;
    })
    .finally(async () => {
        await mongoose.disconnect();
    });