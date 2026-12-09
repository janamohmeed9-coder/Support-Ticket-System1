export interface CreateTicketRequest {
  title: string;
  description: string;
  requesterEmail: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH';
  categoryId: number;
  tagIds: number[];
}