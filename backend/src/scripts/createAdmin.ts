import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import User from "../models/User.js";

const createAdmin = async (): Promise<void> => {
  try {
    const mongoUri = process.env.MONGODB_URI;
    const adminEmail = process.env.ADMIN_EMAIL;
    const adminPassword = process.env.ADMIN_PASSWORD;
    const adminName = process.env.ADMIN_NAME;

    if (!mongoUri || !adminEmail || !adminPassword || !adminName) {
      throw new Error(
        "Missing MONGODB_URI, ADMIN_EMAIL, ADMIN_PASSWORD or ADMIN_NAME in .env"
      );
    }

    if (adminPassword.length < 8 || Buffer.byteLength(adminPassword,"utf8") > 72) {
      throw new Error("Admin password must contain 8 to 72 characters");
    }

    await mongoose.connect(mongoUri);
    await User.init();

    const existingAdmin = await User.findOne({
      email: adminEmail.toLowerCase(),
    });

    if (existingAdmin) {
      throw new Error(
        "This email already exists. Please use another email."
      );
    }

    const hashedPassword = await bcrypt.hash(adminPassword, 12);

    const admin = await User.create({
      fullName: adminName,
      email: adminEmail,
      password: hashedPassword,
      role: "admin",
      isActive: true,
    });

    console.log("Admin account created successfully!");
    console.log(`Name: ${admin.fullName}`);
    console.log(`Email: ${admin.email}`);
    console.log(`Role: ${admin.role}`);
  } catch (error) {
    console.error("Failed to create admin:", error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

createAdmin();
