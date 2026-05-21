import jwt from "jsonwebtoken";

import connectDB from "@/lib/mongodb";

import Availability from "@/models/Availability";
import {
    getLocalDateString,
    isValidDateString,
    isValidTimeString,
} from "@/lib/dateTime";

export default async function handler(req, res) {
    if (req.method !== "POST") {
        return res.status(405).json({
            success: false,
            message: "Method not allowed",
        });
    }

    try {
        await connectDB();

        const token = req.cookies.token;

        if (!token) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized",
            });
        }

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        const { date, startTime, endTime } =
            req.body;

        // Server-side validation as per the requirements from mail
        if (!date || !startTime || !endTime) {
            return res.status(400).json({
                success: false,
                message: "All fields are required",
            });
        }

        if (
            !isValidDateString(date) ||
            !isValidTimeString(startTime) ||
            !isValidTimeString(endTime)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid date or time format",
            });
        }

        if (startTime >= endTime) {
            return res.status(400).json({
                success: false,
                message:
                    "End time must be after start time",
            });
        }

        const today = getLocalDateString();
        if (date < today) {
            return res.status(400).json({
                success: false,
                message: "Cannot set availability in the past",
            });
        }

        const existingAvailability =
            await Availability.find({
                userId: decoded.id,
                date,
            });

        const hasOverlap =
            existingAvailability.some((slot) => {
                return (
                    startTime < slot.endTime &&
                    endTime > slot.startTime
                );
            });

        if (hasOverlap) {
            return res.status(400).json({
                success: false,
                message:
                    "Availability overlaps with existing slot",
            });
        }

        const availability =
            await Availability.create({
                userId: decoded.id,
                date,
                startTime,
                endTime,
            });

        return res.status(201).json({
            success: true,
            availability,
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
}


// client-side validation
// AND
// server-side validation
