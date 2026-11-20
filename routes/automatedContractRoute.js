const express = require("express");
const Controller = require("../controllers/automatedContractController");
const { checkUserAuth } = require("../middleware/auth");
const upload = require("../services/multerService");

const router = express.Router();

router.post(
    "/create",
    checkUserAuth,
    upload.fields([
        { name: "oldPdf", maxCount: 1 },
        { name: "paymentPdf", maxCount: 1 },
        { name: "signedPdf", maxCount: 1 },
    ]),
    Controller.createAutomatedContract
);
router.post("/send-payment-pdf/:id", checkUserAuth, Controller.sendAutomatedPaymentPdf);
router.get("/getAll", checkUserAuth, Controller.getAllAutomatedContracts);
router.get("/get/:id", Controller.getAutomatedContractById);
router.put(
    "/update/:id",
    upload.fields([
        { name: "oldPdf", maxCount: 1 },
        { name: "paymentPdf", maxCount: 1 },
        { name: "signedPdf", maxCount: 1 },
    ]),
    Controller.updateAutomatedContract
);
router.delete("/delete/:id", checkUserAuth, Controller.deleteAutomatedContract);

module.exports = router;
