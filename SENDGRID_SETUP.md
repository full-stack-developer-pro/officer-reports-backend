# SendGrid Email Integration Setup

## Overview
This backend now uses SendGrid for email threading functionality. The email threads feature allows for proper email conversation tracking with support for attachments and threading headers.

## Setup Instructions

### 1. Add Environment Variables
Create or update your `.env` file with the following:

```env
SENDGRID_API_KEY=your_sendgrid_api_key_here
SENDGRID_SENDER_EMAIL=your_verified_sender_email@domain.com
```

**Note**: The `SENDGRID_SENDER_EMAIL` must be a verified sender address in your SendGrid account.

### 2. Verify Sender Email
Before using this integration:
1. Go to SendGrid Dashboard
2. Navigate to Settings → Sender Authentication
3. Add and verify your sender email address

### 3. Get Your API Key
1. In SendGrid Dashboard, go to Settings → API Keys
2. Create a new API key with "Mail Send" permissions
3. Copy the API key and add it to your `.env` file

## How Email Threading Works

### Thread Creation
- When an email is sent without a `threadId`, a new thread is created
- Thread includes all participants (sender and recipients)
- Each thread has a unique `threadKey` for identification

### Email Headers
The service automatically manages:
- **Message-ID**: Unique identifier for each email
- **In-Reply-To**: References the previous message in the thread
- **References**: Lists all messages in the conversation chain

### API Endpoint
**POST** `/api/email-threads/send`

Request body:
```json
{
  "to": "recipient@example.com",
  "subject": "Email subject",
  "html": "<p>Email body</p>",
  "text": "Email text version",
  "threadId": "optional_thread_id",
  "contextId": "optional_context_id",
  "attachments": []
}
```

Response:
```json
{
  "success": true,
  "data": {
    "thread": { /* thread object */ },
    "message": { /* message object */ }
  }
}
```

## Features

✅ Email threading with proper headers
✅ Attachment support
✅ Multiple recipient support
✅ Context-based message retrieval
✅ Automatic thread linking
✅ Sender verification

## Testing

1. Ensure `.env` variables are set correctly
2. Test with a POST request to the email endpoint
3. Check SendGrid Activity Feed in dashboard for delivery status

## Migration from Brevo

The service has been migrated from Brevo to SendGrid. All email thread functionality remains the same, only the backend service has changed.
