import { createAsyncThunk, createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { api, getToken, setToken, type LoginPayload, type RegisterPayload } from "../api/client";
import type { User } from "../types";

type AuthStatus = "idle" | "loading" | "authenticated" | "error";

interface AuthState {
  user: User | null;
  token: string | null;
  initialized: boolean;
  status: AuthStatus;
  error: string | null;
}

const initialState: AuthState = {
  user: null,
  token: getToken(),
  initialized: false,
  status: "idle",
  error: null,
};

export const initializeAuth = createAsyncThunk("auth/initialize", async (_, { rejectWithValue }) => {
  if (!getToken()) {
    return null;
  }
  try {
    const response = await api.auth.me();
    return response.user;
  } catch (error) {
    setToken(null);
    return rejectWithValue((error as Error).message);
  }
});

export const login = createAsyncThunk(
  "auth/login",
  async (payload: LoginPayload, { rejectWithValue }) => {
    try {
      const response = await api.auth.login(payload);
      setToken(response.token);
      return response;
    } catch (error) {
      return rejectWithValue((error as Error).message);
    }
  },
);

export const register = createAsyncThunk(
  "auth/register",
  async (payload: RegisterPayload, { rejectWithValue }) => {
    try {
      const response = await api.auth.register(payload);
      setToken(response.token);
      return response;
    } catch (error) {
      return rejectWithValue((error as Error).message);
    }
  },
);

export const logout = createAsyncThunk("auth/logout", async () => {
  setToken(null);
});

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    clearError(state) {
      state.error = null;
    },
    updateUser(state, action: PayloadAction<User>) {
      state.user = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(initializeAuth.pending, (state) => {
        state.status = "loading";
      })
      .addCase(initializeAuth.fulfilled, (state, action) => {
        state.initialized = true;
        state.user = action.payload;
        state.token = action.payload ? getToken() : null;
        state.status = action.payload ? "authenticated" : "idle";
      })
      .addCase(initializeAuth.rejected, (state) => {
        state.initialized = true;
        state.user = null;
        state.token = null;
        state.status = "idle";
      })
      .addCase(login.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(login.fulfilled, (state, action) => {
        state.status = "authenticated";
        state.initialized = true;
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.error = null;
      })
      .addCase(login.rejected, (state, action) => {
        state.status = "error";
        state.error = (action.payload as string) ?? "Connexion impossible";
      })
      .addCase(register.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(register.fulfilled, (state, action) => {
        state.status = "authenticated";
        state.initialized = true;
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.error = null;
      })
      .addCase(register.rejected, (state, action) => {
        state.status = "error";
        state.error = (action.payload as string) ?? "Inscription impossible";
      })
      .addCase(logout.fulfilled, (state) => {
        state.user = null;
        state.token = null;
        state.status = "idle";
        state.error = null;
      });
  },
});

export const { clearError, updateUser } = authSlice.actions;
export default authSlice.reducer;
