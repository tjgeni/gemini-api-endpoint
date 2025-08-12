import multer from 'multer';
import express from 'express';
import 'dotenv/config';
import { GoogleGenAI } from '@google/genai';

const app = express();
const upload = multer();
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const GEMINI_MODEL = 'gemini-2.5-flash';

app.use(express.json());

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});

function extractText(resp) {
  try {
    const text =
      resp?.response?.candidates?.[0]?.content?.parts?.[0]?.text ??
      resp?.candidates?.[0]?.content?.parts?.[0]?.text ??
      resp?.response?.candidates?.[0]?.content?.text;

    return text ?? JSON.stringify(resp, null, 2);
  } catch (error) {
    console.error('Error extracting text:', error);
    return JSON.stringify(resp, null, 2);
  }
}

async function generateFromFile(req, res, promptUser) {
  try {
    const { prompt } = req.body;
    const fileBase64 = req.file.buffer.toString('base64');
    const resp = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: [
        { text: prompt || promptUser },
        { inlineData: { mimeType: req.file.mimetype, data: fileBase64 } },
      ],
    });
    res.json({ result: extractText(resp) });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

app.post('/generate-text', async (req, res) => {
  try {
    const { prompt } = req.body;
    const resp = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: prompt,
    });
    res.json({ result: extractText(resp) });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/generate-from-image', upload.single('image'), async (req, res) => {
  await generateFromFile(req, res, 'Describe this image');
});

app.post(
  '/generate-from-document',
  upload.single('document'),
  async (req, res) => {
    await generateFromFile(req, res, 'Summarize the following documents');
  }
);

app.post('/generate-from-audio', upload.single('audio'), async (req, res) => {
  await generateFromFile(req, res, 'Audio transcript below');
});
