module.exports.set_routes = (app) => {

    const admin = require('../routes/adminRoute');
    const client = require('../routes/clientRoute');
    const officer = require('../routes/officersRoute');
    const sites = require('../routes/sitesRoute');
    const schedule = require('../routes/scheduleRoute');
    const type = require('../routes/typeRoute');
    const typeList = require('../routes/typeListRoute');
    const observation = require('../routes/observationRoute');
    const activityReport = require('../routes/dailyActivityRoute');
    const fieldInspection = require('../routes/fieldInspectionRoute');
    const IncedentReport = require('../routes/incedentReportRoute');
    const maintenanceReport = require('../routes/maintenanceReportRoute');
    const parkingReport = require('../routes/parkingViolationRoute');
    const typeAssignment = require('../routes/typeAssignmentRoute');
    const siteAssignment = require('../routes/siteAssignmentRoute');
    const passOnLog = require('../routes/passOnLogWriteRoute');
    const temperatureLog = require('../routes/temperatureRoute');
  
    app.use('/api/admin', admin);
    app.use('/api/client', client);
    app.use('/api/officer', officer);
    app.use('/api/site', sites);
    app.use('/api/schedule', schedule);
    app.use('/api/type', type);
    app.use('/api/type-list', typeList);
    app.use('/api/observation', observation);
    app.use('/api/daily-activity-report', activityReport);
    app.use('/api/field-inspection', fieldInspection);
    app.use('/api/incedent-report', IncedentReport);
    app.use('/api/maintenance-report', maintenanceReport);
    app.use('/api/parking-violation', parkingReport);
    app.use('/api/types-assignment', typeAssignment);
    app.use('/api/site-assignment', siteAssignment);
    app.use('/api/passOnLogWrite', passOnLog);
    app.use('/api/temperatureLog', temperatureLog);
  };