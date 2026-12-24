import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

// What the visitor has picked so far. It survives moving between pages, including signing in halfway.
type BookingDraft = { sportId: string | null };

const initialState: BookingDraft = { sportId: null };

const bookingDraftSlice = createSlice({
  name: "bookingDraft",
  initialState,
  reducers: {
    sportPicked(state, action: PayloadAction<string>) {
      state.sportId = action.payload;
    },
    draftCleared() {
      return initialState;
    },
  },
});

export const { sportPicked, draftCleared } = bookingDraftSlice.actions;
export const bookingDraftReducer = bookingDraftSlice.reducer;
