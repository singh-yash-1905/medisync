import mongoose from "mongoose";

// Treat anything like {"$ne": null} inside a query as plain data, not a MongoDB operator.
// Blocks NoSQL injection through login/register forms.
mongoose.set("sanitizeFilter", true);

export const dbconnection = () => {
    return mongoose.
        connect(process.env.MONGO_URI, {
        dbName: "Hostpital_management_MERN_stack",
    })
        .then(() => {
            console.log("MongoDB connected!");
        })

        .catch((err) => {
            console.log(`Some error occured while connecting to database ${err}`);
        });

};