const express = require("express");
const app = express();
const {
  createWorkOrder,
  getWorkOrderBySerial,
  getWorkOrderById,
  getAllWorkOrders,
  updateWorkOrder,
  deleteWorkOrder,
  getWorkOrderByOrganizationId,
  getAllWorkOrderStatuses,
} = require("../controllers/workOrderController");

app.route("/").post(createWorkOrder).get(getAllWorkOrders);

app.get("/all/status", getAllWorkOrderStatuses);
app.get("/organization/:organizationId", getWorkOrderByOrganizationId);
app.get("/serial/:serialNumber", getWorkOrderBySerial);

app
  .route("/:id")
  .get(getWorkOrderById)
  .put(updateWorkOrder)
  .delete(deleteWorkOrder);

module.exports = app;
