import ClinicDetail, { generateMetadata as profileMetadata } from '../[id]/page';

export const revalidate = 86400;

const profile = { params: { id: 'JDU4MTI3MSM1MSMkMiMkMCMkMDAkNDgxOTYxIzQxIyQxIyQ3IyQwMyQyNjE0ODEjODEjJDEjJDYjJDgz' } };

export function generateMetadata() {
  return profileMetadata(profile);
}

export default function ClinicProfile() {
  return ClinicDetail(profile);
}
