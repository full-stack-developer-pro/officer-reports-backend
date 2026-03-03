const Contact = require('../models/contactModel');

module.exports.addContact = async (req, res) => {
    try {
        const contactData = req.body;

        const attachments = {
            contracts: [],
            ndas: [],
            postOrders: [],
            photos: [],
            complianceDocs: []
        };

        if (req.files) {
            Object.keys(req.files).forEach((field) => {
                req.files[field].forEach(file => {
                    if (attachments[field]) {
                        attachments[field].push(file.path);
                    }
                });
            });
        }

        contactData.attachments = attachments;

        const newContact = new Contact(contactData);
        await newContact.save();

        return res.status(201).json({
            success: true,
            message: 'Contact added successfully',
            contact: newContact
        });

    } catch (err) {
        return res.status(500).json({
            success: false,
            message: 'Internal Server Error',
            error: err.message
        });
    }
};

module.exports.getContacts = async (req, res) => {
    try {
        const { city, industryCategory, subCategory } = req.query;

        const filter = {};

        if (city) {
            filter.city = { $regex: city, $options: 'i' };
        }

        if (industryCategory) {
            filter.industryCategory = { $regex: industryCategory, $options: 'i' };
        }

        if (subCategory) {
            filter.subCategory = { $regex: subCategory, $options: 'i' };
        }

        const contacts = await Contact.find(filter).sort({ createdAt: -1 });

        return res.status(200).json({
            message: 'Contacts retrieved successfully',
            success: true,
            data: contacts
        });
    } catch (err) {
        return res.status(500).json({
            success: false,
            message: 'Internal Server Error',
            error: err.message
        });
    }
};

module.exports.getContactById = async (req, res) => {
    try {
        const { id } = req.params;
        const contact = await Contact.findById(id);
        if (!contact) {
            return res.status(404).json({
                success: false,
                message: 'Contact not found',
                data: null
            });
        }
        return res.status(200).json({
            message: 'Contact retrieved successfully',
            success: true,
            data: contact
        });
    } catch (err) {
        return res.status(500).json({
            success: false,
            message: 'Internal Server Error',
            error: err.message
        });
    }
};

module.exports.updateContact = async (req, res) => {
    try {
        const { id } = req.params;
        const contactData = req.body;

        const contact = await Contact.findById(id);
        if (!contact) {
            return res.status(404).json({
                success: false,
                message: 'Contact not found'
            });
        }

        const attachments = {
            contracts: contact.attachments?.contracts || [],
            ndas: contact.attachments?.ndas || [],
            postOrders: contact.attachments?.postOrders || [],
            photos: contact.attachments?.photos || [],
            complianceDocs: contact.attachments?.complianceDocs || []
        };

        if (req.files) {
            Object.keys(req.files).forEach(field => {
                if (attachments.hasOwnProperty(field)) {
                    attachments[field] = req.files[field].map(file => file.path);
                }
            });
        }

        contactData.attachments = attachments;

        const updatedContact = await Contact.findByIdAndUpdate(
            id,
            contactData,
            { new: true }
        );

        return res.status(200).json({
            success: true,
            message: 'Contact updated successfully',
            data: updatedContact
        });

    } catch (err) {
        return res.status(500).json({
            success: false,
            message: 'Internal Server Error',
            error: err.message
        });
    }
};

module.exports.deleteContact = async (req, res) => {
    try {
        const { id } = req.params;
        const deletedContact = await Contact.findByIdAndDelete(id);
        if (!deletedContact) {
            return res.status(404).json({
                success: false,
                message: 'Contact not found',
                data: null
            });
        }
        return res.status(200).json({
            message: 'Contact deleted successfully',
            success: true,
            data: deletedContact
        });
    } catch (err) {
        return res.status(500).json({
            success: false,
            message: 'Internal Server Error',
            error: err.message
        });
    }
};

module.exports.generateContactsDetailsPDF = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "No PDF file uploaded"
            });
        }

        return res.status(200).json({
            success: true,
            message: "PDF generated successfully",
            data: {
                pdfPath: req.file.path,
                fileName: req.file.filename
            }
        });

    } catch (err) {
        return res.status(500).json({
            success: false,
            message: "Internal Server Error",
            error: err.message
        });
    }
};