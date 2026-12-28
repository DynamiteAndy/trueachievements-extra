// A site page's HTML as a document. Chrome never frees a document holding a <source media> (the banner's picture), even
// once nothing else uses it, so those are taken out. Nothing we read is in them
export const parsePage = (html: string): Document => {
  const page = new DOMParser().parseFromString(html, 'text/html');
  page.querySelectorAll('source[media]').forEach((source) => source.remove());

  return page;
};
