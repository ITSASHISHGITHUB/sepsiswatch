import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

interface ReplayState { hour: number; playing: boolean; speed: number; selectedId: string | null }
const initialState: ReplayState = { hour: 0, playing: true, speed: 1, selectedId: null };

const replaySlice = createSlice({
  name: "replay",
  initialState,
  reducers: {
    setHour: (s, a: PayloadAction<number>) => { s.hour = a.payload; },
    setPlaying: (s, a: PayloadAction<boolean>) => { s.playing = a.payload; },
    setSpeed: (s, a: PayloadAction<number>) => { s.speed = a.payload; },
    select: (s, a: PayloadAction<string | null>) => { s.selectedId = a.payload; },
    reset: (s) => { s.hour = 0; s.playing = true; },
  },
});
export const { setHour, setPlaying, setSpeed, select, reset } = replaySlice.actions;
export default replaySlice.reducer;
