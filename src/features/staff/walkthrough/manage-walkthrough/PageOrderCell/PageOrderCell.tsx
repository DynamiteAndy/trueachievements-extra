// The order dropdown the site gives each Pages row when no page is open. Its handler and the row's own place are
// attributes, as the site's are: the handler so the Postback runs in the page's context
export const PageOrderCell = ({ pageId, order, pages }: { pageId: string; order: number; pages: number }) => (
  <td class="reorder">
    <select
      id={`lstWalkthroughPagesOrder_${pageId}`}
      name={`lstWalkthroughPagesOrder_${pageId}`}
      class=" dropdown cs-n"
      ref={(select) => {
        if (!select) {
          return;
        }
        select.setAttribute('onchange', `javascript:Postback('lstWalkthroughPagesL', '${pageId}')`);
        select.options[order]?.setAttribute('selected', 'selected');
      }}
    >
      <option />
      {Array.from({ length: pages }, (_, index) => (
        <option key={index + 1} value={index + 1}>
          {index + 1}
        </option>
      ))}
    </select>
  </td>
);
