export interface CreateTicketRequest {
  title: string;
  description: string;
  requesterUserId: number;
  requesterEmail?: string;
  priorityId: number;
  categoryId: number;
}
