import { NextRequest, NextResponse } from "next/server";
import { exec } from "child_process";
import path from "path";
import fs from "fs";
import { promisify } from "util";
import OpenAI from "openai";
import Anthropic from "@anthropic-ai/sdk";
import dotenv from "dotenv";

dotenv.config();

const execPromise = promisify(exec);

// API Clients Initialization
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

export async function POST(req: NextRequest) {
  try {
    const { url } = await req.json();
    if (!url) {
      return NextResponse.json({ error: "URL is required" }, { status: 400 });
    }

    const jobId = `job_${Date.now()}`;
    const outputDir = path.join(process.cwd(), "public", "temp", jobId);
    if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir, { recursive: true });

    const videoPath = path.join(outputDir, "original.mp4");
    const audioPath = path.join(outputDir, "audio.mp3");

    console.log(`[${jobId}] Starting process for: ${url}`);
    
    // 1. Download Video
    try {
      console.log(`[${jobId}] Step 1: Downloading video...`);
      await execPromise(`yt-dlp -f "b[ext=mp4]" --no-playlist --no-warnings --output "${videoPath}" "${url}"`);
    } catch (e: any) {
      console.error(`[${jobId}] Download Error:`, e.stderr || e.message);
      return NextResponse.json({ error: `영상 다운로드 실패: ${e.stderr || e.message}` }, { status: 500 });
    }

    // 2. Extract Audio
    try {
      console.log(`[${jobId}] Step 2: Extracting audio...`);
      await execPromise(`ffmpeg -i "${videoPath}" -q:a 0 -map a "${audioPath}" -y`);
    } catch (e: any) {
      console.error(`[${jobId}] FFmpeg Error:`, e.stderr || e.message);
      return NextResponse.json({ error: "오디오 추출 실패" }, { status: 500 });
    }

    // 3. STT (Whisper)
    let transcription = "";
    try {
      console.log(`[${jobId}] Step 3: Transcribing with Whisper...`);
      const transcriptionResponse = await openai.audio.transcriptions.create({
        file: fs.createReadStream(audioPath),
        model: "whisper-1",
        response_format: "verbose_json",
        timestamp_granularities: ["segment"],
      });
      
      const segments = (transcriptionResponse as any).segments || [];
      transcription = segments.map((s: any) => `[${s.start.toFixed(2)} - ${s.end.toFixed(2)}] ${s.text}`).join("\n");
      console.log(`[${jobId}] Transcription Complete (${transcription.length} chars)`);
    } catch (e: any) {
      console.error(`[${jobId}] Whisper Error:`, e.message);
      return NextResponse.json({ error: `음성 인식 실패: ${e.message}` }, { status: 500 });
    }

    // 4. AI Analysis (Claude)
    if (!process.env.ANTHROPIC_API_KEY) {
      return NextResponse.json({ error: "Anthropic API Key가 없습니다." }, { status: 500 });
    }

    let clips = [];
    try {
      console.log(`[${jobId}] Step 4: Analyzing with Claude (Sonnet 3.5)...`);
      const prompt = `
      Below is a transcription of a video with timestamps. 
      Analyze the content and identify the top 6 most "viral" or "hooking" segments for YouTube Shorts.
      Each clip should be 30-60 seconds long.
      
      Output ONLY a JSON array in the following format:
      [
        {
          "id": "clip_1",
          "title": "Viral Title",
          "start": 10.5,
          "end": 40.0,
          "hookScore": 9.8,
          "description": "Why this works",
          "tags": ["#tag1", "#tag2"]
        }
      ]

      Transcription:
      ${transcription}
      `;

      const response = await anthropic.messages.create({
        model: "claude-3-5-sonnet-20240620",
        max_tokens: 2000,
        system: "You are a viral content strategist. Analyze transcripts and find the best segments for YouTube Shorts. Respond ONLY with valid JSON.",
        messages: [{ role: "user", content: prompt }],
      });

      if (!response.content || response.content.length === 0) {
        console.error(`[${jobId}] Claude Empty Response Object:`, JSON.stringify(response, null, 2));
        throw new Error("AI 응답이 비어있습니다. API 키나 크레딧을 확인해 주세요.");
      }

      const firstContent = response.content[0];
      const content = firstContent.type === 'text' ? firstContent.text : '';
      
      console.log(`[${jobId}] AI Output Sample:`, content.substring(0, 50));

      const jsonMatch = content.match(/\[.*\]/s);
      if (jsonMatch) {
        clips = JSON.parse(jsonMatch[0]).map((clip: any) => ({
          ...clip,
          thumbnail: `/temp/${jobId}/original.mp4`
        }));
      } else {
        console.error(`[${jobId}] JSON Parsing Error. Full Content:`, content);
        throw new Error("AI가 올바른 형식의 데이터를 생성하지 못했습니다.");
      }
    } catch (e: any) {
      console.error(`[${jobId}] Claude Error:`, e);
      return NextResponse.json({ error: `AI 분석 실패: ${e.message}` }, { status: 500 });
    }

    console.log(`[${jobId}] All Steps Complete!`);
    return NextResponse.json({
      success: true,
      jobId,
      videoUrl: `/temp/${jobId}/original.mp4`,
      audioUrl: `/temp/${jobId}/audio.mp3`,
      clips: clips
    });

  } catch (error: any) {
    console.error("General Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
