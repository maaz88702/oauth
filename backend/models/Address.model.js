const mongoose = require("mongoose");

const addressSchema = new mongoose.Schema({
    userID: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User"
    },
    city: {
        type: String,
        required: true
    },
    postalCode: {
        type: Number,
        required: true
    },
    province: {
        type: String,
        enum: ['kpk', 'punjab', 'balochistan', 'sindh']
    },
    streetAddress: {
        type: String,
        required: true
    },
    isDefault: {
        type: Boolean,
        default: false
    }
})

const Address = new mongoose.model('Address', addressSchema);
module.exports = Address;