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
    // Which parts were different after an edit: names only ("phone"), never the values.
    fields: { type: [String], default: undefined },
  },
  // Records are only added, never edited.
  { timestamps: { createdAt: true, updatedAt: false } },
);

// The history page shows the newest first.
auditLogSchema.index({ createdAt: -1, _id: -1 });

export const AuditLog = model("AuditLog", auditLogSchema, "auditLogs");
