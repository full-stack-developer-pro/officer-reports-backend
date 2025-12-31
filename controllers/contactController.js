const Contact = require('../models/contactModel');

module.exports.addContact = async (req, res) => {
    try {
        const contactData = req.body;
        const attachments = req.files ? req.files.map(file => file.path) : [];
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
        const contacts = await Contact.find().sort({ createdAt: -1 });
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
                message: 'Contact not found',
                data: null
            });
        }
        
        if (req.files && req.files.length > 0) {
            const newAttachments = req.files.map(file => file.path);
            contactData.attachments = [
                ...(contact.attachments || []),
                ...newAttachments
            ];
        } else {
            contactData.attachments = contact.attachments;
        }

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