const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema({

    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    productId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Product',
        required: true
    },
    quantity: {
        type: Number,
        required: true,
        default:1
    }

})

const OrderItem = new mongoose.model('OrderItem', orderItemSchema)
module.exports = OrderItem;