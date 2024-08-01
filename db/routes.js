module.exports.set_routes = (app) => {
    const users = require('../routes/userRoute');
  
    app.use('/api/users', users);
   
  };