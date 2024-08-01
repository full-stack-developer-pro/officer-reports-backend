
const bcryptService = require('../services/bcryptService')
const response = require('../services/response');
const jwtService = require('../services/jwtService');

module.exports.signUp = async (req, res) => {
    try {
        const { name, username, password, phoneNo } = req.body;

            const hashedPassword = await bcryptService.hashPassword(password);
            const newUser = new Admin({
                name: name,
                username: username,
                password: hashedPassword,
                phoneNo: phoneNo,
            });
            const savedUser = await newUser.save();

            return res.status(201).json({ success: true, message: "User signed up successfully", data: savedUser });
    } catch (error) {
        console.error(error); 
        return res.status(500).json({ success: false, message: 'Internal Server Error', data: null });
    }
};


module.exports.login = async (req, res) => {
    try {
        const { email, password } = req.body;
        const userData = await Admin.findOne({ email });

        if (userData) {
            const passwordMatch = await camparePassword.comparePasswords(password, userData.password);

            if (passwordMatch) {
                const userToken = await jwtService.createJwt(userData);

                response.success = true;
                response.message = 'Admin Login Successfully';
                response.data = { userData, accessToken: userToken };
                return res.status(200).send(response);
            } else {
                response.success = false;
                response.message = 'Invalid password';
                response.data = null;
                return res.status(401).send(response);
            }
        } else {
            response.success = false;
            response.message = 'Admin Not Found';
            response.data = null;
            return res.status(404).send(response);
        }
    } catch (error) {
        console.log(error);
        response.success = false;
        response.message = 'Internal Server Error';
        response.data = null;
        return res.status(500).json(response);
    }
}; 

