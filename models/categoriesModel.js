const mongoose = require('mongoose');

const categorySchema = new mongoose.Schema({
    adminId: {
        type: mongoose.Schema.ObjectId,
        ref : "Officer",
    },
    categoryName: {
        type: String,
    },
    parentId: {
        type: mongoose.Schema.ObjectId,
        ref : "Category",
        default: null
    },
    type: {   // 0 for category, 1 for subcategory
        type: Number,
    },
},
{timestamps:true},
);
const Category = mongoose.model('Category', categorySchema);

module.exports = Category;
