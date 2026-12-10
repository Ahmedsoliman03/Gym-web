'use client';

import {
    LoginRequest,
    RegisterRequest,
    VerifyOTPRequest,
    ResendOtpRequest,
    UpdateOtpContactRequest,
} from '../types';
import {
    useLoginMutation,
    useRegisterMutation,
    useVerifyOTPMutation,
    useResendOtpMutation,
    useUpdateOtpContactMutation,
    useLogoutMutation,
} from '../services/auth.service';

export const useAuthUser = () => {
    const loginMutation = useLoginMutation();
    const registerMutation = useRegisterMutation();
    const verifyOTPMutation = useVerifyOTPMutation();
    const resendOtpMutation = useResendOtpMutation();
    const updateOtpContactMutation = useUpdateOtpContactMutation();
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

    const logout = async () => {
        return await logoutMutation.mutateAsync();
    };

    return {
        login,
        register,
        verifyOTP,
        resendOtp,
        updateOtpContact,
        logout,
        isLoading: loginMutation.isPending ||
            registerMutation.isPending ||
            verifyOTPMutation.isPending ||
            resendOtpMutation.isPending ||
            updateOtpContactMutation.isPending ||
            logoutMutation.isPending,
        loginMutation,
        registerMutation,
        verifyOTPMutation,
        resendOtpMutation,
        updateOtpContactMutation,
        logoutMutation,
    };
};
