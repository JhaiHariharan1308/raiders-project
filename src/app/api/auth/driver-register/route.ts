import { NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api/http";
import { setSessionCookie } from "@/lib/auth/session";
import { driverRegisterSchema } from "@/lib/domain/validation";
import { getAgencyService } from "@/lib/services";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const input = driverRegisterSchema.parse(body);
    const service = getAgencyService();
    const result = await service.registerDriver({
      fullName: input.fullName,
      mobile: input.mobile,
      email: input.email,
      password: input.password,
      dateOfBirth: input.dateOfBirth,
      address: input.address,
      city: input.city,
      experienceYears: input.experienceYears,
      licenceNumber: input.licenceNumber,
      licenceExpiryDate: input.licenceExpiryDate,
      manualTransmission: input.manualTransmission,
      automaticTransmission: input.automaticTransmission,
      vehicleCategories: input.vehicleCategories,
      languages: input.languages,
      emergencyContactName: input.emergencyContactName,
      emergencyContactPhone: input.emergencyContactPhone,
      serviceAreas: input.serviceAreas,
      documents: {
        profilePhotoName: input.profilePhotoName,
        licenceFrontName: input.licenceFrontName,
        licenceBackName: input.licenceBackName,
        addressProofName: input.addressProofName,
        otherDocumentName: input.otherDocumentName,
      },
    });
    await setSessionCookie(result.user);
    return ok(result, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
