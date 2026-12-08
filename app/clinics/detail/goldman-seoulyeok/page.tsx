import ClinicDetail, { generateMetadata as profileMetadata } from '../[id]/page';

export const revalidate = 86400;

const profile = { params: { id: 'goldman-seoulyeok' } };

export function generateMetadata() {
  return profileMetadata(profile);
}

export default function GoldmanClinicProfile() {
  return ClinicDetail(profile);
}
