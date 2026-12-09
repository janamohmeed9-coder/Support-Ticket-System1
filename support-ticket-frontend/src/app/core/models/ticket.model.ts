export interface Ticket {
  id: number;
  title: string;
  description: string;
  requesterEmail: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH';
  createdAt: string;
  categoryId: number;
  categoryName: string;
  tags: string[];
}