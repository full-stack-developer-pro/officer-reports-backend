module.exports.set_routes = (app) => {
    const admin = require('../routes/adminRoute');
    const client = require('../routes/clientRoute');
    const officer = require('../routes/officersRoute');
    const sites = require('../routes/sitesRoute');
    const schedule = require('../routes/scheduleRoute');
  
    app.use('/api/admin', admin);
    app.use('/api/client', client);
    app.use('/api/officer', officer);
    app.use('/api/site', sites);
    app.use('/api/schedule', schedule);
  };