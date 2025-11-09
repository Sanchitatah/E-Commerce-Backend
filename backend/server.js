import express from 'express';
import dotenv from 'dotenv';
import { connectDB } from './lib/db.js';
import cookieParser from 'cookie-parser';

import authRoutes from './routes/auth.route.js';
import productRoutes from './routes/product.route.js';
import cartRoutes from './routes/cart.route.js';
import cuponRoutes from './routes/cupon.route.js';
import paymentRoutes from './routes/payment.route.js';
import analyticsRoutes from './routes/analytics.route.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// const allowedOrigins = [ "http://localhost:5173",  ];
// app.use(cors({
//   origin: allowedOrigins,
//   credentials: true
// })); //to enable cross-origin resource sharing

app.use(express.json({limit:"10mb"})); //allow you to parse the body of the request
app.use(cookieParser()); //to parse cookies


app.use("/api/auth", authRoutes);//auth routes
app.use("/api/products", productRoutes);//product routes
app.use("/api/cart", cartRoutes);//cart routes
app.use("/api/cupons",cuponRoutes);//cupon routes
app.use("/api/payments",paymentRoutes);//payment routes
app.use("/api/analytics",analyticsRoutes);//analytics routes


app.listen(PORT, () => {
    console.log("Server is running on http://localhost:"+ PORT);

    connectDB();
});

