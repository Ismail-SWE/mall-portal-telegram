import { model, Schema } from "mongoose";

// Apart from the admins: the admin panel only asks "is there an admin", so a cashier must not be one of them.
const cashierSchema = new Schema(
  {
    login: { type: String, required: true, unique: true, lowercase: true, match: /^[a-z0-9][a-z0-9-]{2,30}$/ },
    name: { type: String, required: true },
    storeId: { type: Schema.Types.ObjectId, ref: "Store", required: true },
    passwordHash: { type: String, required: true, select: false },
    isActive: { type: Boolean, default: true },
    // Raised by a new password, another store or a block: every older login stops working.
    sessionVersion: { type: Number, default: 0 },
    lastLoginAt: Date,
  },
  { timestamps: true, autoCreate: false, autoIndex: false },
);

export const Cashier = model("Cashier", cashierSchema);
