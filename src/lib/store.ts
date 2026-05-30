import {
  configureStore,
  createSlice,
  type PayloadAction,
} from "@reduxjs/toolkit";

type SetupState = {
  isReady: boolean;
};

const initialState: SetupState = {
  isReady: true,
};

const setupSlice = createSlice({
  name: "setup",
  initialState,
  reducers: {
    setReady: (state, action: PayloadAction<boolean>) => {
      state.isReady = action.payload;
    },
  },
});

export const { setReady } = setupSlice.actions;

export const makeStore = () =>
  configureStore({
    reducer: {
      setup: setupSlice.reducer,
    },
  });

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore["getState"]>;
export type AppDispatch = AppStore["dispatch"];
