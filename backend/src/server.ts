import "dotenv/config";
import app from "./app";
import { connectDatabase } from "./config/database";
import { restoreDatabase } from "./scripts/restoreDatabase";

const PORT = Number(process.env.PORT || 5000);

async function startServer(): Promise<void> {
    try {
        await connectDatabase();
        await restoreDatabase();

        app.listen(PORT, () => {
            console.log(`CampusDesk server running on port ${PORT}`);
        });
    } catch (error) {
        console.error("Unable to start CampusDesk:", error);
        process.exit(1);
    }
}

startServer();