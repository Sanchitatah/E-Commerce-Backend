import express from 'express';
import { getAllProducts ,
        getFeaturedProducts,
        createProduct , 
        deleteProduct,
        getRecommendedProducts,
        getProductsByCategory,
        toggleFeaturedProduct
        } from '../controllers/product.controller.js';
import { protectRoute, adminRoute } from '../middleware/auth.middleware.js';

const router = express.Router();//create router instance

router.get("/", protectRoute, adminRoute, getAllProducts);
router.get("/featured", getFeaturedProducts);//public route to get featured products
router.get("/category/:category", getProductsByCategory);//public route to get products by category
router.post("/", protectRoute, adminRoute, createProduct);//admin route to create a product
router.post("/recomendations", getRecommendedProducts);//public route to get recommended products based on user history
router.patch("/:id", protectRoute, adminRoute, toggleFeaturedProduct);//admin route to toggle featured status of a product by id
router.delete("/:id", protectRoute, adminRoute, deleteProduct);//admin route to delete a product by id


export default router;