const Stripe = require("stripe");
const BookingModel = require("../models/bookingModel");
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
const { sendBookingNotificationEmail } = require("../services/emailService");

module.exports.createSecurityBooking = async (req, res) => {
    try {
        const data = req.body;
        const totalAmount = Number(data.payment.totalAmount);

        if (!totalAmount || totalAmount <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid payment amount",
                data: null,
            });
        }

        const existingCustomers = await stripe.customers.list({
            email: data.userDetails.email,
            limit: 1,
        });

        let customer;

        if (existingCustomers.data.length > 0) {
            customer = existingCustomers.data[0];
        } else {
            customer = await stripe.customers.create({
                name: `${data.userDetails.firstName || ""} ${data.userDetails.lastName || ""}`,
                email: data.userDetails.email,
                phone: data.userDetails.phone,
            });
        }

        const paymentIntent = await stripe.paymentIntents.create({
            amount: Math.round(totalAmount * 100),
            currency: "usd",
            customer: customer.id,
            automatic_payment_methods: {
                enabled: true,
            },
            metadata: {
                customerEmail: data.userDetails.email || "",
                serviceType: data.siteDetails.serviceType || "",
            },
        });

        const securityBooking = new BookingModel({
            ...data,
            payment: {
                ...data.payment,
                stripeCustomerId: customer.id,
                paymentIntentId: paymentIntent.id,
                paymentStatus: "pending",
            },
        });

        await securityBooking.save();

        res.status(201).json({
            success: true,
            message: "Payment intent created successfully",
            data: {
                securityBooking,
                clientSecret: paymentIntent.client_secret,
                paymentIntentId: paymentIntent.id,
            },
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Internal server error",
            error: error.message,
            data: null,
        });
    }
};

module.exports.verifyPayment = async (req, res) => {
    try {
        const { paymentIntentId } = req.body;

        if (!paymentIntentId) {
            return res.status(400).json({
                success: false,
                message: "Payment intent id is required",
                data: null,
            });
        }

        const paymentIntent = await stripe.paymentIntents.retrieve(
            paymentIntentId
        );

        const booking = await BookingModel.findOne({
            "payment.paymentIntentId": paymentIntentId,
        });

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: "data not found",
                data: null,
            });
        }

        if (paymentIntent.status === "succeeded") {

            booking.payment.paymentStatus = "paid";
            booking.payment.transactionId = paymentIntent.latest_charge;

            await booking.save();

            sendBookingNotificationEmail(booking).catch((emailErr) => {
                console.error("Booking notification email sending failed:", emailErr);
            });

            return res.status(200).json({
                success: true,
                message: "Payment verified successfully",
                data: booking,
            });
        }

        return res.status(400).json({
            success: false,
            message: "Payment not completed",
            data: paymentIntent.status,
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Internal server error",
            error: error.message,
            data: null,
        });
    }
};

module.exports.getBookings = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const skip = (page - 1) * limit;
        const jobRequests = await BookingModel.find()
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit);

        res.status(200).json({
            success: true,
            message: "Security bookings fetched successfully",
            data: jobRequests,
            pagination: {
                total: await BookingModel.countDocuments(),
                page,
                limit,
            },
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Internal server error",
            error: error.message,
            data: null,
        });
    }
};

module.exports.filterBookings = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const skip = (page - 1) * limit;
        const { search, paymentStatus } = req.query;

        const filter = {};

        if (search) {
            filter.$or = [
                {
                    "userDetails.firstName": {
                        $regex: search,
                        $options: "i",
                    },
                },
                {
                    "userDetails.email": {
                        $regex: search,
                        $options: "i",
                    },
                },
                {
                    "userDetails.phone": {
                        $regex: search,
                        $options: "i",
                    },
                },
            ];
        }

        if (paymentStatus) {
            filter["payment.paymentStatus"] = paymentStatus;
        }

        const jobRequests = await BookingModel.find(filter)
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit);

        return res.status(200).json({
            success: true,
            message: "Security bookings filtered successfully",
            data: jobRequests,
            pagination: {
                total: await BookingModel.countDocuments(),
                page,
                limit,
            },
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Internal server error",
            error: error.message,
            data: null,
        });
    }
};