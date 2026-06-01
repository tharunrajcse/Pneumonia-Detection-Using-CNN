/**
 * PDF Report Generator
 * Generates professional clinical diagnostic report PDFs.
 * Automatically downloads and caches Indic TrueType fonts (TTF) from Google Fonts
 * to enable box-free Hindi, Tamil, Telugu, and Malayalam script compilation.
 */

const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');
const axios = require('axios');

// Font caching directory
const FONT_DIR = path.join(__dirname, '..', 'assets', 'fonts');

// Fast, stable CDN/GitHub URLs for Google Fonts Noto family
const FONT_URLS = {
  hi: 'https://github.com/googlefonts/noto-fonts/raw/main/hinted/ttf/NotoSansDevanagari/NotoSansDevanagari-Regular.ttf',
  ta: 'https://github.com/googlefonts/noto-fonts/raw/main/hinted/ttf/NotoSansTamil/NotoSansTamil-Regular.ttf',
  te: 'https://github.com/googlefonts/noto-fonts/raw/main/hinted/ttf/NotoSansTelugu/NotoSansTelugu-Regular.ttf',
  ml: 'https://github.com/googlefonts/noto-fonts/raw/main/hinted/ttf/NotoSansMalayalam/NotoSansMalayalam-Regular.ttf'
};

/**
 * Downloads and caches the required Indic TTF font for runtime PDF compilation.
 */
async function ensureFont(lang) {
  if (lang === 'en' || !FONT_URLS[lang]) return null;

  if (!fs.existsSync(FONT_DIR)) {
    fs.mkdirSync(FONT_DIR, { recursive: true });
  }

  const fontPath = path.join(FONT_DIR, `Noto_${lang}.ttf`);
  if (fs.existsSync(fontPath)) {
    return fontPath;
  }

  console.log(`[PDF Generator] Downloading Unicode Noto font for "${lang}"...`);
  try {
    const response = await axios({
      method: 'get',
      url: FONT_URLS[lang],
      responseType: 'stream',
      timeout: 20000 // 20s timeout
    });

    const writer = fs.createWriteStream(fontPath);
    response.data.pipe(writer);

    return new Promise((resolve) => {
      writer.on('finish', () => {
        console.log(`[PDF Generator] Saved Noto_${lang}.ttf to local cache.`);
        resolve(fontPath);
      });
      writer.on('error', (err) => {
        console.error(`[PDF Generator] Failed to write font file:`, err.message);
        resolve(null);
      });
    });
  } catch (err) {
    console.error(`[PDF Generator] Failed to download font:`, err.message);
    return null;
  }
}

/**
 * Multilingual dictionary mappings for PDF labels
 */
const TRANSLATIONS = {
  en: {
    title: 'Pneumonia Detection Report',
    subtitle: 'AI-Powered Chest Radiograph Diagnostics',
    patient: 'Patient Name',
    reportId: 'Report ID',
    date: 'Date Generated',
    prediction: 'AI Prediction',
    confidence: 'Confidence Ratio',
    severity: 'Severity / Risk Profile',
    suggestions: 'Clinical Suggestions & Guidelines',
    original: 'Original X-Ray',
    enhanced: 'DHE Enhanced Scan',
    heatmap: 'Grad-CAM Heatmap',
    disclaimer: 'Disclaimer: This clinical report was synthesized by an AI diagnostic system for informational purposes only. It does not replace professional medical evaluations. Consult a pulmonologist for direct clinical care.',
    footer: 'PneumoShield AI Clinical Decision Support Suite'
  },
  ta: {
    title: 'நிமோனியா கண்டறிதல் அறிக்கை',
    subtitle: 'AI-இயக்கப்படும் மார்பு எக்ஸ்-ரே பகுப்பாய்வு',
    patient: 'நோயாளி பெயர்',
    reportId: 'அறிக்கை எண்',
    date: 'உருவாக்கிய தேதி',
    prediction: 'கணிப்பு முடிவு',
    confidence: 'நம்பிக்கை விகிதம்',
    severity: 'ஆபத்து நிலை',
    suggestions: 'மருத்துவ பரிந்துரைகள்',
    original: 'அசல் எக்ஸ்-ரே',
    enhanced: 'DHE மேம்படுத்தப்பட்டது',
    heatmap: 'Grad-CAM ஹீட்மேப்',
    disclaimer: 'மறுப்பு: இந்த அறிக்கை AI கண்டறியும் அமைப்பால் தகவல் நோக்கங்களுக்காக மட்டுமே உருவாக்கப்பட்டது. இது தொழில்முறை மருத்துவ மதிப்பீட்டிற்கு மாற்றாகாது. தகுதிவாய்ந்த மருத்துவரை அணுகவும்.',
    footer: 'PneumoShield AI மருத்துவ முடிவு ஆதரவு அமைப்பு'
  },
  hi: {
    title: 'निमोनिया पहचान रिपोर्ट',
    subtitle: 'AI-संचालित छाती एक्स-रे विश्लेषण',
    patient: 'रोगी का नाम',
    reportId: 'रिपोर्ट आईडी',
    date: 'तारीख',
    prediction: 'नैदानिक भविष्यवाणी',
    confidence: 'विश्वास स्तर',
    severity: 'गंभीरता / जोखिम स्तर',
    suggestions: 'चिकित्सा सुझाव और दिशानिर्देश',
    original: 'मूल एक्स-रे',
    enhanced: 'DHE संवर्धित स्कैन',
    heatmap: 'Grad-CAM हीटमैप',
    disclaimer: 'अस्वीकरण: यह रिपोर्ट केवल सूचना के उद्देश्यों के लिए एक AI प्रणाली द्वारा तैयार की गई है। यह किसी पेशेवर नैदानिक सलाह का विकल्प नहीं है। विशेषज्ञ डॉक्टर से परामर्श लें।',
    footer: 'PneumoShield AI नैदानिक निर्णय सहायता प्रणाली'
  },
  te: {
    title: 'న్యుమోనియా గుర్తింపు నివేదిక',
    subtitle: 'AI-ఆధారిత ఛాతీ ఎక్స్-రే విశ్లేషణ',
    patient: 'రోగి పేరు',
    reportId: 'నివేదిక ఐడీ',
    date: 'తేదీ',
    prediction: 'కణ విశ్లేషణ',
    confidence: 'నమ్మకం నిష్పత్తి',
    severity: 'ప్రమాద తీవ్రత',
    suggestions: 'వైద్య సూచనలు & సలహాలు',
    original: 'అసలు ఎక్స్-రే',
    enhanced: 'DHE మెరుగుపరచబడింది',
    heatmap: 'Grad-CAM హీట్‌మ్యాప్',
    disclaimer: 'నిరాకరణ: ఈ నివేదిక సమాచార ప్రయోజనాల కోసం మాత్రమే రూపొందించబడింది. ఇది వృత్తిపరమైన వైద్య సలహాకు ప్రత్యామ్నాయంగా ఉపయోగించకూడదు. వైద్యుడిని సంప్రదించండి.',
    footer: 'PneumoShield AI క్లినికల్ డెసిషన్ సపోర్ట్ సిస్టమ్'
  },
  ml: {
    title: 'ന്യുമോണിയ കണ്ടെത്തൽ റിപ്പോർട്ട്',
    subtitle: 'AI-പവർഡ് ചെസ്റ്റ് എക്സ്-റേ വിശകലനം',
    patient: 'രോഗിയുടെ പേര്',
    reportId: 'റിപ്പോർട്ട് ഐഡി',
    date: 'തീയതി',
    prediction: 'പ്രവചനം',
    confidence: 'വിശ്വാസത',
    severity: 'തീവ്രത / അപകടസാധ്യത',
    suggestions: 'മെഡിക്കൽ നിർദ്ദേശങ്ങൾ',
    original: 'ഒറിജിനൽ എക്സ്-റേ',
    enhanced: 'DHE മെച്ചപ്പെടുത്തിയത്',
    heatmap: 'Grad-CAM ഹീറ്റ്മാപ്പ്',
    disclaimer: 'നിരാകരണം: ഈ റിപ്പോർട്ട് ഒരു AI സിസ്റ്റം തയ്യാറാക്കിയതാണ്, വിവര ആവശ്യങ്ങൾക്കായി മാത്രമുള്ളതാണ്. പ്രൊഫഷണൽ മെഡിക്കൽ ഉപദേശത്തിന് പകരമായി ഇത് ഉപയോഗിക്കരുത്. ഡോക്ടറുടെ നിർദ്ദേശം തേടുക.',
    footer: 'PneumoShield AI ക്ലിനിക്കൽ ഡിസിഷൻ സപ്പോർട്ട് സിസ്റ്റം'
  }
};

/**
 * Draws a professional horizontal divider line.
 */
function drawDivider(doc, y) {
  doc
    .strokeColor('#e2e8f0')
    .lineWidth(0.75)
    .moveTo(50, y)
    .lineTo(562, y)
    .stroke();
}

/**
 * Core PDF Report Synthesizer
 */
function generateReportPDF(reportMeta, outPath, lang = 'en') {
  return new Promise(async (resolve, reject) => {
    try {
      const fontPath = await ensureFont(lang);
      const t = TRANSLATIONS[lang] || TRANSLATIONS.en;
      
      const doc = new PDFDocument({
        size: 'A4',
        margins: { top: 50, bottom: 50, left: 50, right: 50 },
        info: {
          Title: t.title,
          Author: 'PneumoShield AI',
          Subject: 'Radiology Analysis'
        }
      });

      const stream = fs.createWriteStream(outPath);
      doc.pipe(stream);

      // Register and load Noto Unicode Font if available
      if (fontPath) {
        doc.registerFont('NotoCustom', fontPath);
        doc.font('NotoCustom');
      } else {
        doc.font('Helvetica');
      }

      // ── CLINICAL HEADER BANNER ──────────────────────────────────
      doc.rect(0, 0, 612, 100).fill('#1a237e');
      
      doc
        .fontSize(20)
        .fillColor('#ffffff')
        .text(t.title, 50, 25, { align: 'center' });

      doc
        .fontSize(10)
        .fillColor('#b3e5fc')
        .text(t.subtitle, 50, 58, { align: 'center' });

      // ── PATIENT & METADATA SECTION ──────────────────────────────
      let yPos = 120;
      doc.fontSize(14).fillColor('#1a237e').text(t.patient, 50, yPos);
      yPos += 20;
      drawDivider(doc, yPos);
      yPos += 10;

      doc.fontSize(10).fillColor('#334155');
      doc.text(`${t.patient}: ${reportMeta.username || 'N/A'}`, 50, yPos);
      yPos += 16;
      doc.text(`${t.reportId}: ${reportMeta.id}`, 50, yPos);
      yPos += 16;
      const indiaDate = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });
      doc.text(`${t.date}: ${indiaDate}`, 50, yPos);
      yPos += 25;

      // ── DIAGNOSTIC OUTCOME SUMMARY ──────────────────────────────
      doc.fontSize(14).fillColor('#1a237e').text(t.prediction, 50, yPos);
      yPos += 20;
      drawDivider(doc, yPos);
      yPos += 10;

      const predictionColor = reportMeta.prediction === 'PNEUMONIA' ? '#dc2626' : '#16a34a';
      doc.fontSize(11).fillColor('#334155').text(`${t.prediction}: `, 50, yPos, { continued: true });
      doc.fillColor(predictionColor).text(reportMeta.prediction);
      
      doc.fillColor('#334155');
      yPos += 18;
      doc.text(`${t.confidence}: ${reportMeta.confidence.toFixed(2)}%`, 50, yPos);
      yPos += 18;
      doc.text(`${t.severity}: ${reportMeta.severity}`, 50, yPos);
      yPos += 25;

      // ── THREE COLUMN RADIOGRAPH GRID (Original, DHE, Heatmap) ─────
      let originalAbsPath = reportMeta.originalImage ? path.join(__dirname, '..', '..', reportMeta.originalImage) : null;
      let enhancedAbsPath = reportMeta.enhancedImage ? path.join(__dirname, '..', '..', reportMeta.enhancedImage) : null;
      let heatmapAbsPath = reportMeta.heatmapImage ? path.join(__dirname, '..', '..', reportMeta.heatmapImage) : null;

      if (originalAbsPath && fs.existsSync(originalAbsPath)) {
        doc.fontSize(10).fillColor('#1a237e');
        
        let colWidth = 145;
        let spacing = 15;
        let startX = 50;

        // Draw Translated Visual Titles
        doc.text(t.original, startX, yPos, { width: colWidth, align: 'center' });
        
        if (enhancedAbsPath && fs.existsSync(enhancedAbsPath)) {
          doc.text(t.enhanced, startX + colWidth + spacing, yPos, { width: colWidth, align: 'center' });
        }
        
        if (heatmapAbsPath && fs.existsSync(heatmapAbsPath)) {
          doc.text(t.heatmap, startX + (colWidth + spacing) * 2, yPos, { width: colWidth, align: 'center' });
        }
        
        yPos += 16;

        // Render Radiographs Side-by-Side
        try {
          doc.image(originalAbsPath, startX, yPos, { fit: [colWidth, colWidth] });
          
          if (enhancedAbsPath && fs.existsSync(enhancedAbsPath)) {
            doc.image(enhancedAbsPath, startX + colWidth + spacing, yPos, { fit: [colWidth, colWidth] });
          }
          
          if (heatmapAbsPath && fs.existsSync(heatmapAbsPath)) {
            doc.image(heatmapAbsPath, startX + (colWidth + spacing) * 2, yPos, { fit: [colWidth, colWidth] });
          }
          
          yPos += colWidth + 30;
        } catch (imgErr) {
          console.error('[PDF Generator] Image embedding failed:', imgErr.message);
          doc.fontSize(9).fillColor('#ef4444').text('[Image rendering failure]', 50, yPos);
          yPos += 20;
        }
      }

      // ── CLINICAL RECOMMENDATIONS ────────────────────────────────
      if (yPos > 640) {
        doc.addPage();
        yPos = 50;
      }

      doc.fontSize(14).fillColor('#1a237e').text(t.suggestions, 50, yPos);
      yPos += 20;
      drawDivider(doc, yPos);
      yPos += 10;

      doc.fontSize(10).fillColor('#334155');
      doc.text(reportMeta.suggestions || 'No specific symptoms logged. Follow routine clinical protocols.', 60, yPos, {
        width: 450,
        lineGap: 4
      });
      yPos += doc.heightOfString(reportMeta.suggestions || 'No specific symptoms logged. Follow routine clinical protocols.', { width: 450 }) + 25;

      // ── DISCLAIMER ──────────────────────────────────────────────
      if (yPos > 660) {
        doc.addPage();
        yPos = 50;
      }

      yPos += 15;
      drawDivider(doc, yPos);
      yPos += 10;

      doc
        .fontSize(7.5)
        .fillColor('#94a3b8')
        .text(t.disclaimer, 50, yPos, { width: 512, align: 'justify', lineGap: 2 });

      // ── CLINICAL FOOTER ─────────────────────────────────────────
      doc
        .fontSize(8)
        .fillColor('#94a3b8')
        .text(t.footer, 50, 770, { align: 'center', width: 512 });

      // Finalize
      doc.end();

      stream.on('finish', () => resolve(outPath));
      stream.on('error', reject);

    } catch (err) {
      reject(err);
    }
  });
}

module.exports = { generateReportPDF };
