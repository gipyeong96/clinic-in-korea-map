import ClinicDetail, { generateMetadata as profileMetadata } from '../[id]/page';

export const revalidate = 86400;

const profile = { params: { id: 'JDQ4MTYyMiM1MSMkMSMkMCMkODkkMzgxMzUxIzExIyQxIyQ3IyQ2MiQzNjE0ODEjNjEjJDEjJDQjJDgz' } };

export function generateMetadata() {
  return profileMetadata(profile);
}

export default function ClinicProfile() {
  return ClinicDetail(profile);
}
