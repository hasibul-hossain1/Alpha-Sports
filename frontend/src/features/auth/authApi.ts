import { api } from "@/store/api";
import type { SignInInput, SignUpInput } from "./schemas";
import type { User } from "./types";

const readUser = (data: { user: User }) => data.user;

const post = (url: string, body?: object) => ({ url, method: "POST", body });

export const authApi = api.injectEndpoints({
  endpoints: (build) => ({
    // null means that nobody is signed in.
    getMe: build.query<User | null, void>({
      query: () => "/auth/me",
      transformResponse: (data: { user: User | null }) => data.user,
      providesTags: ["Me"],
    }),
    signIn: build.mutation<User, SignInInput>({
      query: (body) => post("/auth/sign-in", body),
      transformResponse: readUser,
    }),
    signUp: build.mutation<User, SignUpInput>({
      query: (body) => post("/auth/sign-up", body),
      transformResponse: readUser,
    }),
    signInWithGoogle: build.mutation<User, { credential: string; mobileNumber?: string }>({
      query: (body) => post("/auth/google", body),
      transformResponse: readUser,
    }),
    linkGoogle: build.mutation<User, { credential: string }>({
      query: (body) => post("/auth/google/link", body),
      transformResponse: readUser,
      invalidatesTags: ["Me"],
    }),
    signOut: build.mutation<null, void>({ query: () => post("/auth/sign-out") }),
    verifyEmail: build.mutation<null, { token: string }>({
      query: (body) => post("/auth/verify-email", body),
      invalidatesTags: ["Me"],
    }),
    resendVerification: build.mutation<null, void>({ query: () => post("/auth/verify-email/resend") }),
    forgotPassword: build.mutation<null, { email: string }>({
      query: (body) => post("/auth/forgot-password", body),
    }),
    resetPassword: build.mutation<null, { token: string; password: string }>({
      query: (body) => post("/auth/reset-password", body),
      invalidatesTags: ["Me"],
    }),
  }),
});

export const {
  useGetMeQuery,
  useSignInMutation,
  useSignUpMutation,
  useSignInWithGoogleMutation,
  useLinkGoogleMutation,
  useSignOutMutation,
  useVerifyEmailMutation,
  useResendVerificationMutation,
  useForgotPasswordMutation,
  useResetPasswordMutation,
} = authApi;
