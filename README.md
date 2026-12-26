# Mana Chinni Kathalu — AI Cinematic Creator

Mobile-first Node/HTML application for creating vertical story clips with fal image/video APIs and local FFmpeg assembly.

## Important capabilities and limits

- Image generation: `fal-ai/flux/schnell` (text-to-image).
- Image-to-video: `kling/v4/flash/image-to-video` (image-to-video).
- Uploads: character reference, reference Reel, voice, dialogue, music, SFX, extra images and manual video clips.
- Export: FFmpeg normalizes uploaded local clips to 1080x1920, 30fps H.264 MP4 and can mix uploaded audio tracks.
- **This starter does not claim guaranteed identity preservation.** The Flux Schnell endpoint used here is text-to-image and does not take the uploaded farmer image as an image-conditioning input. For strong identity consistency, switch to a documented image-edit/reference model that accepts reference images or a video model with reference-element conditioning.
- **Subtitle text is editable in the interface but not burned into the MP4 in this starter.** Add an FFmpeg subtitles/drawtext pass and a suitable Telugu font file before relying on subtitle export.
- Generated video clips are downloaded by the backend into the project uploads folder so FFmpeg can use them for export. Large clips require sufficient server storage.
- AI generation is paid usage. Check current endpoint prices before generating a full Reel.

## Run (Codespaces / Node environment)

1. Upload/extract this project into a Node.js environment such as GitHub Codespaces.
2. Open terminal in the project folder.
3. Run `npm install`.
4. Copy `.env.example` to `.env` and add your fal key as `FAL_KEY=...`.
5. Run `npm start`.
6. Open port `3000` in the environment's browser preview.

Do not share `.env` or commit it to GitHub. `.env` is intentionally not included in the zip.

## Mobile notes

The UI is responsive and works in an Android browser, but Node.js, FFmpeg and the server must run in a cloud development environment or hosted server. A phone browser alone cannot run this backend. Large video uploads may take time and use mobile data.

## Model docs

- fal Flux Schnell: https://fal.ai/models/fal-ai/flux/schnell/api
- Kling v4 Flash image-to-video: https://fal.ai/models/kling/v4/flash/image-to-video/api
- fal queue/inference docs: https://fal.ai/docs/documentation/model-apis/inference/queue
