import { createSlice } from "@reduxjs/toolkit";

const uiSlice = createSlice({
  name: "ui",
  initialState: { navOpen: false },
  reducers: { toggleNav: (s) => { s.navOpen = !s.navOpen; }, closeNav: (s) => { s.navOpen = false; } },
});
export const { toggleNav, closeNav } = uiSlice.actions;
export default uiSlice.reducer;
