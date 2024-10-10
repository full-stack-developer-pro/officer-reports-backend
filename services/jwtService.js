const jwt = require('jsonwebtoken');

module.exports.createJwt = async (user) => {
    try {
        const token = jwt.sign({ data: user }, process.env.JWT_SECRET, { expiresIn: '9h' });
        return token;
    } catch (error) {
        console.log("Error", error);
        throw error; 
    }
};