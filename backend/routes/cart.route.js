import express from 'express';
import { protectRoute } from '../middleware/auth.middleware.js';
import { addToCart,
         getCartProducts,
         removeAllFromCart, 
         updateQuantity } from '../controllers/cart.controller.js';

const router = express.Router();

router.get("/", protectRoute, getCartProducts);//get all products in cart of a user
router.post("/",protectRoute, addToCart);//add product to cart
router.delete("/", protectRoute, removeAllFromCart);//remove all products from cart of a user
router.put("/:id", protectRoute, updateQuantity);//update quantity of a product in cart

export default router;