const jwt = require("jsonwebtoken");

module.exports.createJwt  = (user) => {
    try {
        const payload = { _id: user._id, role: user.role };
        const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: "30d" });
        return token;
    } catch (error) {
        console.log("Error in jwtTokenCreate:", error);
        throw new Error("jwt token creation failed.");
    }
};