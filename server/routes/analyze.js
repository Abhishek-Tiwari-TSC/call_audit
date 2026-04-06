const express = require("express");
const router = express.Router();
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const fetch = require("node-fetch");
const FormData = require("form-data");
const { franc, francAll } = require("franc");
const langs = require("langs");
const { Parser } = require("json2csv");

// Multer config
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, "../uploads")),
  filename: (req, file, cb) => {
    const uniqueName = `${Date.now()}-${file.originalname}`;
    cb(null, uniqueName);
  },
});

const fileFilter = (req, file, cb) => {
  const allowed = [".mp3", ".wav", ".m4a", ".ogg", ".webm", ".flac", ".mp4"];
  const ext = path.extname(file.originalname).toLowerCase();
  if (allowed.includes(ext)) {
    cb(null, true);
  } else {
    cb(new Error(`Unsupported file type: ${ext}. Allowed: ${allowed.join(", ")}`));
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 100 * 1024 * 1024 },
});

// Language detection via franc
function detectLanguage(text) {
  if (!text || text.trim().length < 20) {
    return { language: "Unknown", code: "und", confidence: 0 };
  }

  const francResult = franc(text, { minLength: 10 });

  if (francResult === "und") {
    return { language: "Unknown", code: "und", confidence: 0 };
  }

  const langInfo = langs.where("3", francResult);
  const languageName = langInfo ? langInfo.name : francResult;

  const textLength = text.trim().split(/\s+/).length;
  let confidence = Math.min(0.95, 0.5 + textLength * 0.005);

  const allResults = francAll(text, { minLength: 10 });
  if (allResults.length >= 2) {
    const topScore = allResults[0][1];
    const secondScore = allResults[1][1];
    const gap = topScore - secondScore;
    confidence = Math.min(0.98, confidence + gap * 0.3);
  }

  return {
    language: languageName,
    code: francResult,
    confidence: Math.round(confidence * 100),
  };
}

// ElevenLabs Speech-to-Text
async function transcribeWithElevenLabs(filePath) {
  const apiKey = process.env.ELEVENLABS_API_KEY;
  const baseUrl = process.env.ELEVENLABS_API_BASE_URL || "https://api.elevenlabs.io";

  if (!apiKey || apiKey === "your_api_key_here") {
    throw new Error("ELEVENLABS_API_KEY not configured. Add it to your .env file.");
  }

  const formData = new FormData();
  formData.append("file", fs.createReadStream(filePath));
  formData.append("model_id", "scribe_v1");

  const response = await fetch(`${baseUrl}/v1/speech-to-text`, {
    method: "POST",
    headers: {
      "xi-api-key": apiKey,
    },
    body: formData,
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`ElevenLabs API error (${response.status}): ${errorBody}`);
  }

  return await response.json();
}

// POST /api/analyze — Upload and analyze a single file
// Lead source is sent as a form field alongside the audio file
router.post("/analyze", upload.single("audio"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No audio file uploaded." });
    }

    const filePath = req.file.path;
    const fileName = req.file.originalname;
    const fileSize = (req.file.size / (1024 * 1024)).toFixed(2);
    const leadSource = req.body.lead_source || "Not Tagged";

    console.log(`Processing: ${fileName} (${fileSize} MB) | Lead Source: ${leadSource}`);

    // Transcribe
    const transcriptionResult = await transcribeWithElevenLabs(filePath);
    const transcribedText = transcriptionResult.text || "";
    const elLanguageCode = transcriptionResult.language_code || null;
    const elLanguage = transcriptionResult.language || null;

    // Language detection
    const francDetection = detectLanguage(transcribedText);
    const primaryLanguage = elLanguage || francDetection.language;
    const primaryCode = elLanguageCode || francDetection.code;

    // Word count
    const wordCount = transcribedText.trim().split(/\s+/).filter(Boolean).length;

    // Confidence
    let overallConfidence = francDetection.confidence;
    if (elLanguageCode && francDetection.code !== "und") {
      const elNormalized = elLanguageCode.substring(0, 2);
      const francLangInfo = langs.where("3", francDetection.code);
      const franc2 = francLangInfo ? francLangInfo["1"] : "";
      if (elNormalized === franc2) {
        overallConfidence = Math.min(98, overallConfidence + 10);
      }
    }

    // Cleanup
    fs.unlink(filePath, (err) => {
      if (err) console.warn("Cleanup warning:", err.message);
    });

    return res.json({
      file: { name: fileName, size: `${fileSize} MB` },
      lead_source: leadSource,
      transcription: { text: transcribedText, word_count: wordCount },
      language: {
        detected: primaryLanguage,
        code: primaryCode,
        confidence: overallConfidence,
      },
    });
  } catch (error) {
    console.error("Analysis error:", error.message);
    if (req.file && req.file.path) {
      fs.unlink(req.file.path, () => {});
    }
    return res.status(500).json({ error: error.message });
  }
});

// POST /api/export-csv — Accepts session results array, returns CSV file
router.post("/export-csv", (req, res) => {
  try {
    const { results } = req.body;

    if (!results || !Array.isArray(results) || results.length === 0) {
      return res.status(400).json({ error: "No results to export." });
    }

    const csvRows = results.map((r, index) => ({
      sr_no: index + 1,
      file_name: r.file?.name || "",
      lead_source: r.lead_source || "Not Tagged",
      language_detected: r.language?.detected || "",
      language_code: r.language?.code || "",
      confidence_pct: r.language?.confidence || 0,
      word_count: r.transcription?.word_count || 0,
      transcript: r.transcription?.text || "",
      processed_at: r.timestamp || "",
    }));

    const fields = [
      { label: "Sr No", value: "sr_no" },
      { label: "File Name", value: "file_name" },
      { label: "Lead Source", value: "lead_source" },
      { label: "Language Detected", value: "language_detected" },
      { label: "Language Code", value: "language_code" },
      { label: "Confidence %", value: "confidence_pct" },
      { label: "Word Count", value: "word_count" },
      { label: "Transcript", value: "transcript" },
      { label: "Processed At", value: "processed_at" },
    ];

    const parser = new Parser({ fields });
    const csv = parser.parse(csvRows);

    res.setHeader("Content-Type", "text/csv");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename=call-transcripts-${Date.now()}.csv`
    );
    return res.send(csv);
  } catch (error) {
    console.error("CSV export error:", error.message);
    return res.status(500).json({ error: error.message });
  }
});

module.exports = router;
