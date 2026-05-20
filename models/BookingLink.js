import mongoose from "mongoose";

const BookingLinkSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true,
        },

        slug: {
            type: String,
            required: true,
            unique: true,
            index: true,
        },
    },
    {
        timestamps: true,
    }
);

export default mongoose.models.BookingLink ||
    mongoose.model("BookingLink", BookingLinkSchema);
