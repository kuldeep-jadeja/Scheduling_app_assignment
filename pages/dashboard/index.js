import { useState } from "react";
import { verifyToken } from "@/lib/auth";
import { getLocalDateString } from "@/lib/dateTime";
import styles from "@/styles/dashboard.module.scss";

export default function DashboardPage() {
    const [formData, setFormData] = useState({
        date: "",
        startTime: "",
        endTime: "",
    });
    const [availabilities, setAvailabilities] = useState([]);
    const [bookingLink, setBookingLink] = useState("");
    const [loading, setLoading] = useState(false);
    const [linkLoading, setLinkLoading] = useState(false);
    const [copied, setCopied] = useState(false);
    const [error, setError] = useState("");

    const handleChange = (e) => {
        setFormData((prev) => ({
            ...prev,
            [e.target.name]: e.target.value,
        }));
    };

    const handleSaveAvailability = async (e) => {
        e.preventDefault();

        const { date, startTime, endTime } = formData;
        const today = getLocalDateString();

        if (!date || !startTime || !endTime) {
            setError("All fields are required");
            return;
        }

        if (date < today) {
            setError("Past dates are not allowed");
            return;
        }

        if (startTime >= endTime) {
            setError("End time must be after start time");
            return;
        }

        try {
            setLoading(true);
            setError("");

            const response = await fetch("/api/availability", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(formData),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Failed to save");
            }

            setAvailabilities((prev) => [
                ...prev,
                data.availability,
            ]);

            setFormData({
                date: "",
                startTime: "",
                endTime: "",
            });
        } catch (error) {
            setError(error.message);
        } finally {
            setLoading(false);
        }
    };

    const handleGenerateLink = async () => {
        try {
            setLinkLoading(true);
            setError("");
            setCopied(false);

            const response = await fetch("/api/generate-link", {
                method: "POST",
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Failed to generate link");
            }

            setBookingLink(data.bookingLink);
        } catch (error) {
            setError(error.message);
        } finally {
            setLinkLoading(false);
        }
    };

    const handleCopyLink = async () => {
        await navigator.clipboard.writeText(bookingLink);
        setCopied(true);
    };

    return (
        <div className={styles.dashboardContainer}>
            <main className={styles.shell}>
                <div className={styles.contentGrid}>
                    <section className={styles.card}>
                        <div className={styles.sectionHeader}>
                            <p className={styles.eyebrow}>Availability</p>
                            <h2>Add a time window</h2>
                        </div>

                        <form onSubmit={handleSaveAvailability} className={styles.form}>
                            <div className={styles.formGroup}>
                                <label>Select Date</label>
                                <input
                                    type="date"
                                    name="date"
                                    min={getLocalDateString()}
                                    value={formData.date}
                                    onChange={handleChange}
                                />
                            </div>

                            <div className={styles.timeGrid}>
                                <div className={styles.formGroup}>
                                    <label>Start Time</label>
                                    <input
                                        type="time"
                                        name="startTime"
                                        value={formData.startTime}
                                        onChange={handleChange}
                                    />
                                </div>

                                <div className={styles.formGroup}>
                                    <label>End Time</label>
                                    <input
                                        type="time"
                                        name="endTime"
                                        value={formData.endTime}
                                        onChange={handleChange}
                                    />
                                </div>
                            </div>

                            {error && (
                                <p className={styles.error}>
                                    {error}
                                </p>
                            )}

                            <button
                                type="submit"
                                disabled={loading}
                                className={styles.saveButton}
                            >
                                {loading ? "Saving..." : "Save Availability"}
                            </button>
                        </form>
                    </section>

                    <section className={styles.card}>
                        <div className={styles.sectionHeader}>
                            <p className={styles.eyebrow}>Share</p>
                            <h2>Booking link</h2>
                        </div>

                        <button
                            onClick={handleGenerateLink}
                            disabled={linkLoading}
                            className={styles.generateButton}
                        >
                            {linkLoading ? "Generating..." : "Generate Booking Link"}
                        </button>

                        {bookingLink ? (
                            <div className={styles.linkBox}>
                                <input value={bookingLink} readOnly />
                                <button onClick={handleCopyLink}>
                                    {copied ? "Copied" : "Copy"}
                                </button>
                            </div>
                        ) : (
                            <p className={styles.muted}>
                                Your public booking link will appear here.
                            </p>
                        )}
                    </section>
                </div>

                <section className={styles.timelineCard}>
                    <div className={styles.sectionHeader}>
                        <p className={styles.eyebrow}>Session List</p>
                        <h2>Saved Availability</h2>
                    </div>

                    <div className={styles.list}>
                        {availabilities.length === 0 ? (
                            <div className={styles.emptyState}>
                                <span>No windows yet</span>
                                <p>Create your first availability block above.</p>
                            </div>
                        ) : (
                            availabilities.map((item) => (
                                <div
                                    key={item._id}
                                    className={styles.availabilityItem}
                                >
                                    <div className={styles.dateBadge}>
                                        <span>{item.date.split("-")[2]}</span>
                                        <small>
                                            {new Intl.DateTimeFormat("en", {
                                                month: "short",
                                            }).format(new Date(`${item.date}T00:00:00`))}
                                        </small>
                                    </div>

                                    <div>
                                        <p>{item.date}</p>
                                        <strong>
                                            {item.startTime} - {item.endTime}
                                        </strong>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </section>
            </main>
        </div>
    );
}

export async function getServerSideProps(context) {
    try {
        const token = context.req.cookies.token;

        if (!token) {
            return {
                redirect: {
                    destination: "/login",
                    permanent: false,
                },
            };
        }

        verifyToken(token);

        return {
            props: {},
        };
    } catch (error) {
        return {
            redirect: {
                destination: "/login",
                permanent: false,
            },
        };
    }
}
