import mongoose from 'mongoose'

// Messages sent from the public Contact page
const messageSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, lowercase: true, trim: true, maxlength: 200 },
    subject: { type: String, trim: true, maxlength: 150, default: '' },
    message: { type: String, required: true, trim: true, maxlength: 5000 },
    read: { type: Boolean, default: false },
    replyText: { type: String, default: '' },
    repliedAt: { type: Date },
  },
  { timestamps: true }
)

export default mongoose.model('Message', messageSchema)
