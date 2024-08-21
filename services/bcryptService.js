const bcrypt = require('bcrypt');

module.exports.hashPassword = async (password) => {
    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        return hashedPassword;
    } catch (error) {
        console.error(error);
        throw new Error('Password hashing failed');
    }
};

module.exports.comparePasswords = async (password, hashedPassword) => {
    try {
        if (!password || !hashedPassword) {
            throw new Error('Both password and hashedPassword are required for comparison.');
        }

        const match = await bcrypt.compare(password, hashedPassword);
        return match;
    } catch (error) {
        console.error(error);
        throw  Error('Password comparison failed');
    }
}; 