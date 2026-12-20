const ID = /^[A-Za-z0-9_-]{11}$/;
const EMBED_HOST = ['www', 'youtube-nocookie', 'com'].join('.');

export function getYouTubeId(value) {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:') return null;
    const host = url.hostname.toLowerCase().replace(/^www\./, '').replace(/^m\./, '');
    let id = null;
    if (host === 'youtu.be') {
      id = url.pathname.replace(/^\/+|\/+$/g, '').split('/')[0];
    } else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
      if (url.pathname === '/watch') id = url.searchParams.get('v');
      else if (url.pathname.startsWith('/embed/') || url.pathname.startsWith('/shorts/')) {
        id = url.pathname.split('/')[2];
      }
    }
    return id && ID.test(id) ? id : null;
  } catch {
    return null;
  }
}

export default function YouTubeEmbed({ url, title = 'Lesson video' }) {
  const videoId = getYouTubeId(url);
  if (!videoId) return null;

  const embedSrc = `https://${EMBED_HOST}/embed/${videoId}?rel=0`;
  const watchUrl = `https://youtube.com{videoId}`;

  return (
    <div className="overflow-hidden rounded-xl border border-line bg-ink-2">
      <div className="aspect-video w-full bg-black">
      <iframe
          className="h-full w-full"
          src={embedSrc}
          title={title}
          loading="lazy"
          referrerPolicy="strict-origin-when-cross-origin"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; fullscreen; picture-in-picture"
          allowFullScreen
        />
      </div>
      <div className="flex items-center justify-between border-t border-line px-4 py-2 text-xs text-white/60">
        <span>Video lesson</span>
        <a
          href={watchUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-lime hover:underline"
        >
          Watch on YouTube ↗
        </a>
      </div>
    </div>
  );
}