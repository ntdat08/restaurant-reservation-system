import mongoose from "mongoose";



export const connectDB = async (): Promise<void> => {
  const MONGODB_URI = process.env.MONGODB_URI;
  try {
    if (!MONGODB_URI) {
      throw new Error("MONGODB_URI is not defined in .env");
    }

    await mongoose.connect(MONGODB_URI);
    // Atlas/replica-set transactions and uniqueness indexes are required.
    const hello = await mongoose.connection.db!.admin().command({ hello: 1 });
    if (!hello.setName && hello.msg !== "isdbgrid") throw new Error("MongoDB replica set or Atlas is required");
    await Promise.all(Object.values(mongoose.models).map(model => model.init()));

    console.log("MongoDB connected successfully!");
    console.log(`Database: ${mongoose.connection.name}`);
  } catch (error) {
    console.error("MongoDB connection failed:", error);
    throw error;
  }
};
