import { NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api/http";
import { assertRole, getCurrentSession } from "@/lib/auth/session";
import { getAgencyService } from "@/lib/services";
import { z } from "zod";

const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2).optional(),
  mobile: z.string().trim().min(8).optional(),
  city: z.string().trim().min(2).optional(),
  address: z.string().trim().min(4).optional(),
  defaultVehicleCategory: z
    .enum(["HATCHBACK", "SEDAN", "SUV", "LUXURY", "MPV"])
    .optional(),
  defaultTransmission: z.enum(["MANUAL", "AUTOMATIC"]).optional(),
  emergencyContactName: z.string().trim().min(2).optional(),
  emergencyContactPhone: z.string().trim().min(8).optional(),
  serviceAreas: z.array(z.string().trim()).optional(),
  languages: z.array(z.string().trim()).optional(),
  savedLocations: z
    .array(
      z.object({
        id: z.string(),
        label: z.string().min(1),
        address: z.string().min(3),
        landmark: z.string().optional(),
        latitude: z.number().optional(),
        longitude: z.number().optional(),
      })
    )
    .optional(),
});

export async function PATCH(req: NextRequest) {
  try {
    const session = assertRole(await getCurrentSession(), [
      "CUSTOMER",
      "DRIVER",
      "ADMIN",
    ]);
    const body = await req.json();
    const patch = updateProfileSchema.parse(body);
    const service = getAgencyService();

    if (session.role === "CUSTOMER" && session.customerId) {
      const updated = await service.updateCustomerProfile(session.customerId, {
        fullName: patch.fullName,
        mobile: patch.mobile,
        city: patch.city,
        defaultVehicleCategory: patch.defaultVehicleCategory,
        defaultTransmission: patch.defaultTransmission,
        savedLocations: patch.savedLocations,
      });
      return ok({ profile: updated });
    }

    if (session.role === "DRIVER" && session.driverId) {
      const updated = await service.updateDriverProfile(
        session,
        session.driverId,
        {
          address: patch.address,
          city: patch.city,
          emergencyContactName: patch.emergencyContactName,
          emergencyContactPhone: patch.emergencyContactPhone,
          serviceAreas: patch.serviceAreas,
          languages: patch.languages,
        }
      );
      return ok({ profile: updated });
    }

    return ok({ profile: session });
  } catch (error) {
    return handleApiError(error);
  }
}
