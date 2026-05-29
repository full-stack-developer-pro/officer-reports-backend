const mongoose = require("mongoose");

const userAddressSchema = new mongoose.Schema(
  {
    line1: {
      type: String,
      trim: true,
    },
    city: {
      type: String,
      trim: true,
    },
    state: {
      type: String,
      trim: true,
    },
    zip: {
      type: String,
      trim: true,
    },
    country: {
      type: String,
      trim: true,
    },
  },
  { _id: false }
);

const siteAddressSchema = new mongoose.Schema(
  {
    line1: {
      type: String,
      trim: true,
    },
    city: {
      type: String,
      trim: true,
    },
    state: {
      type: String,
      trim: true,
    },
    zip: {
      type: String,
      trim: true,
    },
    country: {
      type: String,
      trim: true,
    },
  },
  { _id: false }
);

const bookingSchema = new mongoose.Schema(
  {
    jobDetails: {
      hours: {
        type: Number,
      },
      guards: {
        type: Number,
      },
      date: {
        type: Date,
      },
      time: {
        type: String,
      },
      details: {
        type: String,
        trim: true,
      },
    },

    siteDetails: {
      serviceType: {
        type: String,
        trim: true,
      },
      guardType: {
        type: String,
        trim: true,
      },
      isEmergency: {
        type: Boolean,
        default: false,
      },
      contactName: {
        type: String,
        trim: true,
      },
      contactPhone: {
        type: String,
        trim: true,
      },
      address: siteAddressSchema,
    },

    userDetails: {
      firstName: {
        type: String,
        trim: true,
      },
      lastName: {
        type: String,
        trim: true,
      },
      email: {
        type: String,
        trim: true,
      },
      phone: {
        type: String,
        trim: true,
      },
      address: userAddressSchema,
    },
    payment: {
      totalAmount: {
        type: Number,
      },
      stripeCustomerId: {
        type: String,
      },
      paymentIntentId: {
        type: String,
      },
      transactionId: {
        type: String,
      },
      paymentStatus: {
        type: String,
        enum: ["pending", "paid", "failed", "refunded"],
        default: "pending",
      },
    },
    consents: {
      terms: {
        type: Boolean,
        default: false,
      },
      privacy: {
        type: Boolean,
        default: false,
      },
      promo: {
        type: Boolean,
        default: false,
      },
    },
  },
  { timestamps: true }
);

const BookingModel = mongoose.model("Booking", bookingSchema);

module.exports = BookingModel;