"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { PublicNavbar } from "@/components/layout/public-navbar";
import { PublicFooter } from "@/components/layout/public-footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import { customerRegisterSchema } from "@/lib/domain/validation";
import { z } from "zod";

type RegisterFormValues = z.infer<typeof customerRegisterSchema>;

export default function CustomerRegisterPage() {
  const router = useRouter();
  const { toast } = useToast();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(customerRegisterSchema),
    defaultValues: {
      city: "Namakkal",
      acceptTerms: false,
    },
  });

  const onSubmit = async (values: RegisterFormValues) => {
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json?.error?.message || "Registration failed");
      }
      toast({
        type: "success",
        title: "Account created",
        description: "Redirecting to your Customer Portal...",
      });
      router.push("/customer");
      router.refresh();
    } catch (err) {
      toast({
        type: "error",
        title: "Registration error",
        description: err instanceof Error ? err.message : "Please check inputs",
      });
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNavbar />
      <main className="mx-auto max-w-lg px-4 py-14 sm:px-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Customer Registration</CardTitle>
            <CardDescription>
              Register to book verified acting drivers for your personal or
              corporate vehicles. Passwords are PBKDF2-salted and never stored in
              plaintext.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <Input
                label="Full Name"
                placeholder="Ananya Sharma"
                error={errors.fullName?.message}
                {...register("fullName")}
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Mobile Number"
                  placeholder="+91 98450 11101"
                  error={errors.mobile?.message}
                  {...register("mobile")}
                />
                <Input
                  label="City"
                  placeholder="Namakkal / Paramathi Velur"
                  error={errors.city?.message}
                  {...register("city")}
                />
              </div>
              <Input
                label="Email Address"
                type="email"
                placeholder="you@example.com"
                error={errors.email?.message}
                {...register("email")}
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Password"
                  type="password"
                  placeholder="Min 8 characters"
                  error={errors.password?.message}
                  {...register("password")}
                />
                <Input
                  label="Confirm Password"
                  type="password"
                  placeholder="Repeat password"
                  error={errors.confirmPassword?.message}
                  {...register("confirmPassword")}
                />
              </div>

              <label className="flex items-start gap-2.5 text-xs text-slate-600">
                <input
                  type="checkbox"
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
                  {...register("acceptTerms")}
                />
                <span>
                  I confirm that I own or am authorized to assign a driver to
                  the vehicle(s) I book, and accept the agency service terms.
                </span>
              </label>
              {errors.acceptTerms && (
                <p className="text-xs font-medium text-red-600">
                  {errors.acceptTerms.message}
                </p>
              )}

              <Button
                type="submit"
                variant="accent"
                className="w-full"
                loading={isSubmitting}
              >
                Create Customer Account
              </Button>
            </form>

            <p className="mt-5 text-center text-xs text-slate-600">
              Already registered?{" "}
              <Link
                href="/login"
                className="font-semibold text-emerald-700 hover:underline"
              >
                Sign In
              </Link>
            </p>
          </CardContent>
        </Card>
      </main>
      <PublicFooter />
    </div>
  );
}
