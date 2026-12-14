// A page function (page/page-script.ts): the site's own reload of its sales list, from its first page, with the filters
// as they stand
export const reloadSalesList = (): void => {
  (window as Window & { AJAXList?: { FilterList: (list: string) => void } }).AJAXList?.FilterList('oContentList');
};
