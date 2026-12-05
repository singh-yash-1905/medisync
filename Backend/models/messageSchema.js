import mongoose from "mongoose";
import validator from "validator";


const messageSchema = new mongoose.Schema({
    firstName: {
        type: String,
        required: true,
        minlength: [3, "First name Must contain at least 3 characters!"]

    },
    lastName: {
        type: String,
        required: true,
        minlength: [3, "Last name Must contain at least 3 characters!"]
    },
    email: {
        type: String,
        required: true,
        validate: [validator.isEmail, "Please provide a valid email!"]
    },
    phone: {
        type: String,
        required: true,
        minLength: [10, "Phone number Must contain at least 10 characters!"],
        maxLength: [10, "Phone number Must contain at least 10 characters!"],

    },
    message: {
        type: String,
        required: true,
        minlength: [10, "Message Must contain at least 10 characters!"]

    },
});

export const Message = mongoose.model("Message", messageSchema);