import jwt from "jsonwebtoken";

import { nanoid } from "nanoid";

import connectDB from "@/lib/mongodb";

import BookingLink from "@/models/BookingLink";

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

        let bookingLink;

        for (let attempt = 0; attempt < 3; attempt += 1) {
            try {
                bookingLink = await BookingLink.create({
                    userId: decoded.id,
                    slug: nanoid(10),
                });
                break;
            } catch (error) {
                if (error.code !== 11000 || attempt === 2) {
                    throw error;
                }
            }
        }

        return res.status(200).json({
            success: true,
            bookingLink: `${process.env.NEXT_PUBLIC_BASE_URL}/book/${bookingLink.slug}`,
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
}
