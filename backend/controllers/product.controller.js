import Product from "../models/product.model.js";
import cloudinary from "../lib/cloudinary.js";
import { redis } from "../lib/redis.js";

export const getAllProducts = async (req, res) => {
    try {
        const products = await Product.find({});//fetch all products from db
        res.json({products});//send products as json response
    } catch (error) {
        console.log("Error in getAllProducts controller", error.message);//log error message
        res.status(500).json({message: "Server Error", error: error.message});//send error response
    }
};

export const getFeaturedProducts = async (req, res) => {
    try {
        let featuredProducts = await redis.get ("featured_products");
        if (featuredProducts) {
            return res.json (JSON.parse (featuredProducts));
        }

        // If not in redis , fetch from MongoDB
        // .Lean() is gonna return a plain JS object instead of a Mongoose document,which is good for performance.

        featuredProducts = await Product.find({ isFeatured: true }).lean();

        if (!featuredProducts) {
            return res.status(404).json({ message: "No featured products found" });
        }

        // store in redis foe future quick access

        await redis.set ("featured_products", JSON.stringify (featuredProducts)); 
        res.json( featuredProducts );
    } 
    catch (error) {
        console.log("Error in getFeaturedProducts controller", error.message);//log error message
        res.status(500).json({message: "Server Error", error: error.message});//send error response
        
    }
}

export const createProduct = async (req, res) => {
  try {
    const { name, description, price, image, category } = req.body;
    let uploadedImageUrl = "";

    // ✅ Upload Base64 image to Cloudinary
    if (image) {
      const uploadResponse = await cloudinary.uploader.upload(image, {
         folder: "products",
         format: "jpg", // force JPG format
         resource_type: "image",
      });
      uploadedImageUrl = uploadResponse.secure_url;
    }

    // ✅ Create product with Cloudinary image URL
    const product = await Product.create({
      name,
      description,
      price,
      category,
      image: uploadedImageUrl, // store URL, not Base64
    });

    res.status(201).json({ message: "Product created successfully", product });
  } catch (error) {
    console.log("Error in createProduct controller:", error.message);
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};



export const deleteProduct = async (req, res) => {
    try {
        const product = await Product.findByIdAndDelete(req.params.id);

        if (!product) {
            return res.status(404).json({ message: "Product not found" });
        }
        if (product.image) {
            const publicId = product.image.split("/").pop().split(".")[0];
            try {
                await cloudinary.uploader.destroy(`products/${publicId}`);
                console.log("Image deleted from Cloudinary");
                
            } catch (error) {
                console.log("Error deleting image from Cloudinary", error);
                
            }
        }
        await product.findByIdAndDelete(req.params.id);
        res.json({ message: "Product deleted successfully" });
    } catch (error) {
        console.log("Error in deleteProduct controller", error.message);//log error message
        res.status(500).json({message: "Server Error", error: error.message});//send error response
        
    }
}

export const getRecommendedProducts = async (req, res) => {
    try {
        const products = await Product.aggregate([

            {
                 $sample: { size: 3 }
            }, // Adjust the size as needed
            {
                $project: {
                    _id: 1,
                    name: 1,
                    description: 1,
                    image: 1,
                    price: 1,
                }
            }
        ]);
        res.json( products );
    } catch (error) {
        console.log("Error in getRecommendedProducts controller", error.message);//log error message
        res.status(500).json({message: "Server Error", error: error.message});//send error response
    }
};

export const getProductsByCategory = async (req, res) => {
    const { category } = req.params;
    try {
        const products = await Product.find({ category});
        res.json({ products });
    } catch (error) {
        console.log("Error in getProductsByCategory controller", error.message);//log error message
        res.status(500).json({message: "Server Error", error: error.message});//send error response

    }
};

export const toggleFeaturedProduct = async (req, res) => {
    try {
        const product = await Product.findById(req.params.id);
        if (product) {
            product.isFeatured = !product.isFeatured;
            const updatedProduct = await product.save();
            await updateFeaturedProductsCache();
            res.json(updatedProduct);
        } else {
            res.status(404).json({ message: "Product not found" });
        }
    } catch (error) {
        console.log("Error in toggleFeaturedProduct controller", error.message);//log error message
        res.status(500).json({message: "Server Error", error: error.message});//send error response
    }
};

async function updateFeaturedProductsCache() {
    try {
        //This lean() method is used to improve performance by returning plain JavaScript objects instead
        //  of Mongoose documents.This can signify improve performance.

        const featuredProducts = await Product.find({ isFeatured: true }).lean();
        await redis.set("featured_products", JSON.stringify(featuredProducts));
    } catch (error) {
        console.log("Error in update cache function");
    }
};
        
        