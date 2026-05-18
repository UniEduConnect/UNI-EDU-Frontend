"use client"

import type React from "react"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { InputOTP, InputOTPGroup, InputOTPSlot, InputOTPSeparator } from "@/components/ui/input-otp"
import { useAppDispatch, useAppSelector } from "@/hooks/use-redux"
import { auth } from "@/firebase"
import { RecaptchaVerifier, signInWithPhoneNumber, type ConfirmationResult } from "firebase/auth"
import { closeLoginModal, loginRequest, openRegisterModal, clearError } from "@/store/slices/auth-slice"
import { Loader2 } from "lucide-react"
import { AuthService } from "@/services/authService"

export function LoginModal() {
  const dispatch = useAppDispatch()
  const { loginModalOpen, isLoading, error } = useAppSelector((state) => state.auth)
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [phone, setPhone] = useState("")
  const [otp, setOtp] = useState("")
  const [step, setStep] = useState<"login" | "otp">("login")
  const [activeTab, setActiveTab] = useState<string>("email")
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null)
  const [isSendingOtp, setIsSendingOtp] = useState(false)
  const [firebaseError, setFirebaseError] = useState<string | null>(null)

  const setupRecaptcha = () => {
    if (!(window as any).recaptchaVerifier) {
      (window as any).recaptchaVerifier = new RecaptchaVerifier(auth, "recaptcha-container", {
        size: "invisible",
      })
    }
  }

  const handlePhoneSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!phone) return

    setFirebaseError(null)
    setIsSendingOtp(true)

    try {
      const result = await AuthService.checkPhoneNumber({ phoneNumber: phone });
      if (!result.data) {
        setFirebaseError("Số điện thoại chưa được đăng ký trong hệ thống.")
        setIsSendingOtp(false)
        return
      }
    } catch (error: any) {
      console.error(error)
      setFirebaseError(
        error.response?.data?.message || "Số điện thoại chưa được đăng ký hoặc có lỗi xảy ra."
      )
      setIsSendingOtp(false)
      return;
    }

    try {
      setupRecaptcha()
      const appVerifier = (window as any).recaptchaVerifier

      let formattedPhone = phone
      if (formattedPhone.startsWith("0")) {
        formattedPhone = "+84" + formattedPhone.slice(1)
      } else if (!formattedPhone.startsWith("+")) {
        formattedPhone = "+84" + formattedPhone
      }

      const confirmation = await signInWithPhoneNumber(auth, formattedPhone, appVerifier)
      setConfirmationResult(confirmation)
      setStep("otp")
    } catch (err: any) {
      console.error(err)
      setFirebaseError(err.message || "Không thể gửi OTP. Vui lòng thử lại.")
      if ((window as any).recaptchaVerifier) {
        (window as any).recaptchaVerifier.clear()
          ; (window as any).recaptchaVerifier = null
      }
    } finally {
      setIsSendingOtp(false)
    }
  }

  const handleOtpSubmit = async () => {
    if (!confirmationResult || otp.length !== 6) return

    setFirebaseError(null)
    setIsSendingOtp(true)
    try {
      await confirmationResult.confirm(otp)
      // OTP verified successfully via Firebase
      dispatch(loginRequest({ email: phone, password: otp }))
    } catch (err: any) {
      console.error(err)
      setFirebaseError("Mã OTP không hợp lệ hoặc đã hết hạn.")
    } finally {
      setIsSendingOtp(false)
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    dispatch(loginRequest({ email, password }))
  }

  const handleClose = () => {
    dispatch(closeLoginModal())
    dispatch(clearError())
    setEmail("")
    setPassword("")
    setPhone("")
    setOtp("")
    setStep("login")
    setActiveTab("email")
    setFirebaseError(null)
    setConfirmationResult(null)
  }

  return (
    <Dialog open={loginModalOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-2xl">Đăng nhập</DialogTitle>
        </DialogHeader>

        {step === "login" ? (
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-4">
              <TabsTrigger value="email">Email</TabsTrigger>
              <TabsTrigger value="phone">Số điện thoại</TabsTrigger>
            </TabsList>

            <TabsContent value="email">
              <form onSubmit={handleSubmit} className="space-y-4">
                {error && <div className="p-3 rounded-lg bg-destructive/10 text-destructive text-sm">{error}</div>}

                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="email@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password">Mật khẩu</Label>
                  <Input
                    id="password"
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>

                <Button type="submit" className="w-full" disabled={isLoading}>
                  {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Đăng nhập
                </Button>
              </form>
            </TabsContent>

            <TabsContent value="phone">
              <form
                onSubmit={handlePhoneSubmit}
                className="space-y-4"
              >
                {(error || firebaseError) && (
                  <div className="p-3 rounded-lg bg-destructive/10 text-destructive text-sm">
                    {error || firebaseError}
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="phone">Số điện thoại</Label>
                  <Input
                    id="phone"
                    type="tel"
                    placeholder="0912345678"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    required
                  />
                </div>

                <Button type="submit" className="w-full" disabled={isLoading || isSendingOtp}>
                  {(isLoading || isSendingOtp) && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Nhận mã OTP
                </Button>
              </form>
            </TabsContent>

            <div className="mt-4 space-y-4">
              <p className="text-center text-sm text-muted-foreground">
                Chưa có tài khoản?{" "}
                <button
                  type="button"
                  className="text-primary hover:underline font-medium"
                  onClick={() => {
                    handleClose()
                    dispatch(openRegisterModal(null))
                  }}
                >
                  Đăng ký ngay
                </button>
              </p>

              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-background px-2 text-muted-foreground">Demo nhanh</span>
                </div>
              </div>

              <p className="text-xs text-center text-muted-foreground">
                Sử dụng email chứa: admin, tutor, teacher, student, parent để đăng nhập demo
              </p>
            </div>

            <div id="recaptcha-container"></div>
          </Tabs>
        ) : (
          <div className="flex flex-col items-center justify-center space-y-6 py-4">
            <div className="text-center space-y-2">
              <h3 className="font-semibold text-lg">Nhập mã xác thực</h3>
              <p className="text-sm text-muted-foreground">
                Mã OTP đã được gửi đến số điện thoại <span className="font-medium text-foreground">{phone}</span>
              </p>
            </div>

            {firebaseError && (
              <div className="w-full p-3 rounded-lg bg-destructive/10 text-destructive text-sm text-center">
                {firebaseError}
              </div>
            )}

            <InputOTP
              maxLength={6}
              value={otp}
              onChange={(value) => setOtp(value)}
            >
              <InputOTPGroup>
                <InputOTPSlot index={0} />
                <InputOTPSlot index={1} />
                <InputOTPSlot index={2} />
              </InputOTPGroup>
              <InputOTPSeparator />
              <InputOTPGroup>
                <InputOTPSlot index={3} />
                <InputOTPSlot index={4} />
                <InputOTPSlot index={5} />
              </InputOTPGroup>
            </InputOTP>

            <div className="flex flex-col gap-2 w-full mt-4">
              <Button
                className="w-full"
                disabled={otp.length !== 6 || isLoading || isSendingOtp}
                onClick={handleOtpSubmit}
              >
                {(isLoading || isSendingOtp) && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Xác nhận
              </Button>
              <Button
                variant="ghost"
                className="w-full"
                onClick={() => {
                  setStep("login")
                  setFirebaseError(null)
                }}
                disabled={isLoading || isSendingOtp}
              >
                Quay lại
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
