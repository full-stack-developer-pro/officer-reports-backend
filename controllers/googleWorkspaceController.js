const oauth2Client = require('../services/googleService');
const GmailAccount = require("../models/googleWorkspaceModel");
const { google } = require('googleapis');

exports.login = (req, res) => {
    const scopes = [
        'https://www.googleapis.com/auth/gmail.readonly',
        'https://www.googleapis.com/auth/gmail.send'
    ];

    const url = oauth2Client.generateAuthUrl({
        access_type: 'offline',
        prompt: 'consent',
        scope: scopes
    });
    res.redirect(url);
}

exports.callback = async (req, res) => {
    try {

        const code = req.query.code;

        const { tokens } = await oauth2Client.getToken(code);

        oauth2Client.setCredentials(tokens);

        const gmail = google.gmail({
            version: "v1",
            auth: oauth2Client
        });

        const profile = await gmail.users.getProfile({
            userId: "me"
        });

        const email = profile.data.emailAddress;

        await GmailAccount.findOneAndUpdate(
            { email },
            {
                email,
                refreshToken: tokens.refresh_token,
                scope: tokens.scope,
                expiryDate: tokens.expiry_date
            },
            { upsert: true, new: true }
        );

        res.json({
            success: true,
            email
        });

    } catch (err) {
        console.log(err);
        res.status(500).json({
            success: false,
            message: err.message
        });
    }
};

exports.getEmails = async (req, res) => {
    try {
        const { pageToken = null, limit = 20 } = req.query;

        const account = await GmailAccount.findOne();

        if (!account) {
            return res.status(404).json({
                success: false,
                message: "Gmail account not connected"
            });
        }

        oauth2Client.setCredentials({
            refresh_token: account.refreshToken
        });

        const gmail = google.gmail({
            version: "v1",
            auth: oauth2Client
        });

        const response = await gmail.users.messages.list({
            userId: "me",
            maxResults: Number(limit),
            pageToken
        });

        const messages = response.data.messages || [];

        const emails = [];

        for (const msg of messages) {

            const message = await gmail.users.messages.get({
                userId: "me",
                id: msg.id
            });

            const headers = message.data.payload.headers || [];

            emails.push({
                id: message.data.id,
                threadId: message.data.threadId,
                subject:
                    headers.find(h => h.name === "Subject")?.value || "",
                from:
                    headers.find(h => h.name === "From")?.value || "",
                date:
                    headers.find(h => h.name === "Date")?.value || "",
                snippet: message.data.snippet
            });
        }

        return res.status(200).json({
            success: true,
            count: emails.length,
            nextPageToken: response.data.nextPageToken || null,
            data: emails
        });

    } catch (error) {
        console.log(error);
        return res.status(500).json({
            success: false,
            message: error.message
        });

    }
};

exports.getEmail = async (req, res) => {
    try {
        const { id } = req.params;

        const account = await GmailAccount.findOne();

        if (!account) {
            return res.status(404).json({
                success: false,
                message: "Gmail account not connected"
            });
        }

        oauth2Client.setCredentials({
            refresh_token: account.refreshToken
        });

        const gmail = google.gmail({
            version: 'v1',
            auth: oauth2Client
        });

        const message = await gmail.users.messages.get({
            userId: 'me',
            id,
            format: 'full'
        });

        const headers = message.data.payload.headers;

        const subject = headers.find(h => h.name === 'Subject')?.value;
        const from = headers.find(h => h.name === 'From')?.value;
        const to = headers.find(h => h.name === 'To')?.value;
        const date = headers.find(h => h.name === 'Date')?.value;

        let body = '';

        function extractBody(payload) {
            if (payload.body?.data) {
                return Buffer.from(payload.body.data, 'base64')
                    .toString('utf8');
            }

            if (payload.parts) {
                for (const part of payload.parts) {
                    const result = extractBody(part);
                    if (result) return result;
                }
            }

            return '';
        }

        body = extractBody(message.data.payload);

        return res.status(200).json({
            success: true,
            data: {
                id: message.data.id,
                threadId: message.data.threadId,
                subject,
                from,
                to,
                date,
                body
            }
        });

    } catch (err) {

        console.log(err);

        return res.status(500).json({
            success: false,
            message: err.message
        });

    }
};