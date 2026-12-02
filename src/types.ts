export interface Business {
  id: string;
  publicCode: string;
  displayName: string;
  legalName: string | null;
  slug: string;
  contactEmail: string | null;
  contactPhone: string | null;
  status: 'draft' | 'active' | 'suspended' | 'archived';
  brandColor: string | null;
  logoUrl: string | null;
  category: BusinessCategory | null;
  owner: {
    fullName: string;
    email: string | null;
    status: string;
  } | null;
  counts: {
    locations: number;
    customers: number;
    programs: number;
  };
  createdAt: string;
}

export interface BusinessCategory {
  id: string;
  slug: string;
  name: string;
}

export interface Department {
  code: string;
  name: string;
}

export interface CreateBusinessInput {
  displayName: string;
  legalName: string;
  categoryId: string;
  description: string;
  contactEmail: string;
  contactPhone: string;
  brandColor: string;
  status: 'draft' | 'active';
  ownerFullName: string;
  ownerEmail: string;
  locationName: string;
  addressLine: string;
  city: string;
  departmentCode: string;
}
