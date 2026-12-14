// Public browser boundary between React and the practice modules.
// Loaded last, once the workspace elements have mounted.
window.infiDental = {
  icons,
  go,
  search,
  locationMenu,
  taskModal,
  book: () => book(),
  changeDates: (from, to) => selectRange(from, to),
  setPeriod: (days) => selectRange(at(1 - days), today),
  setProvider: (providerName) => {
    billDoc = providerName;
    render();
  },
  render,
};
render();
