import connectDB from "@/lib/mongodb";
import BookingLink from "@/models/BookingLink";
import Availability from "@/models/Availability";
import { generateSlots } from "@/lib/slotGenerator";
import Booking from "@/models/Booking";
import {
    addMinutes,
    getLocalDateString,
    isPastSlot,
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

        const { slug, date, startTime } =
            req.body;

        if (!slug || !date || !startTime) {
            return res.status(400).json({
                success: false,
                message: "Missing required fields",
            });
        }

        if (!isValidDateString(date) || !isValidTimeString(startTime)) {
            return res.status(400).json({
                success: false,
                message: "Invalid date or time format",
            });
        }

        const today = getLocalDateString();
        if (date < today) {
            return res.status(400).json({
                success: false,
                message: "Cannot book in the past",
            });
        }

        if (isPastSlot(date, startTime)) {
            return res.status(400).json({
                success: false,
                message: "Cannot book a past time slot",
            });
        }

        const bookingLink = await BookingLink.findOne({ slug });

        if (!bookingLink) {
            return res.status(404).json({
                success: false,
                message: "Invalid booking link",
            });
        }

        const availability =
            await Availability.find({
                userId: bookingLink.userId,
                date,
            });

        if (availability.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid availability",
            });
        }

        const isValidSlot = availability.some((item) =>
            generateSlots(item.startTime, item.endTime).includes(startTime)
        );

        if (!isValidSlot) {
            return res.status(400).json({
                success: false,
                message: "Invalid slot selected",
            });
        }

        const endTime = addMinutes(startTime, 30);

        const booking = await Booking.create({
            userId: bookingLink.userId,
            bookingLinkId: bookingLink._id,
            date,
            startTime,
            endTime,
            bookedBy: "Public User",
        });

        return res.status(201).json({
            success: true,
            booking,
        });
    } catch (error) {
        // Duplicate case handling
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message:
                    "This slot is already booked",
            });
        }

        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
}
