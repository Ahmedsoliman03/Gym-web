'use client';

import {
    LoginRequest,
    RegisterRequest,
    VerifyOTPRequest,
    ResendOtpRequest,
    ForgotPasswordRequest,
    ResetPasswordRequest,
} from '../types';
import {
    useLoginMutation,
    useRegisterMutation,
    useVerifyOTPMutation,
    useResendOtpMutation,
    useForgotPasswordMutation,
    useResetPasswordMutation,
    useLogoutMutation,
} from '../services/auth.service';

export const useAuthUser = () => {
    const loginMutation = useLoginMutation();
    const registerMutation = useRegisterMutation();
    const verifyOTPMutation = useVerifyOTPMutation();
    const resendOtpMutation = useResendOtpMutation();
    const forgotPasswordMutation = useForgotPasswordMutation();
    const resetPasswordMutation = useResetPasswordMutation();
    const logoutMutation = useLogoutMutation();

    const login = async (values: LoginRequest) => {
        return await loginMutation.mutateAsync(values);
    };

    const register = async (values: RegisterRequest) => {
        return await registerMutation.mutateAsync(values);
    };

    const verifyOTP = async (values: VerifyOTPRequest) => {
        return await verifyOTPMutation.mutateAsync(values);
    };

    const resendOtp = async (values: ResendOtpRequest) => {
        return await resendOtpMutation.mutateAsync(values);
    };

    const forgotPassword = async (values: ForgotPasswordRequest) => {
        return await forgotPasswordMutation.mutateAsync(values);
    };

    const resetPassword = async (values: ResetPasswordRequest) => {
        return await resetPasswordMutation.mutateAsync(values);
    };

    const logout = async () => {
        return await logoutMutation.mutateAsync();
    };

    return {
        login,
        register,
        verifyOTP,
        resendOtp,
        forgotPassword,
        resetPassword,
        logout,
        isLoading: loginMutation.isPending ||
            registerMutation.isPending ||
            verifyOTPMutation.isPending ||
            resendOtpMutation.isPending ||
            forgotPasswordMutation.isPending ||
            resetPasswordMutation.isPending ||
            logoutMutation.isPending,
        loginMutation,
        registerMutation,
        verifyOTPMutation,
        resendOtpMutation,
        forgotPasswordMutation,
        resetPasswordMutation,
        logoutMutation,
    };
};
