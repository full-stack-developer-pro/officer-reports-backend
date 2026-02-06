const Controller = require('../controllers/securityGuardController');
const express = require('express');
const app = express();
const validator = require('express-joi-validation').createValidator({ passError: true });
const securityGuardValidator = require('../validatorModels/securityGuardValidator');
const { checkUserAuth } = require("../middleware/auth");
const upload = require('../services/multerService');

app.post('/create',
  upload.any(),
  validator.body(securityGuardValidator.createSchema),
  Controller.create
);

app.use(checkUserAuth)

app.get('/getAll', Controller.getAll);

app.get('/get/:id', Controller.getById);

app.put('/update/:id', upload.any(), Controller.update);

app.delete('/delete/:id', Controller.delete);

app.put('/status/:id', validator.body(securityGuardValidator.statusSchema), Controller.updateStatus
);

module.exports = app;
