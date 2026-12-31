import { defaultGift } from './book-gift';
import { validateBook, uid, type MemoryBookDocument, type BookPage } from './memory-books';
import { pruneVoiceAssets } from './studio-document';

// A gift is a snapshot. Keep intentional surprises (including pocket contents)
// but leave editor-only layers, templates and their media in the source book.
export function wrapBook(source: MemoryBookDocument) {
  const used = new Set<string>();
  function visible(page:BookPage):BookPage {
    if (page.backgroundAssetId) used.add(page.backgroundAssetId);
    const elements = page.elements.filter(e => !e.hidden && e.opacity > 0).map(e => {
      const photo = e.kind !== 'clip' || !e.playerStyle || ['vinyl','album','gramophone','cassette'].includes(e.playerStyle);
      if (photo && e.assetId) used.add(e.assetId);
      if (e.surprise?.message.assetId) used.add(e.surprise.message.assetId);
      if (e.surprise?.type === 'pocket') {
        for (const item of e.surprise.items) if (item.assetId) used.add(item.assetId);
      }
      return {...e, name:undefined, assetId:photo ? e.assetId : undefined};
    });
    const copy={...page,elements};
    delete copy.deskGuide;
    return copy;
  }
  const pages = source.pages.map(visible);
  const design = source.cover.design;
  const photoId = design?.illustration === 'photo' ? design.photoId : undefined;
  if (photoId) used.add(photoId);
  const surfaces = Object.fromEntries(Object.entries(design?.surfaces ?? {}).map(([k,p]) => [k,visible(p)]));
  const cover = {...source.cover,design: design && {...design,photoId,surfaces}};
  const assets = Object.fromEntries(Object.entries(source.assets).filter(([id]) => used.has(id))
    .map(([id,asset]) => [id,{...asset,name:'Photograph'}]));
  const snapshot = pruneVoiceAssets({...source, id:uid(), archived:false, templates:undefined,
    gift:source.gift ?? defaultGift, pages, cover, assets});
  return {format:'dear-tomorrow-gift-v1', book:validateBook(snapshot)};
}

export function unwrapBook(input:unknown) {
  if (!input || typeof input !== 'object' || !('format' in input) ||
    input.format !== 'dear-tomorrow-gift-v1' || !('book' in input)) {
    throw Error('Choose a wrapped .dtgift file. Book backups open in the library.');
  }
  const book = validateBook(input.book);
  if (!book.gift) throw Error('The wrapping is missing. Ask for a new gift file.');
  return {...book,id:'gift-'+book.id.slice(0,95)};
}
