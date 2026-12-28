
require("dotenv").config();

const axios = require("axios");

const sendTestMessage = async () => {
  try {
    const {
      MSG91_AUTH_KEY,
      MSG91_INTEGRATED_NUMBER,
      MSG91_TEST_NUMBER,
    } = process.env;

    if (
      !MSG91_AUTH_KEY ||
      !MSG91_INTEGRATED_NUMBER ||
      !MSG91_TEST_NUMBER
    ) {
      throw new Error("Missing MSG91 environment variables");
    }

    const message =
      "Hello! This is a test WhatsApp message sent using MSG91 and Node.js.";

    const payload = {
      integrated_number: MSG91_INTEGRATED_NUMBER,
      recipient_number: MSG91_TEST_NUMBER,
      content_type: "text",
      text: message,
    };

    const response = await axios.post(
      "https://control.msg91.com/api/v5/whatsapp/whatsapp-outbound-message/",
      payload,
      {
        headers: {
          authkey: MSG91_AUTH_KEY,
          accept: "application/json",
          "content-type": "application/json",
        },
        timeout: 15000,
      }
    );

    console.log("MSG91 API Response:");
    console.log(JSON.stringify(response.data, null, 2));

  } catch (error) {
    console.error("WhatsApp sending failed:");

    console.error(
      error.response?.data || error.message
    );
  }
};

sendTestMessage();
