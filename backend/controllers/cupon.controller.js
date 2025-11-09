import Cupon from "../models/cupon.model.js";

export const getCupon = async (req,res) =>{
    try {
        const cupon = await Cupon.findOne({userId:req.user._id,isActive:true});
        res.json(cupon || null);

    } catch (error) {
        console.log("Error in getCupon controller",error.message);
        res.status(500).json({message:"Server error",error:error.message});
        
    }
};

export const validateCupon = async (req,res)=>{
    try {
        const {code} = req.body;
        const cupon = await Cupon.findOne({code:code,userId:req.user._id,isActive:true});
        
        if(!cupon){
            return res.status(404).json({message:"cupon not found"});
        }

        if(cupon.expirationDate < new Date()){
            cupon.isActive = false;
            await cupon.save();
            return res.status(404).json({message:"Cupon expired"});
        }

        res.json({
            message:"Cupon is valid",
            code:cupon.code ,
            discountPercentage: cupon.discountPercentage
        })
    } catch (error) {
        console.log("Error in validateCupon controller",error.message);
        res.status(500).json({message:"Server error",error:error.message});
    }
}