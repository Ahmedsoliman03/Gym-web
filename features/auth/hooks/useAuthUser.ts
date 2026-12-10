'use client';

import {
    LoginRequest,
    RegisterRequest,
    VerifyOTPRequest,
    ResendOtpRequest,
    UpdateOtpContactRequest,
    ForgotPasswordRequest,
    ResetPasswordRequest,
} from '../types';
import {
    useLoginMutation,
    useRegisterMutation,
    useVerifyOTPMutation,
    useResendOtpMutation,
    useUpdateOtpContactMutation,
    useForgotPasswordMutation,
    useResetPasswordMutation,
    useLogoutMutation,
} from '../services/auth.service';

export const useAuthUser = () => {
    const loginMutation = useLoginMutation();
    const registerMutation = useRegisterMutation();
    const verifyOTPMutation = useVerifyOTPMutation();
    const resendOtpMutation = useResendOtpMutation();
    const updateOtpContactMutation = useUpdateOtpContactMutation();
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

    const updateOtpContact = async (values: UpdateOtpContactRequest) => {
        return await updateOtpContactMutation.mutateAsync(values);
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
        updateOtpContact,
        forgotPassword,
        resetPassword,
        logout,
        isLoading: loginMutation.isPending ||
            registerMutation.isPending ||
            verifyOTPMutation.isPending ||
            resendOtpMutation.isPending ||
            updateOtpContactMutation.isPending ||
            forgotPasswordMutation.isPending ||
            resetPasswordMutation.isPending ||
            logoutMutation.isPending,
        loginMutation,
        registerMutation,
        verifyOTPMutation,
        resendOtpMutation,
        updateOtpContactMutation,
        forgotPasswordMutation,
        resetPasswordMutation,
        logoutMutation,
    };
};
