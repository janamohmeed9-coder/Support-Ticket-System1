import { TicketNodeInfo } from './TicketNodeInfo';

export interface DependencyGraphResponse {
  edges: Record<string, number[]>;
  nodes: Record<string, TicketNodeInfo>;
}
