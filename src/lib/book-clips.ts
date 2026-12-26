export const songTypes = ['audio/mpeg','audio/mp4','audio/ogg','audio/wav','audio/webm'];
export const movieTypes = ['video/mp4','video/webm'];
export const CLIP_BYTES = 6_000_000;

export function validClip(value: unknown): value is string {
  if (typeof value !== 'string' || value.length > 8000030) return false;
  const match = /^data:(audio\/(?:mpeg|mp4|ogg|wav|webm)|video\/(?:mp4|webm));base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!match || match[2].length % 4 || match[2].length > 8000000) return false;
  const head = atob(match[2].slice(0,16));
  switch (match[1].split('/')[1]) {
    case 'mp4': return head.slice(4,8)==='ftyp';
    case 'webm': return head.startsWith('\x1a\x45\xdf\xa3');
    case 'wav': return head.startsWith('RIFF') && head.slice(8)==='WAVE';
    case 'ogg': return head.startsWith('OggS');
    case 'mpeg': return head.startsWith('ID3') || head.charCodeAt(0)===255 && (head.charCodeAt(1)&224)===224;
    default: return false;
  }
}

export async function readClip(file: File, video: boolean) {
  if (!file.size || file.size > CLIP_BYTES) throw Error('Choose a nonempty file up to 6 MB.');
  const mime = file.type === 'audio/x-wav' ? 'audio/wav' : file.type === 'audio/x-m4a' ? 'audio/mp4' : file.type;
  if (!(video ? movieTypes : songTypes).includes(mime)) throw Error(video ? 'Choose MP4 or WebM video.' : 'Choose an MP3, M4A, WAV, Ogg or WebM song.');
  const data = await new Promise<string>((resolve,reject)=>{
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(Error('Unable to read this file.'));
    reader.readAsDataURL(file.slice(0,file.size,mime));
  });
  if (!validClip(data)) throw Error('The file contents do not match its format.');
  const player = document.createElement(video ? 'video' : 'audio');
  const url = URL.createObjectURL(file);
  try {
    await new Promise<void>((resolve,reject)=>{
      const fail = () => reject(Error('This browser cannot play the file. Try another encoding.'));
      const timer = window.setTimeout(fail,15000);
      player.onerror = () => {clearTimeout(timer); fail();};
      player.onloadeddata = () => {
        clearTimeout(timer);
        if (player instanceof HTMLVideoElement && !player.videoWidth) fail();
        else resolve();
      };
      player.preload='auto';
      player.src=url;
    });
  } finally {
    player.removeAttribute('src');
    player.load();
    URL.revokeObjectURL(url);
  }
  return data;
}
