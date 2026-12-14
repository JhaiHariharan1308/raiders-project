"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { PublicNavbar } from "@/components/layout/public-navbar";
import { PublicFooter } from "@/components/layout/public-footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import { contactInquirySchema } from "@/lib/domain/validation";
import { brandConfig, toTelHref, toWhatsappHref } from "@/lib/config/brand";
import { Mail, MapPin, Phone, CheckCircle2, Clock, MessageCircle } from "lucide-react";
import { z } from "zod";

type ContactFormValues = z.infer<typeof contactInquirySchema>;

const VALID_TOPICS: ContactFormValues["topic"][] = [
  "BOOKING_HELP",
  "PERMANENT_DRIVER",
  "CORPORATE_PLAN",
  "DRIVER_APPLICATION",
  "PARTNERSHIP",
  "SERVICE_AREA_REQUEST",
  "OTHER",
];

export default function ContactPage() {
  const { toast } = useToast();
  const [submittedRef, setSubmittedRef] = React.useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<ContactFormValues>({
    resolver: zodResolver(contactInquirySchema),
    defaultValues: { topic: "BOOKING_HELP" },
  });

  React.useEffect(() => {
    const topicParam = new URLSearchParams(window.location.search).get("topic");
    if (
      topicParam &&
      VALID_TOPICS.includes(topicParam as ContactFormValues["topic"])
    ) {
      setValue("topic", topicParam as ContactFormValues["topic"]);
    }
  }, [setValue]);

  const onSubmit = async (values: ContactFormValues) => {
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json?.error?.message || "Failed to send inquiry");
      }
      setSubmittedRef(json.data.referenceId);
      reset();
      toast({
        type: "success",
        title: "Inquiry received",
        description: `Reference ID: ${json.data.referenceId}`,
      });
    } catch (err) {
      toast({
        type: "error",
        title: "Submission failed",
        description: err instanceof Error ? err.message : "Please try again",
      });
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNavbar />
      <main className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-5">
            <p className="text-xs font-semibold tracking-wider text-emerald-700 uppercase">
              24/7 Dispatch & Support
            </p>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">
              Contact {brandConfig.name}
            </h1>
            <p className="text-sm leading-relaxed text-slate-600">
              Need an urgent chauffeur, corporate billing setup, or assistance
              with driver onboarding? Reach our operations desk directly.
            </p>

            <Card>
              <CardContent className="space-y-4 p-5 text-sm">
                <a
                  href={toTelHref(brandConfig.supportPhone)}
                  className="flex items-center gap-3 font-medium text-slate-900 hover:text-emerald-700"
                >
                  <Phone className="h-4 w-4 text-emerald-600" />
                  <span>{brandConfig.supportPhone}</span>
                </a>
                <a
                  href={`mailto:${brandConfig.supportEmail}`}
                  className="flex items-center gap-3 font-medium text-slate-900 hover:text-emerald-700"
                >
                  <Mail className="h-4 w-4 text-emerald-600" />
                  <span>{brandConfig.supportEmail}</span>
                </a>
                <a
                  href={toWhatsappHref(
                    brandConfig.whatsappNumber,
                    `Hello ${brandConfig.name}, I would like to book an acting driver.`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 font-medium text-emerald-700 hover:text-emerald-800"
                >
                  <MessageCircle className="h-4 w-4 text-emerald-600" />
                  <span>WhatsApp Instant Booking</span>
                </a>
                <div className="flex items-center gap-3">
                  <Clock className="h-4 w-4 text-emerald-600" />
                  <span className="text-slate-600">
                    Open 24/7 — Live Dispatch &amp; Customer Care
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <MapPin className="h-4 w-4 text-emerald-600" />
                  <span className="text-slate-600">
                    {brandConfig.headquarters}
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="lg:col-span-7">
            <Card>
              <CardHeader>
                <CardTitle>Send an Operations Inquiry</CardTitle>
              </CardHeader>
              <CardContent>
                {submittedRef ? (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-6 text-center">
                    <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-600" />
                    <h3 className="mt-2 text-base font-semibold text-slate-900">
                      Inquiry Logged ({submittedRef})
                    </h3>
                    <p className="mt-1 text-sm text-slate-600">
                      Our dispatch coordinator will respond shortly.
                    </p>
                    <Button
                      variant="outline"
                      size="sm"
                      className="mt-4"
                      onClick={() => setSubmittedRef(null)}
                    >
                      Send Another Message
                    </Button>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Input
                        label="Full Name"
                        error={errors.name?.message}
                        {...register("name")}
                      />
                      <Input
                        label="Phone Number"
                        error={errors.phone?.message}
                        {...register("phone")}
                      />
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Input
                        label="Email Address"
                        type="email"
                        error={errors.email?.message}
                        {...register("email")}
                      />
                      <Select
                        label="Topic"
                        error={errors.topic?.message}
                        {...register("topic")}
                      >
                        <option value="BOOKING_HELP">Booking Help</option>
                        <option value="PERMANENT_DRIVER">
                          Monthly / Permanent Driver
                        </option>
                        <option value="CORPORATE_PLAN">Corporate Driver Plan</option>
                        <option value="DRIVER_APPLICATION">
                          Driver Application
                        </option>
                        <option value="PARTNERSHIP">Agency Partnership</option>
                        <option value="SERVICE_AREA_REQUEST">Service in My District</option>
                        <option value="OTHER">Other</option>
                      </Select>
                    </div>
                    <Textarea
                      label="Message"
                      placeholder="Share your pickup city, schedule, or question..."
                      error={errors.message?.message}
                      {...register("message")}
                    />
                    <Button
                      type="submit"
                      variant="accent"
                      loading={isSubmitting}
                    >
                      Submit Inquiry
                    </Button>
                  </form>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
