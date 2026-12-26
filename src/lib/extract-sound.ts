import { BlobSource, BufferTarget, Conversion, Input, MP4, Mp4OutputFormat, Output, QTFF, WEBM, WebMOutputFormat } from 'mediabunny';
import { CLIP_BYTES } from './book-clips';

// Only loaded after choosing a video. Remux the primary audio without the picture or file tags.
export async function extractSound(file: File, signal: AbortSignal) {
  signal.throwIfAborted();
  if (!file.size || file.size > 250_000_000) throw Error('Choose a video up to 250 MB.');
  const input = new Input({source: new BlobSource(file), formats: [MP4, QTFF, WEBM]});
  let conversion: Conversion | undefined;
  let tooLarge = false;
  const stop = () => { void conversion?.cancel().catch(() => {}); };
  signal.addEventListener('abort', stop, {once: true});
  try {
    const track = await input.getPrimaryAudioTrack();
    if (!track) throw new SoundError('This video has no audio track. Choose a video with sound.');
    const codec = await track.getCodec();
    const webm = codec === 'opus' || codec === 'vorbis';
    if (!webm && codec !== 'aac') throw new SoundError('Use a video with AAC, Opus or Vorbis audio.');
    const target = new BufferTarget();
    target.on('write', ({end}) => {
      if (end > CLIP_BYTES && !tooLarge) {
        tooLarge = true;
        stop();
      }
    });
    const output = new Output({format: webm ? new WebMOutputFormat() : new Mp4OutputFormat({fastStart: false}), target});
    signal.throwIfAborted();
    conversion = await Conversion.init({
      input, output, tracks: 'primary', video: {discard: true}, audio: {codec}, tags: {}, showWarnings: false,
    });
    signal.throwIfAborted();
    if (!conversion.isValid) throw new SoundError('This audio format is unsupported. Try another video.');
    await conversion.execute();
    signal.throwIfAborted();
    if (tooLarge || (target.buffer && target.buffer.byteLength > CLIP_BYTES)) throw new SoundError('The extracted audio exceeds 6 MB. Choose a shorter video.');
    if (!target.buffer) throw Error();
    const title = file.name.replace(/\.[^.]+$/, '') || 'Soundtrack';
    return new File([target.buffer], title + (webm ? '.webm' : '.m4a'), {type: webm ? 'audio/webm' : 'audio/mp4'});
  } catch (error) {
    signal.throwIfAborted();
    if (tooLarge) throw Error('The extracted audio exceeds 6 MB. Choose a shorter video.');
    if (error instanceof SoundError) throw error;
    throw Error('Could not extract sound. Try a different MP4, MOV or WebM video.');
  } finally {
    signal.removeEventListener('abort', stop);
    input.dispose();
  }
}

class SoundError extends Error {}
