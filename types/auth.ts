interface CheckPhoneNumberRequest {
    phoneNumber: string
}

interface CheckPhoneNumberResponse {
    userId: string
    fullName: string
    email: string
    phoneNumber: string
    role: UserRole
}