"use client";

import * as React from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { PublicNavbar } from "@/components/layout/public-navbar";
import { PublicFooter } from "@/components/layout/public-footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import { loginSchema } from "@/lib/domain/validation";
import { brandConfig } from "@/lib/config/brand";
import { ShieldCheck, Lock } from "lucide-react";
import { z } from "zod";

type LoginFormValues = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const { toast } = useToast();
  const [backendMode, setBackendMode] = React.useState<"demo" | "live">("demo");

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  });

  React.useEffect(() => {
    fetch("/api/system/status")
      .then((r) => r.json())
      .then((res) => {
        if (res?.ok) setBackendMode(res.data.mode);
      })
      .catch(() => {});
  }, []);

  const onSubmit = async (values: LoginFormValues) => {
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json?.error?.message || "Invalid credentials");
      }

      const role = json.data.user.role as "CUSTOMER" | "DRIVER" | "ADMIN";
      toast({
        type: "success",
        title: `Welcome back, ${json.data.user.fullName}`,
        description: `Signed in as ${role}`,
      });

      const params = new URLSearchParams(window.location.search);
      const redirect = params.get("redirect");
      const destination =
        redirect && redirect.startsWith("/")
          ? redirect
          : role === "ADMIN"
            ? "/admin"
            : role === "DRIVER"
              ? "/driver"
              : "/customer";
      // Hard navigation ensures freshly set HTTP-only session cookie is sent immediately
      window.location.assign(destination);
    } catch (err) {
      toast({
        type: "error",
        title: "Sign in failed",
        description: err instanceof Error ? err.message : "Check credentials",
      });
    }
  };

  const fillDemo = (identifier: string, password: string) => {
    setValue("identifier", identifier, { shouldValidate: true });
    setValue("password", password, { shouldValidate: true });
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNavbar />
      <main className="mx-auto flex max-w-md flex-col px-4 py-14 pb-24 sm:px-6">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700">
              <Lock className="h-3.5 w-3.5" />
              Secure Portal Access
            </div>
            <CardTitle className="text-xl">Sign In to {brandConfig.name}</CardTitle>
            <CardDescription>
              Use your registered email or mobile number. Your portal route is
              verified server-side.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <Input
                label="Email or Mobile Number"
                placeholder="you@example.com or +91 98450..."
                error={errors.identifier?.message}
                {...register("identifier")}
              />
              <Input
                label="Password"
                type="password"
                placeholder="••••••••"
                error={errors.password?.message}
                {...register("password")}
              />
              <Button
                type="submit"
                variant="primary"
                className="w-full"
                loading={isSubmitting}
              >
                Sign In
              </Button>
            </form>

            {backendMode === "demo" && (
              <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs">
                <p className="flex items-center gap-1.5 font-semibold text-amber-950">
                  <ShieldCheck className="h-3.5 w-3.5 text-amber-700" />
                  DEMO MODE Accounts (Click to Autofill)
                </p>
                <div className="mt-2.5 grid grid-cols-3 gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      fillDemo("customer@drivarz.demo", "Customer@123")
                    }
                  >
                    Customer
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      fillDemo("driver@drivarz.demo", "Driver@123")
                    }
                  >
                    Driver
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => fillDemo("admin@drivarz.demo", "Admin@123")}
                  >
                    Boss / Admin
                  </Button>
                </div>
                <p className="mt-2 text-[11px] text-amber-900">
                  Boss credentials unlock the{" "}
                  <strong>9-Vehicle Live Fleet Map</strong> (
                  <code className="rounded bg-amber-100 px-1">/admin/live-map</code>
                  ).
                </p>
              </div>
            )}

            <div className="flex flex-col gap-2 border-t border-slate-100 pt-4 text-center text-xs text-slate-600">
              <p>
                New car owner?{" "}
                <Link
                  href="/register"
                  className="font-semibold text-emerald-700 hover:underline"
                >
                  Create Customer Account
                </Link>
              </p>
              <p>
                Looking to join as a chauffeur?{" "}
                <Link
                  href="/driver/register"
                  className="font-semibold text-slate-900 hover:underline"
                >
                  Apply as a Driver
                </Link>
              </p>
            </div>
          </CardContent>
        </Card>
      </main>
      <PublicFooter />
    </div>
  );
}
