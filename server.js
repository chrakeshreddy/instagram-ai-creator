import 'dotenv/config';
import express from 'express';
import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { File } from 'node:buffer';
import { fal } from '@fal-ai/client';
import ffmpegPath from 'ffmpeg-static';
import ffmpeg from 'fluent-ffmpeg';
import { randomUUID } from 'node:crypto';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = __dirname;
const UPLOADS = path.join(ROOT, 'uploads');
const OUTPUTS = path.join(ROOT, 'outputs');
for (const dir of [UPLOADS, OUTPUTS]) fs.mkdirSync(dir, { recursive: true });
ffmpeg.setFfmpegPath(ffmpegPath);
const app = express();
app.use(express.json({ limit: '2mb' }));
app.use(express.static(path.join(ROOT, 'public')));
app.use('/uploads', express.static(UPLOADS));
app.use('/outputs', express.static(OUTPUTS));

const maxMb = Number(process.env.MAX_UPLOAD_MB || 250);
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS),
  filename: (_req, file, cb) => cb(null, `${Date.now()}-${randomUUID()}${path.extname(file.originalname).toLowerCase()}`)
});
const upload = multer({ storage, limits: { fileSize: maxMb * 1024 * 1024 } });

const SCENES = [
  { title:'Polamlo Raithu', seconds:6, prompt:'Cinematic high quality 3D animated Andhra Pradesh village farm at golden morning. The same middle-aged Indian farmer from the supplied character reference, friendly expressive face, black moustache, white cotton shirt, white dhoti, white shoulder towel and brown sandals, walks through lush green fields. Wide aerial establishing shot, gentle camera drift, realistic sunlight, detailed environment, vertical composition.' },
  { title:'Vinta Mokka', seconds:5, prompt:'The same farmer character from the reference image notices a small Mimosa pudica touch-me-not plant beside a field path. He stops and bends down curiously. Medium tracking shot, expressive curious face, cinematic 3D animation, same exact outfit and facial identity.' },
  { title:'Touch Chesthadu', seconds:5, prompt:'Close-up of the same farmer gently reaching toward a Mimosa pudica plant and touching one delicate leaf with a fingertip. Macro plant detail in foreground, farmer visible behind, shallow depth of field, cinematic 3D animation.' },
  { title:'Aakulu Muduchukunnayi', seconds:5, prompt:'Macro cinematic 3D animation of Mimosa pudica leaflets folding inward after a gentle touch, scientifically inspired plant movement, detailed green leaf texture, soft natural light, smooth camera push-in.' },
  { title:'Raithu Reaction', seconds:5, prompt:'The same middle-aged farmer in white shirt, white dhoti and shoulder towel reacts with surprised funny expression, eyebrows raised and hands slightly lifted, looking at the folded plant. Medium close-up, gentle dolly zoom, polished 3D animation.' },
  { title:'Science Explanation', seconds:7, prompt:'Beautiful educational 3D scientific visualization of Mimosa pudica plant, glowing subtle electrical signal travelling along leaf stem toward the leaf base, clean translucent botanical cutaway, scientifically grounded visual metaphor, cinematic macro camera.' },
  { title:'Water Pressure Cells', seconds:7, prompt:'Educational 3D macro visualization of specialized pulvini cells at the base of a Mimosa pudica leaf, water pressure and turgor changing shown with clear blue water particles moving out of cells, clean non-text scientific visualization, cinematic lighting.' },
  { title:'Nature Wonder', seconds:6, prompt:'The same farmer smiles with wonder beside the Mimosa pudica plant in a lush Andhra farm, warm sunset rim light, slow cinematic orbit camera, premium 3D animated family-friendly storytelling.' },
  { title:'Follow Outro', seconds:5, prompt:'Wide cinematic final shot of the same farmer standing in lush green field with the touch-me-not plant in foreground, warm sunrise, beautiful 3D animated Andhra countryside, clear open space in upper third for title overlay, slow pull-back.' }
];

function requireFal(req, res, next) {
  if (!process.env.FAL_KEY) return res.status(400).json({ error: 'FAL_KEY missing. Add your fal API key to .env and restart the server.' });
  fal.config({ credentials: process.env.FAL_KEY });
  next();
}

async function falUpload(localPath, originalName, mimeType) {
  const bytes = await fs.promises.readFile(localPath);
  const file = new File([bytes], originalName || path.basename(localPath), { type: mimeType || 'application/octet-stream' });
  return await fal.storage.upload(file);
}

app.get('/api/health', (_req, res) => res.json({ ok:true, falConfigured:Boolean(process.env.FAL_KEY), ffmpeg:Boolean(ffmpegPath) }));
app.get('/api/scenes', (_req, res) => res.json({ scenes:SCENES }));

app.post('/api/upload', upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error:'No file received.' });
  res.json({ name:req.file.originalname, url:`/uploads/${req.file.filename}`, path:req.file.path, mimeType:req.file.mimetype, size:req.file.size });
});

app.post('/api/generate-image', requireFal, async (req, res) => {
  try {
    const { prompt, sceneIndex } = req.body;
    if (!prompt || typeof prompt !== 'string') return res.status(400).json({ error:'A scene prompt is required.' });
    const result = await fal.subscribe('fal-ai/flux/schnell', { input:{ prompt, image_size:'portrait_4_3', num_images:1, output_format:'jpeg' }, logs:true });
    const imageUrl = result.data?.images?.[0]?.url;
    if (!imageUrl) throw new Error('Image model returned no image URL.');
    res.json({ sceneIndex, imageUrl, requestId:result.requestId || null });
  } catch (e) { res.status(502).json({ error:e.message || 'Image generation failed.' }); }
});

app.post('/api/generate-video', requireFal, async (req, res) => {
  try {
    const { imageUrl, prompt, sceneIndex, duration = 5 } = req.body;
    if (!imageUrl || !prompt) return res.status(400).json({ error:'Scene image URL and motion prompt are required.' });
    const seconds = Math.min(10, Math.max(3, Number(duration) || 5));
    const result = await fal.subscribe('kling/v4/flash/image-to-video', {
      input:{ start_image_url:imageUrl, prompt, duration:seconds, aspect_ratio:'9:16' },
      logs:true
    });
    const videoUrl = result.data?.video?.url || result.data?.video_url || result.data?.videos?.[0]?.url;
    if (!videoUrl) throw new Error('Video model returned no video URL. Check the model response/schema in your fal dashboard.');
    // Download the generated clip into this project so FFmpeg can render it locally.
    const remote = await fetch(videoUrl);
    if (!remote.ok) throw new Error(`Could not download generated clip (${remote.status}).`);
    const bytes = Buffer.from(await remote.arrayBuffer());
    const localName = `generated-${Date.now()}-${randomUUID()}.mp4`;
    await fs.promises.writeFile(path.join(UPLOADS, localName), bytes);
    res.json({ sceneIndex, videoUrl:`/uploads/${localName}`, remoteVideoUrl:videoUrl, requestId:result.requestId || null });
  } catch (e) { res.status(502).json({ error:e.message || 'Video generation failed.' }); }
});

app.post('/api/render', async (req, res) => {
  try {
    const { clips = [], voice, dialogue, music, sfx, subtitles = [], musicVolume = 0.16 } = req.body;
    if (!Array.isArray(clips) || clips.length === 0) return res.status(400).json({ error:'Add at least one generated or uploaded video clip before export.' });
    const resolveLocal = (u) => {
      if (!u || typeof u !== 'string' || !u.startsWith('/uploads/')) return null;
      const p = path.resolve(UPLOADS, path.basename(u));
      return p.startsWith(UPLOADS) && fs.existsSync(p) ? p : null;
    };
    const inputs = clips.map(c => resolveLocal(c.url)).filter(Boolean);
    if (!inputs.length) return res.status(400).json({ error:'Video clips must be uploaded to this app before local FFmpeg export. Download generated clips and upload them using the clip upload field.' });
    const id = randomUUID();
    const listPath = path.join(OUTPUTS, `${id}-list.txt`);
    const outputPath = path.join(OUTPUTS, `${id}.mp4`);
    const normalized = [];
    for (let i=0;i<inputs.length;i++) {
      const out = path.join(OUTPUTS, `${id}-${i}.mp4`);
      await new Promise((resolve,reject) => ffmpeg(inputs[i]).videoFilters([
        { filter:'scale', options:{ w:1080, h:1920, force_original_aspect_ratio:'decrease' } },
        { filter:'pad', options:{ w:1080, h:1920, x:'(ow-iw)/2', y:'(oh-ih)/2', color:'black' } },
        { filter:'fps', options:30 }
      ]).outputOptions(['-c:v libx264','-preset veryfast','-pix_fmt yuv420p','-an']).save(out).on('end',resolve).on('error',reject));
      normalized.push(out);
    }
    await fs.promises.writeFile(listPath, normalized.map(p=>`file '${p.replaceAll("'", "'\\''")}'`).join('\n'));
    await new Promise((resolve,reject) => ffmpeg().input(listPath).inputOptions(['-f concat','-safe 0']).outputOptions(['-c:v libx264','-preset veryfast','-pix_fmt yuv420p','-r 30']).output(outputPath).on('end',resolve).on('error',reject).run());
    const audio = resolveLocal(voice) || resolveLocal(dialogue);
    if (audio || resolveLocal(music) || resolveLocal(sfx)) {
      const silent = `${id}-silent.mp4`; await fs.promises.rename(outputPath, silent);
      const cmd = ffmpeg(silent);
      const audioFiles = [resolveLocal(voice), resolveLocal(dialogue), resolveLocal(music), resolveLocal(sfx)].filter(Boolean);
      audioFiles.forEach(f=>cmd.input(f));
      const filters=[]; const labels=[];
      audioFiles.forEach((_,i)=>{ const label=`a${i}`; filters.push(`[${i+1}:a]volume=${i===2?Math.max(0,Math.min(1,Number(musicVolume)||0.16)):1}[${label}]`); labels.push(`[${label}]`); });
      filters.push(`${labels.join('')}amix=inputs=${labels.length}:duration=longest:dropout_transition=2[aout]`);
      await new Promise((resolve,reject)=>cmd.complexFilter(filters).outputOptions(['-map 0:v','-map [aout]','-c:v copy','-c:a aac','-b:a 192k','-shortest','-movflags +faststart']).save(outputPath).on('end',resolve).on('error',reject));
      fs.promises.unlink(silent).catch(()=>{});
    }
    for (const p of [...normalized, listPath]) fs.promises.unlink(p).catch(()=>{});
    res.json({ url:`/outputs/${id}.mp4`, filename:`mana-chinni-kathalu-${id}.mp4`, note:'Export complete. Subtitle burn-in is not included in this initial renderer; add subtitle file support in the next build.' });
  } catch (e) { res.status(500).json({ error:`FFmpeg render failed: ${e.message}` }); }
});

app.use((err, _req, res, _next) => res.status(400).json({ error:err.message || 'Request failed.' }));
const port = Number(process.env.PORT || 3000);
app.listen(port, '0.0.0.0', () => console.log(`Mana Chinni Kathalu Creator running on http://localhost:${port}`));
