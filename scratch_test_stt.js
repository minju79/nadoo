const OpenAI = require("openai");
const fs = require("fs");
const path = require("path");
const dotenv = require("dotenv");

dotenv.config();

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

async function testSTT() {
  const audioPath = "c:\\Users\\samsung\\OneDrive\\바탕 화면\\NADOOAI\\03_Content_Education\\클코영\\nadoo-clipper\\public\\temp\\job_1777780151848\\audio.mp3";
  
  if (!fs.existsSync(audioPath)) {
    console.error("Audio file not found!");
    return;
  }

  console.log("Starting STT test with Whisper...");
  try {
    const response = await openai.audio.transcriptions.create({
      file: fs.createReadStream(audioPath),
      model: "whisper-1",
    });
    console.log("Transcription result:", response.text);
    console.log("Transcription length:", response.text.length);
  } catch (e) {
    console.error("STT Error:", e.message);
  }
}

testSTT();
