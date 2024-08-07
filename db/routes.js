module.exports.set_routes = (app) => {
    const users = require('../routes/customerRoute');
    const client = require('../routes/clientRoute');
    const officer = require('../routes/officersRoute');
  
    app.use('/api/user', users);
    app.use('/api/client', client);
    app.use('/api/officer', officer);
  };