import mongoose from "mongoose";

const BookingSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },

        bookingLinkId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "BookingLink",
            required: true,
            index: true,
        },

        date: {
            type: String,
            required: true,
        },

        startTime: {
            type: String,
            required: true,
        },

        endTime: {
            type: String,
            required: true,
        },

        bookedBy: {
            type: String,
            required: true,
        },
    },
    {
        timestamps: true,
    }
);

BookingSchema.index(
    {
        bookingLinkId: 1,
        date: 1,
        startTime: 1,
    },
    {
        unique: true,
    }
);

export default mongoose.models.Booking ||
    mongoose.model("Booking", BookingSchema);
