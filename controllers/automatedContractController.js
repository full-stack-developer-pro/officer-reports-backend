const AutomatedContract = require("../models/automatedContractModel");
const axios = require("axios");
const sendgridService = require("../services/sendgridService");
const {
    automatedContractEmailTemplate,
    automatedPaymentPdfEmailTemplate,
} = require("../services/emailTemplates");

const editableFields = [
    "oldPdf",
    "paymentPdf",
    "signedPdf",
    "recipients",
    "clientSigned",
    "clientSignedPaymentPdf",
    "signedDate",
    "signedPaymentDate",
    "includePaymentPages",
];

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const getPdfAttachment = async (pdfUrl, fieldName = "oldPdf", filename = "contract.pdf") => {
    let url;
    try {
        url = new URL(pdfUrl);
    } catch {
        throw new Error(`${fieldName} must be a Cloudinary PDF URL.`);
    }

    if (url.protocol !== "https:" || url.hostname !== "res.cloudinary.com" || !url.pathname.includes("/raw/upload/")) {
        throw new Error(`${fieldName} must be a Cloudinary PDF URL.`);
    }

    const response = await axios.get(url.toString(), {
        responseType: "arraybuffer",
        timeout: 20000,
        maxRedirects: 0,
        maxContentLength: 30 * 1024 * 1024,
    });

    return {
        content: Buffer.from(response.data).toString("base64"),
        name: filename,
        contentType: "application/pdf",
    };
};

const getPayload = (body = {}, files = {}) => {
    const payload = {};

    for (const field of editableFields) {
        if (Object.prototype.hasOwnProperty.call(body, field)) {
            payload[field] = body[field];
        }
    }

    for (const field of ["oldPdf", "paymentPdf", "signedPdf"]) {
        if (files[field] && files[field][0]) {
            payload[field] = files[field][0].path;
        }
    }

    if (Object.prototype.hasOwnProperty.call(payload, "recipients")) {
        if (typeof payload.recipients === "string") {
            try {
                payload.recipients = JSON.parse(payload.recipients);
            } catch {
                return { error: "recipients must be a JSON array of strings." };
            }
        }
        if (!Array.isArray(payload.recipients) || payload.recipients.some((item) => typeof item !== "string")) {
            return { error: "recipients must be an array of strings." };
        }
    }

    for (const field of ["clientSigned", "clientSignedPaymentPdf", "includePaymentPages"]) {
        if (Object.prototype.hasOwnProperty.call(payload, field)) {
            if (payload[field] === "true") payload[field] = true;
            if (payload[field] === "false") payload[field] = false;
            if (typeof payload[field] !== "boolean") {
                return { error: `${field} must be a boolean.` };
            }
        }
    }

    for (const field of ["signedDate", "signedPaymentDate"]) {
        if (Object.prototype.hasOwnProperty.call(payload, field)) {
            const date = new Date(payload[field]);
            if (Number.isNaN(date.getTime())) {
                return { error: `${field} must be a valid date.` };
            }
            payload[field] = date;
        }
    }

    for (const field of ["oldPdf", "paymentPdf", "signedPdf"]) {
        if (Object.prototype.hasOwnProperty.call(payload, field) && typeof payload[field] !== "string") {
            return { error: `${field} must be a string.` };
        }
    }

    return { payload };
};

const parsePositiveInteger = (value, defaultValue, maximum = Number.MAX_SAFE_INTEGER) => {
    if (value === undefined) return { value: defaultValue };

    const parsed = Number(value);
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > maximum) {
        return { error: `Value must be an integer between 1 and ${maximum}.` };
    }

    return { value: parsed };
};

exports.createAutomatedContract = async (req, res) => {
    try {
        const { payload, error } = getPayload(req.body, req.files);
        if (error) {
            return res.status(400).json({ success: false, message: error });
        }
        if (!payload.oldPdf) {
            return res.status(400).json({
                success: false,
                message: "oldPdf is required to send the signing email.",
            });
        }
        if (!payload.recipients || payload.recipients.length === 0 || payload.recipients.some((email) => !email.trim())) {
            return res.status(400).json({
                success: false,
                message: "At least one recipient email address is required.",
            });
        }

        const attachment = await getPdfAttachment(payload.oldPdf);
        const automatedContract = await AutomatedContract.create(payload);

        const signingLink = `https://sbg-leads-panel.vercel.app/client-signature/${automatedContract._id}`;
        const emailContent = automatedContractEmailTemplate(signingLink);

        try {
            await sendgridService.sendEmail({
                to: payload.recipients,
                ...emailContent,
                attachments: [attachment],
            });
        } catch (emailError) {
            console.error("Automated contract email failed:", emailError.response?.body || emailError.message);
            return res.status(502).json({
                success: false,
                message: "The automated contract was created, but the signing email could not be sent.",
                error: emailError.message,
                data: automatedContract,
                emailSent: false,
            });
        }

        return res.status(201).json({
            success: true,
            message: "Automated contract created and signing email sent successfully.",
            data: automatedContract,
            emailSent: true,
        });
    } catch (error) {
        console.error(error);
        return res.status(400).json({
            success: false,
            message: "Unable to create automated contract.",
            error: error.message,
        });
    }
};

exports.sendAutomatedPaymentPdf = async (req, res) => {
    try {
        const automatedContract = await AutomatedContract.findById(req.params.id);
        if (!automatedContract) {
            return res.status(404).json({
                success: false,
                message: "Automated contract not found.",
            });
        }

        if (typeof automatedContract.paymentPdf !== "string" || !automatedContract.paymentPdf.trim()) {
            return res.status(400).json({
                success: false,
                message: "A paymentPdf must be saved on the automated contract before sending.",
            });
        }

        if (
            !Array.isArray(automatedContract.recipients) ||
            automatedContract.recipients.length === 0 ||
            automatedContract.recipients.some((email) => typeof email !== "string" || !email.trim())
        ) {
            return res.status(400).json({
                success: false,
                message: "At least one valid recipient email address is required.",
            });
        }

        const attachment = await getPdfAttachment(
            automatedContract.paymentPdf,
            "paymentPdf",
            "payment.pdf"
        );
        const signingLink = `https://sbg-leads-panel.vercel.app/sign-payment-form/${automatedContract._id}`;
        const emailContent = automatedPaymentPdfEmailTemplate(signingLink);

        try {
            await sendgridService.sendEmail({
                to: automatedContract.recipients.map((email) => email.trim()),
                ...emailContent,
                attachments: [attachment],
            });
        } catch (emailError) {
            console.error("Automated payment PDF email failed:", emailError.response?.body || emailError.message);
            return res.status(502).json({
                success: false,
                message: "The payment PDF could not be sent by email.",
                error: emailError.message,
                emailSent: false,
            });
        }

        return res.status(200).json({
            success: true,
            message: "Payment PDF sent to recipients successfully.",
            data: automatedContract,
            emailSent: true,
        });
    } catch (error) {
        console.error("Unable to send automated payment PDF:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to send payment PDF.",
            error: error.message,
        });
    }
};

exports.getAllAutomatedContracts = async (req, res) => {
    try {
        const pageResult = parsePositiveInteger(req.query.page, 1);
        const limitResult = parsePositiveInteger(req.query.limit, 10, 100);
        if (pageResult.error || limitResult.error) {
            return res.status(400).json({
                success: false,
                message: pageResult.error || limitResult.error,
            });
        }

        const page = pageResult.value;
        const limit = limitResult.value;
        const filter = {};
        const andConditions = [];

        if (req.query.clientSigned !== undefined) {
            if (req.query.clientSigned !== "true" && req.query.clientSigned !== "false") {
                return res.status(400).json({
                    success: false,
                    message: "clientSigned filter must be true or false.",
                });
            }
            filter.clientSigned = req.query.clientSigned === "true";
        }

        if (typeof req.query.recipients === "string" && req.query.recipients.trim()) {
            filter.recipients = new RegExp(escapeRegex(req.query.recipients.trim()), "i");
        }

        if (typeof req.query.search === "string" && req.query.search.trim()) {
            const search = new RegExp(escapeRegex(req.query.search.trim()), "i");
            andConditions.push({
                $or: [{ oldPdf: search }, { signedPdf: search }, { recipients: search }],
            });
        }

        const dateRange = {};
        for (const [queryField, operator] of [["signedDateFrom", "$gte"], ["signedDateTo", "$lte"]]) {
            if (req.query[queryField] !== undefined) {
                const date = new Date(req.query[queryField]);
                if (Number.isNaN(date.getTime())) {
                    return res.status(400).json({
                        success: false,
                        message: `${queryField} must be a valid date.`,
                    });
                }
                dateRange[operator] = date;
            }
        }

        if (dateRange.$gte && dateRange.$lte && dateRange.$gte > dateRange.$lte) {
            return res.status(400).json({
                success: false,
                message: "signedDateFrom must be earlier than or equal to signedDateTo.",
            });
        }
        if (Object.keys(dateRange).length) {
            filter.signedDate = dateRange;
        }
        if (andConditions.length) {
            filter.$and = andConditions;
        }

        const skip = (page - 1) * limit;
        const [data, total] = await Promise.all([
            AutomatedContract.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
            AutomatedContract.countDocuments(filter),
        ]);

        return res.status(200).json({
            success: true,
            message: "Automated contracts retrieved successfully.",
            data,
            pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit),
            },
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "Unable to retrieve automated contracts.",
            error: error.message,
        });
    }
};

exports.getAutomatedContractById = async (req, res) => {
    try {
        const automatedContract = await AutomatedContract.findById(req.params.id);
        if (!automatedContract) {
            return res.status(404).json({ success: false, message: "Automated contract not found." });
        }

        return res.status(200).json({
            success: true,
            message: "Automated contract retrieved successfully.",
            data: automatedContract,
        });
    } catch (error) {
        console.error(error);
        return res.status(400).json({
            success: false,
            message: "Unable to retrieve automated contract.",
            error: error.message,
        });
    }
};

exports.updateAutomatedContract = async (req, res) => {
    try {
        const { payload, error } = getPayload(req.body, req.files);
        if (error) {
            return res.status(400).json({ success: false, message: error });
        }
        if (!Object.keys(payload).length) {
            return res.status(400).json({
                success: false,
                message: "At least one editable field is required.",
            });
        }

        const automatedContract = await AutomatedContract.findByIdAndUpdate(req.params.id, payload, {
            new: true,
            runValidators: true,
        });
        if (!automatedContract) {
            return res.status(404).json({ success: false, message: "Automated contract not found." });
        }

        return res.status(200).json({
            success: true,
            message: "Automated contract updated successfully.",
            data: automatedContract,
        });
    } catch (error) {
        console.error(error);
        return res.status(400).json({
            success: false,
            message: "Unable to update automated contract.",
            error: error.message,
        });
    }
};

exports.deleteAutomatedContract = async (req, res) => {
    try {
        const automatedContract = await AutomatedContract.findByIdAndDelete(req.params.id);
        if (!automatedContract) {
            return res.status(404).json({ success: false, message: "Automated contract not found." });
        }

        return res.status(200).json({
            success: true,
            message: "Automated contract deleted successfully.",
            data: automatedContract,
        });
    } catch (error) {
        console.error(error);
        return res.status(400).json({
            success: false,
            message: "Unable to delete automated contract.",
            error: error.message,
        });
    }
};
