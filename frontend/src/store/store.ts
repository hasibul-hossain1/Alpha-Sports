import { combineReducers, configureStore } from "@reduxjs/toolkit";
import { useDispatch, useSelector } from "react-redux";
import { api } from "./api";
import { bookingDraftReducer } from "./bookingDraft";

// Combined once, outside of rendering, because Redux draws a random number while it combines them.
const reducer = combineReducers({ [api.reducerPath]: api.reducer, bookingDraft: bookingDraftReducer });

export function createStore() {
  return configureStore({
    reducer,
    middleware: (getDefault) => getDefault().concat(api.middleware),
  });
}

type Store = ReturnType<typeof createStore>;

export const useAppDispatch = useDispatch.withTypes<Store["dispatch"]>();
export const useAppSelector = useSelector.withTypes<ReturnType<Store["getState"]>>();
