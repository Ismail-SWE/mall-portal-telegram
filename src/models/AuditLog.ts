import { model, Schema } from "mongoose";

const auditLogSchema = new Schema(
  {
    adminId: { type: Schema.Types.ObjectId, ref: "Admin", required: true },
    adminName: { type: String, required: true },
    action: {
      type: String,
      required: true,
      enum: ["create", "update", "delete", "deactivate", "activate", "login", "logout"],
    },
    entityType: { type: String, required: true },
    entityId: { type: Schema.Types.ObjectId },
    entityName: String,
  },
  // Records are only added, never edited.
  { timestamps: { createdAt: true, updatedAt: false } },
);

export const AuditLog = model("AuditLog", auditLogSchema, "auditLogs");
