const QRCode = require('qrcode');
const PDFDocument = require('pdfkit');
const QRCodeModel = require('../models/siteCheckInOutCodeModel'); 
const response = require("../services/response");
const fs = require('fs');
const path = require('path');
const ClientSiteModel= require("../models/sitesModel")
const htmlPDF = require('html-pdf');
const ejs = require('ejs');

// module.exports.generateQRCode = async (req, res) => {
//     try {
//         const { codeName, clientSiteId } = req.body;

//         const qrCodeUrl = await QRCode.toDataURL(codeName);

//         const newQRCode = new QRCodeModel({
//             codeName,          
//             qrCodeUrl,
//             clientSiteId  
//         });

//         const savedQRCode = await newQRCode.save();

//         res.status(200).json({
//             success: true,
//             message: "QR code generated and saved successfully.",
//             data: savedQRCode  
//         });
//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: "Error generating or saving QR code.",
//             error: error.message
//         });
//     }
// };


module.exports.generateQRCode = async (req, res) => {
    try {
      const { codeName, clientSiteId } = req.body;
  
      const qrCodeUrl = await QRCode.toDataURL(codeName);
  
      const newQRCode = new QRCodeModel({
        codeName,
        qrCodeUrl,
        clientSiteId
      });
      const savedQRCode = await newQRCode.save();
  
      const templatePath = path.join(__dirname, '../services/qr_code_template.ejs'); 
      const htmlString = await ejs.renderFile(templatePath, {
        codeName: savedQRCode.codeName,
        qrCodeUrl: savedQRCode.qrCodeUrl,
        clientSiteId: savedQRCode.clientSiteId
      });

      const pdf = await new Promise((resolve, reject) => {
        htmlPDF.create(htmlString, { format: 'A4', orientation: 'portrait' }).toBuffer((err, buffer) => {
          if (err) return reject(err);
          resolve(buffer);
        });
      });
  
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'attachment; filename=qr_code.pdf');
      res.send(pdf);
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Error generating or saving QR code.',
        error: error.message
      });
    }
  };

  const puppeteer = require('puppeteer');


  module.exports.downloadQRCodePDF =   async (req, res) => {
    try {
      // Fetch all QR Codes from the database
      const qrCodes = await QRCodeModel.find();
  
      // Define the path to the EJS template
      const templatePath = path.join(__dirname, '../services/qr_code_pdf_template.ejs'); // Adjust the path
  
      // Render the EJS template, passing the fetched QR codes
      const htmlString = await ejs.renderFile(templatePath, { qrCodes });
  
      // Generate the PDF from the rendered HTML
      const pdf = await new Promise((resolve, reject) => {
        htmlPDF.create(htmlString, { format: 'A4', orientation: 'portrait' }).toBuffer((err, buffer) => {
          if (err) return reject(err);
          resolve(buffer);
        });
      });
  
      // Set the appropriate headers to indicate a file download
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'attachment; filename=qr_codes.pdf');
      res.send(pdf);
    } catch (error) {
      // Handle errors and send a failure response
      res.status(500).json({
        success: false,
        message: 'Error generating or saving QR code PDF.',
        error: error.message
      });
    }
  };


module.exports.updateQRCode = async (req, res) => {
    try {
        const { id } = req.params; 
        const { codeName } = req.body;

        const qrCodeUrl = await QRCode.toDataURL(codeName);

        const updatedQRCode = await QRCodeModel.findByIdAndUpdate(
            id,
            { codeName, qrCodeUrl },
            { new: true }
        );

        if (!updatedQRCode) {
            return res.status(404).json({
                success: false,
                message: "QR Code not found."
            });
        }

        res.status(200).json({
            success: true,
            message: "QR Code updated successfully.",
            data: updatedQRCode
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Error updating QR Code.",
            error: error.message
        });
    }
};

module.exports.codeGetById = async (req, res) => {
    try {
        const { _id } = req.params;

        const getData = await QRCodeModel.findById(_id);

        if (!getData || getData.length === 0) {
            response.success = false;
            response.message = "Data Not Found.";
            response.data = null;
            res.status(404).json(response);
        } else {
            response.success = true;
            response.message = "Code Get Successfully.";
            response.data = getData;
            res.status(200).json(response);
        }
    } catch (error) {
        response.success = false;
        response.message = "Internal Server Error";
        response.data = null;
        res.status(500).json(response);
    }
}

module.exports.getAllQRCodesByClientSiteId = async (req, res) => {
    try {
        const { clientSiteId } = req.params;
        const getData = await QRCodeModel.find({clientSiteId: clientSiteId });

        if (!getData || getData.length === 0) {
            return res.status(200).json({
                success: true,
                message: "Data Not Found.",
                data: null,
            });
        } else {
            return res.status(200).json({
                success: true,
                message: "Data retrieved successfully.",
                data: getData,
            });
        }
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Internal Server Error.",
            data: null,
        });
    }
};

module.exports.codeDelete = async (req, res) => {
    try {
        const { _id } = req.params;

        const Data = await QRCodeModel.findByIdAndDelete(_id);

        if (!Data || Data.length === 0) {
            response.success = false;
            response.message = "Data Not Found.";
            response.data = null;
            res.status(404).json(response);
        } else {
            response.success = true;
            response.message = "Data Deleted Successfully.";
            response.data = Data;
            res.status(200).json(response);
        }
    } catch (error) {
        response.success = false;
        response.message = "Internal Server Error";
        response.data = null;
        res.status(500).json(response);
    }
}


module.exports.downloadQRCode = async (req, res) => {
    try {
        const { id } = req.params; 

        const qrCodeData = await QRCodeModel.findById(id);

        if (!qrCodeData) {
            return res.status(404).json({
                success: false,
                message: "QR Code not found."
            });
        }

        const qrCodesDir = path.join(__dirname, '..', 'qrcodes');
        
        if (!fs.existsSync(qrCodesDir)) {
            fs.mkdirSync(qrCodesDir, { recursive: true });
        }

        const filePath = path.join(qrCodesDir, `${qrCodeData.codeName}.png`);

        await QRCode.toFile(filePath, qrCodeData.codeName, {
            color: {
                dark: '#000',
                light: '#FFF'
            }
        });

        res.download(filePath, `${qrCodeData.codeName}.png`, (err) => {
            if (err) {
                console.error("Error downloading the file:", err);
                return res.status(500).json({
                    success: false,
                    message: "Error downloading QR code.",
                    error: err.message
                });
            }
            fs.unlink(filePath, (unlinkErr) => {
                if (unlinkErr) {
                    console.error("Error deleting the file:", unlinkErr);
                }
            });
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Internal Server Error",
            error: error.message
        });
    }
};


// module.exports.downloadQRCodePDF = async (req, res) => {
//     try {
//         const qrCodeDataList = await QRCodeModel.find(); // Fetch all QR code data

//         // Check if data exists
//         if (!qrCodeDataList || qrCodeDataList.length === 0) {
//             return res.status(404).json({
//                 success: false,
//                 message: "No QR Codes found."
//             });
//         }

//         const pdfDirectory = path.join(__dirname, '..', 'qrcodes');
//         const pdfPath = path.join(pdfDirectory, 'qrcodes.pdf');

//         // Create directory if it doesn't exist
//         if (!fs.existsSync(pdfDirectory)) {
//             fs.mkdirSync(pdfDirectory, { recursive: true });
//         }

//         // Initialize the PDF document
//         const doc = new PDFDocument();
//         const writeStream = fs.createWriteStream(pdfPath);
//         doc.pipe(writeStream);

//         const clientSiteMap = {};

//         // Fetch and map site names for each QR code data entry
//         for (const qrCodeData of qrCodeDataList) {
//             if (!clientSiteMap[qrCodeData.clientSiteId]) {
//                 const clientSite = await ClientSiteModel.findById(qrCodeData.clientSiteId);
//                 clientSiteMap[qrCodeData.clientSiteId] = clientSite ? clientSite.siteName : 'Unknown Site';
//             }
//         }

//         // Add QR code data to the PDF document
//         for (const qrCodeData of qrCodeDataList) {
//             const qrCodeImage = qrCodeData.qrCodeUrl; // Base64 image URL
//             const siteName = clientSiteMap[qrCodeData.clientSiteId];
//             const codeName = qrCodeData.codeName;
//             const codeId = qrCodeData._id;

//             // Log the QR code details for debugging
//             console.log('Processing QR code:', { siteName, codeName, codeId, qrCodeImage });

//             // Add some placeholder text to ensure something is written
//             doc.text(`Site Name: ${siteName}`, { align: 'left', fontSize: 12 });
//             doc.text(`Code Name: ${codeName} (ID: ${codeId})`, { align: 'left', fontSize: 12 });

//             // Check and render the QR code image, assuming it's a base64 string
//             if (qrCodeImage.startsWith('data:image/')) {
//                 const base64Data = qrCodeImage.split(',')[1];
//                 const buffer = Buffer.from(base64Data, 'base64');

//                 // Verify buffer content before attempting to render
//                 if (buffer) {
//                     doc.image(buffer, { width: 150 });
//                 } else {
//                     console.error("Failed to convert base64 to buffer for QR code image:", qrCodeImage);
//                 }
//             } else {
//                 console.error("Invalid QR code format:", qrCodeImage);
//             }

//             // Add a new page for each entry (if needed)
//             doc.addPage();
//         }

//         // Finalize the PDF file
//         doc.end();

//         // When the PDF is fully written, send it as a download response
//         writeStream.on('finish', () => {
//             res.download(pdfPath, 'qrcodes.pdf', (err) => {
//                 if (err) {
//                     console.error("Error downloading the file:", err);
//                     return res.status(500).json({
//                         success: false,
//                         message: "Error downloading QR codes PDF.",
//                         error: err.message
//                     });
//                 }

//                 // Clean up: delete the generated PDF after sending it
//                 fs.unlink(pdfPath, (unlinkErr) => {
//                     if (unlinkErr) {
//                         console.error("Error deleting the file:", unlinkErr);
//                     }
//                 });
//             });
//         });

//         // Handle errors during PDF generation
//         writeStream.on('error', (error) => {
//             return res.status(500).json({
//                 success: false,
//                 message: "Error generating PDF.",
//                 error: error.message
//             });
//         });

//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: "Internal Server Error",
//             error: error.message
//         });
//     }
// };

// module.exports.downloadQRCodePDF = async (req, res) => {
//     try {
//         const qrCodeDataList = await QRCodeModel.find(); 

//         if (!qrCodeDataList || qrCodeDataList.length === 0) {
//             return res.status(404).json({
//                 success: false,
//                 message: "No QR Codes found."
//             });
//         }

//         const doc = new PDFDocument();
//         const pdfPath = path.join(__dirname, '..', 'qrcodes', 'qrcodes.pdf');

//         const writeStream = fs.createWriteStream(pdfPath);
//         doc.pipe(writeStream);

//         const clientSiteMap = {};
//         for (const qrCodeData of qrCodeDataList) {
//             if (!clientSiteMap[qrCodeData.clientSiteId]) {
//                 const clientSite = await ClientSiteModel.findById(qrCodeData.clientSiteId);
//                 clientSiteMap[qrCodeData.clientSiteId] = clientSite ? clientSite.siteName : 'Unknown Site';
//             }
//         }

//         for (const qrCodeData of qrCodeDataList) {
//             const qrCodeImage = qrCodeData.qrCodeUrl;
//             const siteName = clientSiteMap[qrCodeData.clientSiteId];
//             const codeName = qrCodeData.codeName;
//             const codeId = qrCodeData._id; 

//             doc.text(`Site Name: ${siteName}`, { align: 'left', fontSize: 12 });
//             doc.text(`Code Name: ${codeName} (ID: ${codeId})`, { align: 'left', fontSize: 12 });
//             doc.image(Buffer.from(qrCodeImage.split(",")[1], 'base64'), { width: 150 });
//             doc.addPage(); 
//         }

//         doc.end();

//         writeStream.on('finish', () => {
//             res.download(pdfPath, 'qrcodes.pdf', (err) => {
//                 if (err) {
//                     console.error("Error downloading the file:", err);
//                     return res.status(500).json({
//                         success: false,
//                         message: "Error downloading QR codes PDF.",
//                         error: err.message
//                     });
//                 }

//                 fs.unlink(pdfPath, (unlinkErr) => {
//                     if (unlinkErr) {
//                     }
//                 });
//             });
//         });

//         writeStream.on('error', (error) => {
//             return res.status(500).json({
//                 success: false,
//                 message: "Error generating PDF.",
//                 error: error.message
//             });
//         });

//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: "Internal Server Error",
//             error: error.message
//         });
//     }
// };