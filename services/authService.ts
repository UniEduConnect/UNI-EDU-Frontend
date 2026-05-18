import axiosInstance from "@/lib/axios";

export const AuthService = {
    async checkPhoneNumber(request: CheckPhoneNumberRequest): Promise<ApiResponse<CheckPhoneNumberResponse>> {
        const res = await axiosInstance.post(`/users/check-phone`, request);
        return res.data;
    }
}