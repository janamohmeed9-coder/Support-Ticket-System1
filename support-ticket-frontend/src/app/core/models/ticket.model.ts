export interface Ticket {
  id: number;
  title: string;
  description: string;
  requesterUserId: number;
  requesterEmail: string;
  priorityId: number;
  priorityName: string;
  createdAt: string;
  categoryId: number;
  categoryName: string;
  statusId?: number;
  statusName?: string;
}
