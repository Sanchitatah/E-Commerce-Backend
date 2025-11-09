import Cupon from '../models/cupon.model.js';
import {stripe} from '../lib/stripe.js';
import Order from "../models/order.model.js";


export const createCheckoutSession = async (req,res)=>{
    try {
        const {products,cuponCode} = req.body;

        if(!Array.isArray(products) || products.length ===0){
            return res.status(400).json ({error:"Invalid or empty products array"});

        }

        let totalAmount = 0;

        const lineItems = products.map(Product => {
            const amount = products.price*100 //stripe wants u to send in the format of cents
            totalAmount += amount * Product.quantity

            return{
                price_data:{
                    currency:"usd",
                    Product_data:{
                        name: Product.name,
                        images:[Product.image],
                    },
                    unit_amount:amount
                }
            }
        });

        let cupon = null;
        if(cuponCode) {
            Cupon = await Cupon.findOne({code:cuponCode,userId:req.user._id,isActive:true});
            if(cupon){
                totalAmount -= Math.round(totalAmount * cupon.discountPercentage /100);
            }
        }

        const session = await stripe.checkout.sessions.create({
            payment_method_types:["card",],
            line_items: lineItems,
            mode:"payment",
            success_url:`${process.env.CLIENT_URL}/purchase-success?session_id={CHECKOUT_SESSION_ID}`,
            cancel_url:`${process.env.CLIENT_URL}/purchase-cancel`,
            discounts: cupon
            ? [
                {
                    cupon:await createStripeCupon (cupon.discountPercentage),
                },
            ]
            : [],
            metadata: {
                userId:req.user._id.toString(),
                cuponCode:cuponCode || "",
                products: JSON.stringify(
                    products.map((p)=>({
                        id: p._id,
                        quantity:p.quantity,
                        price:p.price,
                    }))
                )
            },
        });

        if (totalAmount >= 20000){
            await createNewCupon(req.user._id);
        }
        res.status(200).json({id: session.id, totalAmount: totalAmount/100});

    } catch (error) {

        console.error("Error processing checkout:", error);
        res.status(500).json({message:"Error processing checkout", error: error.message});
        
    }
};

export const checkoutSuccess = async(req,res)=>{
    try {
        const {sessionId} = req.body;
        const session = await stripe.checkout.sessions.retrieve(sessionId);

        if(session.payment_status === "paid"){
            if(session.metadata.cuponCode){
                await Cupon.findOneAndUpdate({
                    code: session.metadata.cuponCode, userId:session.metadata.userId
                },{
                    isActive:false
                })
            }
            //create a new order
            const products = JSON.parse(session.metadata.products);
            const newOrder = new Order({
                user:session.metadata.userId,
                products:products.map(product =>({
                    product: product.id,
                    quantity:product.quantity,
                    price:product.price
                })),
                totalAmount: session.amount_total ,// convert from cents to dollars
                stripeSessionId: sessionId
            });

            await newOrder.save();

            res.status(200).json({
                success:true,
                message:"payment successful, order created, and cupon deactivated if used. ",
                orderId: newOrder._id,
            });
        }
    } catch (error) {
        console.error("Error processing successful checkout:", error);
        res.status(500).json({message:"Error processing successful checkout", error: error.message});
        
    }
}

async function createStripeCupon(discountPercentage) {
    const cupon = await stripe.coupons.create({
        percent_off: discountPercentage,
        duration:"once",
    });
    return cupon.id;
    
}

async function createNewCupon(userId) {
    const newCupon = new Cupon ({
        code:"GIFT" + Math.random().toString(36).substring(2, 8).toUpperCase(),
        discountPercentage:10,
        expirationDate: new Date(Date.now() +30 * 24 * 60 * 1000),//30 days from now
        userId:userId
    })

    await newCupon.save();

    return newCupon
    
}

