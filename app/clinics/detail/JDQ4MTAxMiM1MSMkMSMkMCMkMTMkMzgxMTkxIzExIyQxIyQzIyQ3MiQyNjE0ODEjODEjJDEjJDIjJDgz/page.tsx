import ClinicDetail, { generateMetadata as profileMetadata } from '../[id]/page';

export const revalidate = 86400;

const profile = { params: { id: 'JDQ4MTAxMiM1MSMkMSMkMCMkMTMkMzgxMTkxIzExIyQxIyQzIyQ3MiQyNjE0ODEjODEjJDEjJDIjJDgz' } };

export function generateMetadata() {
  return profileMetadata(profile);
}

export default function ClinicProfile() {
  return ClinicDetail(profile);
}
