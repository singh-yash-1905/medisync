import express from "express";
import cors from "cors";
import cookieparser from "cookie-parser";
import fileUpload from "express-fileupload";
import { dbconnection } from "./Database/dbconnection.js";
import messageRouter from "./router/messageRouter.js";
import { errorMiddleware } from "./middlewares/error.js";
import userRouter from "./router/userRouter.js";
import appointmentRouter from "./router/appointmentRouter.js";

const app = express();
app.use(cors({
    origin: [process.env.FRONTEND_URL, process.env.DASHBOARD_URL],
    method: ["GET", "POST", "PUT", "DELETE"],
    credentials: true,
})
);

app.use(cookieparser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(fileUpload({
    useTempFiles: true,
    tempFileDir: "/tmp/",
})
);

app.use("/api/v1/message", messageRouter);
app.use("/api/v1/user", userRouter);
app.use("/api/v1/appointment", appointmentRouter);

dbconnection();

// Must be registered after the routers so it catches their errors.
app.use(errorMiddleware);
export default app;