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
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import { driverRegisterSchema } from "@/lib/domain/validation";
import { FileLock2, ShieldCheck } from "lucide-react";
import { z } from "zod";

type DriverRegisterValues = z.infer<typeof driverRegisterSchema>;

const VEHICLE_CATS = ["HATCHBACK", "SEDAN", "SUV", "MPV", "LUXURY"] as const;
const LANGUAGE_OPTIONS = ["English", "Hindi", "Kannada", "Tamil", "Telugu", "Malayalam"];
const AREA_OPTIONS = [
  "Namakkal",
  "Paramathi Velur",
  "Karur",
  "Tiruchengode",
  "Rasipuram",
  "Erode",
  "Salem",
];

export default function DriverRegisterPage() {
  const router = useRouter();
  const { toast } = useToast();

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<DriverRegisterValues>({
    resolver: zodResolver(driverRegisterSchema),
    defaultValues: {
      city: "Namakkal",
      experienceYears: 3,
      manualTransmission: true,
      automaticTransmission: true,
      vehicleCategories: ["HATCHBACK", "SEDAN"],
      languages: ["Tamil", "English"],
      serviceAreas: ["Namakkal", "Paramathi Velur"],
      profilePhotoName: "",
      licenceFrontName: "",
      licenceBackName: "",
      addressProofName: "",
      otherDocumentName: "",
    },
  });

  const selectedVehicleCats = watch("vehicleCategories");
  const selectedLanguages = watch("languages");
  const selectedAreas = watch("serviceAreas");

  const toggleArrayItem = <T extends string>(
    field: "vehicleCategories" | "languages" | "serviceAreas",
    current: T[],
    value: T
  ) => {
    const next = current.includes(value)
      ? current.filter((v) => v !== value)
      : [...current, value];
    setValue(field, next as never, { shouldValidate: true });
  };

  const handleFilePick = (
    field:
      | "profilePhotoName"
      | "licenceFrontName"
      | "licenceBackName"
      | "addressProofName"
      | "otherDocumentName",
    file: File | undefined
  ) => {
    if (file) {
      setValue(field, file.name, { shouldValidate: true });
    }
  };

  const onSubmit = async (values: DriverRegisterValues) => {
    try {
      const res = await fetch("/api/auth/driver-register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json?.error?.message || "Driver registration failed");
      }
      toast({
        type: "success",
        title: "Driver application submitted",
        description:
          "Your profile is UNDER_REVIEW. Redirecting to your Driver Portal...",
      });
      router.push("/driver");
      router.refresh();
    } catch (err) {
      toast({
        type: "error",
        title: "Submission error",
        description: err instanceof Error ? err.message : "Check form fields",
      });
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNavbar />
      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-6">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
            <ShieldCheck className="h-3.5 w-3.5" />
            Driver Onboarding & Verification
          </span>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
            Apply as a Verified Acting Driver
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Submit your credentials, driving skills, and restricted KYC
            documents. You cannot receive assignments until Admin approves your
            profile.
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Personal & Contact Information</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Full Name"
                placeholder="Rajesh Kumar"
                error={errors.fullName?.message}
                {...register("fullName")}
              />
              <Input
                label="Date of Birth"
                type="date"
                error={errors.dateOfBirth?.message}
                {...register("dateOfBirth")}
              />
              <Input
                label="Mobile Number"
                placeholder="+91 99001 22201"
                error={errors.mobile?.message}
                {...register("mobile")}
              />
              <Input
                label="Email Address"
                type="email"
                placeholder="driver@example.com"
                error={errors.email?.message}
                {...register("email")}
              />
              <Input
                label="City"
                placeholder="Namakkal / Paramathi Velur"
                error={errors.city?.message}
                {...register("city")}
              />
              <Input
                label="Years of Driving Experience"
                type="number"
                min={1}
                max={50}
                error={errors.experienceYears?.message}
                {...register("experienceYears")}
              />
              <div className="sm:col-span-2">
                <Textarea
                  label="Residential Address"
                  placeholder="House/Flat No, Street, Area, PIN"
                  error={errors.address?.message}
                  {...register("address")}
                />
              </div>
              <Input
                label="Emergency Contact Name"
                placeholder="Family Member Name"
                error={errors.emergencyContactName?.message}
                {...register("emergencyContactName")}
              />
              <Input
                label="Emergency Contact Phone"
                placeholder="+91 99001 22299"
                error={errors.emergencyContactPhone?.message}
                {...register("emergencyContactPhone")}
              />
              <Input
                label="Portal Password"
                type="password"
                error={errors.password?.message}
                {...register("password")}
              />
              <Input
                label="Confirm Password"
                type="password"
                error={errors.confirmPassword?.message}
                {...register("confirmPassword")}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Driving Licence & Vehicle Skills</CardTitle>
              <CardDescription>
                Dispatchers match bookings strictly to your verified
                transmission & vehicle skills.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Driving Licence Number"
                  placeholder="KA0320160048291"
                  error={errors.licenceNumber?.message}
                  {...register("licenceNumber")}
                />
                <Input
                  label="Licence Expiry Date"
                  type="date"
                  error={errors.licenceExpiryDate?.message}
                  {...register("licenceExpiryDate")}
                />
              </div>

              <div>
                <p className="mb-2 text-xs font-medium text-slate-700">
                  Transmission Skills
                </p>
                <div className="flex flex-wrap gap-4">
                  <label className="inline-flex items-center gap-2 text-sm text-slate-700">
                    <input
                      type="checkbox"
                      className="h-4 w-4 rounded border-slate-300"
                      {...register("manualTransmission")}
                    />
                    Manual Transmission
                  </label>
                  <label className="inline-flex items-center gap-2 text-sm text-slate-700">
                    <input
                      type="checkbox"
                      className="h-4 w-4 rounded border-slate-300"
                      {...register("automaticTransmission")}
                    />
                    Automatic Transmission
                  </label>
                </div>
                {errors.manualTransmission && (
                  <p className="mt-1 text-xs font-medium text-red-600">
                    {errors.manualTransmission.message}
                  </p>
                )}
              </div>

              <div>
                <p className="mb-2 text-xs font-medium text-slate-700">
                  Vehicle Categories Experienced In
                </p>
                <div className="flex flex-wrap gap-2">
                  {VEHICLE_CATS.map((cat) => {
                    const active = selectedVehicleCats.includes(cat);
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() =>
                          toggleArrayItem(
                            "vehicleCategories",
                            selectedVehicleCats,
                            cat
                          )
                        }
                        className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                          active
                            ? "border-slate-900 bg-slate-900 text-white"
                            : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>
                {errors.vehicleCategories && (
                  <p className="mt-1 text-xs font-medium text-red-600">
                    {errors.vehicleCategories.message}
                  </p>
                )}
              </div>

              <div>
                <p className="mb-2 text-xs font-medium text-slate-700">
                  Languages Spoken
                </p>
                <div className="flex flex-wrap gap-2">
                  {LANGUAGE_OPTIONS.map((lang) => {
                    const active = selectedLanguages.includes(lang);
                    return (
                      <button
                        key={lang}
                        type="button"
                        onClick={() =>
                          toggleArrayItem("languages", selectedLanguages, lang)
                        }
                        className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
                          active
                            ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                            : "border-slate-200 bg-white text-slate-700"
                        }`}
                      >
                        {lang}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-medium text-slate-700">
                  Preferred Service Areas
                </p>
                <div className="flex flex-wrap gap-2">
                  {AREA_OPTIONS.map((area) => {
                    const active = selectedAreas.includes(area);
                    return (
                      <button
                        key={area}
                        type="button"
                        onClick={() =>
                          toggleArrayItem("serviceAreas", selectedAreas, area)
                        }
                        className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
                          active
                            ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                            : "border-slate-200 bg-white text-slate-700"
                        }`}
                      >
                        {area}
                      </button>
                    );
                  })}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700">
                <FileLock2 className="h-4 w-4" />
                Restricted Access Document Vault
              </div>
              <CardTitle>Upload Verification Documents</CardTitle>
              <CardDescription>
                Documents are stored in a restricted-access Google Drive folder
                and are never publicly accessible.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700">
                  Profile Photo *
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) =>
                    handleFilePick("profilePhotoName", e.target.files?.[0])
                  }
                  className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-900 file:px-3 file:py-2 file:text-xs file:font-medium file:text-white"
                />
                <Input
                  className="mt-1.5"
                  placeholder="Or enter file reference name"
                  error={errors.profilePhotoName?.message}
                  {...register("profilePhotoName")}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700">
                  Driving Licence (Front) *
                </label>
                <input
                  type="file"
                  accept="image/*,.pdf"
                  onChange={(e) =>
                    handleFilePick("licenceFrontName", e.target.files?.[0])
                  }
                  className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-900 file:px-3 file:py-2 file:text-xs file:font-medium file:text-white"
                />
                <Input
                  className="mt-1.5"
                  placeholder="Or enter file reference name"
                  error={errors.licenceFrontName?.message}
                  {...register("licenceFrontName")}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700">
                  Driving Licence (Back) *
                </label>
                <input
                  type="file"
                  accept="image/*,.pdf"
                  onChange={(e) =>
                    handleFilePick("licenceBackName", e.target.files?.[0])
                  }
                  className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-900 file:px-3 file:py-2 file:text-xs file:font-medium file:text-white"
                />
                <Input
                  className="mt-1.5"
                  placeholder="Or enter file reference name"
                  error={errors.licenceBackName?.message}
                  {...register("licenceBackName")}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700">
                  Address Proof (Aadhaar / Passport) *
                </label>
                <input
                  type="file"
                  accept="image/*,.pdf"
                  onChange={(e) =>
                    handleFilePick("addressProofName", e.target.files?.[0])
                  }
                  className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-900 file:px-3 file:py-2 file:text-xs file:font-medium file:text-white"
                />
                <Input
                  className="mt-1.5"
                  placeholder="Or enter file reference name"
                  error={errors.addressProofName?.message}
                  {...register("addressProofName")}
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-medium text-slate-700">
                  Police Clearance / Other Document (Optional)
                </label>
                <Input
                  placeholder="Optional certificate file name"
                  {...register("otherDocumentName")}
                />
              </div>
            </CardContent>
          </Card>

          <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
            <p className="text-xs text-slate-500">
              Already registered as a driver?{" "}
              <Link
                href="/login"
                className="font-semibold text-emerald-700 hover:underline"
              >
                Sign In
              </Link>
            </p>
            <Button
              type="submit"
              variant="accent"
              size="lg"
              loading={isSubmitting}
              className="w-full sm:w-auto"
            >
              Submit Driver Onboarding Application
            </Button>
          </div>
        </form>
      </main>
      <PublicFooter />
    </div>
  );
}
