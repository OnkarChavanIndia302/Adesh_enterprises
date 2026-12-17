export type RequestStatus =
  | 'Pending'
  | 'Under Review'
  | 'Accepted'
  | 'Rejected'
  | 'In Progress'
  | 'Completed';

export interface CompanySettings {
  company_name: string;
  tagline: string;
  phone_primary: string;
  phone_secondary: string;
  whatsapp_number: string;
  email: string;
  office_address: string;
  working_hours: string;
  years_experience: number;
  projects_completed: number;
  skilled_workers: number;
  happy_clients: number;
}

export interface LabourTeam {
  id: number;
  contractor_name: string;
  contact_number: string;
  location: string;
  available_labourers: number;
  specialization: string;
  daily_rate: number;
  availability: 'Available' | 'Partially Booked' | 'Unavailable';
  assigned_project?: string;
  description?: string;
  team_members?: { name: string; role?: string }[] | string;
}

export interface ProjectGalleryPhoto {
  url: string;
  publicId?: string;
  caption?: string;
  stage?: 'Before' | 'During' | 'After' | 'Showcase';
}

export interface ProjectItem {
  id: number;
  project_name: string;
  location: string;
  work_type: string;
  description: string;
  days_taken: number;
  completion_date: string;
  cover_image_url: string;
  before_image_url?: string;
  after_image_url?: string;
  is_featured: boolean;
  gallery?: {
    photos: ProjectGalleryPhoto[];
    beforePhoto?: { url: string };
    afterPhoto?: { url: string };
    architecturalTags?: string[];
    materialsUsed?: string[];
    highlights?: string[];
    clientTestimonial?: string;
  };
}

export interface QuotationItem {
  id: number;
  quotation_code: string;
  access_pin: string;
  customer_name: string;
  customer_phone: string;
  customer_email?: string;
  site_location: string;
  related_request_type?: string;
  related_request_id?: number;
  work_details: string;
  labour_charges: number;
  material_charges: number;
  total_estimated_cost: number;
  validity_date: string;
  terms_and_conditions: string;
  status: 'Draft' | 'Sent' | 'Accepted' | 'Rejected' | 'Expired';
  created_at: string;
}
