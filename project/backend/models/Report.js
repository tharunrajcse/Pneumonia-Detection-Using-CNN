const mongoose = require('mongoose');

const ReportSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  originalImage: { type: String, required: true },
  heatmapImage: { type: String },
  prediction: { type: String },
  confidence: { type: Number },
  severity: { type: String },
  suggestions: { type: String },
  pdfReport: { type: String },
  enhancedImage: { type: String },
  language: { type: String, default: 'en' }
}, { timestamps: true });

module.exports = mongoose.model('Report', ReportSchema);
