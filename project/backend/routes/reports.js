const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const { spawn } = require('child_process');
const fs = require('fs');
const Report = require('../models/Report');
const auth = require('../middleware/auth');

const UPLOAD_DIR = path.join(__dirname, '..', '..', 'uploads');
const REPORT_DIR = path.join(__dirname, '..', '..', 'reports');

if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });
if (!fs.existsSync(REPORT_DIR)) fs.mkdirSync(REPORT_DIR, { recursive: true });

// Multer Disk Storage Configuration
const storage = multer.diskStorage({
  destination: function (req, file, cb) { cb(null, UPLOAD_DIR); },
  filename: function (req, file, cb) {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, unique + path.extname(file.originalname));
  }
});

// Multer File Extension Filters
function fileFilter(req, file, cb) {
  const allowed = ['.png', '.jpg', '.jpeg', '.bmp', '.webp', '.tiff', '.pdf'];
  const ext = path.extname(file.originalname).toLowerCase();
  if (!allowed.includes(ext)) return cb(new Error('Invalid file type. PNG, JPG, JPEG, BMP, WebP, TIFF, or PDF only.'));
  cb(null, true);
}

const upload = multer({ storage, fileFilter, limits: { fileSize: 10 * 1024 * 1024 } });

/**
 * Dynamically resolves the path to the Python virtual environment executable.
 * Ensures cross-platform compatibility on Windows (Scripts/python.exe) and Unix (bin/python).
 */
const getPythonExecutable = () => {
  const venvPathWin = path.join(__dirname, '..', '..', 'ai', '.venv', 'Scripts', 'python.exe');
  const venvPathUnix = path.join(__dirname, '..', '..', 'ai', '.venv', 'bin', 'python');
  if (fs.existsSync(venvPathWin)) {
    return venvPathWin;
  }
  if (fs.existsSync(venvPathUnix)) {
    return venvPathUnix;
  }
  return 'python'; // Fallback to system path python
};

/**
 * Utility helper to execute a Python script synchronously as a Promise wrapper.
 * Prevents callback nesting and enables flat, reliable async/await flows.
 */
const runPythonScript = (scriptName, args) => {
  return new Promise((resolve, reject) => {
    const scriptPath = path.join(__dirname, '..', '..', 'ai', scriptName);
    const py = spawn(getPythonExecutable(), [scriptPath, ...args]);
    let out = '';
    let err = '';
    py.stdout.on('data', d => out += d.toString());
    py.stderr.on('data', d => err += d.toString());
    py.on('close', (code) => {
      if (code !== 0) {
        console.error(`[Python Spawn] Script ${scriptName} exited with code ${code}. Error: ${err}`);
      }
      resolve(out.trim());
    });
  });
};

/**
 * POST /api/reports/upload
 * Uploads a raw chest X-ray image (or clinical PDF), processes page extraction,
 * executes CLAHE DHE contrast enhancement, generates visual activation maps,
 * calculates confidence ratios, maps translated Suggestions, and saves to MongoDB.
 */
router.post('/upload', auth, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded. Choose a valid chest radiograph.' });
    }

    let filePath = req.file.path;
    const ext = path.extname(filePath).toLowerCase();
    const rawPdfPath = filePath;
    const lang = req.body.language || 'en';

    console.log(`[Upload API] Received file: ${req.file.filename}, language: ${lang}`);

    // Step 1: PDF high-resolution conversion via PyMuPDF (fitz)
    if (ext === '.pdf') {
      const convOut = await runPythonScript('pdf_to_images.py', [filePath, UPLOAD_DIR]);
      try {
        const conv = JSON.parse(convOut);
        if (conv.images && conv.images.length > 0) {
          filePath = path.join(UPLOAD_DIR, conv.images[0]);
          // Unlink the raw PDF file to save disk space
          if (fs.existsSync(rawPdfPath)) {
            fs.unlinkSync(rawPdfPath);
            console.log(`[Upload API] Unlinked original raw PDF: ${rawPdfPath}`);
          }
        } else if (conv.error) {
          console.error('[Upload API] Python PDF converter error:', conv.error);
          return res.status(500).json({ message: 'Failed to extract X-Ray page from PDF.' });
        }
      } catch (e) {
        console.error('[Upload API] PDF conversion JSON parsing failed:', e, convOut);
        return res.status(500).json({ message: 'Error processing PDF document.' });
      }
    }

    // Step 2: Predict pneumonia using CNN model
    const predictOut = await runPythonScript('predict.py', [filePath]);
    let predictionResult;
    try {
      predictionResult = JSON.parse(predictOut);
    } catch (e) {
      console.error('[Upload API] Predict script JSON parsing failed:', e, predictOut);
      return res.status(500).json({ message: 'Neural network classification failed.' });
    }

    // Step 3: DHE Contrast Enhancement (CLAHE)
    const baseName = path.basename(filePath);
    const enhancedOutName = `enhanced_${Date.now()}_${baseName}`;
    const enhancedOutputPath = path.join(UPLOAD_DIR, enhancedOutName);
    const enhanceOut = await runPythonScript('enhance.py', [filePath, enhancedOutputPath]);
    let enhancedResult = null;
    try {
      enhancedResult = JSON.parse(enhanceOut);
    } catch (e) {
      console.warn('[Upload API] Enhancement JSON parsing failed:', e, enhanceOut);
    }

    // Step 4: Grad-CAM spatial activation map
    const heatmapOutName = `heatmap_${Date.now()}_${baseName}`;
    const heatmapOutputPath = path.join(UPLOAD_DIR, heatmapOutName);
    const gradcamOut = await runPythonScript('gradcam.py', [filePath, heatmapOutputPath]);
    let gradcamResult = null;
    try {
      gradcamResult = JSON.parse(gradcamOut);
    } catch (e) {
      console.warn('[Upload API] Grad-CAM JSON parsing failed:', e, gradcamOut);
    }

    // Step 5: Multi-lingual Medical Suggestions mapping
    const confidence = predictionResult.confidence || 0;
    const isPneumonia = predictionResult.prediction === 'PNEUMONIA';
    // Severity must account for the prediction label, not just confidence.
    // A NORMAL result is always Low Risk regardless of confidence score.
    const severity = !isPneumonia
      ? 'Low Risk'
      : (confidence > 70 ? 'High Risk' : (confidence >= 40 ? 'Medium Risk' : 'Low Risk'));

    const suggestionsMap = {
      en: {
        high: 'Significant signs of pneumonia detected. Immediate medical attention recommended. Monitor vitals.',
        medium: 'Moderate signs of pneumonia detected. Consult a pulmonologist. Antibiotics may be required.',
        low: 'Mild or no critical signs detected. Routine follow-up and symptom monitoring advised.'
      },
      hi: {
        high: 'महत्वपूर्ण निमोनिया के लक्षण। तत्काल चिकित्सा सहायता की सिफारिश की जाती है।',
        medium: 'मध्यम निमोनिया के लक्षण। पल्मोनोलॉजिस्ट से परामर्श लें। एंटीबायोटिक्स की आवश्यकता हो सकती है।',
        low: 'हल्के या कोई लक्षण नहीं। नियमित फॉलो-अप की सलाह दी जाती है।'
      },
      ta: {
        high: 'நிமோனியாவின் குறிப்பிடத்தக்க அறிகுறிகள். உடனடி மருத்துவ கவனிப்பு பரிந்துரைக்கப்படுகிறது.',
        medium: 'நிமோனியாவின் மிதமான அறிகுறிகள். நுரையீரல் மருத்துவரை அணுகவும்.',
        low: 'லேசான அல்லது அறிகுறிகள் இல்லை. வழக்கமான பின்தொடர்தல் அறிவுறுத்தப்படுகிறது.'
      },
      te: {
        high: 'తీవ్రమైన న్యుమోనియా లక్షణాలు. తక్షణ వైద్య సహాయం సిఫార్సు చేయబడింది.',
        medium: 'మధ్యస్థ న్యుమోనియా లక్షణాలు. పల్మనాలజిస్ట్‌ను సంప్రదించండి.',
        low: 'తేలికపాటి లేదా ఎటువంటి లక్షణాలు లేవు. సాధారణ పర్యవేక్షణ సిఫార్సు చేయబడింది.'
      },
      ml: {
        high: 'ന്യുമോണിയയുടെ ഗുരുതരമായ ലക്ഷണങ്ങൾ. ഉടൻ തന്നെ മെഡിക്കൽ സഹായം തേടുക.',
        medium: 'ന്യുമോണിയയുടെ മിതമായ ലക്ഷണങ്ങൾ. ഒരു പൾമണോളജിസ്റ്റിനെ കാണുക.',
        low: 'നേരിയതോ ലക്ഷണങ്ങളോ ഇല്ലാത്തതോ ആയ അവസ്ഥ. പതിവ് പരിശോധന നിർദ്ദേശിക്കുന്നു.'
      }
    };

    const userLang = lang || 'en';
    const suggestionsDict = suggestionsMap[userLang] || suggestionsMap['en'];
    const severityKey = (severity === 'High Risk') ? 'high' : ((severity === 'Medium Risk') ? 'medium' : 'low');
    const suggestions = suggestionsDict[severityKey];

    // Compute relative paths from project root for client static access
    const origRelPath = path.relative(path.join(__dirname, '..', '..'), filePath).replace(/\\/g, '/');
    const heatRelPath = gradcamResult?.heatmap ? gradcamResult.heatmap : '';
    const enhRelPath = enhancedResult?.enhanced ? enhancedResult.enhanced : '';

    const report = new Report({
      userId: req.user.id,
      originalImage: origRelPath,
      heatmapImage: heatRelPath,
      enhancedImage: enhRelPath,
      prediction: predictionResult.prediction,
      confidence: confidence,
      severity: severity,
      suggestions: suggestions,
      language: userLang
    });

    await report.save();
    console.log(`[Upload API] Diagnostic saved successfully: ${report._id}`);
    res.json({ ok: true, report });

  } catch (err) {
    console.error('[Upload API] Unexpected server error:', err);
    res.status(500).json({ message: 'Internal server error during radiograph processing.' });
  }
});

/**
 * GET /api/reports
 * Retrieves the full clinical report archives belonging exclusively to the authenticated user.
 */
router.get('/', auth, async (req, res) => {
  try {
    const reports = await Report.find({ userId: req.user.id }).sort({ createdAt: -1 });
    res.json({ ok: true, reports });
  } catch (err) {
    console.error('[List Reports API] Error:', err);
    res.status(500).json({ message: 'Failed to retrieve clinical archives.' });
  }
});

/**
 * DELETE /api/reports/:id
 * Deletes a clinical report and cleanly unlinks its original radiograph,
 * DHE contrast-enhanced scan, heatmap overlay, and generated PDF report from disk.
 */
router.delete('/:id', auth, async (req, res) => {
  try {
    const report = await Report.findOne({ _id: req.params.id, userId: req.user.id });
    if (!report) {
      return res.status(404).json({ message: 'Clinical report not located or unauthorized.' });
    }

    const filesToDelete = [
      report.originalImage ? path.join(__dirname, '..', '..', report.originalImage) : null,
      report.heatmapImage ? path.join(__dirname, '..', '..', report.heatmapImage) : null,
      report.enhancedImage ? path.join(__dirname, '..', '..', report.enhancedImage) : null,
      report.pdfReport ? path.join(__dirname, '..', '..', report.pdfReport) : null
    ].filter(Boolean);

    filesToDelete.forEach(filePath => {
      try {
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
          console.log(`[Delete API] Cleaned up file from disk: ${filePath}`);
        }
      } catch (fileErr) {
        console.error(`[Delete API] Failed to delete file ${filePath}:`, fileErr.message);
      }
    });

    await Report.findByIdAndDelete(req.params.id);
    res.json({ ok: true, message: 'Report and associated diagnostic files deleted successfully.' });

  } catch (err) {
    console.error('[Delete Report API] Error:', err);
    res.status(500).json({ message: 'Failed to delete report.' });
  }
});

/**
 * GET /api/reports/:id/pdf
 * Generates or streams the professional PDF medical report.
 * Supports multilingual fonts dynamically cached from Google Fonts.
 */
router.get('/:id/pdf', auth, async (req, res) => {
  try {
    const rep = await Report.findById(req.params.id).populate('userId');
    if (!rep) return res.status(404).json({ message: 'Not found' });
    if (rep.userId._id.toString() !== req.user.id) return res.status(403).json({ message: 'Forbidden' });

    // Stream existing PDF if already compiled on disk
    if (rep.pdfReport && fs.existsSync(path.join(__dirname, '..', '..', rep.pdfReport))) {
      return res.download(path.join(__dirname, '..', '..', rep.pdfReport));
    }

    // Generate new PDF
    const { generateReportPDF } = require('../utils/pdfGenerator');
    const outName = `report_${rep._id}.pdf`;
    const outPath = path.join(REPORT_DIR, outName);
    const lang = req.query.lang || rep.language || 'en';

    const meta = {
      id: rep._id,
      username: rep.userId.username,
      originalImage: rep.originalImage,
      heatmapImage: rep.heatmapImage,
      enhancedImage: rep.enhancedImage || '',
      prediction: rep.prediction,
      confidence: rep.confidence,
      severity: rep.severity,
      suggestions: rep.suggestions
    };

    await generateReportPDF(meta, outPath, lang);
    rep.pdfReport = path.relative(path.join(__dirname, '..', '..'), outPath).replace(/\\/g, '/');
    await rep.save();
    return res.download(outPath);

  } catch (err) {
    console.error('[PDF API] Error compiling report:', err);
    res.status(500).json({ message: 'Error compiling medical PDF report.' });
  }
});

module.exports = router;
