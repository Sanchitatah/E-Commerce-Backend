import User from "../models/user.model.js";
import { redis } from "../lib/redis.js";
import jwt from "jsonwebtoken";


//generate access token and refresh token
const generateTokens = (userId) => {
    const accessToken = jwt.sign(
        { userId },process.env.ACCESS_TOKEN_SECRET,{
            expiresIn: "15m",
        });
    const refreshToken = jwt.sign(
        { userId },process.env.REFRESH_TOKEN_SECRET,{
            expiresIn: "7d",
        });
    return{ accessToken, refreshToken}
};


//store refresh token in redis
const storeRefreshToken = async (userId, refreshToken) => {
        await redis.set(`refreshToken:${userId}`, refreshToken, 'EX', 7 * 24 * 60 * 60); // 7 days
};


//set cookies
const setCookies = (res, accessToken, refreshToken) => {
    res.cookie("accessToken", accessToken, {
        httpOnly: true,//prevent xss attack, cross site scripting attack
        secure: process.env.NODE_ENV === "production", //only send cookie over https
        sameSite: "strict", //prevent csrf attack, cross site request forgery attack
        maxAge: 15 * 60 * 1000, //15 minutes
    });

    res.cookie("refreshToken", refreshToken, {
        httpOnly: true,//prevent xss attack, cross site scripting attack
        secure: process.env.NODE_ENV === "production", //only send cookie over https
        sameSite: "strict", //prevent csrf attack, cross site request forgery attack
        maxAge: 7 * 24 * 60 * 60 * 1000, //7 days
    });
};

//----------------------Controller functions------------------

//signup
export const signup = async (req, res) => {

    const{ name, email, password } = req.body;

    try {
        const userExists = await User.findOne({ email });
    if(userExists){
        return res.status(400).json({ message: "User already exists" });
    }

    //user model with hash password via pre-save hook
    const user = await User.create({ name, email, password });

    //Authenticate
    //tokens
    const {accessToken, refreshToken} = generateTokens(user._id);
    await storeRefreshToken(user._id, refreshToken);


    //cokies
    setCookies(res, accessToken, refreshToken);

    res.status(201).json({
        
            id: user._id,
            name: user.name,
            email: user.email,
            role: user.role,
        
        
    });

    } catch (error) {
        console.log("Error in signup controller", error.message);
        res.status(500).json({ message: error.message });
    }
};    


//login
export const login = async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = await User.findOne({ email });//check if user exists

        if(user && (await user.comparePassword(password))){
            const { accessToken, refreshToken } = generateTokens(user._id);

            await storeRefreshToken(user._id, refreshToken);
            setCookies(res, accessToken, refreshToken);

            res.json({
                id: user._id,
                name: user.name,
                email: user.email,  
                role: user.role,

            })
        } else{
            res.status(401).json({ message: "Invalid email or password" });
        }
    }
    catch (error) {
        console.log("Error in login controller", error.message);
        res.status(500).json({ message: error.message });
        
    }
}     


//logout
export const logout = async (req, res) => {
    try {
        const refreshToken = req.cookies.refreshToken;
        if(refreshToken){
            //verify refresh token
            const decoded = jwt.verify(refreshToken, process.env.REFRESH_TOKEN_SECRET);
            //delete refresh token from redis
            await redis.del(`refreshToken:${decoded.userId}`);
        }
        res.clearCookie("accessToken");
        res.clearCookie("refreshToken");
        res.status(200).json({ message: "Logged out successfully" });
    } catch (error) {
        console.log("Error in logout controller", error.message);
        res.status(500).json({ message:"server error",error: error.message });
    }
};

//refresh token
export const refreshToken = async (req, res) => {
    try {
        const refreshToken = req.cookies.refreshToken;

        if(!refreshToken){
            return res.status(401).json({ message: "No refresh token provided" });
        }

        const decoded = jwt.verify(refreshToken, process.env.REFRESH_TOKEN_SECRET);
        const storedToken = await redis.get(`refreshToken:${decoded.userId}`);

        if(storedToken !== refreshToken){
            return res.status(401).json({ message: "Invalid refresh token" });
        } 

        const accessToken = jwt.sign(
            {userId: decoded.userId},
            process.env.ACCESS_TOKEN_SECRET,
            {expiresIn: "15m"}
        );

        res.cookie("accessToken", accessToken, {
            httpOnly: true,//prevent xss attack, cross site scripting attack
            secure: process.env.NODE_ENV === "production", //only send cookie over https
            sameSite: "strict", //prevent csrf attack, cross site request forgery attack
            maxAge: 15 * 60 * 1000, //15 minutes
        });

        res.json({message:"Token refreshed successfully"});
    }
        
    catch (error) {
        console.log("Error in refresh token controller", error.message);
        res.status(500).json({ message: "Server error", error: error.message });  
    }
    }


export const getProfile = async (req, res) => {
    try {
        res.json(req.user);

    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
}

    
//ACCESSTOKEN
//accessToken=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiI2OGMzODk3M2RlOTJmMjc0NTgwMDcwOTYiLCJpYXQiOjE3NTc2NjA2MjIsImV4cCI6MTc1NzY2MTUyMn0.V3nFpZ6amxPX5d4owreMuZToCGBnfEwZPg_QRJH-E38;
//  Path=/; HttpOnly; Expires=Fri, 12 Sep 2025 07:18:43 GMT;