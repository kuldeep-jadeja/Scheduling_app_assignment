import { useState } from "react";
import connectDB from "@/lib/mongodb";
import BookingLink from "@/models/BookingLink";
import Availability from "@/models/Availability";
import Booking from "@/models/Booking";
import { generateSlots } from "@/lib/slotGenerator";
import { getLocalDateString, isPastSlot } from "@/lib/dateTime";
import styles from "@/styles/booking.module.scss";

export default function BookingPage({
    availabilityData,
    slug,
}) {
    const [dates, setDates] = useState(availabilityData);
    const [selectedDate, setSelectedDate] = useState("");

    const [selectedSlot, setSelectedSlot] = useState("");

    const [message, setMessage] = useState("");

    const currentAvailability =
        dates.find(
            (item) => item.date === selectedDate
        );

    const availableDateSet = new Set(dates.map((item) => item.date));

    const formatDate = (date) =>
        new Intl.DateTimeFormat("en", {
            weekday: "short",
            month: "short",
            day: "numeric",
        }).format(new Date(`${date}T00:00:00`));

    const handleDateChange = (e) => {
        setSelectedDate(e.target.value);
        setSelectedSlot("");
        setMessage("");
    };

    const selectDate = (date) => {
        setSelectedDate(date);
        setSelectedSlot("");
        setMessage("");
    };

    const handleBooking = async () => {
        if (!selectedDate || !selectedSlot) {
            setMessage("Please select slot");
            return;
        }

        try {
            const response = await fetch(
                "/api/bookings",
                {
                    method: "POST",

                    headers: {
                        "Content-Type": "application/json",
                    },

                    body: JSON.stringify({
                        slug,
                        date: selectedDate,
                        startTime: selectedSlot,
                    }),
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message);
            }

            setDates((prev) =>
                prev
                    .map((item) => {
                        if (item.date !== selectedDate) {
                            return item;
                        }

                        return {
                            ...item,
                            availableSlots: item.availableSlots.filter(
                                (slot) => slot !== selectedSlot
                            ),
                        };
                    })
                    .filter((item) => item.availableSlots.length > 0)
            );
            setSelectedSlot("");
            setMessage("Booking successful");
        } catch (error) {
            setMessage(error.message);
        }
    };

    return (
        <div className={styles.container}>
            <main className={styles.bookingShell}>
                <section className={styles.card}>
                    <div className={styles.cardHeader}>
                        <p className={styles.eyebrow}>Appointment</p>
                        <h2>Select date and time</h2>
                    </div>

                    <div className={styles.dateSection}>
                        <label htmlFor="booking-date">Date</label>

                        <input
                            id="booking-date"
                            className={styles.datePicker}
                            type="date"
                            min={getLocalDateString()}
                            value={selectedDate}
                            onChange={handleDateChange}
                        />

                        <div className={styles.dateRail}>
                            {dates.map((item) => (
                                <button
                                    key={item.date}
                                    className={
                                        selectedDate === item.date
                                            ? styles.active
                                            : ""
                                    }
                                    onClick={() => selectDate(item.date)}
                                    type="button"
                                >
                                    <span>{formatDate(item.date)}</span>
                                    <small>{item.availableSlots.length} slots</small>
                                </button>
                            ))}
                        </div>

                        {selectedDate && !availableDateSet.has(selectedDate) && (
                            <p className={styles.emptyState}>
                                No available slots for this date.
                            </p>
                        )}
                    </div>

                    {currentAvailability && (
                        <div className={styles.slotSection}>
                            <div className={styles.slotHeader}>
                                <h3>{formatDate(selectedDate)}</h3>
                                <p>{currentAvailability.availableSlots.length} slots available</p>
                            </div>

                            <div className={styles.slotList}>
                                {currentAvailability.availableSlots.map(
                                    (slot) => (
                                        <button
                                            key={slot}
                                            type="button"
                                            className={
                                                selectedSlot === slot
                                                    ? styles.active
                                                    : ""
                                            }
                                            onClick={() =>
                                                setSelectedSlot(slot)
                                            }
                                        >
                                            {slot}
                                        </button>
                                    )
                                )}
                            </div>
                        </div>
                    )}

                    <div className={styles.bookingFooter}>
                        <div>
                            <span>Selected</span>
                            <p>
                                {selectedDate && selectedSlot
                                    ? `${formatDate(selectedDate)} at ${selectedSlot}`
                                    : "No slot selected"}
                            </p>
                        </div>

                        <button
                            className={styles.bookButton}
                            onClick={handleBooking}
                            disabled={!selectedDate || !selectedSlot}
                        >
                            Book Slot
                        </button>
                    </div>

                    {message && (
                        <p className={styles.message}>
                            {message}
                        </p>
                    )}
                </section>
            </main>
        </div>
    );
}

export async function getServerSideProps(
    context
) {
    try {
        await connectDB();

        const { slug } = context.params;

        const bookingLink = await BookingLink.findOne({ slug });

        if (!bookingLink) {
            return {
                notFound: true,
            };
        }

        const availability =
            await Availability.find({
                userId: bookingLink.userId,
            }).lean();

        const bookings = await Booking.find({
            bookingLinkId: bookingLink._id,
        }).lean();

        const bookedSlotsByDate = bookings.reduce((acc, booking) => {
            if (!acc.has(booking.date)) {
                acc.set(booking.date, new Set());
            }

            acc.get(booking.date).add(booking.startTime);
            return acc;
        }, new Map());

        const slotsByDate = availability
            .filter((item) => item.date >= getLocalDateString())
            .reduce((acc, item) => {
                const bookedSlots =
                    bookedSlotsByDate.get(item.date) || new Set();

                const slots = generateSlots(
                    item.startTime,
                    item.endTime
                ).filter(
                    (slot) =>
                        !bookedSlots.has(slot) &&
                        !isPastSlot(item.date, slot)
                );

                if (slots.length === 0) {
                    return acc;
                }

                if (!acc.has(item.date)) {
                    acc.set(item.date, new Set());
                }

                slots.forEach((slot) => acc.get(item.date).add(slot));
                return acc;
            }, new Map());

        const availabilityData = Array.from(slotsByDate.entries())
            .map(([date, slots]) => ({
                date,
                availableSlots: Array.from(slots).sort(),
            }))
            .sort((a, b) => a.date.localeCompare(b.date));

        return {
            props: {
                slug,
                availabilityData: JSON.parse(
                    JSON.stringify(availabilityData)
                ),
            },
        };
    } catch (error) {
        return {
            notFound: true,
        };
    }
}
