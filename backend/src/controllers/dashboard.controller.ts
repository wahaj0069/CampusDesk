import { Request, Response, NextFunction } from "express";
import { getDashboard } from "../services/dashboard.service";

export async function getStatistics(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    try {
        if (!req.authUser) {
            res.status(401).json({
                message: "Authentication required"
            });
            return;
        }

        const statistics = await getDashboard(req.authUser);

        res.status(200).json(statistics);
    } catch (error) {
        next(error);
    }
}