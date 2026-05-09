import 'dotenv/config';
import express from 'express';
import multer from 'multer';
import { GoogleGenerativeAI } from "@google/generative-ai";
import { GoogleAIFileManager } from "@google/generative-ai/server";
import fs from 'fs';
import path from 'path';

const app = express();
const upload = multer({ dest: 'uploads/' }); // Use disk storage for larger files (video/audio)
const ai = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const fileManager = new GoogleAIFileManager(process.env.GEMINI_API_KEY);
const GEMINI_MODEL = "gemini-2.5-flash";

app.use(express.json());

// 1. Generate Text from Prompt
app.post('/generate-text', async (req, res) => {
    try {
        const { prompt } = req.body;
        if (!prompt) {
            return res.status(400).json({ error: "Prompt is required" });
        }

        const model = ai.getGenerativeModel({ model: GEMINI_MODEL });
        const result = await model.generateContent(prompt);
        const response = await result.response;
        const text = response.text();

        res.json({ text });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: error.message });
    }
});

// 2. Generate Text from Image
app.post('/generate-text-from-image', upload.single('image'), async (req, res) => {
    try {
        const { prompt } = req.body;
        const file = req.file;

        if (!prompt || !file) {
            return res.status(400).json({ error: "Prompt and image are required" });
        }

        const model = ai.getGenerativeModel({ model: GEMINI_MODEL });
        
        const imageData = fs.readFileSync(file.path);
        const imageParts = [
            {
                inlineData: {
                    data: imageData.toString('base64'),
                    mimeType: file.mimetype
                }
            }
        ];

        const result = await model.generateContent([prompt, ...imageParts]);
        const response = await result.response;
        const text = response.text();

        // Clean up uploaded file
        fs.unlinkSync(file.path);

        res.json({ text });
    } catch (error) {
        if (req.file) fs.unlinkSync(req.file.path);
        console.error(error);
        res.status(500).json({ error: error.message });
    }
});

// 3. Generate Text from PDF
app.post('/generate-text-from-pdf', upload.single('pdf'), async (req, res) => {
    try {
        const { prompt } = req.body;
        const file = req.file;

        if (!prompt || !file) {
            return res.status(400).json({ error: "Prompt and PDF are required" });
        }

        const model = ai.getGenerativeModel({ model: GEMINI_MODEL });

        const pdfData = fs.readFileSync(file.path);
        const pdfParts = [
            {
                inlineData: {
                    data: pdfData.toString('base64'),
                    mimeType: "application/pdf"
                }
            }
        ];

        const result = await model.generateContent([prompt, ...pdfParts]);
        const response = await result.response;
        const text = response.text();

        // Clean up uploaded file
        fs.unlinkSync(file.path);

        res.json({ text });
    } catch (error) {
        if (req.file) fs.unlinkSync(req.file.path);
        console.error(error);
        res.status(500).json({ error: error.message });
    }
});

// 4. Generate Text from Audio
app.post('/generate-text-from-audio', upload.single('audio'), async (req, res) => {
    try {
        const { prompt } = req.body;
        const file = req.file;

        if (!prompt || !file) {
            return res.status(400).json({ error: "Prompt and audio are required" });
        }

        const model = ai.getGenerativeModel({ model: GEMINI_MODEL });

        const audioData = fs.readFileSync(file.path);
        const audioParts = [
            {
                inlineData: {
                    data: audioData.toString('base64'),
                    mimeType: file.mimetype
                }
            }
        ];

        const result = await model.generateContent([prompt, ...audioParts]);
        const response = await result.response;
        const text = response.text();

        // Clean up uploaded file
        fs.unlinkSync(file.path);

        res.json({ text });
    } catch (error) {
        if (req.file) fs.unlinkSync(req.file.path);
        console.error(error);
        res.status(500).json({ error: error.message });
    }
});

// 5. Generate Text from Video (using File Manager)
app.post('/generate-text-from-video', upload.single('video'), async (req, res) => {
    try {
        const { prompt } = req.body;
        const file = req.file;

        if (!prompt || !file) {
            return res.status(400).json({ error: "Prompt and video are required" });
        }

        // Upload to File Manager
        const uploadResult = await fileManager.uploadFile(file.path, {
            mimeType: file.mimetype,
            displayName: file.originalname,
        });

        // Polling for file status
        let uploadedFile = await fileManager.getFile(uploadResult.file.name);
        while (uploadedFile.state === "PROCESSING") {
            process.stdout.write(".");
            await new Promise((resolve) => setTimeout(resolve, 10_000));
            uploadedFile = await fileManager.getFile(uploadResult.file.name);
        }

        if (uploadedFile.state === "FAILED") {
            throw new Error("Video processing failed.");
        }

        const model = ai.getGenerativeModel({ model: GEMINI_MODEL });
        const result = await model.generateContent([
            {
                fileData: {
                    mimeType: uploadedFile.mimeType,
                    fileUri: uploadedFile.uri,
                },
            },
            { text: prompt },
        ]);

        const response = await result.response;
        const text = response.text();

        // Clean up local file
        fs.unlinkSync(file.path);

        res.json({ text });
    } catch (error) {
        if (req.file) fs.unlinkSync(req.file.path);
        console.error(error);
        res.status(500).json({ error: error.message });
    }
});

// 6. Generate Content Stream
app.post('/generate-content-stream', async (req, res) => {
    try {
        const { prompt } = req.body;
        if (!prompt) {
            return res.status(400).json({ error: "Prompt is required" });
        }

        const model = ai.getGenerativeModel({ model: GEMINI_MODEL });
        const result = await model.generateContentStream(prompt);

        res.setHeader('Content-Type', 'text/plain');
        for await (const chunk of result.stream) {
            const chunkText = chunk.text();
            res.write(chunkText);
        }
        res.end();
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: error.message });
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Server ready on http://localhost:${PORT}`);
});
