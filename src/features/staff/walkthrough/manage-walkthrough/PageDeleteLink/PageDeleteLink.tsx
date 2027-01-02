// The delete link the site gives each Pages row when no page is open: the `true` has Postback ask to confirm first
export const PageDeleteLink = ({ pageId }: { pageId: string }) => (
  <a href={`javascript:Postback('lstWalkthroughPagesD','${pageId}',true)`}>
    <img src="/images/Delete.gif" alt="Delete Item" />
  </a>
);
